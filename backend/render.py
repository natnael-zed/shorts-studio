"""
render.py - FFmpeg-based video rendering engine for Shorts Studio Local.
Handles: trimming, cropping to 9:16, text overlays, concatenation, audio mixing, export.
"""

import os
import uuid
import json
import subprocess
from database import get_db
from settings import get_setting

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORTS_DIR = os.path.join(BASE_DIR, "data", "exports")
TEMP_DIR = os.path.join(BASE_DIR, "data", "temp")

os.makedirs(EXPORTS_DIR, exist_ok=True)
os.makedirs(TEMP_DIR, exist_ok=True)


def get_ffmpeg() -> str:
    return get_setting("ffmpeg_path", "ffmpeg")


def trim_clip(input_path: str, output_path: str, start: float, end: float) -> bool:
    """Trim a video clip from start to end seconds."""
    ffmpeg = get_ffmpeg()
    duration = end - start
    try:
        subprocess.run(
            [
                ffmpeg, "-y",
                "-ss", str(start),
                "-i", input_path,
                "-t", str(duration),
                "-c", "copy",
                output_path
            ],
            capture_output=True, timeout=120
        )
        return os.path.exists(output_path)
    except Exception as e:
        print(f"Trim error: {e}")
        return False


def crop_to_vertical(input_path: str, output_path: str, width: int = 1080, height: int = 1920) -> bool:
    """Crop/resize a video to 9:16 vertical format (center crop)."""
    ffmpeg = get_ffmpeg()
    try:
        # Scale to fill the target dimensions, then center-crop
        vf = f"scale={width}:{height}:force_original_aspect_ratio=increase,crop={width}:{height}"
        subprocess.run(
            [
                ffmpeg, "-y",
                "-i", input_path,
                "-vf", vf,
                "-c:v", "libx264", "-preset", "fast",
                "-c:a", "aac", "-b:a", "128k",
                "-r", get_setting("default_fps", "30"),
                output_path
            ],
            capture_output=True, timeout=300
        )
        return os.path.exists(output_path)
    except Exception as e:
        print(f"Crop error: {e}")
        return False


def add_text_overlay(input_path: str, output_path: str, texts: list) -> bool:
    """
    Add text overlays to a video using FFmpeg drawtext filter.
    Each text dict: { text, x, y, font_size, color, stroke }
    """
    ffmpeg = get_ffmpeg()
    if not texts:
        # No text to add, just copy
        import shutil
        shutil.copy2(input_path, output_path)
        return True

    drawtext_parts = []
    for t in texts:
        text = t.get("text", "").replace("'", "\\'").replace(":", "\\:")
        x = t.get("x", "(w-text_w)/2")
        y = t.get("y", "(h-text_h)/2")
        size = t.get("font_size", 72)
        color = t.get("color", "white")
        stroke_color = t.get("stroke", "black")

        fontfile_param = ""
        if os.name == "nt" and os.path.exists("C:\\Windows\\Fonts\\arial.ttf"):
            fontfile_param = ":fontfile='C\\:/Windows/Fonts/arial.ttf'"

        dt = (
            f"drawtext=text='{text}'{fontfile_param}"
            f":fontsize={size}:fontcolor={color}"
            f":borderw=4:bordercolor={stroke_color}"
            f":x={x}:y={y}"
        )
        drawtext_parts.append(dt)

    vf = ",".join(drawtext_parts)

    try:
        subprocess.run(
            [
                ffmpeg, "-y",
                "-i", input_path,
                "-vf", vf,
                "-c:v", "libx264", "-preset", "fast",
                "-c:a", "copy",
                output_path
            ],
            capture_output=True, timeout=300
        )
        return os.path.exists(output_path)
    except Exception as e:
        print(f"Text overlay error: {e}")
        return False


def concatenate_clips(clip_paths: list, output_path: str) -> bool:
    """Concatenate multiple video clips into one using FFmpeg concat demuxer."""
    ffmpeg = get_ffmpeg()
    list_file = os.path.join(TEMP_DIR, f"concat_{uuid.uuid4().hex[:8]}.txt")

    try:
        with open(list_file, "w") as f:
            for path in clip_paths:
                # Escape backslashes for FFmpeg on Windows
                escaped = path.replace("\\", "/")
                f.write(f"file '{escaped}'\n")

        subprocess.run(
            [
                ffmpeg, "-y",
                "-f", "concat", "-safe", "0",
                "-i", list_file,
                "-c", "copy",
                output_path
            ],
            capture_output=True, timeout=600
        )
        return os.path.exists(output_path)
    except Exception as e:
        print(f"Concat error: {e}")
        return False
    finally:
        if os.path.exists(list_file):
            os.remove(list_file)


