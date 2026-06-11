"""
main.py - FastAPI application entry point for Shorts Studio Local.
Serves the frontend static files and exposes all API endpoints.
"""

import os
import sys
import uuid
import json
from datetime import datetime

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

# Add backend directory to path so sibling modules can be imported
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database import init_db, get_db
from models import (
    ProjectCreate, ProjectUpdate,
    RankingCreateRequest, RankingUpdateRequest,
    CommentaryCreateRequest, CommentaryUpdateRequest,
    VoiceoverRequest, VoiceoverPreviewRequest,
    CaptionGenerateRequest, CaptionUpdateRequest,
    LinkPreviewRequest,
    SettingsUpdate,
    DownloadRequest, DownloadInfoRequest,
    AIScriptRequest, AICommentaryRequest, AIHookRequest,
)
from media import save_upload, get_media, delete_media, check_ffmpeg
from render import render_ranking_video, render_commentary_video
from voiceover import generate_voiceover, get_voiceover, get_available_voices
from captions import generate_captions, update_caption, get_caption_styles
from settings import get_all_settings, update_settings
from downloader import (
    detect_platform, get_video_info, download_video,
    start_download_async, get_download, list_downloads, delete_download,
)
from ai_generate import check_ollama, list_models, generate_script, generate_commentary as ai_commentary, generate_hook

# ─── Initialize ───────────────────────────────────────────────────────────────

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")
DATA_DIR = os.path.join(BASE_DIR, "data")

# Ensure all data subdirectories exist
for subdir in ["projects", "uploads", "exports", "temp", "downloads", "models/whisper", "models/tts"]:
    os.makedirs(os.path.join(DATA_DIR, subdir), exist_ok=True)

app = FastAPI(title="Shorts Studio Local", version="1.0.0")

# Initialize database on startup
@app.on_event("startup")
def startup():
    init_db()

# Mount static file directories
app.mount("/data", StaticFiles(directory=DATA_DIR), name="data")
app.mount("/css", StaticFiles(directory=os.path.join(FRONTEND_DIR, "css")), name="css")
app.mount("/js", StaticFiles(directory=os.path.join(FRONTEND_DIR, "js")), name="js")

# Mount downloads dir for serving downloaded files
DOWNLOADS_DIR = os.path.join(DATA_DIR, "downloads")
os.makedirs(DOWNLOADS_DIR, exist_ok=True)


# ─── Root & Health ────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))

@app.get("/api/health")
async def health():
    ffmpeg_status = check_ffmpeg()
    return {
        "status": "ok",
        "version": "1.0.0",
        "ffmpeg": ffmpeg_status,
    }


# ─── Projects CRUD ───────────────────────────────────────────────────────────

@app.get("/api/projects")
async def list_projects():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM projects ORDER BY updated_at DESC").fetchall()
        return [dict(r) for r in rows]

@app.post("/api/projects")
async def create_project(data: ProjectCreate):
    project_id = str(uuid.uuid4())[:12]
    with get_db() as conn:
        conn.execute(
            """INSERT INTO projects (id, name, type, project_json)
            VALUES (?, ?, ?, ?)""",
            (project_id, data.name, data.type, data.project_json),
        )
    return {"id": project_id, "name": data.name, "type": data.type, "status": "draft"}

@app.get("/api/projects/{project_id}")
async def get_project(project_id: str):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Project not found")
        result = dict(row)
        # Also attach media items
        media_rows = conn.execute(
            "SELECT * FROM media WHERE project_id = ?", (project_id,)
        ).fetchall()
        result["media"] = [dict(m) for m in media_rows]
        return result

@app.put("/api/projects/{project_id}")
async def update_project(project_id: str, data: ProjectUpdate):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Project not found")

        updates = []
        params = []
        if data.name is not None:
            updates.append("name = ?")
            params.append(data.name)
        if data.status is not None:
            updates.append("status = ?")
            params.append(data.status)
        if data.thumbnail_path is not None:
            updates.append("thumbnail_path = ?")
            params.append(data.thumbnail_path)
        if data.project_json is not None:
            updates.append("project_json = ?")
            params.append(data.project_json)

        if updates:
            updates.append("updated_at = CURRENT_TIMESTAMP")
            params.append(project_id)
            sql = f"UPDATE projects SET {', '.join(updates)} WHERE id = ?"
            conn.execute(sql, params)

    return {"status": "updated"}

