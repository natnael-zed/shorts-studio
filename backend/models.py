"""
models.py - Pydantic models for request/response validation.
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ─── Projects ─────────────────────────────────────────────────────────────────

class ProjectCreate(BaseModel):
    name: str
    type: str = "video_ranking"
    project_json: Optional[str] = "{}"

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[str] = None
    thumbnail_path: Optional[str] = None
    project_json: Optional[str] = None

class ProjectResponse(BaseModel):
    id: str
    name: str
    type: str
    status: str
    thumbnail_path: Optional[str]
    project_json: str
    created_at: str
    updated_at: str


# ─── Media ────────────────────────────────────────────────────────────────────

class MediaResponse(BaseModel):
    id: str
    project_id: Optional[str]
    file_path: str
    original_filename: Optional[str]
    media_type: str
    duration: float
    width: int
    height: int
    thumbnail_path: Optional[str]
    created_at: str


# ─── Exports ──────────────────────────────────────────────────────────────────

class ExportResponse(BaseModel):
    id: str
    project_id: Optional[str]
    file_path: str
    filename: Optional[str]
    duration: float
    resolution: str
    file_size: int
    created_at: str


# ─── Voiceover ────────────────────────────────────────────────────────────────

class VoiceoverPreviewRequest(BaseModel):
    voice_id: str
    text: str
    speed: float = 1.0
    pitch: int = 0
    volume: int = 100
    format: str = "mp3"


class VoiceoverRequest(BaseModel):
    project_id: Optional[str] = None
    script_text: str
    voice_name: str = "en-US-ChristopherNeural"
    language: str = "en"
    speed: float = 1.0

class VoiceoverResponse(BaseModel):
    id: str
    project_id: Optional[str]
    script_text: str
    voice_name: str
    audio_path: Optional[str]
    duration: float
    created_at: str


# ─── Captions ─────────────────────────────────────────────────────────────────

class CaptionGenerateRequest(BaseModel):
    project_id: Optional[str] = None
    media_id: Optional[str] = None
    style: str = "white_stroke"

class CaptionUpdateRequest(BaseModel):
    caption_json: Optional[str] = None
    style_json: Optional[str] = None

class CaptionResponse(BaseModel):
    id: str
    project_id: Optional[str]
    caption_json: str
    style_json: str
    created_at: str


# ─── Ranking ──────────────────────────────────────────────────────────────────

class RankingCreateRequest(BaseModel):
    title: str
    description: Optional[str] = ""
    template: str = "top5"

class RankingUpdateRequest(BaseModel):
    project_json: str


# ─── Commentary ───────────────────────────────────────────────────────────────

class CommentaryCreateRequest(BaseModel):
    title: str
    script: Optional[str] = ""
    reference_link: Optional[str] = ""

class CommentaryUpdateRequest(BaseModel):
    project_json: str


# ─── Link Preview ─────────────────────────────────────────────────────────────

class LinkPreviewRequest(BaseModel):
    url: str

class LinkPreviewResponse(BaseModel):
    url: str
    title: Optional[str] = None
    description: Optional[str] = None
    thumbnail: Optional[str] = None
    platform: Optional[str] = None


# ─── Settings ─────────────────────────────────────────────────────────────────

class SettingsUpdate(BaseModel):
    ffmpeg_path: Optional[str] = None
    export_folder: Optional[str] = None
    default_resolution: Optional[str] = None
    default_fps: Optional[str] = None
    default_caption_style: Optional[str] = None
    default_voice: Optional[str] = None
    gpu_mode: Optional[str] = None
    auto_cleanup_temp: Optional[str] = None


# ─── Download ─────────────────────────────────────────────────────────────────

class DownloadRequest(BaseModel):
    url: str

class DownloadInfoRequest(BaseModel):
    url: str


# ─── AI Generation ────────────────────────────────────────────────────────────

class AIScriptRequest(BaseModel):
    prompt: str
    style: str = "viral"
    model: Optional[str] = None

class AICommentaryRequest(BaseModel):
    video_title: str
    video_description: Optional[str] = ""
    model: Optional[str] = None

class AIHookRequest(BaseModel):
    topic: str
    count: int = 5
    model: Optional[str] = None

