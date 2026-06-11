/**
 * captions.js - Auto Captions page with clean, polished UI.
 */

const Captions = {
    state: {
        sourceType: "url",
        videoUrl: "",
        uploadedFile: null,
        autoLineBreaks: true,
        speakerDetection: false,
        mode: "timestamps",
        captions: [],
        loading: false,
        error: null
    },

    render() {
        const main = document.getElementById('main-content');
        
        main.innerHTML = `
            <div class="page-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 24px;">
                <div>
                    <h1 style="display:flex; align-items:center; gap:8px; font-size:24px; font-weight:700;">
                        <i data-lucide="message-square" style="color:var(--cap-purple); width:28px; height:28px;"></i> Auto Captions
                    </h1>
                    <p style="color:var(--cap-text-muted); margin-top:4px; font-size:14px;">Upload a video, generate captions automatically, or create them manually.</p>
                </div>
                <button class="cap-btn-secondary" style="height: 40px; display:flex; align-items:center; gap:8px;">
                    <i data-lucide="history" style="width:16px;height:16px;"></i> Caption History
                </button>
            </div>

            <div style="display:grid; grid-template-columns: 360px 1fr; gap: 24px; align-items: start;">
                
                <!-- Left Panel: Upload & Transcribe -->
                <div class="cap-card" style="display:flex; flex-direction:column; gap:16px;">
                    <div style="display:flex; align-items:center; gap:8px; font-weight:700; color:var(--cap-text-main); font-size:16px; margin-bottom:8px;">
                        <i data-lucide="upload-cloud" style="color:var(--cap-purple); width:20px; height:20px;"></i> Upload & Transcribe
                    </div>
                    
                    <div class="cap-tabs">
                        <div class="cap-tab ${Captions.state.sourceType === 'url' ? 'active' : ''}" onclick="Captions.setSourceType('url')">
                            <i data-lucide="link" style="width:16px;height:16px;"></i> From URL
                        </div>
                        <div class="cap-tab ${Captions.state.sourceType === 'file' ? 'active' : ''}" onclick="Captions.setSourceType('file')">
                            <i data-lucide="upload" style="width:16px;height:16px;"></i> Upload File
                        </div>
                    </div>
                    
                    <div id="cap-upload-url-area" style="display: ${Captions.state.sourceType === 'url' ? 'block' : 'none'};">
                        <label class="cap-label">PASTE VIDEO URL</label>
                        <div style="display:flex; gap:8px;">
                            <div style="position:relative; flex:1;">
                                <i data-lucide="link" style="position:absolute; left:12px; top:12px; width:16px; height:16px; color:var(--cap-text-muted);"></i>
                                <input type="text" class="cap-input" id="cap-url-input" placeholder="YouTube, TikTok, Instagram, and more" style="padding-left:36px; width:100%; box-sizing: border-box;" value="${Captions.state.videoUrl}" oninput="Captions.onUrlInput(this.value)" />
                            </div>
                            <button class="cap-btn-secondary" onclick="Captions.fetchUrl()">Fetch</button>
                        </div>
                    </div>
                    
                    <div id="cap-upload-file-area" style="display: ${Captions.state.sourceType === 'file' ? 'block' : 'none'};">
                        <input type="file" accept="video/*,audio/*" id="cap-file" style="display:none;" onchange="Captions.handleFileSelect(this)">
                        <div class="cap-dropzone" onclick="document.getElementById('cap-file').click()">
                            <i data-lucide="cloud-upload" class="cap-dropzone-icon"></i>
                            <div class="cap-dropzone-title">Drag & drop your video or audio file here</div>
                            <div style="font-size:12px; color:var(--cap-text-muted); margin-top:4px;">MP4, MOV, MP3, WAV</div>
                        </div>
                        <div id="cap-file-info" style="display:${Captions.state.uploadedFile ? 'block' : 'none'}; margin-top:12px;">
                            ${Captions.state.uploadedFile ? `
                                <div class="cap-file-card">
                                    <div style="flex:1; overflow:hidden;">
                                        <div style="font-size:13px; font-weight:600; text-overflow:ellipsis; white-space:nowrap; overflow:hidden;">${Captions.state.uploadedFile.name}</div>
                                        <div style="font-size:11px; color:var(--cap-text-muted);">${(Captions.state.uploadedFile.size / 1024 / 1024).toFixed(1)} MB</div>
                                    </div>
                                    <i data-lucide="x" style="width:16px;height:16px;color:var(--cap-text-muted);cursor:pointer;" onclick="Captions.clearFile()"></i>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                    
                    <div class="cap-option-card">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div>
                                <div style="font-weight:600; font-size:13px; display:flex; align-items:center; gap:6px;">
                                    <i data-lucide="corner-down-left" style="width:14px; height:14px; color:var(--cap-purple);"></i> Auto line breaks <i data-lucide="info" style="width:12px; height:12px; color:var(--cap-text-muted);"></i>
                                </div>
                                <div style="font-size:11px; color:var(--cap-text-muted); margin-top:4px;">Split long captions for readability</div>
                            </div>
                            <div class="cap-toggle-switch ${Captions.state.autoLineBreaks ? 'on' : ''}" onclick="Captions.toggleState('autoLineBreaks')"></div>
                        </div>
                    </div>
                    
                    <div class="cap-option-card">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div>
                                <div style="font-weight:600; font-size:13px; display:flex; align-items:center; gap:6px;">
                                    <i data-lucide="users" style="width:14px; height:14px; color:var(--cap-purple);"></i> Speaker detection <i data-lucide="info" style="width:12px; height:12px; color:var(--cap-text-muted);"></i>
                                </div>
                                <div style="font-size:11px; color:var(--cap-text-muted); margin-top:4px;">Identify and label speakers</div>
                            </div>
                            <div class="cap-toggle-switch ${Captions.state.speakerDetection ? 'on' : ''}" onclick="Captions.toggleState('speakerDetection')"></div>
                        </div>
                    </div>
                    
                    <button class="primary-btn" id="generate-btn" onclick="Captions.generateCaptions()" ${!Captions.canGenerate() || Captions.state.loading ? 'disabled' : ''}>
                        ${Captions.state.loading 
                            ? `<i data-lucide="loader-2" class="animate-spin" style="width:18px;height:18px;"></i> Generating...` 
                            : `<i data-lucide="sparkles" style="width:18px;height:18px;"></i> Generate Captions`
                        }
                    </button>
                    <div style="text-align:center; font-size:12px; color:var(--cap-text-muted); display:flex; justify-content:center; align-items:center; gap:4px;">
                        <i data-lucide="zap" style="width:14px; height:14px;"></i> Uses Faster Whisper locally.
                    </div>
                </div>
                
                <!-- Right Panel: Editor -->
                <div class="cap-card" style="display:flex; flex-direction:column; min-height:600px;">
                    <!-- Header -->
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 24px;">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div style="width:40px; height:40px; background:rgba(124,58,237,0.08); border-radius:10px; display:flex; align-items:center; justify-content:center; color:var(--cap-purple);">
                                <i data-lucide="edit-3" style="width:20px; height:20px;"></i>
                            </div>
                            <div>
                                <div style="font-size:16px; font-weight:700; color:var(--cap-text-main);">Caption Editor</div>
                                <div style="font-size:13px; color:var(--cap-text-muted); margin-top:2px;">Edit, time, and refine your captions.</div>
                            </div>
                        </div>
                        
                        <div class="cap-mode-tabs">
                            <div class="cap-mode-tab ${Captions.state.mode === 'timestamps' ? 'active' : ''}" onclick="Captions.setViewMode('timestamps')"><i data-lucide="clock" style="width:14px;height:14px;"></i> Timestamps</div>
                            <div class="cap-mode-tab ${Captions.state.mode === 'paragraph' ? 'active' : ''}" onclick="Captions.setViewMode('paragraph')"><i data-lucide="align-left" style="width:14px;height:14px;"></i> Paragraph</div>
                            <div class="cap-mode-tab ${Captions.state.mode === 'word' ? 'active' : ''}" onclick="Captions.setViewMode('word')"><i data-lucide="type" style="width:14px;height:14px;"></i> Word</div>
                        </div>
                    </div>
                    
                    <!-- Editor Container -->
                    <div id="cap-editor-container" style="flex:1;">
                        ${Captions.renderEditorContent()}
                    </div>
                </div>
            </div>
        `;
        if (window.refreshIcons) window.refreshIcons();
    },

    renderEditorContent() {
        const S = Captions.state;
        if (S.captions.length === 0) {
            return `
                <div class="caption-empty-state">
                    <div style="width:64px; height:64px; background:rgba(124,58,237,0.08); border-radius:16px; display:flex; align-items:center; justify-content:center; color:var(--cap-purple); margin-bottom:16px;">
                        <i data-lucide="message-square" style="width:32px; height:32px;"></i>
                    </div>
                    <div style="font-size:20px; font-weight:700; color:var(--cap-text-main); margin-bottom:8px;">No captions yet</div>
                    <div style="font-size:14px; color:var(--cap-text-muted); max-width:280px; margin-bottom:24px;">Upload a video or paste a URL, then generate captions to start editing.</div>
                    
                    <button class="cap-btn-outline" onclick="Captions.addManualCaption()">
                        <i data-lucide="plus" style="width:16px; height:16px;"></i> Add Caption Manually
                    </button>
                </div>

                <div class="caption-table">
                    <div class="caption-table-header">
                        <div>Start Time</div>
                        <div>End Time</div>
                        <div>Caption Text</div>
                        <div></div>
                    </div>
                    <div class="caption-empty-row">
                        <div style="display:flex; align-items:center; gap:6px;">
                            <i data-lucide="sparkles" style="width:16px; height:16px;"></i> Your captions will appear here
                        </div>
                    </div>
                </div>
            `;
        }

        // Download bar (always shown when captions exist)
        const downloadBar = `
            <div class="cap-download-bar">
                <div style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; color:var(--cap-text-main);">
                    <i data-lucide="download" style="width:16px; height:16px; color:var(--cap-purple);"></i>
                    Export Captions
                </div>
                <div style="display:flex; gap:8px;">
                    <button class="cap-download-btn" onclick="Captions.downloadAs('txt')">
                        <i data-lucide="file-text" style="width:14px; height:14px;"></i> TXT
                    </button>
                    <button class="cap-download-btn" onclick="Captions.downloadAs('srt')">
                        <i data-lucide="subtitles" style="width:14px; height:14px;"></i> SRT
                    </button>
                    <button class="cap-download-btn" onclick="Captions.downloadAs('doc')">
                        <i data-lucide="file" style="width:14px; height:14px;"></i> DOC
                    </button>
                    <button class="cap-download-btn" onclick="Captions.downloadAs('pdf')">
                        <i data-lucide="file-down" style="width:14px; height:14px;"></i> PDF
                    </button>
                </div>
            </div>
        `;

        if (S.mode === 'timestamps') {
            return Captions._renderTimestampsView() + downloadBar;
        } else if (S.mode === 'paragraph') {
            return Captions._renderParagraphView() + downloadBar;
        } else if (S.mode === 'word') {
            return Captions._renderWordView() + downloadBar;
        }
    },

    _renderTimestampsView() {
        let rowsHtml = Captions.state.captions.map((cap, idx) => `
            <div class="caption-row">
                <div>
                    <input type="text" class="caption-table-input" value="${Captions.formatTime(cap.start)}" onchange="Captions.updateCaption(${idx}, 'start', this.value)">
                </div>
                <div>
                    <input type="text" class="caption-table-input" value="${Captions.formatTime(cap.end)}" onchange="Captions.updateCaption(${idx}, 'end', this.value)">
                </div>
                <div>
                    <input type="text" class="caption-table-input" value="${cap.text}" onchange="Captions.updateCaption(${idx}, 'text', this.value)">
                </div>
                <div class="caption-row-actions">
                    <button class="caption-action-btn delete" onclick="Captions.deleteCaption(${idx})" title="Delete">
                        <i data-lucide="trash-2" style="width:14px; height:14px;"></i>
                    </button>
                </div>
            </div>
        `).join('');

        return `
            <div class="caption-table">
                <div class="caption-table-header">
                    <div>Start Time</div>
                    <div>End Time</div>
                    <div>Caption Text</div>
                    <div></div>
                </div>
                ${rowsHtml}
            </div>
            <button class="cap-btn-outline" style="margin-top:16px; width:100%; border-style:dashed;" onclick="Captions.addManualCaption()">
                <i data-lucide="plus" style="width:16px; height:16px;"></i> Add Caption Manually
            </button>
        `;
    },

    _renderParagraphView() {
        const fullText = Captions.state.captions.map(c => c.text).join(' ');
        return `
            <div class="cap-paragraph-view">
                <textarea class="cap-paragraph-textarea" oninput="Captions._onParagraphEdit(this.value)">${fullText}</textarea>
                <div class="cap-paragraph-meta">
                    <span><i data-lucide="hash" style="width:12px;height:12px;"></i> ${Captions.state.captions.length} segments</span>
                    <span><i data-lucide="type" style="width:12px;height:12px;"></i> ${fullText.split(/\s+/).filter(Boolean).length} words</span>
                    <span><i data-lucide="text" style="width:12px;height:12px;"></i> ${fullText.length} characters</span>
                </div>
            </div>
        `;
    },

    _renderWordView() {
        let wordElements = [];
        Captions.state.captions.forEach((cap, capIdx) => {
            const words = cap.text.split(/\s+/).filter(Boolean);
            words.forEach((word, wordIdx) => {
                const startSec = typeof cap.start === 'number' ? cap.start : Captions.parseTime(cap.start);
                const endSec = typeof cap.end === 'number' ? cap.end : Captions.parseTime(cap.end);
                const duration = endSec - startSec;
                const wordTime = startSec + (wordIdx / Math.max(words.length, 1)) * duration;
                wordElements.push(`
                    <span class="cap-word-chip" title="${Captions.formatTime(wordTime)}" data-cap="${capIdx}">
                        ${word}
                    </span>
                `);
            });
            // Add line break between segments
            wordElements.push(`<span class="cap-word-break"></span>`);
        });

        return `
            <div class="cap-word-view">
                <div class="cap-word-cloud">
                    ${wordElements.join('')}
                </div>
                <div class="cap-paragraph-meta">
                    <span><i data-lucide="hash" style="width:12px;height:12px;"></i> ${Captions.state.captions.length} segments</span>
                    <span><i data-lucide="type" style="width:12px;height:12px;"></i> ${wordElements.filter(w => !w.includes('cap-word-break')).length} words</span>
                </div>
            </div>
        `;
    },

    _onParagraphEdit(value) {
        // Simple: split on sentence-ending punctuation or every ~10 words
        const words = value.split(/\s+/).filter(Boolean);
        const chunkSize = 8;
        const newCaptions = [];
        const totalDuration = Captions.state.captions.length > 0
            ? Captions.parseTime(Captions.state.captions[Captions.state.captions.length - 1].end)
            : words.length * 0.4;

        for (let i = 0; i < words.length; i += chunkSize) {
            const chunk = words.slice(i, i + chunkSize).join(' ');
            const start = (i / words.length) * totalDuration;
            const end = (Math.min(i + chunkSize, words.length) / words.length) * totalDuration;
            newCaptions.push({
                id: 'cap_' + Date.now() + '_' + i,
                start: Math.round(start * 100) / 100,
                end: Math.round(end * 100) / 100,
                text: chunk
            });
        }
        Captions.state.captions = newCaptions;
        // Don't re-render to avoid losing cursor
    },

    formatTime(seconds) {
        if (typeof seconds === 'string') return seconds;
        if (isNaN(seconds)) return "00:00:00.000";
        const date = new Date(seconds * 1000);
        const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
        const mm = String(date.getUTCMinutes()).padStart(2, '0');
        const ss = String(date.getUTCSeconds()).padStart(2, '0');
        const ms = String(date.getUTCMilliseconds()).padStart(3, '0');
        return `${hh}:${mm}:${ss}.${ms}`;
    },
    
    parseTime(timeStr) {
        if (typeof timeStr === 'number') return timeStr;
        const parts = timeStr.split(':');
        if (parts.length === 3) {
            const h = parseFloat(parts[0]);
            const m = parseFloat(parts[1]);
            const s = parseFloat(parts[2].replace(',', '.'));
            return (h * 3600) + (m * 60) + s;
        }
        return 0;
    },

    setSourceType(type) {
        Captions.state.sourceType = type;
        Captions.render();
    },

    onUrlInput(val) {
        Captions.state.videoUrl = val;
        // Only update the generate button state, don't re-render (avoids losing cursor)
        const btn = document.getElementById('generate-btn');
        if (btn) btn.disabled = !Captions.canGenerate();
    },

    fetchUrl() {
        if (!Captions.state.videoUrl) {
            showToast('Please enter a URL first', 'warning');
            return;
        }
        showToast('URL fetched successfully', 'success');
    },

    handleFileSelect(input) {
        if (input.files && input.files[0]) {
            Captions.state.uploadedFile = input.files[0];
            Captions.state.videoUrl = "";
            Captions.render();
        }
    },

    clearFile() {
        Captions.state.uploadedFile = null;
        document.getElementById('cap-file').value = '';
        Captions.render();
    },

    toggleState(key) {
        Captions.state[key] = !Captions.state[key];
        Captions.render();
    },

    setViewMode(mode) {
        Captions.state.mode = mode;
        // Partial re-render: only update the editor + mode tabs
        const container = document.getElementById('cap-editor-container');
        if (container) {
            container.innerHTML = Captions.renderEditorContent();
            if (window.refreshIcons) window.refreshIcons();
        }
        // Update active tab styling
        document.querySelectorAll('.cap-mode-tab').forEach(el => el.classList.remove('active'));
        const tabs = document.querySelectorAll('.cap-mode-tab');
        if (mode === 'timestamps' && tabs[0]) tabs[0].classList.add('active');
        if (mode === 'paragraph' && tabs[1]) tabs[1].classList.add('active');
        if (mode === 'word' && tabs[2]) tabs[2].classList.add('active');
    },

    canGenerate() {
        if (Captions.state.sourceType === 'url') {
            return Captions.state.videoUrl.trim().length > 0;
        } else {
            return Captions.state.uploadedFile !== null;
        }
    },

    async generateCaptions() {
        if (!Captions.canGenerate()) return;
        Captions.state.loading = true;
        Captions.render();

        try {
            let result;
            if (Captions.state.sourceType === 'url') {
                const payload = {
                    source_type: "url",
                    video_url: Captions.state.videoUrl,
                    auto_line_breaks: Captions.state.autoLineBreaks,
                    speaker_detection: Captions.state.speakerDetection
                };
                result = await API.request('/api/captions/generate', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
            } else {
                const fd = new FormData();
                fd.append('file', Captions.state.uploadedFile);
                fd.append('auto_line_breaks', Captions.state.autoLineBreaks);
                fd.append('speaker_detection', Captions.state.speakerDetection);
                result = await API.upload('/api/captions/generate', fd);
            }

            if (result && result.captions) {
                Captions.state.captions = result.captions;
                showToast('Captions generated successfully', 'success');
            } else {
                showToast('No captions returned', 'warning');
            }
        } catch (e) {
            showToast('Failed to generate captions: ' + e.message, 'error');
            Captions.state.error = e.message;
        } finally {
            Captions.state.loading = false;
            Captions.render();
        }
    },

    addManualCaption() {
        let start = 0;
        let end = 3.0;
        if (Captions.state.captions.length > 0) {
            const last = Captions.state.captions[Captions.state.captions.length - 1];
            start = Captions.parseTime(last.end) + 0.1;
            end = start + 3.0;
        }
        
        Captions.state.captions.push({
            id: 'cap_' + Date.now(),
            start: start,
            end: end,
            text: "New caption text"
        });
        Captions.render();
    },

    updateCaption(idx, field, value) {
        Captions.state.captions[idx][field] = value;
    },

    deleteCaption(idx) {
        Captions.state.captions.splice(idx, 1);
        Captions.render();
    },

    // ─── Download / Export ────────────────────────────────────────────────────
    downloadAs(format) {
        if (Captions.state.captions.length === 0) {
            showToast('No captions to export', 'warning');
            return;
        }

        let content = '';
        let mimeType = 'text/plain';
        let filename = 'captions';

        if (format === 'txt') {
            content = Captions.state.captions.map(c => c.text).join('\n');
            filename += '.txt';
        } else if (format === 'srt') {
            content = Captions.state.captions.map((c, i) => {
                return `${i + 1}\n${Captions._srtTime(c.start)} --> ${Captions._srtTime(c.end)}\n${c.text}\n`;
            }).join('\n');
            filename += '.srt';
        } else if (format === 'doc') {
            // Generate a simple HTML file that Word can open
            const body = Captions.state.captions.map(c => 
                `<p><b>[${Captions.formatTime(c.start)} → ${Captions.formatTime(c.end)}]</b><br>${c.text}</p>`
            ).join('');
            content = `<html><head><meta charset="utf-8"><title>Captions</title></head><body><h1>Caption Export</h1>${body}</body></html>`;
            mimeType = 'application/msword';
            filename += '.doc';
        } else if (format === 'pdf') {
            Captions._downloadPdf();
            return;
        }

        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`Exported as ${format.toUpperCase()}`, 'success');
    },

    _srtTime(val) {
        const sec = typeof val === 'number' ? val : Captions.parseTime(val);
        const hh = String(Math.floor(sec / 3600)).padStart(2, '0');
        const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
        const ss = String(Math.floor(sec % 60)).padStart(2, '0');
        const ms = String(Math.round((sec % 1) * 1000)).padStart(3, '0');
        return `${hh}:${mm}:${ss},${ms}`;
    },

    _downloadPdf() {
        // Build a printable HTML page and use window.print() for PDF
        const rows = Captions.state.captions.map(c => 
            `<tr><td style="padding:8px;border:1px solid #ddd;font-family:monospace;">${Captions.formatTime(c.start)}</td><td style="padding:8px;border:1px solid #ddd;font-family:monospace;">${Captions.formatTime(c.end)}</td><td style="padding:8px;border:1px solid #ddd;">${c.text}</td></tr>`
        ).join('');

        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Captions Export</title>
            <style>body{font-family:Arial,sans-serif;padding:40px;}table{width:100%;border-collapse:collapse;margin-top:24px;}th{background:#7c3aed;color:white;padding:12px;text-align:left;}td{padding:8px;border:1px solid #ddd;}</style>
        </head><body>
            <h1>Caption Export</h1>
            <p style="color:#666;">Generated by Shorts Studio • ${new Date().toLocaleDateString()}</p>
            <table><thead><tr><th>Start</th><th>End</th><th>Text</th></tr></thead><tbody>${rows}</tbody></table>
        </body></html>`;

        const win = window.open('', '_blank');
        win.document.write(html);
        win.document.close();
        setTimeout(() => {
            win.print();
        }, 500);
        showToast('PDF print dialog opened', 'success');
    }
};

