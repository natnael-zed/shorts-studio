"""
media.py - File upload handling and FFmpeg-based metadata extraction.
"""

import os
import uuid
import json
import subprocess
import shutil
from database import get_db
from settings import get_setting

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOADS_DIR = os.path.join(BASE_DIR, "data", "uploads")
TEMP_DIR = os.path.join(BASE_DIR, "data", "temp")

os.makedirs(UPLOADS_DIR, exist_ok=True)
os.makedirs(TEMP_DIR, exist_ok=True)


def get_ffmpeg_path() -> str:
    """Get the configured FFmpeg path."""
    return get_setting("ffmpeg_path", "ffmpeg")


def get_ffprobe_path() -> str:
    """Derive ffprobe path from ffmpeg path."""
    ffmpeg = get_ffmpeg_path()
    if ffmpeg == "ffmpeg":
        return "ffprobe"
    directory = os.path.dirname(ffmpeg)
    return os.path.join(directory, "ffprobe")


def check_ffmpeg() -> dict:
    """Check if FFmpeg is installed and accessible."""
    ffmpeg = get_ffmpeg_path()
    try:
        result = subprocess.run(
            [ffmpeg, "-version"],
            capture_output=True, text=True, timeout=10
        )
        version_line = result.stdout.split("\n")[0] if result.stdout else "unknown"
        return {"installed": True, "version": version_line, "path": ffmpeg}
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return {"installed": False, "version": None, "path": ffmpeg}


def get_media_info(file_path: str) -> dict:
    """Use ffprobe to extract duration, width, height from a media file."""
    ffprobe = get_ffprobe_path()
    info = {"duration": 0.0, "width": 0, "height": 0}

    try:
        result = subprocess.run(
            [
                ffprobe, "-v", "quiet",
                "-print_format", "json",
                "-show_format", "-show_streams",
                file_path
            ],
            capture_output=True, text=True, timeout=30
        )
        data = json.loads(result.stdout)

        # Duration from format
        if "format" in data and "duration" in data["format"]:
            info["duration"] = float(data["format"]["duration"])

        # Width/height from the first video stream
        for stream in data.get("streams", []):
            if stream.get("codec_type") == "video":
                info["width"] = int(stream.get("width", 0))
                info["height"] = int(stream.get("height", 0))
                if "duration" in stream and info["duration"] == 0:
                    info["duration"] = float(stream["duration"])
                break

    except Exception as e:
        print(f"ffprobe error: {e}")

    return info


def generate_thumbnail(file_path: str, output_path: str, time_offset: str = "00:00:01") -> bool:
    """Generate a JPEG thumbnail from a video at the given time offset."""
    ffmpeg = get_ffmpeg_path()
    try:
        subprocess.run(
            [
                ffmpeg, "-y",
                "-ss", time_offset,
                "-i", file_path,
                "-vframes", "1",
                "-q:v", "3",
                "-vf", "scale=320:-1",
                output_path
            ],
            capture_output=True, timeout=30
        )
        return os.path.exists(output_path)
    except Exception as e:
        print(f"Thumbnail generation error: {e}")
        return False


async def save_upload(file, project_id: str = None) -> dict:
    """Save an uploaded file and create a media record in the database."""
    media_id = str(uuid.uuid4())[:12]
    ext = os.path.splitext(file.filename)[1] or ".mp4"
    safe_name = f"{media_id}{ext}"
    dest_path = os.path.join(UPLOADS_DIR, safe_name)

    # Save the file to disk
    contents = await file.read()
    with open(dest_path, "wb") as f:
        f.write(contents)

    # Determine media type from extension
    video_exts = {".mp4", ".mov", ".avi", ".mkv", ".webm"}
    audio_exts = {".mp3", ".wav", ".aac", ".m4a", ".ogg"}
    image_exts = {".jpg", ".jpeg", ".png", ".gif", ".webp"}

    if ext.lower() in video_exts:
        media_type = "video"
    elif ext.lower() in audio_exts:
        media_type = "audio"
    elif ext.lower() in image_exts:
        media_type = "image"
    else:
        media_type = "other"

    # Extract metadata with ffprobe
    info = get_media_info(dest_path)

    # Generate thumbnail for video files
    thumb_path = None
    if media_type == "video":
        thumb_name = f"{media_id}_thumb.jpg"
        thumb_full = os.path.join(UPLOADS_DIR, thumb_name)
        if generate_thumbnail(dest_path, thumb_full):
            thumb_path = f"/data/uploads/{thumb_name}"

    # Save to database
    with get_db() as conn:
        conn.execute(
            """INSERT INTO media
            (id, project_id, file_path, original_filename, media_type, duration, width, height, thumbnail_path)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (media_id, project_id, f"/data/uploads/{safe_name}",
             file.filename, media_type,
             info["duration"], info["width"], info["height"], thumb_path),
        )

    return {
        "id": media_id,
        "project_id": project_id,
        "file_path": f"/data/uploads/{safe_name}",
        "original_filename": file.filename,
        "media_type": media_type,
        "duration": info["duration"],
        "width": info["width"],
        "height": info["height"],
        "thumbnail_path": thumb_path,
    }


def get_media(media_id: str) -> dict:
    """Get media metadata by ID."""
    with get_db() as conn:
        row = conn.execute("SELECT * FROM media WHERE id = ?", (media_id,)).fetchone()
        return dict(row) if row else None


def delete_media(media_id: str) -> bool:
    """Delete a media record and its file from disk."""
    media = get_media(media_id)
    if not media:
        return False

    # Delete the physical file
    full_path = os.path.join(BASE_DIR, media["file_path"].lstrip("/"))
    if os.path.exists(full_path):
        os.remove(full_path)

    # Delete thumbnail if it exists
    if media.get("thumbnail_path"):
        thumb_full = os.path.join(BASE_DIR, media["thumbnail_path"].lstrip("/"))
        if os.path.exists(thumb_full):
            os.remove(thumb_full)

    # Delete from database
    with get_db() as conn:
        conn.execute("DELETE FROM media WHERE id = ?", (media_id,))

    return True
