/**
 * app.js - Global utilities and application initialization.
 */

// Global icon refresher helper
window.refreshIcons = () => {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
};

// ── UI Utilities ─────────────────────────────────────────────────────────────

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'info';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'x-circle';
    if (type === 'warning') icon = 'alert-triangle';
    
    toast.innerHTML = `<span class="toast-icon"><i data-lucide="${icon}"></i></span> <span>${message}</span>`;
    container.appendChild(toast);
    
    window.refreshIcons();
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100px)';
        toast.style.transition = 'all 300ms ease';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function showModal(title, htmlContent) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = htmlContent;
    document.getElementById('modal-overlay').classList.remove('hidden');
    window.refreshIcons();
}

function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
}

// Global UI helpers
window.showToast = showToast;
window.showModal = showModal;
window.closeModal = closeModal;


// ── Theme Management ───────────────────────────────────────────────────────────
function initTheme() {
    const savedTheme = localStorage.getItem('shorts-studio-theme');
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    const theme = savedTheme || (prefersLight ? 'light' : 'dark');
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeIcon(theme);
}

function updateThemeIcon(theme) {
    const icon = document.getElementById('theme-icon');
    if (icon) {
        icon.setAttribute('data-lucide', theme === 'light' ? 'moon' : 'sun');
        if (window.refreshIcons) window.refreshIcons();
    }
}

window.toggleTheme = function(e) {
    if (e) e.preventDefault();
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('shorts-studio-theme', newTheme);
    updateThemeIcon(newTheme);
};

// Initialize theme as soon as script loads to prevent flashing
initTheme();

// ── App Initialization ───────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {
    // Re-update icon in case DOM wasn't ready
    updateThemeIcon(document.documentElement.getAttribute('data-theme') || 'dark');
    
    // Check backend health
    try {
        const health = await API.health();
        console.log('Backend connected:', health);
        if (!health.ffmpeg.installed) {
            showToast('FFmpeg not found! Video rendering will fail. Check Settings.', 'warning');
        }
    } catch (e) {
        showToast('Cannot connect to backend server. Is FastAPI running?', 'error');
    }

    // Register routes
    Router.addRoute('#/dashboard', Dashboard.render);
    Router.addRoute('#/tools', renderToolsSelection);
    Router.addRoute('#/ranking/new', Ranking.renderInputPage);
    Router.addRoute('#/ranking/editor/:id', Ranking.renderEditorPage);
    Router.addRoute('#/commentary/new', Commentary.renderInputPage);
    Router.addRoute('#/commentary/editor/:id', Commentary.renderEditorPage);
    Router.addRoute('#/voiceover', Voiceover.render);
    Router.addRoute('#/captions', Captions.render);
    Router.addRoute('#/projects', Projects.render);
    Router.addRoute('#/exports', Exports.render);
    Router.addRoute('#/templates', renderTemplates);
    Router.addRoute('#/settings', Settings.render);
    Router.addRoute('#/help', renderHelp);

    // Initialize routing
    Router.init();
});

// ── Static Pages ─────────────────────────────────────────────────────────────

async function renderToolsSelection() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
        <div class="page-header">
            <h1>Choose a Tool</h1>
            <p>Select the best tool for your video</p>
        </div>
        <div class="card-grid">
            <div class="card tool-card" onclick="Router.navigate('#/ranking/new')">
                <span class="tool-icon"><i data-lucide="trophy"></i></span>
                <h3>Video Ranking</h3>
                <p>Rank multiple clips with numbers and titles</p>
                <button class="btn btn-primary w-full">Start Ranking</button>
            </div>
            <div class="card tool-card" onclick="Router.navigate('#/commentary/new')">
                <span class="tool-icon"><i data-lucide="mic"></i></span>
                <h3>Video Commentary</h3>
                <p>Add voiceover and commentary to a single video</p>
                <button class="btn btn-primary w-full">Start Commentary</button>
            </div>
            <div class="card tool-card" onclick="Router.navigate('#/voiceover')">
                <span class="tool-icon"><i data-lucide="volume-2"></i></span>
                <h3>AI Voiceover</h3>
                <p>Generate AI voice for your script</p>
                <button class="btn btn-primary w-full">Generate Audio</button>
            </div>
            <div class="card tool-card" onclick="Router.navigate('#/captions')">
                <span class="tool-icon"><i data-lucide="message-square"></i></span>
                <h3>Auto Captions</h3>
                <p>Automatically generate captions</p>
                <button class="btn btn-primary w-full">Add Captions</button>
            </div>
        </div>
    `;
    window.refreshIcons();
}

async function renderTemplates() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
        <div class="page-header">
            <h1>Templates</h1>
            <p>Start fast with pre-built project styles (Coming Soon)</p>
        </div>
        <div class="empty-state">
            <span class="empty-icon"><i data-lucide="layout-template"></i></span>
            <h3>Templates Module</h3>
            <p>This module is under construction. Future updates will allow saving your custom layouts as templates.</p>
        </div>
    `;
    window.refreshIcons();
}

async function renderHelp() {
    const main = document.getElementById('main-content');
    main.innerHTML = `
        <div class="page-header">
            <h1>Help & Support</h1>
            <p>Learn how to use Shorts Studio Local</p>
        </div>
        <div class="help-section">
            <div class="help-section-header">How to create a Ranking Video?</div>
            <div class="help-section-body">
                Go to Video Ranking. Add a main title. Then, upload individual video clips. 
                Set the start and end trim times for each clip, and give them a rank number and label. 
                The editor will automatically crop them to 9:16 vertical format, overlay the rank number, and stitch them together!
            </div>
        </div>
        <div class="help-section">
            <div class="help-section-header">How does Voiceover work?</div>
            <div class="help-section-body">
                We use Edge-TTS by default which gives you access to premium Microsoft Azure AI voices for free, entirely locally.
                Just type your script in the Commentary or Voiceover tab, select a voice, and hit generate.
            </div>
        </div>
        <div class="help-section">
            <div class="help-section-header">FFmpeg Requirements</div>
            <div class="help-section-body">
                This application requires FFmpeg to process videos. Make sure FFmpeg is installed on your system 
                and added to your PATH, or specify the exact path to the FFmpeg executable in the Settings tab.
            </div>
        </div>
    `;
    window.refreshIcons();
}
