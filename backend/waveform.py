import os
import json
import array
import subprocess
from typing import Dict, Any

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOADS_DIR = os.path.join(BASE_DIR, "data", "uploads")

async def generate_waveform_peaks(filename: str) -> Dict[str, Any]:
    """
    Extracts waveform peaks from an audio file using ffmpeg.
    Caches the result to a JSON file to avoid recalculating.
    """
    audio_path = os.path.join(UPLOADS_DIR, filename)
    if not os.path.exists(audio_path):
        raise FileNotFoundError(f"Audio file {filename} not found.")

    cache_path = os.path.join(UPLOADS_DIR, f"{filename}.waveform.json")
    
    # Return cached version if exists
    if os.path.exists(cache_path):
        try:
            with open(cache_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            pass

    # Extract duration using ffprobe
    duration_cmd = [
        "ffprobe", "-v", "error", "-show_entries",
        "format=duration", "-of", "default=noprint_wrappers=1:nokey=1",
        audio_path
    ]
    try:
        duration_proc = subprocess.run(duration_cmd, capture_output=True, text=True, check=True)
        duration = float(duration_proc.stdout.strip())
    except Exception:
        duration = 0.0

    # Extract 16-bit mono PCM audio at 8000Hz using ffmpeg
    ffmpeg_cmd = [
        "ffmpeg", "-i", audio_path,
        "-f", "s16le", "-ac", "1", "-ar", "8000", "-"
    ]
    
    try:
        process = subprocess.run(ffmpeg_cmd, capture_output=True, check=True)
        samples = array.array('h', process.stdout)
    except subprocess.CalledProcessError as e:
        raise RuntimeError(f"ffmpeg waveform extraction failed: {e.stderr.decode()}")

    if not samples:
        peaks = []
    else:
        # Calculate peaks (split into chunks)
        # For a standard player, 150-200 peaks usually looks good
        num_peaks = 150
        chunk_size = max(1, len(samples) // num_peaks)
        peaks = []
        
        for i in range(num_peaks):
            start = i * chunk_size
            end = min(len(samples), (i + 1) * chunk_size)
            chunk = samples[start:end]
            if not chunk:
                break
            
            # Normalize peak to 0-1 (32768 is max for 16-bit signed integer)
            peak = max(abs(x) for x in chunk) / 32768.0
            # Ensure it has a small baseline so silent parts aren't completely invisible
            peaks.append(round(max(0.02, peak), 3))

    result = {
        "audio_url": f"/data/uploads/{filename}",
        "duration": round(duration, 3),
        "peaks": peaks
    }

    # Save to cache
    try:
        with open(cache_path, 'w', encoding='utf-8') as f:
            json.dump(result, f)
    except Exception as e:
        print(f"Failed to cache waveform: {e}")

    return result