@app.delete("/api/projects/{project_id}")
async def delete_project(project_id: str):
    with get_db() as conn:
        conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    return {"status": "deleted"}

@app.post("/api/projects/{project_id}/duplicate")
async def duplicate_project(project_id: str):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Project not found")

        new_id = str(uuid.uuid4())[:12]
        conn.execute(
            """INSERT INTO projects (id, name, type, status, project_json)
            VALUES (?, ?, ?, 'draft', ?)""",
            (new_id, f"{row['name']} (Copy)", row["type"], row["project_json"]),
        )
    return {"id": new_id}


# ─── Media ────────────────────────────────────────────────────────────────────

@app.post("/api/media/upload")
async def upload_media(file: UploadFile = File(...), project_id: str = Form(None)):
    result = await save_upload(file, project_id)
    return result

@app.get("/api/media/{media_id}")
async def get_media_endpoint(media_id: str):
    media = get_media(media_id)
    if not media:
        raise HTTPException(404, "Media not found")
    return media

@app.delete("/api/media/{media_id}")
async def delete_media_endpoint(media_id: str):
    success = delete_media(media_id)
    if not success:
        raise HTTPException(404, "Media not found")
    return {"status": "deleted"}

@app.post("/api/media/analyze")
async def analyze_media(file: UploadFile = File(...)):
    """Upload and analyze media without saving to a project."""
    result = await save_upload(file)
    return result

@app.post("/api/media/thumbnail")
async def create_thumbnail(media_id: str = Form(...)):
    media = get_media(media_id)
    if not media:
        raise HTTPException(404, "Media not found")
    return {"thumbnail_path": media.get("thumbnail_path")}

@app.get("/api/audio/{filename}/waveform")
async def get_audio_waveform(filename: str):
    from waveform import generate_waveform_peaks
    try:
        return await generate_waveform_peaks(filename)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Link Preview ─────────────────────────────────────────────────────────────

@app.post("/api/link/preview")
async def link_preview(data: LinkPreviewRequest):
    """Returns metadata about a link using yt-dlp."""
    info = get_video_info(data.url)
    if "error" in info:
        return {
            "url": data.url,
            "title": None,
            "description": None,
            "thumbnail": None,
            "platform": detect_platform(data.url),
            "error": info["error"],
        }
    return {
        "url": data.url,
        "title": info.get("title"),
        "description": info.get("description"),
        "thumbnail": info.get("thumbnail"),
        "platform": info.get("platform"),
        "duration": info.get("duration"),
        "uploader": info.get("uploader"),
    }


# ─── Download ─────────────────────────────────────────────────────────────────

@app.post("/api/download/info")
async def download_info(data: DownloadInfoRequest):
    """Get video info from URL without downloading."""
    info = get_video_info(data.url)
    if "error" in info:
        raise HTTPException(400, info["error"])
    return info

@app.post("/api/download/start")
async def start_download(data: DownloadRequest):
    """Start downloading a video from a URL. Returns a download ID for polling."""
    download_id = str(uuid.uuid4())[:12]
    platform = detect_platform(data.url)

    # Create the download record
    with get_db() as conn:
        conn.execute(
            "INSERT INTO downloads (id, url, platform, status) VALUES (?, ?, ?, 'pending')",
            (download_id, data.url, platform),
        )

    # Start async download
    start_download_async(download_id, data.url)

    return {"download_id": download_id, "status": "pending", "platform": platform}

@app.get("/api/download/{download_id}/status")
async def download_status(download_id: str):
    """Poll download status."""
    dl = get_download(download_id)
    if not dl:
        raise HTTPException(404, "Download not found")
    return dl

@app.get("/api/downloads")
async def list_all_downloads():
    """List all downloads."""
    return list_downloads()

