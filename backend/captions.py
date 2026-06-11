"""
captions.py - Caption generation and management.
Supports manual entry now; structured for Whisper integration later.
"""

import os
import uuid
import json
from database import get_db

# Caption style presets
CAPTION_STYLES = {
    "white_stroke": {
        "name": "White + Black Stroke",
        "fontcolor": "white",
        "bordercolor": "black",
        "borderw": 4,
        "fontsize": 52,
        "position": "center",  # center or bottom
    },
    "center_yellow": {
        "name": "Yellow Center",
        "fontcolor": "yellow",
        "bordercolor": "black",
        "borderw": 5,
        "fontsize": 56,
        "position": "center",
    },
    "bottom_white": {
        "name": "Bottom White",
        "fontcolor": "white",
        "bordercolor": "black",
        "borderw": 3,
        "fontsize": 48,
        "position": "bottom",
    },
    "random_color": {
        "name": "Random Color Pop",
        "fontcolor": "random",
        "bordercolor": "black",
        "borderw": 5,
        "fontsize": 60,
        "position": "center",
    },
}


def get_caption_styles() -> dict:
    """Return available caption style presets."""
    return CAPTION_STYLES


def get_youtube_video_id(url: str) -> str:
    """Extract YouTube video ID from a URL."""
    import urllib.parse as urlparse
    parsed = urlparse.urlparse(url)
    if parsed.hostname in ('youtu.be', 'www.youtu.be'):
        return parsed.path[1:]
    if parsed.hostname in ('youtube.com', 'www.youtube.com'):
        if parsed.path == '/watch':
            qs = urlparse.parse_qs(parsed.query)
            if 'v' in qs:
                return qs['v'][0]
        if parsed.path.startswith('/embed/'):
            return parsed.path.split('/')[2]
        if parsed.path.startswith('/v/'):
            return parsed.path.split('/')[2]
    return None


def transcribe_youtube(video_id: str) -> list:
    """Fetch captions directly from YouTube using youtube-transcript-api."""
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
        ytt = YouTubeTranscriptApi()
        transcript = ytt.fetch(video_id)
        captions = []
        for snippet in transcript.snippets:
            captions.append({
                "start": round(snippet.start, 2),
                "end": round(snippet.start + snippet.duration, 2),
                "text": snippet.text.strip(),
            })
        return captions
    except Exception as e:
        print(f"YouTube Transcript API failed for {video_id}: {e}")
        return None


def transcribe_audio(audio_path: str) -> list:
    """
    Transcribe audio to get word-level timestamps.
    Currently returns a placeholder. Will integrate Whisper when available.
    """
    # Check if faster-whisper is available
    try:
        from faster_whisper import WhisperModel
        model = WhisperModel("base", device="cpu", compute_type="int8")
        segments, info = model.transcribe(audio_path, word_timestamps=True)

        captions = []
        for segment in segments:
            captions.append({
                "start": round(segment.start, 2),
                "end": round(segment.end, 2),
                "text": segment.text.strip(),
            })
        return captions

    except ImportError:
        # Whisper not installed - return placeholder
        return [
            {
                "start": 0.0,
                "end": 3.0,
                "text": "[Whisper not installed - enter captions manually]",
            }
        ]
    except Exception as e:
        return [
            {
                "start": 0.0,
                "end": 3.0,
                "text": f"[Transcription error: {e}]",
            }
        ]


def generate_captions(project_id: str = None, media_id: str = None, style: str = "white_stroke") -> dict:
    """Generate captions for a project or media file."""
    caption_id = str(uuid.uuid4())[:12]
    caption_data = []

    if media_id:
        # Try to transcribe the media
        from media import get_media
        media = get_media(media_id)
        if media:
            BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            file_path = os.path.join(BASE_DIR, media["file_path"].lstrip("/"))
            caption_data = transcribe_audio(file_path)

    style_data = CAPTION_STYLES.get(style, CAPTION_STYLES["white_stroke"])

    with get_db() as conn:
        conn.execute(
            """INSERT INTO captions (id, project_id, caption_json, style_json)
            VALUES (?, ?, ?, ?)""",
            (caption_id, project_id, json.dumps(caption_data), json.dumps(style_data)),
        )

    return {
        "id": caption_id,
        "project_id": project_id,
        "caption_json": json.dumps(caption_data),
        "style_json": json.dumps(style_data),
    }


def update_caption(caption_id: str, caption_json: str = None, style_json: str = None) -> dict:
    """Update caption text or style."""
    with get_db() as conn:
        if caption_json is not None:
            conn.execute(
                "UPDATE captions SET caption_json = ? WHERE id = ?",
                (caption_json, caption_id),
            )
        if style_json is not None:
            conn.execute(
                "UPDATE captions SET style_json = ? WHERE id = ?",
                (style_json, caption_id),
            )
        row = conn.execute("SELECT * FROM captions WHERE id = ?", (caption_id,)).fetchone()
        return dict(row) if row else None
