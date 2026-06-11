"""
downloader.py - Video downloading using yt-dlp.
Downloads videos from YouTube, TikTok, Instagram, and other platforms.
"""

import os
import uuid
import json
import subprocess
import threading
from database import get_db
from media import get_media_info, generate_thumbnail, UPLOADS_DIR

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOWNLOADS_DIR = os.path.join(BASE_DIR, "data", "downloads")
os.makedirs(DOWNLOADS_DIR, exist_ok=True)


def detect_platform(url: str) -> str:
    """Detect which platform a URL belongs to."""
    url_lower = url.lower()
    if "youtube.com" in url_lower or "youtu.be" in url_lower:
        return "youtube"
    elif "tiktok.com" in url_lower:
        return "tiktok"
    elif "instagram.com" in url_lower:
        return "instagram"
    elif "twitter.com" in url_lower or "x.com" in url_lower:
        return "twitter"
    elif "facebook.com" in url_lower or "fb.watch" in url_lower:
        return "facebook"
    else:
        return "other"


def get_video_info(url: str) -> dict:
    """
    Use yt-dlp to extract video metadata without downloading.
    Returns title, duration, thumbnail, resolution info.
    """
    try:
        result = subprocess.run(
            [
                "yt-dlp",
                "--dump-json",
                "--no-download",
                "--no-warnings",
                url,
            ],
            capture_output=True,
            text=True,
            timeout=60,
        )
        if result.returncode != 0:
            return {"error": result.stderr.strip() or "Failed to fetch video info"}

        data = json.loads(result.stdout)
        return {
            "title": data.get("title", "Untitled"),
            "duration": data.get("duration", 0),
            "thumbnail": data.get("thumbnail"),
            "width": data.get("width", 0),
            "height": data.get("height", 0),
            "uploader": data.get("uploader", "Unknown"),
            "description": (data.get("description") or "")[:200],
            "platform": detect_platform(url),
        }
    except subprocess.TimeoutExpired:
        return {"error": "Timed out fetching video info"}
    except json.JSONDecodeError:
        return {"error": "Failed to parse video info"}
    except FileNotFoundError:
        return {"error": "yt-dlp is not installed. Run: pip install yt-dlp"}
    except Exception as e:
        return {"error": str(e)}