@app.delete("/api/download/{download_id}")
async def delete_download_endpoint(download_id: str):
    """Delete a download and its files."""
    success = delete_download(download_id)
    if not success:
        raise HTTPException(404, "Download not found")
    return {"status": "deleted"}


# ─── AI Generation ────────────────────────────────────────────────────────────

@app.get("/api/ai/status")
async def ai_status():
    """Check if Ollama is available and list models."""
    return check_ollama()

@app.get("/api/ai/models")
async def ai_models():
    """List available Ollama models."""
    return {"models": list_models()}

@app.post("/api/ai/script")
async def ai_script(data: AIScriptRequest):
    """Generate a video script using Ollama."""
    result = generate_script(data.prompt, data.style, data.model)
    if "error" in result:
        raise HTTPException(400, result["error"])
    return result

@app.post("/api/ai/commentary")
async def ai_commentary_endpoint(data: AICommentaryRequest):
    """Generate commentary text for a video using Ollama."""
    result = ai_commentary(data.video_title, data.video_description, data.model)
    if "error" in result:
        raise HTTPException(400, result["error"])
    return result

@app.post("/api/ai/hooks")
async def ai_hooks(data: AIHookRequest):
    """Generate viral hook options."""
    result = generate_hook(data.topic, data.count, data.model)
    if "error" in result:
        raise HTTPException(400, result["error"])
    return result


# ─── Ranking ──────────────────────────────────────────────────────────────────

@app.post("/api/ranking/create")
async def create_ranking(data: RankingCreateRequest):
    project_id = str(uuid.uuid4())[:12]
    project_json = json.dumps({
        "title": data.title,
        "description": data.description,
        "template": data.template,
        "canvas": {"width": 1080, "height": 1920, "fps": 30},
        "clips": [],
        "texts": [
            {
                "text": data.title.upper(),
                "x": "(w-text_w)/2",
                "y": "150",
                "font_size": 72,
                "color": "white",
                "stroke": "black",
            }
        ],
        "captions": [],
        "shapes": [],
        "audio": [],
    })
    with get_db() as conn:
        conn.execute(
            """INSERT INTO projects (id, name, type, project_json)
            VALUES (?, ?, 'video_ranking', ?)""",
            (project_id, data.title, project_json),
        )
    return {"id": project_id, "name": data.title, "type": "video_ranking"}

@app.put("/api/ranking/{project_id}")
async def update_ranking(project_id: str, data: RankingUpdateRequest):
    with get_db() as conn:
        conn.execute(
            "UPDATE projects SET project_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (data.project_json, project_id),
        )
    return {"status": "updated"}

@app.post("/api/ranking/{project_id}/render")
async def render_ranking(project_id: str):
    result = render_ranking_video(project_id)
    if "error" in result:
        raise HTTPException(400, result["error"])
    return result


# ─── Commentary ───────────────────────────────────────────────────────────────

@app.post("/api/commentary/create")
async def create_commentary(data: CommentaryCreateRequest):
    project_id = str(uuid.uuid4())[:12]
    project_json = json.dumps({
        "title": data.title,
        "script": data.script,
        "reference_link": data.reference_link,
        "source_media_id": None,
        "trim_start": 0,
        "trim_end": 0,
        "mute_original": True,
        "canvas": {"width": 1080, "height": 1920, "fps": 30},
        "texts": [],
        "shapes": [],
        "audio": [],
    })
    with get_db() as conn:
        conn.execute(
            """INSERT INTO projects (id, name, type, project_json)
            VALUES (?, ?, 'video_commentary', ?)""",
            (project_id, data.title, project_json),
        )
    return {"id": project_id, "name": data.title, "type": "video_commentary"}

@app.put("/api/commentary/{project_id}")
async def update_commentary(project_id: str, data: CommentaryUpdateRequest):
    with get_db() as conn:
        conn.execute(
            "UPDATE projects SET project_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (data.project_json, project_id),
        )
    return {"status": "updated"}

@app.post("/api/commentary/{project_id}/render")
async def render_commentary(project_id: str):
    result = render_commentary_video(project_id)
    if "error" in result:
        raise HTTPException(400, result["error"])
    return result


