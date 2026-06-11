/**
 * editor.js - Shared editor utilities for ranking and commentary editors.
 * Contains toolbar interaction, canvas helpers, and timeline controls.
 */

const Editor = {
    activeTool: 'media',

    /** Set the active toolbar tool */
    setTool(toolName, buttonEl) {
        Editor.activeTool = toolName;
        document.querySelectorAll('.toolbar-btn').forEach(b => b.classList.remove('active'));
        if (buttonEl) buttonEl.classList.add('active');
    },

    /** Format seconds to MM:SS */
    formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    },

    /** Format file size from bytes */
    formatSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    },

    /** Create a simple color picker inline */
    renderColorPicker(currentColor, onChange) {
        const colors = ['#ffffff', '#000000', '#ff4d6a', '#ffa726', '#ffeb3b', '#00d4aa', '#42a5f5', '#7b61ff'];
        return `<div class="flex gap-8" style="flex-wrap:wrap">
            ${colors.map(c => `
                <div onclick="${onChange}('${c}')" 
                     style="width:28px;height:28px;border-radius:6px;background:${c};cursor:pointer;
                            border:2px solid ${c === currentColor ? 'var(--accent-primary)' : 'transparent'};
                            transition:border-color 150ms ease">
                </div>
            `).join('')}
        </div>`;
    },
};
