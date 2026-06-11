# Shorts Studio Local

A professional local-only web application for creating vertical short-form videos (YouTube Shorts, TikTok, Instagram Reels).

Built with **Python FastAPI** (backend) and **Vanilla HTML/CSS/JS** (frontend). No cloud services required — everything runs on your own PC.

---

## Features

- **Video Ranking** — Create "Top 5" style ranking videos with multiple clips
- **Video Commentary** — Add voiceover commentary to any local video
- **AI Voiceover** — Generate realistic AI voices using Edge-TTS (13+ voices)
- **Auto Captions** — Generate or manually add captions with multiple styles
- **Project Management** — Save, duplicate, and manage all your projects
- **FFmpeg Rendering** — Export to 1080x1920 MP4 (H.264 + AAC)
- **Dark Premium UI** — Modern dark theme with glassmorphism design

---

## Quick Start

### 1. Prerequisites

- **Python 3.10+**
- **FFmpeg** installed and accessible in your system PATH
  - Download from: https://ffmpeg.org/download.html
  - Or use `winget install FFmpeg` on Windows

### 2. Install Dependencies

```bash
cd shorts-studio-local
pip install -r backend/requirements.txt
```

### 3. Run the Server

```bash
uvicorn backend.main:app --reload
```

### 4. Open the App

Navigate to: **http://127.0.0.1:8000**

---

## Project Structure

```
shorts-studio-local/
├── backend/
│   ├── main.py           # FastAPI app + all API endpoints
│   ├── database.py       # SQLite schema & connection
│   ├── models.py         # Pydantic request/response models
│   ├── render.py         # FFmpeg video rendering engine
│   ├── captions.py       # Caption generation (Whisper/manual)
│   ├── voiceover.py      # Edge-TTS voiceover generation
│   ├── media.py          # File upload & metadata extraction
│   ├── settings.py       # Configuration management
│   └── requirements.txt  # Python dependencies
├── frontend/
│   ├── index.html        # SPA shell with sidebar navigation
│   ├── css/
│   │   └── styles.css    # Premium dark theme
│   └── js/
│       ├── api.js        # Fetch wrappers for all endpoints
│       ├── router.js     # Hash-based SPA routing
│       ├── app.js        # Core initialization & utilities
│       ├── dashboard.js  # Dashboard page
│       ├── ranking.js    # Video Ranking input + editor
│       ├── commentary.js # Video Commentary input + editor
│       ├── editor.js     # Shared editor utilities
│       ├── voiceover.js  # AI Voiceover page
│       ├── captions.js   # Auto Captions page
│       ├── projects.js   # My Projects page
│       ├── exports.js    # My Exports page
│       └── settings.js   # Settings page
├── data/
│   ├── app.db            # SQLite database (auto-created)
│   ├── projects/         # Project files
│   ├── uploads/          # Uploaded media files
│   ├── exports/          # Rendered MP4 exports
│   ├── temp/             # Temporary processing files
│   └── models/           # AI model files (Whisper, TTS)
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Serve frontend |
| GET | `/api/health` | Server + FFmpeg status |
| GET/POST | `/api/projects` | List / Create projects |
| GET/PUT/DELETE | `/api/projects/{id}` | Get / Update / Delete project |
| POST | `/api/projects/{id}/duplicate` | Duplicate a project |
| POST | `/api/media/upload` | Upload media file |
| POST | `/api/link/preview` | Preview link metadata (no download) |
| POST | `/api/ranking/create` | Create ranking project |
| POST | `/api/ranking/{id}/render` | Render ranking video |
| POST | `/api/commentary/create` | Create commentary project |
| POST | `/api/commentary/{id}/render` | Render commentary video |
| POST | `/api/voiceover/generate` | Generate AI voiceover |
| POST | `/api/captions/generate` | Generate captions |
| GET | `/api/exports` | List all exports |
| GET/PUT | `/api/settings` | Get / Update settings |

---

## Export Settings

| Setting | Default |
|---------|---------|
| Resolution | 1080 × 1920 |
| Aspect Ratio | 9:16 |
| Format | MP4 |
| Video Codec | H.264 |
| Audio Codec | AAC |
| Frame Rate | 30 FPS |

---

## Legal Notice

This application does **NOT** download videos from YouTube, TikTok, or Instagram. Links may be pasted for **reference/preview only**. All actual video editing uses locally uploaded files that the user has rights to use.

---

## License

Personal use only. Built for local video creation.