# ─── Captions ─────────────────────────────────────────────────────────────────

@app.post("/api/captions/transcribe")
async def transcribe_captions(file: UploadFile = File(...)):
    """Upload audio/video and transcribe to get caption data."""
    media = await save_upload(file)
    from captions import transcribe_audio as _transcribe
    file_path = os.path.join(BASE_DIR, media["file_path"].lstrip("/"))
    caption_data = _transcribe(file_path)
    return {"captions": caption_data, "media_id": media["id"]}

class TranscribeMediaRequest(BaseModel):
    media_id: str

@app.post("/api/captions/transcribe_media")
async def transcribe_media_endpoint(data: TranscribeMediaRequest):
    """Transcribe an existing media file by its ID."""
    from media import get_media
    from database import get_db
    
    media = get_media(data.media_id)
    if not media:
        raise HTTPException(404, "Media not found")
        
    caption_data = None
    
    # Try youtube-transcript-api if media comes from a youtube download
    with get_db() as conn:
        download_row = conn.execute("SELECT url FROM downloads WHERE media_id = ?", (data.media_id,)).fetchone()
        
    if download_row and download_row["url"]:
        url = download_row["url"]
        from captions import get_youtube_video_id, transcribe_youtube
        video_id = get_youtube_video_id(url)
        if video_id:
            caption_data = transcribe_youtube(video_id)
            
    # Fallback to local transcription (Whisper)
    if not caption_data:
        from captions import transcribe_audio as _transcribe
        file_path = os.path.join(BASE_DIR, media["file_path"].lstrip("/"))
        caption_data = _transcribe(file_path)
        
    return {"captions": caption_data, "media_id": media["id"]}

from fastapi import Request

@app.post("/api/captions/generate")
async def generate_captions_v2(request: Request):
    content_type = request.headers.get("content-type", "")
    caption_data = None

    if "multipart/form-data" in content_type:
        form = await request.form()
        file = form.get("file")
        if file:
            from media import save_upload
            saved_media = await save_upload(file)
            file_path = os.path.join(BASE_DIR, saved_media["file_path"].lstrip("/"))
            from captions import transcribe_audio
            caption_data = transcribe_audio(file_path)
    else:
        data = await request.json()
        video_url = data.get("video_url")
        if video_url:
            from captions import get_youtube_video_id, transcribe_youtube
            video_id = get_youtube_video_id(video_url)
            if video_id:
                caption_data = transcribe_youtube(video_id)
            if not caption_data:
                # Need to download video and transcribe
                import uuid
                from downloader import download_video
                did = str(uuid.uuid4())[:12]
                download_res = download_video(did, video_url)
                if "error" not in download_res:
                    file_path = os.path.join(BASE_DIR, download_res["file_path"].lstrip("/"))
                    from captions import transcribe_audio
                    caption_data = transcribe_audio(file_path)
                else:
                    raise HTTPException(400, download_res["error"])

    if caption_data:
        import uuid
        for i, cap in enumerate(caption_data):
            if "id" not in cap:
                cap["id"] = f"cap_{i}_{str(uuid.uuid4())[:6]}"
                
    return {"captions": caption_data or []}

@app.put("/api/captions/save")
async def save_captions_v2(request: Request):
    data = await request.json()
    project_id = data.get("project_id")
    captions = data.get("captions", [])
    return {"status": "success", "message": "Captions saved"}

@app.put("/api/captions/{caption_id}")
async def update_caption_endpoint(caption_id: str, data: CaptionUpdateRequest):
    result = update_caption(caption_id, data.caption_json, data.style_json)
    if not result:
        raise HTTPException(404, "Caption not found")
    return result

@app.get("/api/captions/styles")
async def get_styles():
    return get_caption_styles()


# ─── Voiceover ────────────────────────────────────────────────────────────────

@app.post("/api/voiceover/preview")
async def preview_voiceover_endpoint(data: VoiceoverPreviewRequest):
    result = await generate_voiceover(
        script_text=data.text,
        voice_name=data.voice_id,
        speed=data.speed,
        project_id=None,
        save_db=False,
    )
    if "error" in result:
        raise HTTPException(400, result["error"])
    return result

