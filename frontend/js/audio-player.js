// audio-player.js

class AudioPlayer {
    constructor(container) {
        this.container = container;
        this.filename = container.dataset.audioFilename;
        this.peaks = [];
        this.duration = 0;
        this.isPlaying = false;
        
        this.init();
    }

    async init() {
        this.renderSkeleton();

        try {
            // Fetch waveform data from backend
            const res = await fetch(`/api/audio/${encodeURIComponent(this.filename)}/waveform`);
            if (!res.ok) throw new Error("Failed to load waveform data");
            const data = await res.json();
            
            this.peaks = data.peaks;
            this.duration = data.duration;
            this.audioUrl = data.audio_url;

            this.renderPlayer();
            this.setupAudio();
            this.setupEventListeners();
        } catch (error) {
            console.error("AudioPlayer Error:", error);
            this.renderError();
        }
    }

    renderSkeleton() {
        this.container.innerHTML = `
            <div class="waveform loading">
                ${Array(50).fill(0).map((_, i) => `<div class="wave-bar" style="animation-delay: ${i * 0.05}s"></div>`).join('')}
            </div>
            <div class="player-controls">
                <button class="play-btn" disabled>
                    <span class="play-icon"><i data-lucide="loader" class="spin"></i></span>
                </button>
                <div class="time-label">
                    <span>Loading...</span>
                </div>
            </div>
        `;
        if (window.lucide) window.lucide.createIcons();
    }

    renderError() {
        this.container.innerHTML = `
            <div class="wave-error">Failed to load audio waveform</div>
            <div class="player-controls">
                <button class="play-btn" disabled>
                    <span class="play-icon"><i data-lucide="alert-circle"></i></span>
                </button>
            </div>
        `;
        if (window.lucide) window.lucide.createIcons();
    }

    renderPlayer() {
        this.container.innerHTML = `
            <div class="waveform"></div>
            <div class="player-controls">
                <button class="play-btn">
                    <span class="play-icon"><i data-lucide="play"></i></span>
                </button>
                <div class="time-label">
                    <span class="current-time">0:00</span>
                    <span>/</span>
                    <span class="total-time">${this.formatTime(this.duration)}</span>
                </div>
            </div>
            <audio src="${this.audioUrl}" preload="metadata"></audio>
        `;
        
        this.audio = this.container.querySelector('audio');
        this.playBtn = this.container.querySelector('.play-btn');
        this.waveformEl = this.container.querySelector('.waveform');
        this.currentTimeEl = this.container.querySelector('.current-time');

        this.renderWaveformBars();
        if (window.lucide) window.lucide.createIcons({ root: this.container });
    }

    renderWaveformBars() {
        this.waveformEl.innerHTML = "";
        this.peaks.forEach((peak, index) => {
            const bar = document.createElement("div");
            bar.className = "wave-bar";
            // Map 0-1 peak to pixel height (min 4px, max 46px to fit in 48px container)
            bar.style.height = `${Math.max(4, peak * 46)}px`;
            bar.dataset.index = index;
            this.waveformEl.appendChild(bar);
        });
    }

    setupAudio() {
        this.audio.addEventListener("timeupdate", () => {
            const progress = this.audio.currentTime / this.duration;
            this.updateWaveformProgress(progress || 0);
            this.currentTimeEl.textContent = this.formatTime(this.audio.currentTime);
        });

        this.audio.addEventListener("ended", () => {
            this.isPlaying = false;
            this.updatePlayButton();
            this.updateWaveformProgress(0); // Reset visual
            this.audio.currentTime = 0;
        });

        this.audio.addEventListener("pause", () => {
            this.isPlaying = false;
            this.updatePlayButton();
        });

        this.audio.addEventListener("play", () => {
            this.isPlaying = true;
            this.updatePlayButton();
            
            // Pause other players globally
            document.querySelectorAll('audio').forEach(a => {
                if (a !== this.audio && !a.paused) a.pause();
            });
        });
    }

    setupEventListeners() {
        this.playBtn.addEventListener("click", () => {
            if (this.audio.paused) {
                this.audio.play();
            } else {
                this.audio.pause();
            }
        });

        this.waveformEl.addEventListener("click", (event) => {
            const rect = this.waveformEl.getBoundingClientRect();
            // Account for padding/gap if needed, but clientX is generally fine
            const clickX = event.clientX - rect.left;
            let percent = clickX / rect.width;
            percent = Math.max(0, Math.min(1, percent));
            
            this.audio.currentTime = percent * this.duration;
            this.updateWaveformProgress(percent);
            
            // Auto play if seeking
            if (this.audio.paused) {
                this.audio.play();
            }
        });
    }

    updateWaveformProgress(progress) {
        if (!this.waveformEl) return;
        const bars = this.waveformEl.querySelectorAll(".wave-bar");
        const playedCount = Math.floor(progress * bars.length);

        bars.forEach((bar, index) => {
            bar.classList.toggle("played", index <= playedCount);
        });
    }

    updatePlayButton() {
        if (!this.playBtn) return;
        const iconContainer = this.playBtn.querySelector('.play-icon');
        
        if (this.isPlaying) {
            this.playBtn.classList.add('is-playing');
            iconContainer.innerHTML = '<i data-lucide="pause"></i>';
        } else {
            this.playBtn.classList.remove('is-playing');
            iconContainer.innerHTML = '<i data-lucide="play"></i>';
        }
        
        if (window.lucide) window.lucide.createIcons({ root: this.playBtn });
    }

    formatTime(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);

        if (hrs > 0) {
            return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
        }
        return `${mins}:${String(secs).padStart(2, "0")}`;
    }

    static initAll() {
        const players = document.querySelectorAll('.wave-player:not(.initialized)');
        players.forEach(container => {
            container.classList.add('initialized');
            new AudioPlayer(container);
        });
    }
}

// Auto-initialize on load if there are any
document.addEventListener('DOMContentLoaded', () => {
    AudioPlayer.initAll();
});

// Export to global scope so other scripts can initialize it
window.AudioPlayer = AudioPlayer;