def mix_audio(video_path: str, audio_path: str, output_path: str,
              mute_original: bool = False, original_volume: float = 0.1, bg_volume: float = 1.0) -> bool:
    """Mix a voiceover audio track onto a video. Optionally mute/lower original audio."""
    ffmpeg = get_ffmpeg()

    try:
        if mute_original:
            # Replace original audio entirely
            subprocess.run(
                [
                    ffmpeg, "-y",
                    "-i", video_path,
                    "-i", audio_path,
                    "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "128k",
                    "-shortest",
                    output_path
                ],
                capture_output=True, timeout=300
            )
        else:
            # Duck original audio and mix voiceover on top
            af = f"[0:a]volume={original_volume}[a0];[1:a]volume={bg_volume}[a1];[a0][a1]amix=inputs=2:duration=longest"
            subprocess.run(
                [
                    ffmpeg, "-y",
                    "-i", video_path,
                    "-i", audio_path,
                    "-filter_complex", af,
                    "-map", "0:v", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "128k",
                    output_path
                ],
                capture_output=True, timeout=300
            )
        return os.path.exists(output_path)
    except Exception as e:
        print(f"Audio mix error: {e}")
        return False


def render_ranking_video(project_id: str) -> dict:
    """
    Render a complete ranking video from a project's JSON data.
    Steps: load clips -> trim -> crop 9:16 -> add rank labels -> concatenate -> export.
    """
    with get_db() as conn:
        project = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not project:
            return {"error": "Project not found"}

        project_data = json.loads(project["project_json"])

    clips = project_data.get("clips", [])
    if not clips:
        return {"error": "No clips in project"}

    processed_clips = []
    fps = project_data.get("canvas", {}).get("fps", 30)

    for i, clip in enumerate(clips):
        media_id = clip.get("media_id", "")

        # Look up the media file
        with get_db() as conn:
            media_row = conn.execute("SELECT * FROM media WHERE id = ?", (media_id,)).fetchone()

        if not media_row:
            continue

        input_path = os.path.join(BASE_DIR, media_row["file_path"].lstrip("/"))
        if not os.path.exists(input_path):
            continue

        # Step 1: Trim
        trimmed_path = os.path.join(TEMP_DIR, f"trim_{project_id}_{i}.mp4")
        start = clip.get("start", 0)
        end = clip.get("end", 7)
        trim_clip(input_path, trimmed_path, start, end)

        # Step 2: Crop to 9:16
        cropped_path = os.path.join(TEMP_DIR, f"crop_{project_id}_{i}.mp4")
        crop_to_vertical(trimmed_path, cropped_path)

        # Step 3: Add rank label and clip label
        labeled_path = os.path.join(TEMP_DIR, f"label_{project_id}_{i}.mp4")
        texts = []
        rank = clip.get("rank", i + 1)
        texts.append({
            "text": f"#{rank}",
            "x": "50", "y": "50",
            "font_size": 96, "color": "yellow", "stroke": "black"
        })
        label = clip.get("label", "")
        if label:
            texts.append({
                "text": label,
                "x": "(w-text_w)/2", "y": "h-150",
                "font_size": 48, "color": "white", "stroke": "black"
            })
        add_text_overlay(cropped_path, labeled_path, texts)
        processed_clips.append(labeled_path)

    if not processed_clips:
        return {"error": "No clips were processed"}

    # Step 5: Concatenate all clips
    concat_path = os.path.join(TEMP_DIR, f"concat_{project_id}.mp4")
    if not concatenate_clips(processed_clips, concat_path):
        return {"error": "Failed to concatenate clips"}

    final_video_path = concat_path

    # Step 5.5: Global Text Overlay
    texts = project_data.get("texts", [])
    if texts:
        text_path = os.path.join(TEMP_DIR, f"global_text_{project_id}.mp4")
        if add_text_overlay(final_video_path, text_path, texts):
            final_video_path = text_path

    # Step 5.6: Background Audio Mix
    audio_tracks = project_data.get("audio", [])
    if audio_tracks and len(audio_tracks) > 0:
        track = audio_tracks[0] # Only mix the first track for now
        media_id = track.get("media_id")
        volume = track.get("volume", 0.1)
        with get_db() as conn:
            audio_media = conn.execute("SELECT * FROM media WHERE id = ?", (media_id,)).fetchone()
        if audio_media:
            audio_path = os.path.join(BASE_DIR, audio_media["file_path"].lstrip("/"))
            if os.path.exists(audio_path):
                mixed_path = os.path.join(TEMP_DIR, f"bg_audio_{project_id}.mp4")
                if mix_audio(final_video_path, audio_path, mixed_path, mute_original=False, original_volume=1.0, bg_volume=volume):
                    final_video_path = mixed_path

    # Step 6: Export
    export_id = str(uuid.uuid4())[:12]
    export_filename = f"{project['name'].replace(' ', '_')}_{export_id}.mp4"
    export_path = os.path.join(EXPORTS_DIR, export_filename)

    import shutil
    shutil.move(final_video_path, export_path)

    file_size = os.path.getsize(export_path) if os.path.exists(export_path) else 0

    # Save export record
    with get_db() as conn:
        conn.execute(
            """INSERT INTO exports (id, project_id, file_path, filename, resolution, file_size)
            VALUES (?, ?, ?, ?, ?, ?)""",
            (export_id, project_id, f"/data/exports/{export_filename}",
             export_filename, "1080x1920", file_size),
        )
        conn.execute(
            "UPDATE projects SET status = 'exported', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (project_id,),
        )

    # Clean up temp files
    for p in processed_clips:
        if os.path.exists(p):
            os.remove(p)

    return {
        "export_id": export_id,
        "file_path": f"/data/exports/{export_filename}",
        "filename": export_filename,
    }


