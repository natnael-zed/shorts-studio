/**
 * api.js - Fetch wrappers for all Shorts Studio Local API endpoints.
 */

const API = {
    /** Generic fetch helper */
    async request(url, options = {}) {
        try {
            const resp = await fetch(url, {
                headers: { 'Content-Type': 'application/json', ...options.headers },
                ...options,
            });
            if (!resp.ok) {
                const err = await resp.json().catch(() => ({ detail: resp.statusText }));
                throw new Error(err.detail || `HTTP ${resp.status}`);
            }
            return await resp.json();
        } catch (e) {
            console.error(`API error [${url}]:`, e);
            throw e;
        }
    },

    /** Upload a file via FormData */
    async upload(url, formData) {
        const resp = await fetch(url, { method: 'POST', body: formData });
        if (!resp.ok) {
            const err = await resp.json().catch(() => ({ detail: resp.statusText }));
            throw new Error(err.detail || `HTTP ${resp.status}`);
        }
        return await resp.json();
    },

    // ── Health ────────────────────────────────────────────────
    health() { return this.request('/api/health'); },

    // ── Projects ─────────────────────────────────────────────
    getProjects() { return this.request('/api/projects'); },
    getProject(id) { return this.request(`/api/projects/${id}`); },
    createProject(data) {
        return this.request('/api/projects', { method: 'POST', body: JSON.stringify(data) });
    },
    updateProject(id, data) {
        return this.request(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    },
    deleteProject(id) {
        return this.request(`/api/projects/${id}`, { method: 'DELETE' });
    },
    duplicateProject(id) {
        return this.request(`/api/projects/${id}/duplicate`, { method: 'POST' });
    },

    // ── Media ────────────────────────────────────────────────
    uploadMedia(file, projectId = null) {
        const fd = new FormData();
        fd.append('file', file);
        if (projectId) fd.append('project_id', projectId);
        return this.upload('/api/media/upload', fd);
    },
    getMedia(id) { return this.request(`/api/media/${id}`); },
    deleteMedia(id) { return this.request(`/api/media/${id}`, { method: 'DELETE' }); },

    // ── Link Preview ─────────────────────────────────────────
    linkPreview(url) {
        return this.request('/api/link/preview', { method: 'POST', body: JSON.stringify({ url }) });
    },

    // ── Ranking ──────────────────────────────────────────────
    createRanking(data) {
        return this.request('/api/ranking/create', { method: 'POST', body: JSON.stringify(data) });
    },
    updateRanking(id, projectJson) {
        return this.request(`/api/ranking/${id}`, {
            method: 'PUT', body: JSON.stringify({ project_json: projectJson }),
        });
    },
    renderRanking(id) {
        return this.request(`/api/ranking/${id}/render`, { method: 'POST' });
    },

    // ── Commentary ───────────────────────────────────────────
    createCommentary(data) {
        return this.request('/api/commentary/create', { method: 'POST', body: JSON.stringify(data) });
    },
    updateCommentary(id, projectJson) {
        return this.request(`/api/commentary/${id}`, {
            method: 'PUT', body: JSON.stringify({ project_json: projectJson }),
        });
    },
    renderCommentary(id) {
        return this.request(`/api/commentary/${id}/render`, { method: 'POST' });
    },

    // ── Voiceover ────────────────────────────────────────────
    generateVoiceover(data) {
        return this.request('/api/voiceover/generate', { method: 'POST', body: JSON.stringify(data) });
    },
    getVoiceover(id) { return this.request(`/api/voiceover/${id}`); },
    getVoices() { return this.request('/api/voiceover/voices/list'); },

    // ── Captions ─────────────────────────────────────────────
    transcribeCaptions(file) {
        const fd = new FormData();
        fd.append('file', file);
        return this.upload('/api/captions/transcribe', fd);
    },
    transcribeMedia(mediaId) {
        return this.request('/api/captions/transcribe_media', {
            method: 'POST', body: JSON.stringify({ media_id: mediaId })
        });
    },
    generateCaptions(data) {
        return this.request('/api/captions/generate', { method: 'POST', body: JSON.stringify(data) });
    },
    updateCaption(id, data) {
        return this.request(`/api/captions/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    },
    getCaptionStyles() { return this.request('/api/captions/styles'); },

    // ── Exports ──────────────────────────────────────────────
    getExports() { return this.request('/api/exports'); },
    getExport(id) { return this.request(`/api/exports/${id}`); },
    deleteExport(id) { return this.request(`/api/exports/${id}`, { method: 'DELETE' }); },
    renderProject(id) { return this.request(`/api/render/${id}`, { method: 'POST' }); },

    // ── Settings ─────────────────────────────────────────────
    getSettings() { return this.request('/api/settings'); },
    updateSettings(data) {
        return this.request('/api/settings', { method: 'PUT', body: JSON.stringify(data) });
    },

    // ── Download ─────────────────────────────────────────────
    downloadInfo(url) {
        return this.request('/api/download/info', { method: 'POST', body: JSON.stringify({ url }) });
    },
    downloadStart(url) {
        return this.request('/api/download/start', { method: 'POST', body: JSON.stringify({ url }) });
    },
    downloadStatus(downloadId) {
        return this.request(`/api/download/${downloadId}/status`);
    },
    getDownloads() { return this.request('/api/downloads'); },
    deleteDownload(id) { return this.request(`/api/download/${id}`, { method: 'DELETE' }); },

    /** Poll download until completed or failed. Returns final status. */
    async pollDownload(downloadId, onProgress = null) {
        while (true) {
            const status = await this.downloadStatus(downloadId);
            if (onProgress) onProgress(status);
            if (status.status === 'completed' || status.status === 'failed') {
                return status;
            }
            await new Promise(r => setTimeout(r, 1500)); // poll every 1.5s
        }
    },

    // ── AI Generation ────────────────────────────────────────
    aiStatus() { return this.request('/api/ai/status'); },
    aiModels() { return this.request('/api/ai/models'); },
    aiScript(prompt, style = 'viral', model = null) {
        return this.request('/api/ai/script', {
            method: 'POST', body: JSON.stringify({ prompt, style, model }),
        });
    },
    aiCommentary(videoTitle, videoDescription = '', model = null) {
        return this.request('/api/ai/commentary', {
            method: 'POST', body: JSON.stringify({ video_title: videoTitle, video_description: videoDescription, model }),
        });
    },
    aiHooks(topic, count = 5, model = null) {
        return this.request('/api/ai/hooks', {
            method: 'POST', body: JSON.stringify({ topic, count, model }),
        });
    },
};