def download_video(download_id: str, url: str) -> dict:
    """
    Download a video using yt-dlp. Saves to data/downloads/ then
    registers it in the media table so it can be used in projects.
    Updates the downloads table with progress status.
    """
    # Update status to downloading
    with get_db() as conn:
        conn.execute(
            "UPDATE downloads SET status = 'downloading' WHERE id = ?",
            (download_id,),
        )

    output_template = os.path.join(DOWNLOADS_DIR, f"{download_id}.%(ext)s")

    try:
        # Run yt-dlp to download best quality mp4
        result = subprocess.run(
            [
                "yt-dlp",
                "-f", "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
                "--merge-output-format", "mp4",
                "--no-warnings",
                "--no-playlist",
                "--output", output_template,
                url,
            ],
            capture_output=True,
            text=True,
            timeout=600,  # 10 minute timeout
        )

        if result.returncode != 0:
            error_msg = result.stderr.strip() or "Download failed"
            with get_db() as conn:
                conn.execute(
                    "UPDATE downloads SET status = 'failed', error_message = ? WHERE id = ?",
                    (error_msg, download_id),
                )
            return {"error": error_msg}

        # Find the downloaded file (yt-dlp may use different extensions)
        downloaded_file = None
        for f in os.listdir(DOWNLOADS_DIR):
            if f.startswith(download_id) and not f.endswith(".part"):
                downloaded_file = os.path.join(DOWNLOADS_DIR, f)
                break

        if not downloaded_file or not os.path.exists(downloaded_file):
            with get_db() as conn:
                conn.execute(
                    "UPDATE downloads SET status = 'failed', error_message = 'File not found after download' WHERE id = ?",
                    (download_id,),
                )
            return {"error": "Downloaded file not found"}

        # Get file size
        file_size = os.path.getsize(downloaded_file)

        # Extract media info using ffprobe
        info = get_media_info(downloaded_file)

        # Generate thumbnail
        thumb_name = f"{download_id}_thumb.jpg"
        thumb_path = os.path.join(DOWNLOADS_DIR, thumb_name)
        thumb_url = None
        if generate_thumbnail(downloaded_file, thumb_path):
            thumb_url = f"/data/downloads/{thumb_name}"

        # Get video info for title
        video_info = get_video_info(url)
        title = video_info.get("title", "Downloaded Video") if "error" not in video_info else "Downloaded Video"

        # Register as media in the database
        media_id = str(uuid.uuid4())[:12]
        ext = os.path.splitext(downloaded_file)[1]
        rel_path = f"/data/downloads/{download_id}{ext}"

        with get_db() as conn:
            conn.execute(
                """INSERT INTO media
                (id, project_id, file_path, original_filename, media_type, duration, width, height, thumbnail_path)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    media_id, None, rel_path,
                    f"{title}{ext}", "video",
                    info["duration"], info["width"], info["height"], thumb_url,
                ),
            )

            # Update the download record
            conn.execute(
                """UPDATE downloads SET
                    status = 'completed',
                    title = ?,
                    file_path = ?,
                    thumbnail_path = ?,
                    media_id = ?,
                    duration = ?,
                    width = ?,
                    height = ?,
                    file_size = ?
                WHERE id = ?""",
                (
                    title, rel_path, thumb_url, media_id,
                    info["duration"], info["width"], info["height"],
                    file_size, download_id,
                ),
            )

        return {
            "id": download_id,
            "media_id": media_id,
            "title": title,
            "file_path": rel_path,
            "thumbnail_path": thumb_url,
            "duration": info["duration"],
            "width": info["width"],
            "height": info["height"],
            "file_size": file_size,
            "status": "completed",
        }

    except subprocess.TimeoutExpired:
        with get_db() as conn:
            conn.execute(
                "UPDATE downloads SET status = 'failed', error_message = 'Download timed out (10 min)' WHERE id = ?",
                (download_id,),
            )
        return {"error": "Download timed out"}
    except FileNotFoundError:
        with get_db() as conn:
            conn.execute(
                "UPDATE downloads SET status = 'failed', error_message = 'yt-dlp not installed' WHERE id = ?",
                (download_id,),
            )
        return {"error": "yt-dlp is not installed. Run: pip install yt-dlp"}
    except Exception as e:
        with get_db() as conn:
            conn.execute(
                "UPDATE downloads SET status = 'failed', error_message = ? WHERE id = ?",
                (str(e), download_id),
            )
        return {"error": str(e)}


def start_download_async(download_id: str, url: str):
    """Launch the download in a background thread."""
    thread = threading.Thread(target=download_video, args=(download_id, url), daemon=True)
    thread.start()


def get_download(download_id: str) -> dict:
    """Get download status/info by ID."""
    with get_db() as conn:
        row = conn.execute("SELECT * FROM downloads WHERE id = ?", (download_id,)).fetchone()
        return dict(row) if row else None


def list_downloads() -> list:
    """List all downloads, most recent first."""
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM downloads ORDER BY created_at DESC").fetchall()
        return [dict(r) for r in rows]


def delete_download(download_id: str) -> bool:
    """Delete a download record and its file from disk."""
    download = get_download(download_id)
    if not download:
        return False

    # Delete the file
    if download.get("file_path"):
        full_path = os.path.join(BASE_DIR, download["file_path"].lstrip("/"))
        if os.path.exists(full_path):
            os.remove(full_path)

    # Delete thumbnail
    if download.get("thumbnail_path"):
        thumb_full = os.path.join(BASE_DIR, download["thumbnail_path"].lstrip("/"))
        if os.path.exists(thumb_full):
            os.remove(thumb_full)

    with get_db() as conn:
        conn.execute("DELETE FROM downloads WHERE id = ?", (download_id,))

    return True
