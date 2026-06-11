/**
 * settings.js - Settings page for configuring the application.
 */

const Settings = {
    async render() {
        const main = document.getElementById('main-content');
        main.innerHTML = '<div class="loading text-center" style="padding:60px;">Loading settings...</div>';

        let settings = {};
        let health = {};
        try {
            settings = await API.getSettings();
            health = await API.health();
        } catch (e) {
            main.innerHTML = '<div class="empty-state"><h3>Could not load settings</h3></div>';
            return;
        }

        main.innerHTML = `
            <div class="page-header">
                <h1><i data-lucide="settings" class="inline-icon"></i> Settings</h1>
                <p>Configure Shorts Studio Local</p>
            </div>

            <div class="card mb-24">
                <h3 style="font-size:16px;font-weight:600;margin-bottom:20px;">System Status</h3>
                <div class="flex gap-20" style="flex-wrap:wrap;">
                    <div>
                        <p class="text-sm text-muted">FFmpeg</p>
                        <p style="font-size:14px; display:flex; align-items:center; gap:6px; margin-top:4px;">
                            ${health.ffmpeg?.installed ? '<i data-lucide="check-circle" class="text-success" style="width:16px;height:16px;"></i> Installed' : '<i data-lucide="x-circle" class="text-danger" style="width:16px;height:16px;"></i> Not Found'}
                        </p>
                        ${health.ffmpeg?.version ? `<p class="text-sm text-muted" style="margin-top:4px;">${health.ffmpeg.version.substring(0, 50)}</p>` : ''}
                    </div>
                    <div>
                        <p class="text-sm text-muted">API Server</p>
                        <p style="font-size:14px; display:flex; align-items:center; gap:6px; margin-top:4px;">
                            <i data-lucide="check-circle" class="text-success" style="width:16px;height:16px;"></i> Running (v${health.version || '1.0.0'})
                        </p>
                    </div>
                </div>
            </div>

            <div class="card mb-24">
                <h3 style="font-size:16px;font-weight:600;margin-bottom:20px;">Paths & Directories</h3>
                <div class="form-group">
                    <label>FFmpeg Path</label>
                    <input class="form-input" id="set-ffmpeg" value="${settings.ffmpeg_path || 'ffmpeg'}" 
                           placeholder="ffmpeg (or full path like C:\\ffmpeg\\bin\\ffmpeg.exe)" />
                </div>
                <div class="form-group">
                    <label>Default Export Folder</label>
                    <input class="form-input" id="set-export-folder" value="${settings.export_folder || ''}" />
                </div>
            </div>

            <div class="card mb-24">
                <h3 style="font-size:16px;font-weight:600;margin-bottom:20px;">Default Export Settings</h3>
                <div class="flex gap-12">
                    <div class="form-group" style="flex:1;">
                        <label>Resolution</label>
                        <select class="form-select" id="set-resolution">
                            <option ${settings.default_resolution === '1080x1920' ? 'selected' : ''} value="1080x1920">1080 x 1920 (Full HD)</option>
                            <option ${settings.default_resolution === '720x1280' ? 'selected' : ''} value="720x1280">720 x 1280 (HD)</option>
                        </select>
                    </div>
                    <div class="form-group" style="flex:1;">
                        <label>Frame Rate</label>
                        <select class="form-select" id="set-fps">
                            <option ${settings.default_fps === '24' ? 'selected' : ''} value="24">24 FPS</option>
                            <option ${settings.default_fps === '30' ? 'selected' : ''} value="30">30 FPS</option>
                            <option ${settings.default_fps === '60' ? 'selected' : ''} value="60">60 FPS</option>
                        </select>
                    </div>
                </div>
            </div>

            <div class="card mb-24">
                <h3 style="font-size:16px;font-weight:600;margin-bottom:20px;">Defaults</h3>
                <div class="flex gap-12">
                    <div class="form-group" style="flex:1;">
                        <label>Default Caption Style</label>
                        <select class="form-select" id="set-caption-style">
                            <option ${settings.default_caption_style === 'white_stroke' ? 'selected' : ''} value="white_stroke">White + Black Stroke</option>
                            <option ${settings.default_caption_style === 'center_yellow' ? 'selected' : ''} value="center_yellow">Yellow Center</option>
                            <option ${settings.default_caption_style === 'bottom_white' ? 'selected' : ''} value="bottom_white">Bottom White</option>
                            <option ${settings.default_caption_style === 'random_color' ? 'selected' : ''} value="random_color">Random Color</option>
                        </select>
                    </div>
                    <div class="form-group" style="flex:1;">
                        <label>Default Voice</label>
                        <select class="form-select" id="set-voice">
                            <option>Loading voices...</option>
                        </select>
                    </div>
                </div>
            </div>

            <div class="card mb-24">
                <h3 style="font-size:16px;font-weight:600;margin-bottom:20px;">Performance</h3>
                <div class="form-group">
                    <label>Processing Mode</label>
                    <select class="form-select" id="set-gpu">
                        <option ${settings.gpu_mode === 'cpu' ? 'selected' : ''} value="cpu">CPU Only</option>
                        <option ${settings.gpu_mode === 'gpu' ? 'selected' : ''} value="gpu">GPU (Coming Soon)</option>
                    </select>
                    <p class="text-sm text-muted" style="margin-top:6px;">GPU acceleration will be available in a future update.</p>
                </div>
                <div class="form-group">
                    <label>
                        <input type="checkbox" id="set-cleanup" ${settings.auto_cleanup_temp === 'true' ? 'checked' : ''} />
                        Auto-cleanup temp folder after export
                    </label>
                </div>
            </div>

            <button class="btn btn-primary btn-lg" onclick="Settings.save()">
                <i data-lucide="save" style="width:18px;height:18px;"></i> Save Settings
            </button>
        `;
        if (window.refreshIcons) window.refreshIcons();
        Settings._loadVoicesIntoSelect('set-voice', settings.default_voice);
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
        } catch (e) {
            console.error('Failed to load voices:', e);
        }
    },

    async save() {
        const data = {
            ffmpeg_path: document.getElementById('set-ffmpeg').value,
            export_folder: document.getElementById('set-export-folder').value,
            default_resolution: document.getElementById('set-resolution').value,
            default_fps: document.getElementById('set-fps').value,
            default_caption_style: document.getElementById('set-caption-style').value,
            default_voice: document.getElementById('set-voice').value,
            gpu_mode: document.getElementById('set-gpu').value,
            auto_cleanup_temp: document.getElementById('set-cleanup').checked ? 'true' : 'false',
        };

        try {
            await API.updateSettings(data);
            showToast('Settings saved!', 'success');
        } catch (e) {
            showToast('Error saving settings: ' + e.message, 'error');
        }
    },
};