class VoiceoverRequest(BaseModel):
    script_text: str
    voice_name: str
    speed: float = 1.0
    project_id: str = None
    vo_id: str = None

from voiceover import VOICEOVER_PROGRESS

@app.post("/api/voiceover/generate")
async def generate_voiceover_endpoint(data: VoiceoverRequest):
    vo_id = data.vo_id
    if not vo_id:
        import uuid
        vo_id = str(uuid.uuid4())[:12]
    
    VOICEOVER_PROGRESS[vo_id] = 0
    try:
        from voiceover import generate_voiceover
        result = await generate_voiceover(data.script_text, data.voice_name, data.speed, data.project_id, save_db=True, vo_id=vo_id)
        VOICEOVER_PROGRESS[vo_id] = 100
        return result
    except Exception as e:
        VOICEOVER_PROGRESS[vo_id] = -1
        raise e

@app.get("/api/voiceover/progress/{vo_id}")
async def get_voiceover_progress(vo_id: str):
    return {"progress": VOICEOVER_PROGRESS.get(vo_id, 0)}

@app.get("/api/voiceover/history")
async def get_recent_voiceovers_endpoint(limit: int = 5):
    from backend.voiceover import get_recent_voiceovers
    return get_recent_voiceovers(limit)

@app.get("/api/voiceover/voices/list")
async def list_voices():
    from backend.voiceover import get_available_voices
    return get_available_voices()

@app.get("/api/voiceover/{voiceover_id}")
async def get_voiceover_endpoint(voiceover_id: str):
    result = get_voiceover(voiceover_id)
    if not result:
        raise HTTPException(404, "Voiceover not found")
    return result


# ─── Exports ──────────────────────────────────────────────────────────────────

@app.get("/api/exports")
async def list_exports():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM exports ORDER BY created_at DESC").fetchall()
        return [dict(r) for r in rows]

@app.get("/api/exports/{export_id}")
async def get_export(export_id: str):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM exports WHERE id = ?", (export_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Export not found")
        return dict(row)

@app.delete("/api/exports/{export_id}")
async def delete_export(export_id: str):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM exports WHERE id = ?", (export_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Export not found")

        # Delete the physical file
        file_path = os.path.join(BASE_DIR, row["file_path"].lstrip("/"))
        if os.path.exists(file_path):
            os.remove(file_path)

        conn.execute("DELETE FROM exports WHERE id = ?", (export_id,))
    return {"status": "deleted"}

@app.post("/api/render/{project_id}")
async def render_project(project_id: str):
    """Generic render endpoint that determines type from the project."""
    with get_db() as conn:
        row = conn.execute("SELECT type FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Project not found")

    if row["type"] == "video_ranking":
        result = render_ranking_video(project_id)
    elif row["type"] == "video_commentary":
        result = render_commentary_video(project_id)
    else:
        raise HTTPException(400, f"Unknown project type: {row['type']}")

    if "error" in result:
        raise HTTPException(400, result["error"])
    return result


# ─── Settings ─────────────────────────────────────────────────────────────────

@app.get("/api/settings")
async def get_settings():
    return get_all_settings()

@app.put("/api/settings")
async def update_settings_endpoint(data: SettingsUpdate):
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    return update_settings(updates)


# ─── Dashboard ────────────────────────────────────────────────────────────────

@app.get("/api/dashboard/stats")
async def dashboard_stats():
    """Aggregate statistics for the dashboard overview cards."""
    import shutil

    with get_db() as conn:
        total_projects = conn.execute("SELECT COUNT(*) FROM projects").fetchone()[0]
        total_exports  = conn.execute("SELECT COUNT(*) FROM exports").fetchone()[0]
        drafts         = conn.execute(
            "SELECT COUNT(*) FROM projects WHERE status = 'draft'"
        ).fetchone()[0]

    # Calculate storage used (exports + uploads + downloads)
    storage_used_bytes = 0
    for subdir in ["exports", "uploads", "downloads"]:
        folder = os.path.join(DATA_DIR, subdir)
        if os.path.isdir(folder):
            for root, _, files in os.walk(folder):
                for f in files:
                    try:
                        storage_used_bytes += os.path.getsize(os.path.join(root, f))
                    except OSError:
                        pass

    return {
        "total_projects": total_projects,
        "total_exports":  total_exports,
        "drafts":         drafts,
        "storage_used_mb": round(storage_used_bytes / (1024 * 1024), 1),
    }


