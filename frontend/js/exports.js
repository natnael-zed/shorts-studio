/**
 * exports.js - My Exports page.
 */

const Exports = {
    async render() {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="page-header">
                <h1>My Exports</h1>
                <p>All your exported videos</p>
            </div>
            <div id="exports-list">
                <div class="loading text-center text-muted" style="padding:60px;">Loading exports...</div>
            </div>
        `;
        if (window.refreshIcons) window.refreshIcons();

        try {
            const exports = await API.getExports();
            const container = document.getElementById('exports-list');

            if (exports.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <span class="empty-icon"><i data-lucide="film"></i></span>
                        <h3>No exports yet</h3>
                        <p>Export a project to see your rendered videos here.</p>
                    </div>`;
                if (window.refreshIcons) window.refreshIcons();
                return;
            }

            container.innerHTML = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Filename</th>
                            <th>Resolution</th>
                            <th>Duration</th>
                            <th>Size</th>
                            <th>Created</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${exports.map(e => `
                            <tr>
                                <td>
                                    <div class="flex items-center gap-8">
                                        <i data-lucide="video" style="width:16px;height:16px;color:var(--accent-primary)"></i>
                                        <span>${e.filename || 'export.mp4'}</span>
                                    </div>
                                </td>
                                <td><span class="tag">${e.resolution}</span></td>
                                <td>${e.duration ? e.duration.toFixed(1) + 's' : '—'}</td>
                                <td>${e.file_size ? (e.file_size / 1048576).toFixed(1) + ' MB' : '—'}</td>
                                <td>${new Date(e.created_at).toLocaleDateString()}</td>
                                <td>
                                    <div class="flex gap-6">
                                        <a href="${e.file_path}" download class="btn btn-secondary btn-sm">
                                            <i data-lucide="download" style="width:14px;height:14px;"></i> Download
                                        </a>
                                        <button class="btn btn-danger btn-sm btn-icon" onclick="Exports.deleteExport('${e.id}')" title="Delete">
                                            <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
            if (window.refreshIcons) window.refreshIcons();
        } catch (e) {
            document.getElementById('exports-list').innerHTML = `<p class="text-muted" style="padding:20px;">Error loading exports: ${e.message}</p>`;
        }
    },

    async deleteExport(id) {
        if (!confirm('Delete this export?')) return;
        try {
            await API.deleteExport(id);
            showToast('Export deleted', 'success');
            Exports.render();
        } catch (e) {
            showToast('Error: ' + e.message, 'error');
        }
    },
};
