"""
piper_tts.py - Local high-quality TTS using Piper.
Downloads voice models on first use and synthesizes speech to WAV/MP3.
"""

import os
import wave
import subprocess
import urllib.request

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(BASE_DIR, "data", "piper_models")
os.makedirs(MODELS_DIR, exist_ok=True)

# Voice model registry: id -> (model_name, download_subpath, description)
PIPER_VOICES = {
    "piper-lessac-medium": {
        "model": "en_US-lessac-medium",
        "url_base": "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium",
        "name": "Lessac (Female, US) [Piper]",
        "lang": "en-US",
    },
    "piper-ryan-high": {
        "model": "en_US-ryan-high",
        "url_base": "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/high",
        "name": "Ryan (Male, US) [Piper]",
        "lang": "en-US",
    },
    "piper-amy-medium": {
        "model": "en_US-amy-medium",
        "url_base": "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/amy/medium",
        "name": "Amy (Female, US) [Piper]",
        "lang": "en-US",
    },
    "piper-arctic-medium": {
        "model": "en_US-arctic-medium",
        "url_base": "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/arctic/medium",
        "name": "Arctic (Male, US) [Piper]",
        "lang": "en-US",
    },
    "piper-alba-medium": {
        "model": "en_GB-alba-medium",
        "url_base": "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_GB/alba/medium",
        "name": "Alba (Female, British) [Piper]",
        "lang": "en-GB",
    },
}


def _ensure_model(voice_id: str) -> tuple:
    """Download the Piper ONNX model + config if not present. Returns (onnx_path, json_path)."""
    voice_info = PIPER_VOICES[voice_id]
    model_name = voice_info["model"]
    url_base = voice_info["url_base"]

    onnx_path = os.path.join(MODELS_DIR, f"{model_name}.onnx")
    json_path = os.path.join(MODELS_DIR, f"{model_name}.onnx.json")

    if not os.path.exists(onnx_path):
        onnx_url = f"{url_base}/{model_name}.onnx"
        print(f"[Piper] Downloading model: {onnx_url}")
        urllib.request.urlretrieve(onnx_url, onnx_path)
        print(f"[Piper] Model saved to {onnx_path}")

    if not os.path.exists(json_path):
        json_url = f"{url_base}/{model_name}.onnx.json"
        print(f"[Piper] Downloading config: {json_url}")
        urllib.request.urlretrieve(json_url, json_path)
        print(f"[Piper] Config saved to {json_path}")

    return onnx_path, json_path


def generate_piper_audio(text: str, voice_id: str, output_mp3_path: str, speed: float = 1.0, vo_id: str = None) -> bool:
    """
    Synthesize text with Piper TTS and save as MP3.
    Returns True on success, False on failure.
    """
    try:
        from piper.voice import PiperVoice
        import re

        onnx_path, json_path = _ensure_model(voice_id)
        voice = PiperVoice.load(onnx_path, config_path=json_path)

        # First synthesize to WAV
        wav_path = output_mp3_path.rsplit(".", 1)[0] + ".wav"
        
        # Estimate total chunks for progress
        total_chunks = len(re.split(r'[.!?\n]+', text.strip()))
        total_chunks = max(1, total_chunks)
        chunk_count = 0

        with wave.open(wav_path, "wb") as wav_file:
            first_chunk = True
            for audio_chunk in voice.synthesize(text):
                if first_chunk:
                    wav_file.setframerate(audio_chunk.sample_rate)
                    wav_file.setsampwidth(audio_chunk.sample_width)
                    wav_file.setnchannels(audio_chunk.sample_channels)
                    first_chunk = False
                
                wav_file.writeframes(audio_chunk.audio_int16_bytes)
                
                # Update progress
                chunk_count += 1
                if vo_id:
                    from voiceover import VOICEOVER_PROGRESS
                    progress = min(90, int((chunk_count / total_chunks) * 90))
                    VOICEOVER_PROGRESS[vo_id] = progress

        # Convert WAV to MP3 using ffmpeg, applying speed if needed
        try:
            if vo_id:
                from voiceover import VOICEOVER_PROGRESS
                VOICEOVER_PROGRESS[vo_id] = 95
                
            ffmpeg_cmd = ["ffmpeg", "-y", "-i", wav_path]
            if speed != 1.0:
                ffmpeg_cmd.extend(["-filter:a", f"atempo={speed}"])
            ffmpeg_cmd.extend(["-q:a", "2", output_mp3_path])
            
            subprocess.run(
                ffmpeg_cmd,
                capture_output=True,
                check=True,
            )
            # Clean up the intermediate WAV
            if os.path.exists(output_mp3_path):
                os.remove(wav_path)
        except (FileNotFoundError, subprocess.CalledProcessError) as e:
            print(f"[Piper] ffmpeg failed: {e}")
            # ffmpeg not available or failed - just rename WAV to output path
            import shutil
            shutil.move(wav_path, output_mp3_path)

        if vo_id:
            from voiceover import VOICEOVER_PROGRESS
            VOICEOVER_PROGRESS[vo_id] = 100
        return True

    except Exception as e:
        print(f"[Piper] Synthesis failed: {e}")
        import traceback
        traceback.print_exc()
        if vo_id:
            from voiceover import VOICEOVER_PROGRESS
            VOICEOVER_PROGRESS[vo_id] = -1
        return False


def is_piper_voice(voice_id: str) -> bool:
    """Check if a voice ID is a Piper voice."""
    return voice_id.startswith("piper-")


def get_piper_voice_list() -> list:
    """Return the list of available Piper voices as dicts."""
    return [
        {"id": vid, "name": info["name"], "lang": info["lang"], "engine": "piper"}
        for vid, info in PIPER_VOICES.items()
    ]