@app.get("/api/dashboard/projects")
async def recent_projects(limit: int = 8):
    """Return the most-recently-updated projects for the dashboard."""
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM projects ORDER BY updated_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [dict(r) for r in rows]


@app.get("/api/dashboard/exports")
async def recent_exports(limit: int = 6):
    """Return the most-recently-created exports for the dashboard."""
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM exports ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [dict(r) for r in rows]


# ─── In-Memory Job Queue ──────────────────────────────────────────────────────
# A lightweight dict that tracks ongoing async operations so the dashboard
# can display live progress. Entries are written by render helpers.
_active_jobs: dict = {}


@app.get("/api/jobs/active")
async def active_jobs():
    """Return all jobs that are still running or recently queued."""
    # Also pull any rendering projects from the DB as supplemental data
    running = []
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, name AS project_title, type, updated_at "
            "FROM projects WHERE status = 'rendering' ORDER BY updated_at DESC LIMIT 10"
        ).fetchall()
        for r in rows:
            jid = r["id"]
            mem = _active_jobs.get(jid, {})
            running.append({
                "id":            jid,
                "type":          "render",
                "project_title": r["project_title"],
                "status":        mem.get("status", "running"),
                "progress":      mem.get("progress", 0),
                "started_at":    r["updated_at"],
            })

    # Include any in-memory jobs not yet in DB
    for jid, job in _active_jobs.items():
        if not any(r["id"] == jid for r in running):
            running.append(job)

    return running


@app.post("/api/jobs/{job_id}/update")
async def update_job(job_id: str, progress: int = 0, status: str = "running", project_title: str = ""):
    """Internal endpoint for render workers to post progress updates."""
    _active_jobs[job_id] = {
        "id":            job_id,
        "type":          "render",
        "project_title": project_title,
        "status":        status,
        "progress":      progress,
    }
    if status in ("complete", "failed"):
        _active_jobs.pop(job_id, None)
    return {"ok": True}


# ─── Template Project Creation ────────────────────────────────────────────────

_TEMPLATES = {
    "top5_ranking": {
        "name":  "Top 5 Ranking",
        "type":  "video_ranking",
        "title": "Top 5",
    },
    "viral_facts": {
        "name":  "Viral Facts",
        "type":  "video_ranking",
        "title": "5 Viral Facts",
    },
    "commentary_short": {
        "name":  "Commentary Short",
        "type":  "video_commentary",
        "title": "My Commentary",
    },
    "before_after": {
        "name":  "Before vs After",
        "type":  "video_commentary",
        "title": "Before vs After",
    },
    "motivational_caption": {
        "name":  "Motivational",
        "type":  "video_ranking",
        "title": "Motivational List",
    },
}


class TemplateRequest(BaseModel):
    template_id: str


@app.post("/api/projects/from-template")
async def create_from_template(data: TemplateRequest):
    """Create a new blank project pre-filled with a template configuration."""
    tpl = _TEMPLATES.get(data.template_id)
    if not tpl:
        raise HTTPException(404, f"Template '{data.template_id}' not found")

    project_id = str(uuid.uuid4())[:12]
    project_json = json.dumps({
        "title": tpl["title"],
        "description": "",
        "template": data.template_id,
        "canvas": {"width": 1080, "height": 1920, "fps": 30},
        "clips": [],
        "texts": [],
        "captions": [],
        "shapes": [],
        "audio": [],
    })

    with get_db() as conn:
        conn.execute(
            "INSERT INTO projects (id, name, type, project_json) VALUES (?, ?, ?, ?)",
            (project_id, tpl["name"], tpl["type"], project_json),
        )

    return {"id": project_id, "name": tpl["name"], "type": tpl["type"], "status": "draft"}