def render_commentary_video(project_id: str) -> dict:
    """
    Render a commentary video.
    Steps: load source -> trim -> crop 9:16 -> add voiceover -> add captions -> export.
    """
    with get_db() as conn:
        project = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not project:
            return {"error": "Project not found"}
        project_data = json.loads(project["project_json"])

    # Find the source media
    source_media_id = project_data.get("source_media_id")
    if not source_media_id:
        return {"error": "No source media in project"}

    with get_db() as conn:
        media_row = conn.execute("SELECT * FROM media WHERE id = ?", (source_media_id,)).fetchone()
    if not media_row:
        return {"error": "Source media not found"}

    input_path = os.path.join(BASE_DIR, media_row["file_path"].lstrip("/"))

    # Step 1: Trim
    trimmed_path = os.path.join(TEMP_DIR, f"comm_trim_{project_id}.mp4")
    start = project_data.get("trim_start", 0)
    end = project_data.get("trim_end", 0)
    if end > start:
        trim_clip(input_path, trimmed_path, start, end)
    else:
        import shutil
        shutil.copy2(input_path, trimmed_path)

    # Step 2: Crop to 9:16
    cropped_path = os.path.join(TEMP_DIR, f"comm_crop_{project_id}.mp4")
    crop_to_vertical(trimmed_path, cropped_path)

    # Step 3: Mix voiceover if available
    mixed_path = cropped_path
    with get_db() as conn:
        vo_row = conn.execute(
            "SELECT * FROM voiceovers WHERE project_id = ? ORDER BY created_at DESC LIMIT 1",
            (project_id,)
        ).fetchone()

    if vo_row and vo_row["audio_path"]:
        vo_audio = os.path.join(BASE_DIR, vo_row["audio_path"].lstrip("/"))
        if os.path.exists(vo_audio):
            mixed_path = os.path.join(TEMP_DIR, f"comm_mix_{project_id}.mp4")
            mute = project_data.get("mute_original", True)
            mix_audio(cropped_path, vo_audio, mixed_path, mute_original=mute)

    # Step 4: Add text overlays / shapes
    final_path = mixed_path
    texts = project_data.get("texts", [])
    if texts:
        text_path = os.path.join(TEMP_DIR, f"comm_text_{project_id}.mp4")
        if add_text_overlay(mixed_path, text_path, texts):
            final_path = text_path
        else:
            return {"error": "Failed to add text overlays"}

    # Step 5: Export
    export_id = str(uuid.uuid4())[:12]
    export_filename = f"{project['name'].replace(' ', '_')}_{export_id}.mp4"
    export_path = os.path.join(EXPORTS_DIR, export_filename)

    import shutil
    shutil.move(final_path, export_path)

    file_size = os.path.getsize(export_path) if os.path.exists(export_path) else 0

    with get_db() as conn:
        conn.execute(
            """INSERT INTO exports (id, project_id, file_path, filename, resolution, file_size)
            VALUES (?, ?, ?, ?, ?, ?)""",
            (export_id, project_id, f"/data/exports/{export_filename}",
             export_filename, "1080x1920", file_size),
        )
        conn.execute(
            "UPDATE projects SET status = 'exported', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (project_id,),
        )

    return {
        "export_id": export_id,
        "file_path": f"/data/exports/{export_filename}",
        "filename": export_filename,
    }
