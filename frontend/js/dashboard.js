/**
 * dashboard.js  ─  Full-featured Shorts Studio Dashboard
 * Fetches live data from FastAPI, handles loading/empty/error states,
 * polls the active jobs queue every 2 s, and navigates users to editor pages.
 */

const Dashboard = (() => {

    // ─── State ───────────────────────────────────────────────────────────────
    let _jobPollTimer = null;
    let _activeMenuEl = null;

    // ─── Helpers ─────────────────────────────────────────────────────────────
    function timeAgo(dateStr) {
        if (!dateStr) return '';
        const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
        const diff = Math.floor((Date.now() - d.getTime()) / 1000);
        if (diff < 60)   return `${diff}s ago`;
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return `${Math.floor(diff / 86400)}d ago`;
    }

    function fmtSize(bytes) {
        if (!bytes || bytes === 0) return '0 B';
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }

    function fmtDuration(secs) {
        if (!secs) return '';
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${String(s).padStart(2, '0')}`;
    }

    function projectRoute(p) {
        const t = p.type || '';
        if (t.includes('ranking'))   return `#/ranking/editor/${p.id}`;
        if (t.includes('commentary')) return `#/commentary/editor/${p.id}`;
        return `#/projects`;
    }

    function typeBadge(type) {
        const t = (type || '').toLowerCase();
        if (t.includes('ranking'))    return { cls: 'ranking',    label: 'Ranking'    };
        if (t.includes('commentary')) return { cls: 'commentary', label: 'Commentary' };
        if (t.includes('caption'))    return { cls: 'captions',   label: 'Captions'   };
        if (t.includes('voice'))      return { cls: 'voiceover',  label: 'Voiceover'  };
        return { cls: 'ranking', label: type };
    }

    function statusPill(status) {
        const s = (status || 'draft').toLowerCase();
        return `<span class="status-pill ${s}"><span class="status-pill-dot"></span>${s}</span>`;
    }

    function jobIconClass(type) {
        const t = (type || '').toLowerCase();
        if (t.includes('export') || t.includes('render')) return 'export';
        if (t.includes('caption')) return 'captions';
        if (t.includes('voice'))   return 'voiceover';
        return 'render';
    }

    function jobIconName(type) {
        const t = (type || '').toLowerCase();
        if (t.includes('export') || t.includes('render')) return 'film';
        if (t.includes('caption')) return 'message-square';
        if (t.includes('voice'))   return 'volume-2';
        return 'cpu';
    }

    function jobLabel(type) {
        const t = (type || '').toLowerCase();
        if (t.includes('export'))  return 'Exporting MP4';
        if (t.includes('render'))  return 'Rendering Video';
        if (t.includes('caption')) return 'Generating Captions';
        if (t.includes('voice'))   return 'AI Voiceover';
        return type || 'Processing';
    }

    // Close any open more-menu when clicking elsewhere
    function _globalClickHandler(e) {
        if (_activeMenuEl && !_activeMenuEl.contains(e.target)) {
            _activeMenuEl.querySelector('.more-menu')?.classList.remove('open');
            _activeMenuEl = null;
        }
    }

    // ─── Skeleton generators ─────────────────────────────────────────────────
    function skeletonRows(n = 3) {
        return Array.from({ length: n }, () => `
            <div class="skel-row">
                <div class="skel skel-thumb"></div>
                <div class="skel-text-block">
                    <div class="skel skel-line-full"></div>
                    <div class="skel skel-line-half"></div>
                </div>
            </div>`).join('');
    }

    function skeletonStats() {
        return ['purple','blue','orange','green'].map(c => `
            <div class="stat-card skeleton">
                <div class="stat-icon ${c}"><i data-lucide="loader"></i></div>
                <div class="stat-body">
                    <div class="stat-label">loading...</div>
                    <div class="stat-value">—</div>
                </div>
            </div>`).join('');
    }

    // ─── Stats Section ───────────────────────────────────────────────────────
    async function loadStats() {
        const el = document.getElementById('dash-stats-grid');
        if (!el) return;
        try {
            const res = await fetch('/api/dashboard/stats');
            if (!res.ok) throw new Error('stats error');
            const d = await res.json();

            el.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon purple"><i data-lucide="layers"></i></div>
                <div class="stat-body">
                    <div class="stat-label">Total Projects</div>
                    <div class="stat-value">${d.total_projects ?? 0}</div>
                    <div class="stat-trend"><i data-lucide="folder"></i> All time</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon blue"><i data-lucide="download-cloud"></i></div>
                <div class="stat-body">
                    <div class="stat-label">Videos Exported</div>
                    <div class="stat-value">${d.total_exports ?? 0}</div>
                    <div class="stat-trend"><i data-lucide="film"></i> Completed renders</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon orange"><i data-lucide="file-edit"></i></div>
                <div class="stat-body">
                    <div class="stat-label">Drafts</div>
                    <div class="stat-value">${d.drafts ?? 0}</div>
                    <div class="stat-trend"><i data-lucide="clock"></i> In progress</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon green"><i data-lucide="hard-drive"></i></div>
                <div class="stat-body">
                    <div class="stat-label">Storage Used</div>
                    <div class="stat-value">${d.storage_used_mb != null ? (d.storage_used_mb >= 1024 ? (d.storage_used_mb/1024).toFixed(1)+' GB' : d.storage_used_mb.toFixed(0)+' MB') : '—'}</div>
                    <div class="stat-trend"><i data-lucide="database"></i> On disk</div>
                </div>
            </div>`;
        } catch {
            el.innerHTML = `
            <div class="dash-error" style="grid-column:1/-1">
                <i data-lucide="alert-circle"></i>
                <span>Could not load stats.</span>
                <button class="dash-error-retry" onclick="Dashboard._retryStats()">Retry</button>
            </div>`;
        }
        if (window.refreshIcons) window.refreshIcons();
    }

    // ─── Recent Projects ─────────────────────────────────────────────────────
    async function loadProjects() {
        const el = document.getElementById('dash-projects-list');
        if (!el) return;
        try {
            const res = await fetch('/api/dashboard/projects');
            if (!res.ok) throw new Error('projects error');
            const projects = await res.json();

            if (!projects.length) {
                el.innerHTML = `
                    <div class="dash-empty">
                        <i data-lucide="folder-open"></i>
                        <h4>No projects yet</h4>
                        <p>Start by creating your first short video.</p>
                        <button class="btn-empty-cta" onclick="Router.navigate('#/ranking/new')">
                            <i data-lucide="plus"></i> Create Project
                        </button>
                    </div>`;
            } else {
                el.innerHTML = projects.slice(0, 5).map(p => {
                    const badge = typeBadge(p.type);
                    const thumb = p.thumbnail_path
                        ? `<img src="${p.thumbnail_path}" alt="" onerror="this.parentElement.innerHTML='<i data-lucide=\\'clapperboard\\'></i>'">`
                        : `<i data-lucide="clapperboard"></i>`;
                    return `
                    <div class="project-row" onclick="_dashOpenProject('${p.id}','${p.type}')">
                        <div class="project-row-thumb">${thumb}</div>
                        <div class="project-row-info">
                            <div class="project-row-title" title="${p.name}">${p.name}</div>
                            <div class="project-row-meta">
                                <span class="type-badge ${badge.cls}">${badge.label}</span>
                                ${statusPill(p.status)}
                                <span>${timeAgo(p.updated_at)}</span>
                                ${p.duration ? `<span>${fmtDuration(p.duration)}</span>` : ''}
                            </div>
                        </div>
                        <div class="project-row-actions">
                            <button class="btn-open-sm" onclick="event.stopPropagation(); _dashOpenProject('${p.id}','${p.type}')">Open</button>
                            <div class="project-row-more" id="more-${p.id}">
                                <button class="btn-icon-sm" onclick="event.stopPropagation(); _dashToggleMenu('${p.id}')">
                                    <i data-lucide="more-vertical"></i>
                                </button>
                                <div class="more-menu" id="menu-${p.id}">
                                    <div class="more-menu-item" onclick="_dashRename('${p.id}')">
                                        <i data-lucide="edit-2"></i> Rename
                                    </div>
                                    <div class="more-menu-item" onclick="_dashDuplicate('${p.id}')">
                                        <i data-lucide="copy"></i> Duplicate
                                    </div>
                                    <div class="more-menu-item danger" onclick="_dashDelete('${p.id}')">
                                        <i data-lucide="trash-2"></i> Delete
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>`;
                }).join('');
            }
        } catch {
            el.innerHTML = `
                <div class="dash-error">
                    <i data-lucide="alert-circle"></i>
                    <span>Could not load projects.</span>
                    <button class="dash-error-retry" onclick="Dashboard._retryProjects()">Retry</button>
                </div>`;
        }
        if (window.refreshIcons) window.refreshIcons();
    }

    // ─── Recent Exports ──────────────────────────────────────────────────────
    async function loadExports() {
        const el = document.getElementById('dash-exports-list');
        if (!el) return;
        try {
            const res = await fetch('/api/dashboard/exports');
            if (!res.ok) throw new Error('exports error');
            const exports = await res.json();

            if (!exports.length) {
                el.innerHTML = `
                    <div class="dash-empty">
                        <i data-lucide="film"></i>
                        <h4>No exports yet</h4>
                        <p>Finished videos will appear here.</p>
                    </div>`;
            } else {
                el.innerHTML = exports.slice(0, 4).map(e => {
                    const name = e.filename || e.title || 'Export';
                    const filePath = e.file_path || e.video_url || '';
                    const thumb = e.thumbnail_path
                        ? `<img src="${e.thumbnail_path}" alt="" onerror="this.parentElement.innerHTML='<i data-lucide=\\'film\\'></i>'">`
                        : `<i data-lucide="film"></i>`;
                    return `
                    <div class="export-row">
                        <div class="export-thumb">${thumb}</div>
                        <div class="export-info">
                            <div class="export-title" title="${name}">${name}</div>
                            <div class="export-meta">
                                <span>${e.resolution || '1080×1920'}</span>
                                <span>${fmtSize(e.file_size)}</span>
                                ${e.duration ? `<span>${fmtDuration(e.duration)}</span>` : ''}
                                <span>${timeAgo(e.created_at)}</span>
                            </div>
                        </div>
                        <div class="export-actions">
                            ${filePath ? `<a href="${filePath}" class="btn-download" download title="Download"><i data-lucide="download"></i></a>` : ''}
                        </div>
                    </div>`;
                }).join('');
            }
        } catch {
            el.innerHTML = `
                <div class="dash-error">
                    <i data-lucide="alert-circle"></i>
                    <span>Could not load exports.</span>
                    <button class="dash-error-retry" onclick="Dashboard._retryExports()">Retry</button>
                </div>`;
        }
        if (window.refreshIcons) window.refreshIcons();
    }

    // ─── Active Jobs ─────────────────────────────────────────────────────────
    async function loadJobs() {
        const el  = document.getElementById('dash-jobs-list');
        const cntEl = document.getElementById('dash-jobs-count');
        if (!el) return;
        try {
            const res = await fetch('/api/jobs/active');
            if (!res.ok) throw new Error('jobs error');
            const jobs = await res.json();

            if (cntEl) cntEl.textContent = jobs.length;

            if (!jobs.length) {
                el.innerHTML = `
                    <div style="padding:20px 18px; text-align:center;">
                        <p style="font-size:0.8125rem; color:var(--text-muted);">No active jobs right now.</p>
                    </div>`;
                // Stop polling when queue is empty
                _stopJobPoll();
            } else {
                el.innerHTML = jobs.map(job => {
                    const pct   = Math.min(100, Math.max(0, job.progress || 0));
                    const iCls  = jobIconClass(job.type);
                    const iName = jobIconName(job.type);
                    const label = jobLabel(job.type);
                    const status = (job.status || 'running').toLowerCase();
                    return `
                    <div class="job-row" id="job-row-${job.id}">
                        <div class="job-icon ${iCls}"><i data-lucide="${iName}"></i></div>
                        <div class="job-info">
                            <div class="job-title">${label}</div>
                            <div class="job-subtitle">${job.project_title || ''}</div>
                            <div class="job-progress-bar">
                                <div class="job-progress-fill" style="width:${pct}%"></div>
                            </div>
                        </div>
                        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex-shrink:0;">
                            <div class="job-pct">${pct}%</div>
                            <div class="job-status-badge ${status}">${status}</div>
                        </div>
                    </div>`;
                }).join('');

                // If any job just completed, refresh exports
                const hasComplete = jobs.some(j => (j.status||'').toLowerCase() === 'complete');
                if (hasComplete) { loadExports(); loadStats(); }
            }
        } catch {
            if (el) el.innerHTML = `
                <div class="dash-error" style="margin:12px 18px;">
                    <i data-lucide="alert-circle"></i>
                    <span>Could not load job queue.</span>
                </div>`;
        }
        if (window.refreshIcons) window.refreshIcons();
    }

    function _startJobPoll() {
        if (_jobPollTimer) return;
        _jobPollTimer = setInterval(loadJobs, 2500);
    }

    function _stopJobPoll() {
        if (_jobPollTimer) {
            clearInterval(_jobPollTimer);
            _jobPollTimer = null;
        }
    }

    // ─── Project actions ─────────────────────────────────────────────────────
    window._dashOpenProject = function(id, type) {
        _closeAllMenus();
        Router.navigate(projectRoute({ id, type }));
    };

    window._dashToggleMenu = function(id) {
        const wrap = document.getElementById(`more-${id}`);
        const menu = document.getElementById(`menu-${id}`);
        if (!wrap || !menu) return;
        const isOpen = menu.classList.contains('open');
        _closeAllMenus();
        if (!isOpen) {
            menu.classList.add('open');
            _activeMenuEl = wrap;
        }
    };

    function _closeAllMenus() {
        document.querySelectorAll('.more-menu.open').forEach(m => m.classList.remove('open'));
        _activeMenuEl = null;
    }

    window._dashRename = async function(id) {
        _closeAllMenus();
        const newName = prompt('Enter new project name:');
        if (!newName || !newName.trim()) return;
        try {
            await fetch(`/api/projects/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newName.trim() }),
            });
            if (window.showToast) window.showToast('Project renamed.', 'success');
            loadProjects();
        } catch { if (window.showToast) window.showToast('Rename failed.', 'error'); }
    };

    window._dashDuplicate = async function(id) {
        _closeAllMenus();
        try {
            await fetch(`/api/projects/${id}/duplicate`, { method: 'POST' });
            if (window.showToast) window.showToast('Project duplicated.', 'success');
            loadProjects();
            loadStats();
        } catch { if (window.showToast) window.showToast('Duplicate failed.', 'error'); }
    };

    window._dashDelete = async function(id) {
        _closeAllMenus();
        if (!confirm('Delete this project? This cannot be undone.')) return;
        try {
            await fetch(`/api/projects/${id}`, { method: 'DELETE' });
            if (window.showToast) window.showToast('Project deleted.', 'success');
            loadProjects();
            loadStats();
        } catch { if (window.showToast) window.showToast('Delete failed.', 'error'); }
    };

    // ─── Template creation ────────────────────────────────────────────────────
    window._dashFromTemplate = async function(templateId) {
        try {
            const res = await fetch('/api/projects/from-template', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ template_id: templateId }),
            });
            if (!res.ok) throw new Error();
            const data = await res.json();
            if (window.showToast) window.showToast('Project created from template!', 'success');
            loadProjects();
            loadStats();
            // Navigate to the new project
            if (data.id && data.type) {
                setTimeout(() => Router.navigate(projectRoute(data)), 600);
            }
        } catch {
            if (window.showToast) window.showToast('Could not create template project.', 'error');
        }
    };

    // ─── Search ──────────────────────────────────────────────────────────────
    function _initSearch() {
        const input = document.getElementById('dash-search-input');
        if (!input) return;
        let debounce;
        input.addEventListener('input', () => {
            clearTimeout(debounce);
            debounce = setTimeout(async () => {
                const q = input.value.trim().toLowerCase();
                if (!q) { loadProjects(); return; }
                const rows = document.querySelectorAll('.project-row');
                rows.forEach(row => {
                    const title = row.querySelector('.project-row-title')?.textContent.toLowerCase() || '';
                    row.style.display = title.includes(q) ? '' : 'none';
                });
            }, 200);
        });
    }

    // ─── Retry public methods ─────────────────────────────────────────────────

    // ─── Main render ─────────────────────────────────────────────────────────
    async function render() {
        // Stop any previous polling
        _stopJobPoll();
        document.removeEventListener('click', _globalClickHandler);

        const main = document.getElementById('main-content');
        main.innerHTML = `
        <div class="dashboard-root">

            <!-- ── HEADER ── -->
            <header class="dash-header">
                <div class="dash-header-text">
                    <h1>Dashboard</h1>
                    <p>Create, manage, and export short videos from one workspace.</p>
                </div>
                <div class="dash-header-actions">
                    <div class="dash-search">
                        <i data-lucide="search"></i>
                        <input id="dash-search-input" type="text" placeholder="Search projects, exports, or tools…">
                    </div>
                    <button class="btn-new-project" onclick="Router.navigate('#/ranking/new')">
                        <i data-lucide="plus"></i> New Project
                    </button>
                </div>
            </header>

            <!-- ── HERO ── -->
            <section class="dash-hero">
                <div class="dash-hero-glow"></div>
                <div class="dash-hero-content">
                    <h2>Welcome back, Creator ✨</h2>
                    <p>Create viral short videos in minutes with AI.</p>
                    <div class="dash-hero-btns">
                        <button class="btn-hero-primary" onclick="Router.navigate('#/ranking/new')">
                            <i data-lucide="plus-circle"></i> Create New Video
                        </button>
                        <button class="btn-hero-secondary" onclick="_dashOpenLastProject()">
                            <i data-lucide="folder-open"></i> Open Last Project
                        </button>
                    </div>
                </div>
                <div class="dash-hero-visual">
                    <div class="dash-video-preview">
                        <i data-lucide="clapperboard" class="dash-video-preview-icon"></i>
                        <span class="dash-video-label">9:16 Preview</span>
                    </div>
                    <div class="dash-hero-badges">
                        <div class="hero-badge">
                            <div class="hero-badge-dot green"></div>
                            <div class="hero-badge-info">
                                <div class="hero-badge-title">Export ready</div>
                                <div class="hero-badge-sub">Latest export done</div>
                            </div>
                        </div>
                        <div class="hero-badge">
                            <div class="hero-badge-dot pulse"></div>
                            <div class="hero-badge-info">
                                <div class="hero-badge-title">Queue active</div>
                                <div class="hero-badge-sub">Jobs running</div>
                            </div>
                        </div>
                        <div class="hero-badge">
                            <div class="hero-badge-dot blue"></div>
                            <div class="hero-badge-info">
                                <div class="hero-badge-title">AI ready</div>
                                <div class="hero-badge-sub">Voices available</div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- ── STATS ── -->
            <section>
                <div id="dash-stats-grid" class="dash-stats-grid">
                    ${skeletonStats()}
                </div>
            </section>

            <!-- ── QUICK TOOLS ── -->
            <section>
                <div class="dash-section-header">
                    <span class="dash-section-title">Quick Tools</span>
                    <button class="dash-view-all" onclick="Router.navigate('#/tools')">
                        View all tools <i data-lucide="arrow-right"></i>
                    </button>
                </div>
                <div class="dash-tools-grid">
                    <div class="tool-card-new" onclick="Router.navigate('#/ranking/new')">
                        <div class="tool-icon-circle purple"><i data-lucide="trophy"></i></div>
                        <div class="tool-card-text">
                            <h3>Video Ranking</h3>
                            <p>Create ranked list shorts with multiple clips.</p>
                        </div>
                        <button class="tool-card-btn" onclick="event.stopPropagation(); Router.navigate('#/ranking/new')">
                            <i data-lucide="arrow-right"></i> Start Ranking
                        </button>
                    </div>
                    <div class="tool-card-new" onclick="Router.navigate('#/commentary/new')">
                        <div class="tool-icon-circle blue"><i data-lucide="mic"></i></div>
                        <div class="tool-card-text">
                            <h3>Video Commentary</h3>
                            <p>Add AI commentary to your videos.</p>
                        </div>
                        <button class="tool-card-btn" onclick="event.stopPropagation(); Router.navigate('#/commentary/new')">
                            <i data-lucide="arrow-right"></i> Start Commentary
                        </button>
                    </div>
                    <div class="tool-card-new" onclick="Router.navigate('#/voiceover')">
                        <div class="tool-icon-circle cyan"><i data-lucide="volume-2"></i></div>
                        <div class="tool-card-text">
                            <h3>AI Voiceover</h3>
                            <p>Generate voiceovers from scripts.</p>
                        </div>
                        <button class="tool-card-btn" onclick="event.stopPropagation(); Router.navigate('#/voiceover')">
                            <i data-lucide="arrow-right"></i> Generate Voice
                        </button>
                    </div>
                    <div class="tool-card-new" onclick="Router.navigate('#/captions')">
                        <div class="tool-icon-circle green"><i data-lucide="message-square"></i></div>
                        <div class="tool-card-text">
                            <h3>Auto Captions</h3>
                            <p>Transcribe and style captions.</p>
                        </div>
                        <button class="tool-card-btn" onclick="event.stopPropagation(); Router.navigate('#/captions')">
                            <i data-lucide="arrow-right"></i> Create Captions
                        </button>
                    </div>
                </div>
            </section>

            <!-- ── LOWER GRID ── -->
            <div class="dash-lower-grid">

                <!-- LEFT: Projects + Exports -->
                <div class="dash-lower-left">

                    <!-- Recent Projects -->
                    <section>
                        <div class="dash-section-header">
                            <span class="dash-section-title">Recent Projects</span>
                            <button class="dash-view-all" onclick="Router.navigate('#/projects')">
                                View all <i data-lucide="arrow-right"></i>
                            </button>
                        </div>
                        <div class="projects-list" id="dash-projects-list">
                            ${skeletonRows(3)}
                        </div>
                    </section>

                    <!-- Recent Exports -->
                    <section>
                        <div class="dash-section-header">
                            <span class="dash-section-title">Recent Exports</span>
                            <button class="dash-view-all" onclick="Router.navigate('#/exports')">
                                View all <i data-lucide="arrow-right"></i>
                            </button>
                        </div>
                        <div class="exports-list" id="dash-exports-list">
                            ${skeletonRows(2)}
                        </div>
                    </section>

                </div>

                <!-- RIGHT: Active Jobs + Templates -->
                <div class="dash-lower-right">

                    <!-- Active Jobs -->
                    <div class="jobs-section">
                        <div class="jobs-header">
                            <div class="jobs-header-left">
                                <div class="jobs-live-dot"></div>
                                Active Jobs
                                <span class="jobs-count-badge" id="dash-jobs-count">0</span>
                            </div>
                            <button class="dash-view-all" onclick="Dashboard._refreshJobs()">
                                <i data-lucide="refresh-cw"></i>
                            </button>
                        </div>
                        <div class="jobs-list" id="dash-jobs-list">
                            <div style="padding:20px 18px;text-align:center;">
                                <p style="font-size:0.8125rem;color:var(--text-muted);">Checking queue…</p>
                            </div>
                        </div>
                    </div>

                    <!-- Templates -->
                    <div class="templates-section">
                        <div class="templates-header">
                            <span class="templates-header-title">Start from a Template</span>
                            <button class="dash-view-all" onclick="Router.navigate('#/templates')">
                                View all <i data-lucide="arrow-right"></i>
                            </button>
                        </div>
                        <div class="templates-grid">
                            <div class="template-card" onclick="_dashFromTemplate('top5_ranking')">
                                <div class="template-thumb t1"><i data-lucide="trophy"></i></div>
                                <div class="template-info">
                                    <div class="template-name">Top 5 Ranking</div>
                                    <div class="template-type">Ranking</div>
                                </div>
                            </div>
                            <div class="template-card" onclick="_dashFromTemplate('before_after')">
                                <div class="template-thumb t2"><i data-lucide="columns"></i></div>
                                <div class="template-info">
                                    <div class="template-name">Before vs After</div>
                                    <div class="template-type">Commentary</div>
                                </div>
                            </div>
                            <div class="template-card" onclick="_dashFromTemplate('commentary_short')">
                                <div class="template-thumb t3"><i data-lucide="mic-2"></i></div>
                                <div class="template-info">
                                    <div class="template-name">Commentary Short</div>
                                    <div class="template-type">Commentary</div>
                                </div>
                            </div>
                            <div class="template-card" onclick="_dashFromTemplate('motivational_caption')">
                                <div class="template-thumb t4"><i data-lucide="zap"></i></div>
                                <div class="template-info">
                                    <div class="template-name">Motivational</div>
                                    <div class="template-type">Captions</div>
                                </div>
                            </div>
                            <div class="template-card" onclick="_dashFromTemplate('viral_facts')">
                                <div class="template-thumb t5"><i data-lucide="star"></i></div>
                                <div class="template-info">
                                    <div class="template-name">Viral Facts</div>
                                    <div class="template-type">Ranking</div>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

        </div>`;

        if (window.refreshIcons) window.refreshIcons();

        // Attach global click listener for dropdown menus
        document.addEventListener('click', _globalClickHandler);

        // Init search
        _initSearch();

        // Load all data in parallel
        await Promise.all([loadStats(), loadProjects(), loadExports(), loadJobs()]);

        // Start polling jobs
        _startJobPoll();
    }

    // Open last edited project
    window._dashOpenLastProject = async function() {
        try {
            const res = await fetch('/api/dashboard/projects');
            if (!res.ok) throw new Error();
            const projects = await res.json();
            if (projects.length) {
                const p = projects[0];
                Router.navigate(projectRoute(p));
            } else {
                Router.navigate('#/ranking/new');
            }
        } catch {
            Router.navigate('#/ranking/new');
        }
    };


    return { render, _retryStats: loadStats, _retryProjects: loadProjects, _retryExports: loadExports, _refreshJobs: loadJobs };
})();
