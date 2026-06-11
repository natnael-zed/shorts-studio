/**
 * ranking.js - Video Ranking input page and editor page.
 * Redesigned with premium dark SaaS layout and step-based workflow.
 */

const Ranking = {
    clips: [],
    projectId: null,
    uploadMode: 'url',

    // ── Input Page ───────────────────────────────────────────────────────────
    async renderInputPage() {
        Ranking.clips = [];
        const main = document.getElementById('main-content');
        
        main.innerHTML = `
            <div class="page-header" style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h1><i data-lucide="trophy" class="inline-icon" style="color:var(--accent-primary);"></i> Video Ranking</h1>
                    <p style="color:var(--text-muted); margin-top:4px;">Create engaging ranked list shorts that hook viewers and drive results.</p>
                </div>
                <button class="btn btn-secondary" style="font-size:13px;"><i data-lucide="history" style="width:16px;height:16px;"></i> Project History</button>
            </div>

            <div class="rk-layout">
                <!-- ═══ LEFT COLUMN ═══ -->
                <div style="display:flex; flex-direction:column; gap:24px;">
                    
                    <!-- 1. Project Details -->
                    <div class="rk-card">
                        <div class="rk-card-header">
                            <div class="rk-step-badge">1</div>
                            Project Details
                            <button class="btn btn-secondary" style="margin-left:auto;padding:6px 10px;font-size:12px;background:var(--bg-input);border:1px solid rgba(139,92,246,0.3);color:var(--accent-primary-hover);">
                                <i data-lucide="sparkles" style="width:14px;height:14px;"></i> AI Write
                            </button>
                        </div>
                        <div style="display:flex; gap:16px; margin-bottom:16px;">
                            <div style="flex:1;">
                                <label class="rk-label">VIDEO TITLE</label>
                                <div style="position:relative;">
                                    <input type="text" class="rk-input" id="rank-title" placeholder="e.g. What If The Deep Actually Used His Powers? 🔥" oninput="Ranking.updateChecklist()" />
                                    <span style="position:absolute; right:12px; top:14px; font-size:11px; color:var(--text-muted);">43/100</span>
                                </div>
                            </div>
                            <div style="flex:1;">
                                <label class="rk-label">DESCRIPTION (OPTIONAL)</label>
                                <div style="position:relative;">
                                    <input type="text" class="rk-input" id="rank-desc" placeholder="Ranking the moments that give The Deep the most aura!" />
                                    <span style="position:absolute; right:12px; top:14px; font-size:11px; color:var(--text-muted);">56/300</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 2. Import Clips -->
                    <div class="rk-card">
                        <div class="rk-card-header">
                            <div class="rk-step-badge">2</div>
                            Import Clips
                        </div>
                        <p class="text-sm text-muted mb-16">Add your clips from a URL or upload your files.</p>

                        <div class="cap-tabs">
                            <div class="cap-tab active" id="rk-tab-url" onclick="Ranking.setUploadMode('url')">
                                <i data-lucide="link" style="width:14px;height:14px;"></i> From URL
                            </div>
                            <div class="cap-tab" id="rk-tab-file" onclick="Ranking.setUploadMode('file')">
                                <i data-lucide="upload" style="width:14px;height:14px;"></i> Upload File
                            </div>
                        </div>

                        <!-- From URL Section -->
                        <div id="rk-url-area">
                            <div class="cap-url-box">
                                <div style="position:relative; flex:1;">
                                    <i data-lucide="link" style="position:absolute;left:12px;top:14px;width:16px;height:16px;color:var(--text-muted);"></i>
                                    <input type="text" class="cap-url-input" id="download-url" placeholder="Paste YouTube, TikTok or other video link" style="padding-left:36px;width:100%;" onpaste="setTimeout(() => Ranking.detectPlatform(this.value), 50)" />
                                </div>
                                <button class="cap-btn-fetch" id="btn-fetch-info" onclick="Ranking.fetchVideoInfo()">Fetch</button>
                            </div>
                            <!-- Success State -->
                            <div id="url-preview" style="display:none; margin-top:16px; padding:16px; border-radius:12px; border:1px solid var(--success); background:rgba(16,185,129,0.05);">
                                <div style="display:flex; align-items:center; gap:8px; color:var(--success); font-weight:600; font-size:13px; margin-bottom:12px;">
                                    <i data-lucide="check-circle" style="width:16px;height:16px;"></i> Video fetched successfully!
                                </div>
                                <div id="url-preview-details" style="font-size:14px; font-weight:500; margin-bottom:8px;"></div>
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <div id="url-preview-meta" style="font-size:12px; color:var(--text-muted);"></div>
                                    <div style="display:flex; gap:8px;">
                                        <button class="btn btn-secondary btn-sm" onclick="Ranking.clearUrlFetch()">Change Video</button>
                                        <button class="btn btn-success btn-sm" id="btn-download" onclick="Ranking.downloadFromUrl()">
                                            <i data-lucide="download" style="width:14px;height:14px;"></i> Add to Clips
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div id="download-progress" class="download-progress mt-16" style="display:none"></div>
                        </div>

                        <!-- Upload File Section -->
                        <div id="rk-file-area" style="display:none;">
                            <input type="file" accept="video/*" id="rk-video" style="display:none;" onchange="Ranking.handleFileUpload(this)">
                            <div class="rk-dropzone" onclick="document.getElementById('rk-video').click()">
                                <i data-lucide="cloud-upload" style="width:32px;height:32px;color:var(--text-muted);margin-bottom:12px;"></i>
                                <div style="font-size:14px;font-weight:600;color:var(--text-primary);margin-bottom:4px;">Drag & drop your video files here</div>
                                <div style="font-size:12px;color:var(--text-muted);margin-bottom:16px;">MP4, MOV, WEBM up to 2GB</div>
                                <button class="btn btn-secondary" onclick="event.stopPropagation();document.getElementById('rk-video').click()">Browse Files</button>
                            </div>
                        </div>
                    </div>

                    <!-- 3. Ranked Clips -->
                    <div class="rk-card">
                        <div class="rk-card-header" style="justify-content:space-between;">
                            <div style="display:flex;align-items:center;gap:12px;">
                                <div class="rk-step-badge">3</div>
                                Ranked Clips
                            </div>
                            <button class="btn btn-secondary" style="font-size:12px;" onclick="Ranking.autoBalance()">
                                <i data-lucide="wand-2" style="width:14px;height:14px;"></i> Auto Balance
                            </button>
                        </div>
                        <p class="text-sm text-muted mb-16">Arrange, trim and fine-tune your clips. Drag to reorder.</p>

                        <div id="clip-list">
                            <!-- Populated dynamically -->
                            <div class="empty-state" style="padding:40px; border:2px dashed rgba(255,255,255,0.05); border-radius:12px;">
                                <i data-lucide="film" style="width:32px;height:32px;color:var(--text-muted);margin-bottom:12px;opacity:0.5;"></i>
                                <h3>No clips added yet</h3>
                                <p style="font-size:13px;color:var(--text-muted);">Fetch a URL or upload a file above.</p>
                            </div>
                        </div>

                        <div style="margin-top:16px; padding:16px; border:1px dashed rgba(255,255,255,0.15); border-radius:12px; text-align:center; color:var(--text-muted); font-size:13px; font-weight:500; cursor:pointer; background:rgba(0,0,0,0.2); transition:all 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.05)'" onmouseout="this.style.background='rgba(0,0,0,0.2)'">
                            <i data-lucide="plus" style="width:14px;height:14px;vertical-align:middle;margin-right:6px;"></i> Drop here to add a new clip or upload more
                        </div>
                    </div>
                </div>

                <!-- ═══ RIGHT COLUMN ═══ -->
                <div style="display:flex; flex-direction:column; gap:24px; position:sticky; top:24px;">
                    
                    <!-- Live Preview -->
                    <div class="rk-card" style="padding-top:16px; padding-bottom:16px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                            <h3 style="font-size:14px; font-weight:700;">Live Preview</h3>
                            <div class="rk-live-badge" style="position:static;"><div style="width:6px;height:6px;background:var(--success);border-radius:50%;box-shadow:0 0 8px var(--success);"></div> Live</div>
                        </div>
                        
                        <div class="rk-preview-frame">
                            <!-- Overlay Text -->
                            <div style="position:absolute; top:40px; left:20px; right:20px; text-align:center; font-family:'Inter', sans-serif; font-size:16px; font-weight:700; color:white; text-shadow:0 2px 4px rgba(0,0,0,0.8); z-index:10;" id="prev-title">If the deep actually used his power's in the finale:</div>
                            
                            <!-- Video Placeholder -->
                            <div style="position:absolute; top:30%; width:100%; height:40%; background:linear-gradient(45deg, #1e1e2e, #2d2d44); display:flex; align-items:center; justify-content:center; overflow:hidden;">
                                <i data-lucide="image" style="width:48px;height:48px;color:rgba(255,255,255,0.1);"></i>
                            </div>

                            <!-- Rank Badge -->
                            <div style="position:absolute; bottom:30%; left:50%; transform:translateX(-50%); width:40px; height:40px; background:var(--accent-primary); border:2px solid white; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:18px; font-weight:800; color:white; box-shadow:0 4px 12px rgba(0,0,0,0.5); z-index:10;">#1</div>

                            <!-- Player Controls -->
                            <div style="position:absolute; bottom:20px; left:16px; right:16px; background:rgba(0,0,0,0.6); backdrop-filter:blur(10px); border-radius:12px; padding:12px; display:flex; flex-direction:column; gap:8px;">
                                <div style="display:flex; align-items:center; gap:8px;">
                                    <div style="flex:1;height:4px;background:rgba(255,255,255,0.3);border-radius:2px;">
                                        <div style="width:30%;height:100%;background:var(--accent-primary);border-radius:2px;"></div>
                                    </div>
                                    <span style="font-size:9px;font-weight:600;color:white;font-variant-numeric:tabular-nums;">0:00 / 0:25</span>
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center; color:white;">
                                    <i data-lucide="rotate-ccw" style="width:14px;height:14px;"></i>
                                    <i data-lucide="play" style="width:18px;height:18px;fill:white;"></i>
                                    <i data-lucide="rotate-cw" style="width:14px;height:14px;"></i>
                                    <i data-lucide="maximize" style="width:14px;height:14px;"></i>
                                </div>
                            </div>
                        </div>

                        <button class="btn-gradient" style="margin-top:16px; width:100%;">
                            <i data-lucide="play" style="width:16px;height:16px;fill:white;"></i> Preview Ranking
                        </button>
                    </div>

                    <!-- Project Summary -->
                    <div>
                        <h3 style="font-size:13px; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:12px;">Project Summary</h3>
                        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px;">
                            <div style="background:var(--bg-card); border:1px solid var(--border-light); border-radius:12px; padding:12px; display:flex; align-items:center; gap:12px;">
                                <div style="width:32px;height:32px;border-radius:8px;background:rgba(14,165,233,0.15);color:var(--blue);display:flex;align-items:center;justify-content:center;"><i data-lucide="layers" style="width:16px;height:16px;"></i></div>
                                <div>
                                    <div style="font-size:16px;font-weight:800;" id="sum-clips">0</div>
                                    <div style="font-size:10px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Total Clips</div>
                                </div>
                            </div>
                            <div style="background:var(--bg-card); border:1px solid var(--border-light); border-radius:12px; padding:12px; display:flex; align-items:center; gap:12px;">
                                <div style="width:32px;height:32px;border-radius:8px;background:rgba(245,158,11,0.15);color:var(--warning);display:flex;align-items:center;justify-content:center;"><i data-lucide="clock" style="width:16px;height:16px;"></i></div>
                                <div>
                                    <div style="font-size:16px;font-weight:800;" id="sum-dur">0.0s</div>
                                    <div style="font-size:10px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Est. Duration</div>
                                </div>
                            </div>
                            <div style="background:var(--bg-card); border:1px solid var(--border-light); border-radius:12px; padding:12px; display:flex; align-items:center; gap:12px;">
                                <div style="width:32px;height:32px;border-radius:8px;background:rgba(34,197,94,0.15);color:var(--success);display:flex;align-items:center;justify-content:center;"><i data-lucide="monitor" style="width:16px;height:16px;"></i></div>
                                <div>
                                    <div style="font-size:14px;font-weight:800;">1080×1920</div>
                                    <div style="font-size:10px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Resolution</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Readiness Checklist -->
                    <div class="rk-card" style="margin-bottom:0;">
                        <h3 style="font-size:14px; font-weight:700; margin-bottom:16px;">Readiness Checklist</h3>
                        <div class="comm-checklist">
                            <div class="comm-check-item">
                                <div class="comm-check-icon pending" id="chk-title-icon"><i data-lucide="minus" style="width:12px;height:12px;"></i></div>
                                <div class="comm-check-label">Project title</div>
                                <div class="comm-check-status pending" id="chk-title-status">Pending</div>
                            </div>
                            <div class="comm-check-item">
                                <div class="comm-check-icon pending" id="chk-clips-icon"><i data-lucide="minus" style="width:12px;height:12px;"></i></div>
                                <div class="comm-check-label">Clips added</div>
                                <div class="comm-check-status pending" id="chk-clips-status">Pending</div>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top:auto;">
                        <button class="btn-gradient" style="margin-bottom:12px; width:100%; height:56px; font-size:16px;" onclick="Ranking.saveAndContinue()">
                            <i data-lucide="sparkles" style="width:18px;height:18px;"></i> Save & Continue to Editor
                        </button>
                        <button class="btn btn-secondary" style="width:100%; height:44px;" onclick="Router.navigate('#/dashboard')">
                            Cancel
                        </button>
                    </div>

                </div>
            </div>
        `;
        if (window.refreshIcons) window.refreshIcons();
    },

    setUploadMode(mode) {
        Ranking.uploadMode = mode;
        document.getElementById('rk-tab-url').classList.toggle('active', mode === 'url');
        document.getElementById('rk-tab-file').classList.toggle('active', mode === 'file');
        document.getElementById('rk-url-area').style.display = mode === 'url' ? 'block' : 'none';
        document.getElementById('rk-file-area').style.display = mode === 'file' ? 'block' : 'none';
    },

    detectPlatform(url) {
        // Simple visual update for platform detected (kept minimal)
        console.log('Platform detected for URL:', url);
    },

    async fetchVideoInfo() {
        const url = document.getElementById('download-url').value.trim();
        if (!url) { showToast('Please enter a URL', 'warning'); return; }

        const btn = document.getElementById('btn-fetch-info');
        btn.disabled = true;
        btn.innerHTML = '<i data-lucide="loader-2" class="animate-spin" style="width:14px;height:14px;"></i> Fetching...';
        if (window.refreshIcons) window.refreshIcons();

        try {
            const info = await API.downloadInfo(url);
            Ranking._urlInfo = info;
            
            document.getElementById('url-preview').style.display = 'block';
            document.getElementById('url-preview-details').innerText = info.title || 'Unknown Title';
            document.getElementById('url-preview-meta').innerText = `${(info.duration || 0).toFixed(1)}s · ${info.platform || 'URL'}`;
            document.getElementById('btn-download').style.display = 'flex';
        } catch (e) {
            showToast(e.message, 'error');
        }
        btn.disabled = false;
        btn.innerText = 'Fetch';
    },

    clearUrlFetch() {
        document.getElementById('url-preview').style.display = 'none';
        document.getElementById('download-url').value = '';
    },

    async downloadFromUrl() {
        const url = document.getElementById('download-url').value.trim();
        if (!url) return;

        const progressDiv = document.getElementById('download-progress');
        progressDiv.style.display = 'block';
        progressDiv.innerHTML = '<div class="loading text-muted"><i data-lucide="loader-2" class="inline-icon animate-spin"></i> Downloading video...</div>';
        if (window.refreshIcons) window.refreshIcons();

        try {
            const result = await API.startDownload(url);
            Ranking.pollDownload(result.download_id);
        } catch (e) {
            progressDiv.innerHTML = `<div class="text-danger"><i data-lucide="alert-circle" class="inline-icon"></i> ${e.message}</div>`;
            if (window.refreshIcons) window.refreshIcons();
        }
    },

    async pollDownload(downloadId) {
        const progressDiv = document.getElementById('download-progress');
        const interval = setInterval(async () => {
            try {
                const status = await API.checkDownload(downloadId);
                if (status.status === 'completed') {
                    clearInterval(interval);
                    progressDiv.innerHTML = `<div class="text-success"><i data-lucide="check-circle" class="inline-icon"></i> Download complete!</div>`;
                    Ranking.addClipToProject(status.media);
                    Ranking.clearUrlFetch();
                    setTimeout(() => progressDiv.style.display = 'none', 3000);
                } else if (status.status === 'failed') {
                    clearInterval(interval);
                    progressDiv.innerHTML = `<div class="text-danger"><i data-lucide="alert-circle" class="inline-icon"></i> Download failed</div>`;
                } else {
                    progressDiv.innerHTML = `<div class="text-muted"><i data-lucide="loader-2" class="inline-icon animate-spin"></i> Downloading...</div>`;
                }
                if (window.refreshIcons) window.refreshIcons();
            } catch (e) {
                clearInterval(interval);
            }
        }, 2000);
    },

    async handleFileUpload(input) {
        const file = input.files[0];
        if (!file) return;

        showToast('Uploading file...', 'info');
        try {
            const media = await API.uploadMedia(file);
            showToast('Upload complete!', 'success');
            Ranking.addClipToProject(media);
        } catch (e) {
            showToast('Upload failed: ' + e.message, 'error');
        }
        input.value = '';
    },

    addClipToProject(media) {
        const num = Ranking.clips.length + 1;
        Ranking.clips.push({
            id: 'clip_' + Date.now(),
            media_id: media.id,
            label: `Clip ${num}`,
            rank: num,
            start: 0,
            end: media.duration || 5.0,
            volume: 1.0,
            style: 'Cinematic'
        });
        Ranking.renderClipList();
        Ranking.updateChecklist();
    },

    deleteClip(index) {
        Ranking.clips.splice(index, 1);
        // Re-rank
        Ranking.clips.forEach((c, i) => c.rank = i + 1);
        Ranking.renderClipList();
        Ranking.updateChecklist();
    },

    autoBalance() {
        showToast('Auto Balancing durations...', 'info');
        // Simple logic: make them all 5 seconds or original duration
        Ranking.clips.forEach(c => {
            c.end = c.start + Math.min(5.0, c.end - c.start);
        });
        Ranking.renderClipList();
        Ranking.updateChecklist();
    },

    renderClipList() {
        const list = document.getElementById('clip-list');
        if (Ranking.clips.length === 0) {
            list.innerHTML = `
                <div class="empty-state" style="padding:40px; border:2px dashed rgba(255,255,255,0.05); border-radius:12px;">
                    <i data-lucide="film" style="width:32px;height:32px;color:var(--text-muted);margin-bottom:12px;opacity:0.5;"></i>
                    <h3>No clips added yet</h3>
                    <p style="font-size:13px;color:var(--text-muted);">Fetch a URL or upload a file above.</p>
                </div>`;
            if (window.refreshIcons) window.refreshIcons();
            return;
        }

        const html = Ranking.clips.map((clip, idx) => {
            const dur = (clip.end - clip.start).toFixed(1);
            const styleColor = clip.style === 'Cinematic' ? 'var(--accent-primary)' : (clip.style === 'Dynamic' ? 'var(--blue)' : 'var(--warning)');
            
            return `
                <div class="rk-clip-row">
                    <i data-lucide="grip-vertical" class="rk-clip-drag"></i>
                    <div style="background:var(--accent-primary);color:white;width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;">#${clip.rank}</div>
                    <div class="rk-clip-thumb"></div>
                    <div class="rk-clip-info">
                        <div style="display:flex; gap:12px; align-items:center;">
                            <input type="text" value="${clip.label}" style="background:transparent; border:none; color:white; font-size:13px; font-weight:600; flex:1; outline:none;" onchange="Ranking.clips[${idx}].label=this.value" />
                            <i data-lucide="edit-2" style="width:12px;height:12px;color:var(--text-muted);cursor:pointer;"></i>
                        </div>
                        <div style="display:flex; gap:16px; align-items:center;">
                            <div style="font-size:11px;color:var(--text-muted);">Trim</div>
                            <input type="range" style="flex:1;" min="0" max="100" value="100">
                            <div style="font-size:11px;color:var(--text-muted);font-variant-numeric:tabular-nums;">${clip.start.toFixed(1)}s - ${clip.end.toFixed(1)}s</div>
                        </div>
                    </div>
                    <div class="rk-clip-controls">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <div style="font-size:10px;color:var(--text-muted);">Volume</div>
                            <i data-lucide="volume-2" style="width:14px;height:14px;color:var(--text-muted);"></i>
                            <input type="range" style="width:60px;" value="${clip.volume * 100}" onchange="Ranking.clips[${idx}].volume=this.value/100">
                            <div style="font-size:10px;color:var(--text-muted);">${Math.round(clip.volume * 100)}%</div>
                        </div>
                        <div class="rk-style-tag" style="color:${styleColor}; border-color:rgba(255,255,255,0.1);"><i data-lucide="hash" style="width:10px;height:10px;display:inline-block;margin-right:2px;"></i>${clip.style}</div>
                        <i data-lucide="copy" style="width:16px;height:16px;color:var(--text-muted);cursor:pointer;" onclick="Ranking.addClipToProject({id:Ranking.clips[${idx}].media_id, duration: ${clip.end - clip.start}})"></i>
                        <i data-lucide="trash-2" style="width:16px;height:16px;color:var(--danger);cursor:pointer;" onclick="Ranking.deleteClip(${idx})"></i>
                    </div>
                </div>
            `;
        }).join('');

        list.innerHTML = html;
        if (window.refreshIcons) window.refreshIcons();
    },

    updateChecklist() {
        const titleVal = document.getElementById('rank-title') ? document.getElementById('rank-title').value.trim() : '';
        const titleIcon = document.getElementById('chk-title-icon');
        const titleStatus = document.getElementById('chk-title-status');
        
        if (titleIcon) {
            if (titleVal.length > 0) {
                titleIcon.className = 'comm-check-icon ready';
                titleIcon.innerHTML = '<i data-lucide="check" style="width:12px;height:12px;"></i>';
                titleStatus.className = 'comm-check-status ready';
                titleStatus.innerText = 'Ready';
                // Update live preview title
                const prevTitle = document.getElementById('prev-title');
                if (prevTitle) prevTitle.innerText = titleVal;
            } else {
                titleIcon.className = 'comm-check-icon pending';
                titleIcon.innerHTML = '<i data-lucide="minus" style="width:12px;height:12px;"></i>';
                titleStatus.className = 'comm-check-status pending';
                titleStatus.innerText = 'Pending';
                const prevTitle = document.getElementById('prev-title');
                if (prevTitle) prevTitle.innerText = "If the deep actually used his power's in the finale:";
            }
        }

        const clipsIcon = document.getElementById('chk-clips-icon');
        const clipsStatus = document.getElementById('chk-clips-status');
        if (clipsIcon) {
            if (Ranking.clips.length > 0) {
                clipsIcon.className = 'comm-check-icon ready';
                clipsIcon.innerHTML = '<i data-lucide="check" style="width:12px;height:12px;"></i>';
                clipsStatus.className = 'comm-check-status ready';
                clipsStatus.innerText = 'Ready';
            } else {
                clipsIcon.className = 'comm-check-icon pending';
                clipsIcon.innerHTML = '<i data-lucide="minus" style="width:12px;height:12px;"></i>';
                clipsStatus.className = 'comm-check-status pending';
                clipsStatus.innerText = 'Pending';
            }
        }

        const sumClips = document.getElementById('sum-clips');
        const sumDur = document.getElementById('sum-dur');
        if (sumClips) sumClips.innerText = Ranking.clips.length;
        if (sumDur) {
            const total = Ranking.clips.reduce((a, c) => a + (c.end - c.start), 0);
            sumDur.innerText = total.toFixed(1) + 's';
        }
        if (window.refreshIcons) window.refreshIcons();
    },

    async saveAndContinue() {
        const title = document.getElementById('rank-title').value.trim();
        if (!title) { showToast('Please enter a Video Title', 'warning'); return; }
        if (Ranking.clips.length === 0) { showToast('Please add at least one clip', 'warning'); return; }

        try {
            const project = await API.createRanking({ title });
            
            const pJson = JSON.stringify({
                title,
                description: document.getElementById('rank-desc').value,
                clips: Ranking.clips,
                canvas: { width: 1080, height: 1920, fps: 30 },
                texts: [],
                shapes: [],
                audio: [],
            });
            await API.updateRanking(project.id, pJson);
            showToast('Project saved!', 'success');
            Router.navigate(`#/ranking/editor/${project.id}`);
        } catch (e) {
            showToast('Error: ' + e.message, 'error');
        }
    },

    // ── Editor Page ──────────────────────────────────────────────────────────
    editorState: {
        selectedType: null, // 'text', 'clip', 'caption', 'audio', 'effect'
        selectedId: null,
        currentTime: 0.0,
        isPlaying: false
    },

    async renderEditorPage(params) {
        const projectId = params.id;
        const main = document.getElementById('main-content');
        main.innerHTML = '<div class="loading text-center" style="padding:60px;">Loading editor...</div>';

        try {
            Ranking.currentProject = await API.getProject(projectId);
        } catch (e) {
            main.innerHTML = '<div class="empty-state"><h3>Project not found</h3></div>';
            return;
        }

        Ranking.currentProjectData = JSON.parse(Ranking.currentProject.project_json || '{}');
        
        // Ensure defaults
        if (!Ranking.currentProjectData.texts || Ranking.currentProjectData.texts.length === 0) {
            Ranking.currentProjectData.texts = [{
                id: 'text_1',
                text: Ranking.currentProjectData.title || "Main Title Overlay",
                font: 'Inter',
                size: 24,
                weight: 'Bold',
                align: 'center',
                y: 40
            }];
        }
        Ranking.currentProjectData.audio = Ranking.currentProjectData.audio || [];
        
        if (!Editor.activeTool || !['media', 'text', 'audio', 'layout', 'captions'].includes(Editor.activeTool)) {
            Editor.activeTool = 'layout';
        }

        Ranking.editorState.selectedType = null;
        Ranking.editorState.selectedId = null;

        Ranking._renderEditorUI();
    },

    selectObject(type, id) {
        Ranking.editorState.selectedType = type;
        Ranking.editorState.selectedId = id;
        if (type === 'text') Editor.activeTool = 'text';
        if (type === 'clip') Editor.activeTool = 'layout';
        Ranking._renderEditorUI();
    },

    updateObject(type, id, key, value) {
        const pData = Ranking.currentProjectData;
        if (type === 'text') {
            const txt = pData.texts.find(t => t.id === id);
            if (txt) txt[key] = value;
        } else if (type === 'project') {
            pData[key] = value;
        }
        Ranking._saveProject();
        Ranking._renderEditorUI();
    },

    async _saveProject() {
        try {
            await API.updateRanking(Ranking.currentProject.id, JSON.stringify(Ranking.currentProjectData));
        } catch (e) {
            console.error('Auto-save failed', e);
            showToast('Auto-save failed', 'error');
        }
    },

    switchEditorTab(tab) {
        Editor.activeTool = tab;
        Ranking.editorState.selectedType = null;
        Ranking.editorState.selectedId = null;
        Ranking._renderEditorUI();
    },

    _renderEditorUI() {
        const pData = Ranking.currentProjectData;
        const clips = pData.clips || [];
        const texts = pData.texts || [];
        const main = document.getElementById('main-content');

        // Timeline tracks rendering
        const totalDur = clips.reduce((a, cl) => a + (cl.end - cl.start), 0) || 10;
        
        const clipBlocks = clips.map((c, i) => {
            const clipDur = c.end - c.start;
            const offset = clips.slice(0, i).reduce((a, cl) => a + (cl.end - cl.start), 0);
            const left = (offset / totalDur * 100).toFixed(1);
            const width = (clipDur / totalDur * 100).toFixed(1);
            const isSelected = Ranking.editorState.selectedType === 'clip' && Ranking.editorState.selectedId === c.id;
            return `<div onclick="Ranking.selectObject('clip', '${c.id || i}')" class="rk-clip-block" style="left:${left}%;width:${width}%; border-color:${isSelected ? 'var(--accent-primary)' : 'var(--border-light)'}">#${c.rank} ${c.label || ''} <span style="position:absolute;right:8px;font-weight:400;opacity:0.8;">${clipDur.toFixed(1)}s</span></div>`;
        }).join('');

        const textBlocks = texts.map((t, i) => {
            const isSelected = Ranking.editorState.selectedType === 'text' && Ranking.editorState.selectedId === t.id;
            return `<div onclick="Ranking.selectObject('text', '${t.id}')" class="rk-clip-block text" style="left:0%;width:100%; border-color:${isSelected ? 'var(--accent-primary)' : 'var(--border-light)'}">${t.text}</div>`;
        }).join('');

        // Canvas Text rendering
        const canvasTexts = texts.map(t => {
            const isSelected = Ranking.editorState.selectedType === 'text' && Ranking.editorState.selectedId === t.id;
            return `
                <div onclick="Ranking.selectObject('text', '${t.id}')" style="position:absolute; top:${t.y}px; left:16px; right:16px; text-align:${t.align}; font-family:'${t.font}', sans-serif; font-size:${t.size}px; font-weight:${t.weight === 'Bold' ? 800 : 600}; color:white; border:${isSelected ? '2px dashed var(--accent-primary)' : '2px dashed transparent'}; padding:16px; border-radius:8px; cursor:pointer;">
                    ${t.text}
                    ${isSelected ? `
                        <!-- Floating Text Toolbar -->
                        <div style="position:absolute; top:-40px; left:50%; transform:translateX(-50%); background:var(--bg-card); border:1px solid var(--border-light); border-radius:8px; padding:6px; display:flex; gap:6px; z-index:50;">
                            <button title="Edit Text" style="background:transparent;border:none;color:white;cursor:pointer;"><i data-lucide="type" style="width:14px;height:14px;"></i></button>
                            <button title="Move Up" onclick="event.stopPropagation();Ranking.updateObject('text', '${t.id}', 'y', Math.max(0, ${t.y} - 10))" style="background:transparent;border:none;color:white;cursor:pointer;"><i data-lucide="arrow-up" style="width:14px;height:14px;"></i></button>
                            <button title="Move Down" onclick="event.stopPropagation();Ranking.updateObject('text', '${t.id}', 'y', ${t.y} + 10)" style="background:transparent;border:none;color:white;cursor:pointer;"><i data-lucide="arrow-down" style="width:14px;height:14px;"></i></button>
                            <button title="Delete" style="background:transparent;border:none;color:var(--danger);cursor:pointer;"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        main.innerHTML = `
            <div class="page-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
                <div>
                    <h1 style="font-size:20px;"><i data-lucide="video" class="inline-icon" style="color:var(--accent-primary);"></i> Video Ranking Editor</h1>
                    <p style="color:var(--text-muted); font-size:13px; margin-top:2px;">Create stunning ranked list videos that engage and perform.</p>
                </div>
                <div style="display:flex; gap:16px; align-items:center;">
                    <button class="btn" style="background:transparent; border:none; color:var(--text-muted);"><i data-lucide="undo" style="width:16px;height:16px;"></i></button>
                    <button class="btn" style="background:transparent; border:none; color:var(--text-muted);"><i data-lucide="redo" style="width:16px;height:16px;"></i></button>
                    <div style="width:1px; height:20px; background:var(--border-light);"></div>
                    <select class="form-select" style="margin:0; padding:6px 24px 6px 12px; height:auto; font-size:12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light);">
                        <option>9:16</option>
                    </select>
                    <select class="form-select" style="margin:0; padding:6px 24px 6px 12px; height:auto; font-size:12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light);">
                        <option>100%</option>
                    </select>
                    <div style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:600; background:rgba(139,92,246,0.1); border:1px solid rgba(139,92,246,0.3); border-radius:6px; padding:4px 10px; color:var(--accent-primary-hover);">
                        <div style="width:16px;height:16px;border-radius:8px;background:var(--accent-primary);"></div> Snap On
                    </div>
                    <div style="width:1px; height:20px; background:var(--border-light);"></div>
                    <button class="btn btn-secondary" style="font-size:13px;"><i data-lucide="play" style="width:14px;height:14px;"></i> Preview</button>
                    <button class="btn-gradient" style="font-size:13px; padding:8px 24px;" onclick="Ranking.renderProject('${Ranking.currentProject.id}')"><i data-lucide="upload" style="width:14px;height:14px;"></i> Export</button>
                </div>
            </div>

            <div class="rk-editor-layout">
                <!-- 1. Left Vertical Tool Rail -->
                <div class="rk-tool-rail">
                    <button class="rk-rail-btn ${Editor.activeTool === 'layout' ? 'active' : ''}" onclick="Ranking.switchEditorTab('layout')"><i data-lucide="layout-template"></i> <span>Layout</span></button>
                    <button class="rk-rail-btn ${Editor.activeTool === 'text' ? 'active' : ''}" onclick="Ranking.switchEditorTab('text')"><i data-lucide="type"></i> <span>Text</span></button>
                    <button class="rk-rail-btn ${Editor.activeTool === 'media' ? 'active' : ''}" onclick="Ranking.switchEditorTab('media')"><i data-lucide="image"></i> <span>Media</span></button>
                    <button class="rk-rail-btn ${Editor.activeTool === 'audio' ? 'active' : ''}" onclick="Ranking.switchEditorTab('audio')"><i data-lucide="music"></i> <span>Audio</span></button>
                    <button class="rk-rail-btn ${Editor.activeTool === 'captions' ? 'active' : ''}" onclick="Ranking.switchEditorTab('captions')"><i data-lucide="message-square"></i> <span>Captions</span></button>
                    <button class="rk-rail-btn" style="opacity:0.5;cursor:not-allowed"><i data-lucide="zap"></i> <span>Motion</span></button>
                    <button class="rk-rail-btn" style="opacity:0.5;cursor:not-allowed"><i data-lucide="shield"></i> <span>Branding</span></button>
                </div>

                <!-- 2. Center Canvas -->
                <div class="rk-editor-canvas" onclick="if(event.target.classList.contains('rk-editor-canvas')) Ranking.selectObject(null, null)">
                    <div style="position:absolute; top:16px; left:20px; color:var(--text-muted); font-size:12px; display:flex; align-items:center; gap:8px;">
                        <i data-lucide="move" style="width:14px;height:14px;"></i> Canvas Preview
                    </div>

                    <div class="rk-canvas-frame">
                        ${canvasTexts}

                        <div style="position:absolute; top:35%; width:100%; height:30%; background:linear-gradient(45deg, #1e1e2e, #2d2d44); display:flex; align-items:center; justify-content:center; overflow:hidden;">
                            ${clips.length > 0 && clips[0].media_id ? `
                                <video id="editor-preview-video" controls loop style="width:100%;height:100%;object-fit:cover;">
                                    <source src="" type="video/mp4">
                                </video>
                            ` : `
                                <i data-lucide="image" style="width:48px;height:48px;color:rgba(255,255,255,0.1);"></i>
                            `}
                        </div>

                        <div style="position:absolute; bottom:25%; left:50%; transform:translateX(-50%); width:48px; height:48px; background:var(--accent-primary); border:2px solid white; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:24px; font-weight:800; color:white; box-shadow:0 4px 12px rgba(0,0,0,0.5);">#1</div>
                    </div>

                    <!-- Playback Control Bar -->
                    <div class="rk-playback-bar">
                        <i data-lucide="play" style="width:20px;height:20px;fill:white;cursor:pointer;"></i>
                        <div style="font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--text-muted);width:80px;">00:00.0 / ${totalDur.toFixed(1)}</div>
                        <div style="flex:1;height:4px;background:rgba(255,255,255,0.1);border-radius:2px;position:relative;">
                            <div style="position:absolute;left:0;top:0;height:100%;width:35%;background:var(--accent-primary);border-radius:2px;"></div>
                            <div style="position:absolute;left:35%;top:-4px;width:12px;height:12px;background:var(--accent-primary);border-radius:50%;box-shadow:0 0 10px rgba(139,92,246,0.5);cursor:pointer;"></div>
                        </div>
                    </div>
                </div>

                <!-- 3. Right Inspector Panel -->
                <div class="rk-inspector">
                    ${Ranking._getPanelHtml(Editor.activeTool)}
                </div>

                <!-- 4. Bottom Timeline -->
                <div class="rk-timeline-panel">
                    <div class="rk-timeline-toolbar">
                        <div style="display:flex; gap:12px; align-items:center;">
                            <button class="btn btn-secondary" style="font-size:12px;padding:4px 10px;"><i data-lucide="plus" style="width:14px;height:14px;"></i> Add Track</button>
                            <i data-lucide="music" style="width:14px;height:14px;color:var(--text-muted);"></i>
                            <i data-lucide="scissors" style="width:14px;height:14px;color:var(--text-muted);"></i>
                        </div>
                        <div style="display:flex; align-items:center; gap:8px; font-size:12px; font-weight:600; color:var(--accent-primary-hover); cursor:pointer;">
                            <i data-lucide="activity" style="width:16px;height:16px;"></i> Auto Beat Sync
                        </div>
                        <div style="display:flex; gap:16px; align-items:center;">
                            <div style="display:flex; align-items:center; gap:6px; font-size:11px; font-weight:600;"><div style="width:12px;height:12px;border-radius:6px;background:var(--accent-primary);"></div> Snap On</div>
                            <i data-lucide="zoom-out" style="width:14px;height:14px;color:var(--text-muted);"></i>
                            <input type="range" style="width:60px;" min="0" max="100" value="50">
                            <i data-lucide="zoom-in" style="width:14px;height:14px;color:var(--text-muted);"></i>
                        </div>
                    </div>
                    
                    <div class="rk-timeline-tracks">
                        <!-- Ruler -->
                        <div style="height:24px;border-bottom:1px solid rgba(255,255,255,0.05);display:flex;margin-left:180px;position:relative;">
                            <div style="position:absolute;left:0;top:0;height:100%;width:1px;background:var(--accent-primary);box-shadow:0 0 10px var(--accent-primary);z-index:20;left:35%;">
                                <svg style="position:absolute;top:0;left:-5px;fill:var(--accent-primary);" width="11" height="12" viewBox="0 0 11 12"><path d="M0 0h11v8L5.5 12 0 8V0z"/></svg>
                            </div>
                        </div>

                        <!-- Tracks -->
                        <div class="rk-track-row">
                            <div class="rk-track-header">
                                <i data-lucide="play" style="width:14px;height:14px;fill:var(--text-muted);"></i> Ranking Clips
                                <div style="margin-left:auto;display:flex;gap:6px;">
                                    <i data-lucide="eye" style="width:14px;height:14px;"></i>
                                    <i data-lucide="lock" style="width:14px;height:14px;"></i>
                                </div>
                            </div>
                            <div class="rk-track-content">
                                ${clipBlocks}
                            </div>
                        </div>

                        <div class="rk-track-row">
                            <div class="rk-track-header">
                                <i data-lucide="type" style="width:14px;height:14px;"></i> Text Overlay
                                <div style="margin-left:auto;display:flex;gap:6px;">
                                    <i data-lucide="eye" style="width:14px;height:14px;"></i>
                                    <i data-lucide="lock" style="width:14px;height:14px;"></i>
                                </div>
                            </div>
                            <div class="rk-track-content">
                                ${textBlocks}
                            </div>
                        </div>

                        <div class="rk-track-row">
                            <div class="rk-track-header">
                                <i data-lucide="message-square" style="width:14px;height:14px;"></i> Captions
                                <div style="margin-left:auto;display:flex;gap:6px;">
                                    <i data-lucide="eye" style="width:14px;height:14px;"></i>
                                    <i data-lucide="lock" style="width:14px;height:14px;"></i>
                                </div>
                            </div>
                            <div class="rk-track-content">
                                <div class="rk-clip-block text" style="left:0%;width:15%;">If the deep</div>
                                <div class="rk-clip-block text" style="left:16%;width:10%;">actually</div>
                                <div class="rk-clip-block text" style="left:27%;width:15%;">used his</div>
                                <div class="rk-clip-block text" style="left:43%;width:12%;">power's</div>
                            </div>
                        </div>

                        <div class="rk-track-row">
                            <div class="rk-track-header">
                                <i data-lucide="music" style="width:14px;height:14px;"></i> Audio
                                <div style="margin-left:auto;display:flex;gap:6px;">
                                    <i data-lucide="eye" style="width:14px;height:14px;"></i>
                                    <i data-lucide="lock" style="width:14px;height:14px;"></i>
                                </div>
                            </div>
                            <div class="rk-track-content" style="background-image:repeating-linear-gradient(90deg, transparent, transparent 49px, rgba(255,255,255,0.02) 49px, rgba(255,255,255,0.02) 50px);">
                                <div class="rk-clip-block text" style="left:0%;width:100%;background:rgba(255,255,255,0.05);border-color:var(--border-light);display:flex;align-items:center;padding:0;">
                                    <span style="padding:0 8px;">Upbeat Energy Track.mp3</span>
                                    <svg viewBox="0 0 100 20" preserveAspectRatio="none" style="flex:1;height:100%;fill:rgba(139,92,246,0.5);"><path d="M0,10 L2,5 L4,15 L6,8 L8,12 L10,2 L12,18 L14,7 L16,13 L18,4 L20,16 L22,9 L24,11 L26,3 L28,17 L30,6 L32,14 L34,5 L36,15 L38,8 L40,12 L42,1 L44,19 L46,7 L48,13 L50,4 L52,16 L54,9 L56,11 L58,3 L60,17 L62,6 L64,14 L66,5 L68,15 L70,8 L72,12 L74,2 L76,18 L78,7 L80,13 L82,4 L84,16 L86,9 L88,11 L90,3 L92,17 L94,6 L96,14 L98,5 L100,10 Z"/></svg>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        `;
        
        if (clips.length > 0 && clips[0].media_id) {
            API.getMedia(clips[0].media_id).then(media => {
                const vid = document.getElementById('editor-preview-video');
                if (vid && !vid.src.includes(media.file_path)) { 
                    vid.src = media.file_path; 
                }
            });
        }
        
        if (window.refreshIcons) window.refreshIcons();
    },

    _getPanelHtml(tab) {
        const pData = Ranking.currentProjectData;
        const clips = pData.clips || [];
        const totalDur = clips.reduce((a, c) => a + (c.end - c.start), 0).toFixed(1);
        
        if (tab === 'layout' || (!Ranking.editorState.selectedType && tab !== 'text')) {
            return `
                <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:16px;">Project Settings</div>
                
                <label class="rk-label">TITLE</label>
                <div style="position:relative;margin-bottom:20px;">
                    <input type="text" class="rk-input" style="height:36px;font-size:13px;" value="${pData.title}" onchange="Ranking.updateObject('project', null, 'title', this.value)" />
                </div>

                <label class="rk-label">RESOLUTION</label>
                <select class="form-select" style="margin-bottom:20px;">
                    <option selected>1080 × 1920 (9:16)</option>
                    <option>720 × 1280 (9:16)</option>
                </select>

                <label class="rk-label">THEME STYLE</label>
                <div class="rk-theme-grid" style="margin-bottom:24px;">
                    <div class="rk-theme-card active">
                        <div style="font-size:18px;font-weight:800;color:white;text-shadow:0 0 10px var(--accent-primary);">Aa</div>
                        <div style="font-size:11px;font-weight:600;margin-top:8px;color:var(--accent-primary-hover);">Neon Purple</div>
                        <i data-lucide="check-circle" style="position:absolute;top:-6px;right:-6px;width:16px;height:16px;fill:var(--accent-primary);color:white;background:var(--bg-card);border-radius:50%;"></i>
                    </div>
                    <div class="rk-theme-card">
                        <div style="font-size:18px;font-weight:800;color:white;text-shadow:0 0 10px #0ea5e9;">Aa</div>
                        <div style="font-size:11px;font-weight:600;margin-top:8px;color:var(--text-muted);">Deep Blue</div>
                    </div>
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                    <label class="rk-label" style="margin:0;">CLIP LIBRARY</label>
                    <span style="font-size:11px;color:var(--text-muted);">${clips.length} clip${clips.length===1?'':'s'} · ${totalDur}s</span>
                </div>
                
                <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
                    ${clips.map(c => `
                        <div style="display:flex;align-items:center;gap:12px;background:var(--bg-input);padding:8px;border-radius:8px;border:1px solid var(--border-light);cursor:pointer;" onclick="Ranking.selectObject('clip', '${c.id}')">
                            <div style="background:var(--accent-primary);color:white;width:24px;height:24px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;">#${c.rank}</div>
                            <div style="flex:1;overflow:hidden;">
                                <div style="font-size:12px;font-weight:600;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;">${c.label}</div>
                                <div style="font-size:10px;color:var(--text-muted);">${(c.end-c.start).toFixed(1)}s</div>
                            </div>
                            <i data-lucide="more-vertical" style="width:14px;height:14px;color:var(--text-muted);"></i>
                        </div>
                    `).join('')}
                </div>
                
                <button class="btn btn-secondary w-full" style="border:1px dashed var(--border-light);background:transparent;"><i data-lucide="plus" style="width:14px;height:14px;"></i> Add Clip</button>
            `;
        } 
        else if (tab === 'text' || Ranking.editorState.selectedType === 'text') {
            const txtId = Ranking.editorState.selectedId || (pData.texts.length > 0 ? pData.texts[0].id : null);
            const txt = pData.texts.find(t => t.id === txtId) || { text: '', font: 'Inter', size: 48, align: 'center' };

            return `
                <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:16px;">Text Properties</div>
                
                <label class="rk-label">TEXT CONTENT</label>
                <textarea class="rk-input" style="height:80px;font-size:13px;margin-bottom:20px;resize:none;" onchange="Ranking.updateObject('text', '${txtId}', 'text', this.value)">${txt.text}</textarea>

                <div style="display:flex;gap:12px;margin-bottom:16px;">
                    <div style="flex:2;">
                        <label class="rk-label">FONT</label>
                        <select class="form-select" style="height:36px;font-size:13px;" onchange="Ranking.updateObject('text', '${txtId}', 'font', this.value)">
                            <option ${txt.font === 'Poppins' ? 'selected' : ''}>Poppins</option>
                            <option ${txt.font === 'Inter' ? 'selected' : ''}>Inter</option>
                        </select>
                    </div>
                    <div style="flex:1;">
                        <label class="rk-label">WEIGHT</label>
                        <select class="form-select" style="height:36px;font-size:13px;" onchange="Ranking.updateObject('text', '${txtId}', 'weight', this.value)">
                            <option ${txt.weight === 'SemiBold' ? 'selected' : ''}>SemiBold</option>
                            <option ${txt.weight === 'Bold' ? 'selected' : ''}>Bold</option>
                        </select>
                    </div>
                </div>

                <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;">
                    <div style="font-size:16px;font-weight:700;">Aa</div>
                    <input type="range" style="flex:1;" min="12" max="120" value="${txt.size}" onchange="Ranking.updateObject('text', '${txtId}', 'size', parseInt(this.value))">
                    <div style="font-size:16px;font-weight:800;">Aa</div>
                    <div style="background:var(--bg-input);border:1px solid var(--border-light);border-radius:6px;padding:4px 8px;font-size:12px;">${txt.size}</div>
                </div>

                <div style="display:flex;gap:8px;margin-bottom:24px;">
                    <button class="btn btn-secondary" style="flex:1;height:36px;${txt.align === 'left' ? 'background:var(--accent-primary);border-color:var(--accent-primary);color:white;' : ''}" onclick="Ranking.updateObject('text', '${txtId}', 'align', 'left')"><i data-lucide="align-left" style="width:14px;height:14px;"></i></button>
                    <button class="btn btn-secondary" style="flex:1;height:36px;${txt.align === 'center' ? 'background:var(--accent-primary);border-color:var(--accent-primary);color:white;' : ''}" onclick="Ranking.updateObject('text', '${txtId}', 'align', 'center')"><i data-lucide="align-center" style="width:14px;height:14px;"></i></button>
                    <button class="btn btn-secondary" style="flex:1;height:36px;${txt.align === 'right' ? 'background:var(--accent-primary);border-color:var(--accent-primary);color:white;' : ''}" onclick="Ranking.updateObject('text', '${txtId}', 'align', 'right')"><i data-lucide="align-right" style="width:14px;height:14px;"></i></button>
                </div>
                
                <button class="btn-secondary w-full" style="height:44px;margin-bottom:16px;" onclick="Ranking.selectObject(null, null)">
                    Done Editing Text
                </button>
            `;
        }
        else {
            return `<div class="text-muted text-center" style="margin-top:40px;">Select an item in the canvas or timeline to edit its properties.</div>`;
        }
    },

    async renderProject(projectId) {
        showToast('Rendering ranking video...', 'info');
        try {
            // Save state one last time before export
            await Ranking._saveProject();
            
            const result = await API.renderProject(projectId);
            showToast('Video exported: ' + result.filename, 'success');
            showModal('Export Complete', `
                <p>Your ranked list video has been exported!</p>
                <p class="text-muted mt-16">File: <strong>${result.filename}</strong></p>
                <div class="mt-24 flex gap-12">
                    <button class="btn btn-primary" onclick="Router.navigate('#/exports');closeModal();">
                        <i data-lucide="film" style="width:16px;height:16px;"></i> View Exports
                    </button>
                    <button class="btn btn-secondary" onclick="closeModal()">Close</button>
                </div>
            `);
        } catch (e) {
            showToast('Render failed: ' + e.message, 'error');
        }
    }
};
