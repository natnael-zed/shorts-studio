/**
 * commentary.js - Video Commentary input and editor pages.
 * Redesigned with premium dark SaaS layout and step-based workflow.
 */

const Commentary = {
    projectId: null,
    sourceMediaId: null,
    uploadMode: 'url',
    captionStyle: 'white_stroke',
    speakingStyle: 'natural',

    // ── Input Page ───────────────────────────────────────────────────────────
    async renderInputPage() {
        Commentary.sourceMediaId = null;
        const main = document.getElementById('main-content');

        const generateWavebars = () => {
            let bars = '';
            for (let i = 0; i < 60; i++) {
                const h = Math.random() * 40 + 8;
                const hue = 250 + Math.random() * 30;
                bars += `<div style="width:3px;height:${h}px;background:hsl(${hue}, 80%, 60%);border-radius:2px;opacity:0.5;"></div>`;
            }
            return bars;
        };

        main.innerHTML = `
            <div class="page-header" style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <h1><i data-lucide="mic" class="inline-icon" style="color:var(--accent-primary);"></i> Video Commentary</h1>
                    <p style="color:var(--text-muted); margin-top:4px;">Add a video link or upload your file, write your script, and generate a professional commentary.</p>
                </div>
                <button class="btn btn-secondary" style="font-size:13px;"><i data-lucide="history" style="width:16px;height:16px;"></i> Project History</button>
            </div>

            <div class="vo-layout">
                <!-- ═══ LEFT COLUMN ═══ -->
                <div style="display:flex; flex-direction:column; gap:24px;">
                    
                    <!-- Step 1: Video Source -->
                    <div class="vo-card">
                        <div class="vo-card-header">
                            <div class="comm-step-badge">1</div>
                            Video Source
                            <i data-lucide="info" style="width:14px;height:14px;color:var(--text-muted);margin-left:auto;cursor:pointer;"></i>
                        </div>

                        <div class="cap-tabs">
                            <div class="cap-tab active" id="comm-tab-url" onclick="Commentary.setUploadMode('url')">
                                <i data-lucide="link" style="width:14px;height:14px;"></i> From URL
                            </div>
                            <div class="cap-tab" id="comm-tab-file" onclick="Commentary.setUploadMode('file')">
                                <i data-lucide="upload" style="width:14px;height:14px;"></i> Upload File
                            </div>
                        </div>

                        <div id="comm-url-area">
                            <div class="cap-url-box">
                                <div style="position:relative; flex:1;">
                                    <i data-lucide="link" style="position:absolute;left:12px;top:14px;width:16px;height:16px;color:var(--text-muted);"></i>
                                    <input type="text" class="cap-url-input" id="comm-link" placeholder="Paste YouTube, TikTok or other video link" style="padding-left:36px;width:100%;" />
                                </div>
                                <button class="cap-btn-fetch" onclick="Commentary.previewLink()">Fetch</button>
                            </div>
                            <div id="link-preview-area"></div>
                        </div>

                        <div id="comm-file-area" style="display:none;">
                            <input type="file" accept="video/*" id="comm-video" style="display:none;" onchange="Commentary.handleVideoUpload(this)">
                            <div class="cap-dropzone" onclick="document.getElementById('comm-video').click()">
                                <i data-lucide="cloud-upload" class="cap-dropzone-icon"></i>
                                <div class="cap-dropzone-title">Drag & drop your video here, or click to browse</div>
                                <div class="cap-dropzone-subtitle">MP4, MOV, MKV, WEBM, AVI up to 5GB</div>
                            </div>
                        </div>

                        <div id="comm-file-card-container"></div>
                    </div>

                    <!-- Step 2: Script & Voice -->
                    <div class="vo-card">
                        <div class="vo-card-header">
                            <div class="comm-step-badge">2</div>
                            Script & Voice
                        </div>

                        <label class="vo-label">COMMENTARY TITLE</label>
                        <input type="text" class="cap-url-input" id="comm-title" placeholder="Welcome Back! Staying Ahead in a Fast-Paced World" style="width:100%;margin-bottom:20px;" />

                        <label class="vo-label">SCRIPT</label>
                        <div class="vo-textarea-wrapper" style="margin-bottom:20px;">
                            <textarea id="comm-script" placeholder="Write your commentary script here..." oninput="Commentary.updateCharCount()" style="border-radius:var(--border-radius-sm);background:var(--bg-input);border:1px solid var(--border-light);color:var(--text-primary);padding:16px;padding-bottom:40px;width:100%;resize:vertical;min-height:120px;font-size:14px;line-height:1.6;transition:border-color var(--transition-fast);" onfocus="this.style.borderColor='var(--accent-primary)';this.style.boxShadow='inset 0 0 0 1px var(--accent-primary)'" onblur="this.style.borderColor='var(--border-light)';this.style.boxShadow='none'"></textarea>
                            <div class="vo-char-count">
                                <span id="comm-char-count">0 / 5000</span>
                                <i data-lucide="check-circle" style="color:var(--success);width:14px;height:14px;"></i>
                            </div>
                        </div>

                        <div style="display:flex;gap:16px;margin-bottom:20px;">
                            <div style="flex:1;">
                                <label class="vo-label">VOICE</label>
                                <select class="vo-custom-select" id="comm-voice" style="margin-bottom:0;">
                                    <option>Loading voices...</option>
                                </select>
                            </div>
                            <div style="flex:1;">
                                <label class="vo-label">LANGUAGE</label>
                                <select class="vo-custom-select" id="comm-lang" style="margin-bottom:0;">
                                    <option value="en">English (US)</option>
                                    <option value="en-GB">English (UK)</option>
                                    <option value="es">Spanish</option>
                                    <option value="fr">French</option>
                                    <option value="ar">Arabic</option>
                                    <option value="am">Amharic</option>
                                </select>
                            </div>
                        </div>

                        <label class="vo-label">SPEAKING STYLE</label>
                        <div class="comm-chips">
                            <div class="comm-chip active" onclick="Commentary.setChip(this, 'natural')"><i data-lucide="smile" style="width:12px;height:12px;"></i> Natural</div>
                            <div class="comm-chip" onclick="Commentary.setChip(this, 'energetic')"><i data-lucide="zap" style="width:12px;height:12px;"></i> Energetic</div>
                            <div class="comm-chip" onclick="Commentary.setChip(this, 'dramatic')"><i data-lucide="flame" style="width:12px;height:12px;"></i> Dramatic</div>
                            <div class="comm-chip" onclick="Commentary.setChip(this, 'calm')"><i data-lucide="moon" style="width:12px;height:12px;"></i> Calm</div>
                            <div class="comm-chip" onclick="Commentary.setChip(this, 'conversational')"><i data-lucide="message-circle" style="width:12px;height:12px;"></i> Conversational</div>
                        </div>

                        <div class="vo-speed-header">
                            <label class="vo-label" style="margin:0;">SPEED</label>
                            <span class="vo-speed-value" id="comm-speed-display">1.25x</span>
                        </div>
                        <input type="range" id="comm-speed-slider" class="vo-speed-slider" min="0.5" max="2.0" step="0.05" value="1.25" oninput="Commentary.updateSpeed(this.value)">
                        <div class="vo-speed-pills" style="margin-bottom:20px;">
                            <div class="vo-speed-pill" onclick="Commentary.updateSpeed('0.75')">0.75x</div>
                            <div class="vo-speed-pill" onclick="Commentary.updateSpeed('1.00')">1.0x</div>
                            <div class="vo-speed-pill active" onclick="Commentary.updateSpeed('1.25')">1.25x</div>
                            <div class="vo-speed-pill" onclick="Commentary.updateSpeed('1.50')">1.5x</div>
                            <div class="vo-speed-pill" onclick="Commentary.updateSpeed('2.00')">2.0x</div>
                        </div>

                        <div class="cap-toggle-row">
                            <div class="cap-toggle-info">
                                <h4><i data-lucide="volume-x" style="width:14px;height:14px;color:var(--text-muted);"></i> Mute original audio during voiceover</h4>
                                <p>Silence video audio when commentary plays</p>
                            </div>
                            <div class="cap-toggle-switch on" id="comm-mute-toggle" onclick="this.classList.toggle('on')"></div>
                        </div>
                    </div>

                    <!-- Step 3: Caption Settings -->
                    <div class="vo-card">
                        <div class="vo-card-header">
                            <div class="comm-step-badge">3</div>
                            Caption Settings
                        </div>

                        <label class="vo-label">CAPTION STYLE</label>
                        <div class="cap-styles-grid" style="margin-bottom:20px;">
                            <div class="cap-style-card active" onclick="Commentary.setCaptionStyle(this, 'white_stroke')">
                                <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px;line-height:1.3;">
                                    <span class="cap-style-preview white-black" style="font-size:12px;">The quick brown<br>fox jumps over<br>the lazy dog</span>
                                </div>
                                <div class="cap-style-name">White + Black Stroke</div>
                            </div>
                            <div class="cap-style-card" onclick="Commentary.setCaptionStyle(this, 'center_yellow')">
                                <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px;line-height:1.3;">
                                    <span style="font-size:12px;font-weight:800;background:#facc15;color:#000;display:inline;">The quick brown<br>fox jumps over<br>the lazy dog</span>
                                </div>
                                <div class="cap-style-name">Yellow Highlight</div>
                            </div>
                            <div class="cap-style-card" onclick="Commentary.setCaptionStyle(this, 'minimal')">
                                <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px;line-height:1.3;">
                                    <span style="font-size:12px;font-weight:500;color:white;">The quick brown<br>fox jumps over<br>the lazy dog</span>
                                </div>
                                <div class="cap-style-name">Minimal</div>
                            </div>
                        </div>

                        <div class="cap-toggle-row">
                            <div class="cap-toggle-info">
                                <h4>Auto-generate captions</h4>
                                <p>Automatically create captions from the generated commentary.</p>
                            </div>
                            <div class="cap-toggle-switch on" id="comm-auto-captions-toggle" onclick="this.classList.toggle('on')"></div>
                        </div>
                    </div>
                </div>

                <!-- ═══ RIGHT COLUMN ═══ -->
                <div style="display:flex; flex-direction:column; gap:24px;">

                    <!-- Output Preview -->
                    <div class="vo-card">
                        <div class="vo-card-header">
                            <i data-lucide="monitor-play"></i> Output Preview
                        </div>

                        <div class="cap-video-preview" id="comm-video-preview">
                            <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:56px;height:56px;background:rgba(255,255,255,0.15);border-radius:50%;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px);cursor:pointer;">
                                <i data-lucide="play" style="width:28px;height:28px;fill:white;color:white;margin-left:4px;"></i>
                            </div>
                            <div class="cap-video-controls">
                                <i data-lucide="play" style="width:16px;height:16px;cursor:pointer;fill:white;"></i>
                                <span style="font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;">0:00 / 2:13</span>
                                <div style="flex:1;height:4px;background:rgba(255,255,255,0.3);border-radius:2px;position:relative;">
                                    <div style="position:absolute;left:0;top:0;height:100%;width:0%;background:var(--accent-primary);border-radius:2px;"></div>
                                    <div style="position:absolute;left:0%;top:-4px;width:12px;height:12px;background:var(--accent-primary);border-radius:50%;box-shadow:0 0 10px rgba(139,92,246,0.5);"></div>
                                </div>
                                <i data-lucide="volume-2" style="width:16px;height:16px;cursor:pointer;"></i>
                                <i data-lucide="settings" style="width:16px;height:16px;cursor:pointer;"></i>
                                <i data-lucide="maximize" style="width:16px;height:16px;cursor:pointer;"></i>
                            </div>
                        </div>

                        <!-- Waveform -->
                        <div class="comm-waveform-container">
                            <div class="comm-waveform-header">
                                <span style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;">
                                    <i data-lucide="audio-waveform" style="width:16px;height:16px;color:var(--accent-primary);"></i> Commentary Waveform
                                </span>
                                <span style="font-size:12px;color:var(--text-muted);font-variant-numeric:tabular-nums;">02:13</span>
                            </div>
                            <div class="comm-waveform-bars">${generateWavebars()}</div>
                        </div>

                        <!-- Metadata Stats -->
                        <div class="comm-stats-grid">
                            <div class="comm-stat-card">
                                <div class="comm-stat-label">Duration</div>
                                <div class="comm-stat-value" id="comm-stat-duration">--:--</div>
                            </div>
                            <div class="comm-stat-card">
                                <div class="comm-stat-label">Voice</div>
                                <div class="comm-stat-value" id="comm-stat-voice">--</div>
                            </div>
                            <div class="comm-stat-card">
                                <div class="comm-stat-label">Language</div>
                                <div class="comm-stat-value" id="comm-stat-lang">English (US)</div>
                            </div>
                            <div class="comm-stat-card">
                                <div class="comm-stat-label">Captions</div>
                                <div class="comm-stat-value" id="comm-stat-captions">On</div>
                            </div>
                        </div>
                    </div>

                    <!-- Ready to Continue -->
                    <div class="vo-card">
                        <div class="vo-card-header">
                            <div class="comm-step-badge" style="background:var(--success);">
                                <i data-lucide="check" style="width:14px;height:14px;"></i>
                            </div>
                            Ready to Continue
                        </div>

                        <div class="comm-checklist">
                            <div class="comm-check-item">
                                <div class="comm-check-icon pending" id="comm-chk-video-icon"><i data-lucide="minus" style="width:12px;height:12px;"></i></div>
                                <div class="comm-check-label">Video Source</div>
                                <div class="comm-check-value" id="comm-chk-video-val">No file</div>
                                <div class="comm-check-status pending" id="comm-chk-video-status">Pending</div>
                            </div>
                            <div class="comm-check-item">
                                <div class="comm-check-icon pending" id="comm-chk-script-icon"><i data-lucide="minus" style="width:12px;height:12px;"></i></div>
                                <div class="comm-check-label">Script</div>
                                <div class="comm-check-value" id="comm-chk-script-val">0 characters</div>
                                <div class="comm-check-status pending" id="comm-chk-script-status">Pending</div>
                            </div>
                            <div class="comm-check-item">
                                <div class="comm-check-icon ready" id="comm-chk-voice-icon"><i data-lucide="check" style="width:12px;height:12px;"></i></div>
                                <div class="comm-check-label">Voice</div>
                                <div class="comm-check-value" id="comm-chk-voice-val">Loading...</div>
                                <div class="comm-check-status ready" id="comm-chk-voice-status">Ready</div>
                            </div>
                            <div class="comm-check-item">
                                <div class="comm-check-icon ready" id="comm-chk-captions-icon"><i data-lucide="check" style="width:12px;height:12px;"></i></div>
                                <div class="comm-check-label">Captions</div>
                                <div class="comm-check-value" id="comm-chk-captions-val">White + Black Stroke</div>
                                <div class="comm-check-status ready" id="comm-chk-captions-status">On</div>
                            </div>
                        </div>

                        <div style="margin-top:24px;">
                            <button class="btn-gradient" style="margin-bottom:12px;" onclick="Commentary.saveAndContinue()">
                                <i data-lucide="arrow-right" style="width:18px;height:18px;"></i> Save & Continue to Editor
                            </button>
                            <div style="display:flex;gap:12px;">
                                <button class="btn btn-secondary" style="flex:1;padding:14px;" onclick="Commentary.previewCommentary()">
                                    <i data-lucide="play" style="width:14px;height:14px;"></i> Preview Commentary
                                </button>
                                <button class="btn btn-secondary" style="flex:1;padding:14px;" onclick="Router.navigate('#/dashboard')">
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        if (window.refreshIcons) window.refreshIcons();
        Commentary._loadVoicesIntoSelect('comm-voice');

        // Live update checklist when script changes
        const scriptEl = document.getElementById('comm-script');
        if (scriptEl) {
            scriptEl.addEventListener('input', () => Commentary.updateChecklist());
        }
    },

    // ── UI Interaction Helpers ────────────────────────────────────────────────
    setUploadMode(mode) {
        Commentary.uploadMode = mode;
        document.getElementById('comm-tab-url').classList.toggle('active', mode === 'url');
        document.getElementById('comm-tab-file').classList.toggle('active', mode === 'file');
        document.getElementById('comm-url-area').style.display = mode === 'url' ? 'block' : 'none';
        document.getElementById('comm-file-area').style.display = mode === 'file' ? 'block' : 'none';
    },

    setChip(el, style) {
        Commentary.speakingStyle = style;
        document.querySelectorAll('.comm-chip').forEach(c => c.classList.remove('active'));
        el.classList.add('active');
    },

    setCaptionStyle(el, style) {
        Commentary.captionStyle = style;
        document.querySelectorAll('.cap-style-card').forEach(c => c.classList.remove('active'));
        el.classList.add('active');

        const nameMap = { 'white_stroke': 'White + Black Stroke', 'center_yellow': 'Yellow Highlight', 'minimal': 'Minimal' };
        const chkVal = document.getElementById('comm-chk-captions-val');
        if (chkVal) chkVal.innerText = nameMap[style] || style;
    },

    updateCharCount() {
        const script = document.getElementById('comm-script');
        const count = script ? script.value.length : 0;
        const el = document.getElementById('comm-char-count');
        if (el) el.innerText = `${count} / 5000`;
        Commentary.updateChecklist();
    },

    updateSpeed(val) {
        const value = parseFloat(val).toFixed(2);
        document.getElementById('comm-speed-slider').value = value;
        document.getElementById('comm-speed-display').innerText = value + 'x';
        document.querySelectorAll('.vo-speed-pill').forEach(pill => {
            if (parseFloat(pill.innerText).toFixed(2) === value) {
                pill.classList.add('active');
            } else {
                pill.classList.remove('active');
            }
        });
    },

    updateChecklist() {
        const script = document.getElementById('comm-script');
        const scriptLen = script ? script.value.trim().length : 0;

        // Script check
        const scriptIcon = document.getElementById('comm-chk-script-icon');
        const scriptVal = document.getElementById('comm-chk-script-val');
        const scriptStatus = document.getElementById('comm-chk-script-status');
        if (scriptLen > 0) {
            scriptIcon.className = 'comm-check-icon ready';
            scriptIcon.innerHTML = '<i data-lucide="check" style="width:12px;height:12px;"></i>';
            scriptVal.innerText = `${scriptLen} characters`;
            scriptStatus.className = 'comm-check-status ready';
            scriptStatus.innerText = 'Ready';
        } else {
            scriptIcon.className = 'comm-check-icon pending';
            scriptIcon.innerHTML = '<i data-lucide="minus" style="width:12px;height:12px;"></i>';
            scriptVal.innerText = '0 characters';
            scriptStatus.className = 'comm-check-status pending';
            scriptStatus.innerText = 'Pending';
        }

        // Video check
        const videoIcon = document.getElementById('comm-chk-video-icon');
        const videoStatus = document.getElementById('comm-chk-video-status');
        if (Commentary.sourceMediaId) {
            videoIcon.className = 'comm-check-icon ready';
            videoIcon.innerHTML = '<i data-lucide="check" style="width:12px;height:12px;"></i>';
            videoStatus.className = 'comm-check-status ready';
            videoStatus.innerText = 'Ready';
        }

        if (window.refreshIcons) window.refreshIcons();
    },

    previewCommentary() {
        showToast('Preview is available after saving and entering the editor.', 'info');
    },

    // ── Link / Upload ────────────────────────────────────────────────────────
    async previewLink() {
        const url = document.getElementById('comm-link').value.trim();
        if (!url) return;
        const area = document.getElementById('link-preview-area');
        area.innerHTML = '<p class="loading text-muted" style="margin-top:12px;"><i data-lucide="loader-2" class="inline-icon animate-spin"></i> Fetching link info...</p>';
        if (window.refreshIcons) window.refreshIcons();

        try {
            const preview = await API.linkPreview(url);
            let platformIcon = 'link';
            if (preview.platform === 'youtube') platformIcon = 'youtube';
            if (preview.platform === 'tiktok') platformIcon = 'music-2';

            area.innerHTML = `
                <div class="cap-file-card" style="margin-top:12px;">
                    <div style="width:48px;height:48px;background:rgba(139,92,246,0.15);border-radius:10px;display:flex;align-items:center;justify-content:center;">
                        <i data-lucide="${platformIcon}" style="width:24px;height:24px;color:var(--accent-primary)"></i>
                    </div>
                    <div class="cap-file-info">
                        <div class="cap-file-name">${preview.platform?.toUpperCase() || 'LINK'}</div>
                        <div class="cap-file-meta">${preview.note || url}</div>
                    </div>
                    <i data-lucide="check-circle" class="cap-file-success"></i>
                </div>`;
        } catch (e) {
            area.innerHTML = '<p class="text-muted" style="margin-top:8px;"><i data-lucide="alert-circle" class="text-danger inline-icon"></i> Could not load preview</p>';
        }
        if (window.refreshIcons) window.refreshIcons();
    },

    async handleVideoUpload(input) {
        const file = input.files[0];
        if (!file) return;

        const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
        const container = document.getElementById('comm-file-card-container');
        container.innerHTML = `
            <div class="cap-file-card">
                <div class="cap-file-thumb">
                    <div style="width:100%;height:100%;background:var(--accent-gradient);opacity:0.8;display:flex;align-items:center;justify-content:center;">
                        <i data-lucide="loader-2" class="animate-spin" style="width:16px;height:16px;color:white;"></i>
                    </div>
                </div>
                <div class="cap-file-info">
                    <div class="cap-file-name">${file.name}</div>
                    <div class="cap-file-meta">${sizeMB} MB · Uploading...</div>
                </div>
            </div>
        `;
        if (window.refreshIcons) window.refreshIcons();

        try {
            const media = await API.uploadMedia(file);
            Commentary.sourceMediaId = media.id;

            const dur = media.duration ? `${Math.floor(media.duration / 60).toString().padStart(2, '0')}:${Math.floor(media.duration % 60).toString().padStart(2, '0')}` : '--:--';

            container.innerHTML = `
                <div class="cap-file-card">
                    <div class="cap-file-thumb" style="position:relative;">
                        <div style="width:100%;height:100%;background:var(--accent-gradient);opacity:0.8;"></div>
                        <span style="position:absolute;bottom:2px;right:4px;font-size:9px;font-weight:700;color:white;background:rgba(0,0,0,0.6);padding:1px 4px;border-radius:3px;">${dur}</span>
                    </div>
                    <div class="cap-file-info">
                        <div class="cap-file-name">${file.name}</div>
                        <div class="cap-file-meta">MP4 · ${media.width}x${media.height} · ${sizeMB} MB · ${dur}</div>
                    </div>
                    <i data-lucide="check-circle" class="cap-file-success"></i>
                    <i data-lucide="x" style="width:16px;height:16px;color:var(--text-muted);cursor:pointer;margin-left:8px;" onclick="Commentary.clearFile()"></i>
                </div>
            `;

            // Update checklist & stats
            document.getElementById('comm-chk-video-val').innerText = file.name;
            document.getElementById('comm-stat-duration').innerText = dur;
            Commentary.updateChecklist();
        } catch (e) {
            container.innerHTML = `
                <div class="cap-file-card" style="border-color:var(--danger);">
                    <div class="cap-file-info">
                        <div class="cap-file-name" style="color:var(--danger);">Upload failed</div>
                        <div class="cap-file-meta">${e.message}</div>
                    </div>
                </div>`;
        }
        if (window.refreshIcons) window.refreshIcons();
    },

    clearFile() {
        Commentary.sourceMediaId = null;
        document.getElementById('comm-file-card-container').innerHTML = '';
        document.getElementById('comm-video').value = '';
        document.getElementById('comm-chk-video-val').innerText = 'No file';
        Commentary.updateChecklist();
    },

    // ── Save & Continue ──────────────────────────────────────────────────────
    async saveAndContinue() {
        const title = document.getElementById('comm-title').value.trim();
        if (!title) { showToast('Please enter a title', 'warning'); return; }

        try {
            const project = await API.createCommentary({
                title,
                script: document.getElementById('comm-script').value,
                reference_link: document.getElementById('comm-link').value,
            });

            const muteToggle = document.getElementById('comm-mute-toggle');
            const autoCaptionsToggle = document.getElementById('comm-auto-captions-toggle');

            const pJson = JSON.stringify({
                title,
                script: document.getElementById('comm-script').value,
                reference_link: document.getElementById('comm-link').value,
                source_media_id: Commentary.sourceMediaId,
                voice: document.getElementById('comm-voice').value,
                language: document.getElementById('comm-lang').value,
                speaking_style: Commentary.speakingStyle,
                speed: parseFloat(document.getElementById('comm-speed-slider').value),
                mute_original: muteToggle ? muteToggle.classList.contains('on') : true,
                caption_style: Commentary.captionStyle,
                auto_captions: autoCaptionsToggle ? autoCaptionsToggle.classList.contains('on') : false,
                trim_start: 0,
                trim_end: 0,
                canvas: { width: 1080, height: 1920, fps: 30 },
                texts: [],
                shapes: [],
                audio: [],
            });
            await API.updateCommentary(project.id, pJson);
            showToast('Project saved!', 'success');
            Router.navigate(`#/commentary/editor/${project.id}`);
        } catch (e) {
            showToast('Error: ' + e.message, 'error');
        }
    },

    // ── Editor Page (unchanged) ──────────────────────────────────────────────
    async renderEditorPage(params) {
        const projectId = params.id;
        const main = document.getElementById('main-content');
        main.innerHTML = '<div class="loading text-center" style="padding:60px;">Loading editor...</div>';

        let project;
        try {
            project = await API.getProject(projectId);
        } catch (e) {
            main.innerHTML = '<div class="empty-state"><h3>Project not found</h3></div>';
            return;
        }

        const pData = JSON.parse(project.project_json || '{}');

        main.innerHTML = `
            <div class="editor-layout">
                <div class="editor-toolbar">
                    <button class="toolbar-btn active" title="Media"><i data-lucide="film"></i></button>
                    <button class="toolbar-btn" title="Text"><i data-lucide="type"></i></button>
                    <button class="toolbar-btn" title="Captions"><i data-lucide="message-square"></i></button>
                    <button class="toolbar-btn" title="Arrows"><i data-lucide="arrow-up-right"></i></button>
                    <button class="toolbar-btn" title="Circles"><i data-lucide="circle"></i></button>
                    <button class="toolbar-btn" title="Audio"><i data-lucide="music"></i></button>
                </div>

                <div class="editor-canvas">
                    <div class="preview-container" id="comm-preview">
                        ${pData.source_media_id ? `
                            <video id="comm-video-player" controls style="width:100%;height:100%;object-fit:contain;">
                                <source src="" type="video/mp4" />
                            </video>
                        ` : `
                            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:var(--text-muted);">
                                <i data-lucide="mic" style="width:64px;height:64px;margin-bottom:16px;color:var(--accent-primary)"></i>
                                <h3 style="color:var(--text-secondary)">${project.name}</h3>
                                <p style="font-size:13px;margin-top:8px">No source video uploaded</p>
                            </div>
                        `}
                    </div>
                </div>

                <div class="editor-panel">
                    <h3>Commentary Settings</h3>
                    <div class="form-group">
                        <label>Script</label>
                        <textarea class="form-textarea" id="ed-comm-script" rows="5">${pData.script || ''}</textarea>
                    </div>
                    <div class="form-group">
                        <label>Voice</label>
                        <select class="form-select" id="ed-comm-voice">
                            <option>Loading voices...</option>
                        </select>
                    </div>
                    <button class="btn btn-secondary w-full mb-16" onclick="Commentary.generateVO('${projectId}')">
                        <i data-lucide="volume-2" style="width:16px;height:16px;"></i> Generate Voiceover
                    </button>
                    <div id="vo-status" class="text-sm text-muted mb-16"></div>

                    <h3 class="mt-24">Export</h3>
                    <button class="btn btn-primary w-full" onclick="Commentary.renderProject('${projectId}')">
                        <i data-lucide="film" style="width:16px;height:16px;"></i> Export MP4
                    </button>
                </div>

                <div class="editor-timeline">
                    <div class="timeline">
                        <div class="timeline-header">
                            <span class="flex items-center gap-8"><i data-lucide="clock" style="width:14px;height:14px;"></i> Commentary Timeline</span>
                        </div>
                        <div class="timeline-tracks">
                            <div class="timeline-track">
                                <div class="timeline-clip" style="left:0%;width:100%;background:var(--accent-primary)">
                                    ${project.name}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        if (pData.source_media_id) {
            try {
                const media = await API.getMedia(pData.source_media_id);
                const video = document.getElementById('comm-video-player');
                if (video) video.src = media.file_path;
            } catch (e) {
                console.error('Could not load source video:', e);
            }
        }
        if (window.refreshIcons) window.refreshIcons();
        Commentary._loadVoicesIntoSelect('ed-comm-voice', pData.voice);
    },

    async _loadVoicesIntoSelect(selectId, selectedValue = null) {
        try {
            const voices = await API.request('/api/voiceover/voices/list');
            const piperVoices = voices.filter(v => v.engine === 'piper');
            const edgeVoices = voices.filter(v => v.engine === 'edge');
            const sel = document.getElementById(selectId);
            if (!sel) return;
            sel.innerHTML = `
                <optgroup label="★ Premium Local (Piper TTS)">
                    ${piperVoices.map(v => `<option value="${v.id}" ${selectedValue === v.id ? 'selected' : ''}>${v.name}</option>`).join('')}
                </optgroup>
                <optgroup label="Cloud (Edge TTS)">
                    ${edgeVoices.map(v => `<option value="${v.id}" ${selectedValue === v.id ? 'selected' : ''}>${v.name}</option>`).join('')}
                </optgroup>
            `;

            // Update voice stat card
            if (piperVoices.length > 0) {
                const firstVoice = piperVoices[0];
                const statVoice = document.getElementById('comm-stat-voice');
                const chkVoice = document.getElementById('comm-chk-voice-val');
                if (statVoice) statVoice.innerText = firstVoice.name.split(' ')[0];
                if (chkVoice) chkVoice.innerText = firstVoice.name;
            }
        } catch (e) {
            console.error('Failed to load voices:', e);
        }
    },

    async generateVO(projectId) {
        const script = document.getElementById('ed-comm-script').value.trim();
        if (!script) { showToast('Write a script first', 'warning'); return; }
        const voice = document.getElementById('ed-comm-voice').value;
        const status = document.getElementById('vo-status');
        status.innerHTML = '<i data-lucide="loader-2" class="inline-icon animate-spin"></i> Generating voiceover...';
        if (window.refreshIcons) window.refreshIcons();

        try {
            const result = await API.generateVoiceover({
                project_id: projectId,
                script_text: script,
                voice_name: voice,
            });
            status.innerHTML = `<i data-lucide="check-circle" class="text-success inline-icon"></i> Voiceover generated (${result.duration.toFixed(1)}s) <audio controls src="${result.audio_path}" style="display:block;margin-top:8px;width:100%"></audio>`;
            showToast('Voiceover generated!', 'success');
        } catch (e) {
            status.innerHTML = `<i data-lucide="x-circle" class="text-danger inline-icon"></i> ` + e.message;
        }
        if (window.refreshIcons) window.refreshIcons();
    },

    async renderProject(projectId) {
        showToast('Rendering commentary video...', 'info');
        try {
            const result = await API.renderCommentary(projectId);
            showToast('Video exported: ' + result.filename, 'success');
            showModal('Export Complete', `
                <p>Your commentary video has been exported!</p>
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
    },
};
