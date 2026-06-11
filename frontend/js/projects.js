/**
 * projects.js - My Projects page.
 */

const Projects = {
    async render() {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="page-header">
                <div class="flex justify-between items-center">
                    <div>
                        <h1>My Projects</h1>
                        <p>All your saved video projects</p>
                    </div>
                    <button class="btn btn-primary" onclick="Router.navigate('#/tools')">
                        <i data-lucide="plus" style="width:16px;height:16px;"></i> New Project
                    </button>
                </div>
            </div>
            <div id="projects-grid" class="card-grid">
                <div class="loading text-center text-muted" style="grid-column:1/-1;padding:60px;">Loading projects...</div>
            </div>
        `;
        if (window.refreshIcons) window.refreshIcons();

        try {
            const projects = await API.getProjects();
            const grid = document.getElementById('projects-grid');

            if (projects.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state" style="grid-column:1/-1;">
                        <span class="empty-icon"><i data-lucide="folder-open"></i></span>
                        <h3>No projects yet</h3>
                        <p>Create your first video project to get started.</p>
                        <button class="btn btn-primary mt-16" onclick="Router.navigate('#/tools')">
                            <i data-lucide="plus" style="width:16px;height:16px;"></i> New Project
                        </button>
                    </div>`;
                if (window.refreshIcons) window.refreshIcons();
                return;
            }

            grid.innerHTML = projects.map(p => `
                <div class="card project-card">
                    <div class="project-thumb">
                        ${p.thumbnail_path ? `<img src="${p.thumbnail_path}" alt="${p.name}">` : (p.type === 'video_ranking' ? '<i data-lucide="trophy" style="width:40px;height:40px;color:var(--text-muted)"></i>' : '<i data-lucide="mic" style="width:40px;height:40px;color:var(--text-muted)"></i>')}
                    </div>
                    <div class="project-info">
                        <h4>${p.name}</h4>
                        <div class="project-meta">
                            <span class="status-badge status-${p.status}">${p.status}</span>
                            <span class="flex items-center gap-8">
                                <i data-lucide="${p.type === 'video_ranking' ? 'trophy' : 'mic'}" style="width:12px;height:12px;"></i> 
                                ${p.type === 'video_ranking' ? 'Ranking' : 'Commentary'}
                            </span>
                        </div>
                        <div class="project-meta">
                            <span>Updated: ${new Date(p.updated_at).toLocaleDateString()}</span>
                        </div>
                        <div class="project-actions">
                            <button class="btn btn-primary btn-sm" onclick="Router.navigate('#/${p.type === 'video_ranking' ? 'ranking' : 'commentary'}/editor/${p.id}')">Open</button>
                            <button class="btn btn-secondary btn-sm" onclick="Projects.duplicate('${p.id}')" title="Duplicate">
                                <i data-lucide="copy" style="width:14px;height:14px;"></i>
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="Projects.exportProject('${p.id}')" title="Export">
                                <i data-lucide="share" style="width:14px;height:14px;"></i>
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="Projects.deleteProject('${p.id}')" title="Delete">
                                <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
            if (window.refreshIcons) window.refreshIcons();
        } catch (e) {
            document.getElementById('projects-grid').innerHTML = `<p class="text-muted" style="grid-column:1/-1;padding:20px;">Error loading projects: ${e.message}</p>`;
        }
    },

    async duplicate(id) {
        try {
            await API.duplicateProject(id);
            showToast('Project duplicated!', 'success');
            Projects.render();
        } catch (e) {
            showToast('Error: ' + e.message, 'error');
        }
    },

    async deleteProject(id) {
        if (!confirm('Delete this project? This cannot be undone.')) return;
        try {
            await API.deleteProject(id);
            showToast('Project deleted', 'success');
            Projects.render();
        } catch (e) {
            showToast('Error: ' + e.message, 'error');
        }
    },

    async exportProject(id) {
        showToast('Starting export...', 'info');
        try {
            const result = await API.renderProject(id);
            showToast('Exported: ' + result.filename, 'success');
        } catch (e) {
            showToast('Export failed: ' + e.message, 'error');
        }
    },
};
