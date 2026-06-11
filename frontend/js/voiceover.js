/**
 * voiceover.js — AI Voiceover 3-Column Workspace
 * Left: Voice Settings | Center: Script + Voice Library | Right: Generated Results
 */

const Voiceover = (() => {

    // ── State ────────────────────────────────────────────────────────────────
    const S = {
        language: 'en',
        gender: 'all',
        search: '',
        style: 'all',
        speed: 1.0,
        pitch: 0,
        volume: 100,
        outputFormat: 'mp3',
        normalize: true,
        selectedVoiceId: 'en-US-AndrewNeural',
        script: '',
        viewMode: 'list',
        sortMode: 'popular',
    };

    let _voices = [];
    let _results = [];
    let _currentPreviewAudio = null;
    let _currentResultAudio = null;
    let _isGenerating = false;
    let _currentPreviewId = null;
    let _visualizerTimer = null;

    // ── Helpers ──────────────────────────────────────────────────────────────
    function timeAgo(dt) {
        if (!dt) return '';
        const d = typeof dt === 'string' ? new Date(dt) : dt;
        const diff = Math.floor((Date.now() - d.getTime()) / 1000);
        if (diff < 60) return `${diff}s ago`;
        if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return `${Math.floor(diff / 86400)}d ago`;
    }

    function fmtDuration(secs) {
        if (!secs) return '00:00';
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function miniWaveBars(count = 12) {
        let bars = '';
        for (let i = 0; i < count; i++) {
            const h = Math.floor(Math.random() * 16) + 6;
            bars += `<div class="bar" style="height:${h}px"></div>`;
        }
        return bars;
    }

    function resultWaveBars() {
        let bars = '';
        for (let i = 0; i < 50; i++) {
            const h = Math.floor(Math.random() * 28) + 4;
            bars += `<div class="bar" style="height:${h}px"></div>`;
        }
        return bars;
    }

    function _startVisualizer(containerSelector) {
        if (_visualizerTimer) clearInterval(_visualizerTimer);
        _visualizerTimer = setInterval(() => {
            const container = document.querySelector(containerSelector);
            if (!container) return;
            const bars = container.querySelectorAll('.bar');
            bars.forEach(bar => {
                // scale factor depends on mini vs result
                const maxH = container.classList.contains('vo-mini-wave') ? 16 : 28;
                const h = Math.floor(Math.random() * maxH) + 4;
                bar.style.height = `${h}px`;
            });
        }, 100);
    }

    function _stopVisualizer() {
        if (_visualizerTimer) {
            clearInterval(_visualizerTimer);
            _visualizerTimer = null;
        }
        // Reset all bars
        document.querySelectorAll('.vo-mini-wave .bar, .vo-result-wave .bar').forEach(bar => {
            bar.style.height = '4px';
        });
    }

    function skelRows(n = 4) {
        return Array.from({ length: n }, () => `
            <div class="vo-skel-row">
                <div class="vo-skel vo-skel-circle"></div>
                <div class="vo-skel-block">
                    <div class="vo-skel vo-skel-line1"></div>
                    <div class="vo-skel vo-skel-line2"></div>
                </div>
            </div>`).join('');
    }

    function stopAllAudio() {
        if (_currentPreviewAudio) { _currentPreviewAudio.pause(); _currentPreviewAudio = null; }
        if (_currentResultAudio) { _currentResultAudio.pause(); _currentResultAudio = null; }
        document.querySelectorAll('.vo-voice-play.playing').forEach(b => { b.classList.remove('playing'); b.textContent = 'Preview'; });
        document.querySelectorAll('.vo-result-play-btn.playing').forEach(b => b.classList.remove('playing'));
        _stopVisualizer();
    }

    // ── Derived data ────────────────────────────────────────────────────────
    function filteredVoices() {
        let list = [..._voices];

        if (S.language !== 'all') {
            list = list.filter(v => (v.language || v.lang || '').startsWith(S.language));
        }
        if (S.gender !== 'all') {
            list = list.filter(v => (v.gender || '').toLowerCase() === S.gender);
        }
        if (S.style !== 'all') {
            list = list.filter(v => {
                const styles = v.style || [];
                return styles.some(s => s.toLowerCase() === S.style.toLowerCase());
            });
        }
        if (S.search) {
            const q = S.search.toLowerCase();
            list = list.filter(v => {
                const name = (v.display_name || v.name || '').toLowerCase();
                const id = (v.id || '').toLowerCase();
                return name.includes(q) || id.includes(q);
            });
        }

        // Sort
        if (S.sortMode === 'az') {
            list.sort((a, b) => (a.display_name || a.name || '').localeCompare(b.display_name || b.name || ''));
        } else if (S.sortMode === 'country') {
            list.sort((a, b) => (a.locale || a.accent || '').localeCompare(b.locale || b.accent || ''));
        }

        return list;
    }

    function getVoiceLabel(id) {
        const v = _voices.find(x => x.id === id);
        return v ? (v.display_name || v.name || id) : id;
    }

    // ── Settings update ─────────────────────────────────────────────────────
    function _set(key, val) {
        S[key] = val;
        // Re-render dependant parts
        if (['language', 'gender', 'search', 'style', 'sortMode'].includes(key)) {
            renderVoiceLibrary();
        }
    }

    // ── Render: Voice Settings (Left Column) ────────────────────────────────
    function renderSettingsColumn() {
        return `
        <div class="vo-card">
            <div class="vo-card-title"><i data-lucide="sliders"></i> Voice Settings</div>

            <!-- Language -->
            <div class="vo-form-group">
                <label class="vo-form-label">Language</label>
                <select class="vo-select" id="vo-language" onchange="Voiceover._set('language', this.value)">
                    <option value="all" ${S.language === 'all' ? 'selected' : ''}>All Languages</option>
                    <option value="en" ${S.language === 'en' ? 'selected' : ''}>English</option>
                    <option value="af" ${S.language === 'af' ? 'selected' : ''}>Afrikaans</option>
                    <option value="sq" ${S.language === 'sq' ? 'selected' : ''}>Albanian</option>
                    <option value="am" ${S.language === 'am' ? 'selected' : ''}>Amharic</option>
                    <option value="ar" ${S.language === 'ar' ? 'selected' : ''}>Arabic</option>
                    <option value="az" ${S.language === 'az' ? 'selected' : ''}>Azerbaijani</option>
                    <option value="bn" ${S.language === 'bn' ? 'selected' : ''}>Bengali</option>
                    <option value="bs" ${S.language === 'bs' ? 'selected' : ''}>Bosnian</option>
                    <option value="bg" ${S.language === 'bg' ? 'selected' : ''}>Bulgarian</option>
                    <option value="my" ${S.language === 'my' ? 'selected' : ''}>Burmese</option>
                    <option value="ca" ${S.language === 'ca' ? 'selected' : ''}>Catalan</option>
                    <option value="zh" ${S.language === 'zh' ? 'selected' : ''}>Chinese</option>
                    <option value="hr" ${S.language === 'hr' ? 'selected' : ''}>Croatian</option>
                    <option value="cs" ${S.language === 'cs' ? 'selected' : ''}>Czech</option>
                    <option value="da" ${S.language === 'da' ? 'selected' : ''}>Danish</option>
                    <option value="nl" ${S.language === 'nl' ? 'selected' : ''}>Dutch</option>
                    <option value="et" ${S.language === 'et' ? 'selected' : ''}>Estonian</option>
                    <option value="fil" ${S.language === 'fil' ? 'selected' : ''}>Filipino</option>
                    <option value="fi" ${S.language === 'fi' ? 'selected' : ''}>Finnish</option>
                    <option value="fr" ${S.language === 'fr' ? 'selected' : ''}>French</option>
                    <option value="de" ${S.language === 'de' ? 'selected' : ''}>German</option>
                    <option value="el" ${S.language === 'el' ? 'selected' : ''}>Greek</option>
                    <option value="gu" ${S.language === 'gu' ? 'selected' : ''}>Gujarati</option>
                    <option value="he" ${S.language === 'he' ? 'selected' : ''}>Hebrew</option>
                    <option value="hi" ${S.language === 'hi' ? 'selected' : ''}>Hindi</option>
                    <option value="hu" ${S.language === 'hu' ? 'selected' : ''}>Hungarian</option>
                    <option value="is" ${S.language === 'is' ? 'selected' : ''}>Icelandic</option>
                    <option value="id" ${S.language === 'id' ? 'selected' : ''}>Indonesian</option>
                    <option value="it" ${S.language === 'it' ? 'selected' : ''}>Italian</option>
                    <option value="ja" ${S.language === 'ja' ? 'selected' : ''}>Japanese</option>
                    <option value="jv" ${S.language === 'jv' ? 'selected' : ''}>Javanese</option>
                    <option value="kn" ${S.language === 'kn' ? 'selected' : ''}>Kannada</option>
                    <option value="kk" ${S.language === 'kk' ? 'selected' : ''}>Kazakh</option>
                    <option value="km" ${S.language === 'km' ? 'selected' : ''}>Khmer</option>
                    <option value="ko" ${S.language === 'ko' ? 'selected' : ''}>Korean</option>
                    <option value="lo" ${S.language === 'lo' ? 'selected' : ''}>Lao</option>
                    <option value="lv" ${S.language === 'lv' ? 'selected' : ''}>Latvian</option>
                    <option value="lt" ${S.language === 'lt' ? 'selected' : ''}>Lithuanian</option>
                    <option value="mk" ${S.language === 'mk' ? 'selected' : ''}>Macedonian</option>
                    <option value="ms" ${S.language === 'ms' ? 'selected' : ''}>Malay</option>
                    <option value="ml" ${S.language === 'ml' ? 'selected' : ''}>Malayalam</option>
                    <option value="mt" ${S.language === 'mt' ? 'selected' : ''}>Maltese</option>
                    <option value="mr" ${S.language === 'mr' ? 'selected' : ''}>Marathi</option>
                    <option value="ne" ${S.language === 'ne' ? 'selected' : ''}>Nepali</option>
                    <option value="nb" ${S.language === 'nb' ? 'selected' : ''}>Norwegian</option>
                    <option value="ps" ${S.language === 'ps' ? 'selected' : ''}>Pashto</option>
                    <option value="fa" ${S.language === 'fa' ? 'selected' : ''}>Persian</option>
                    <option value="pl" ${S.language === 'pl' ? 'selected' : ''}>Polish</option>
                    <option value="pt" ${S.language === 'pt' ? 'selected' : ''}>Portuguese</option>
                    <option value="ro" ${S.language === 'ro' ? 'selected' : ''}>Romanian</option>
                    <option value="ru" ${S.language === 'ru' ? 'selected' : ''}>Russian</option>
                    <option value="sr" ${S.language === 'sr' ? 'selected' : ''}>Serbian</option>
                    <option value="si" ${S.language === 'si' ? 'selected' : ''}>Sinhala</option>
                    <option value="sk" ${S.language === 'sk' ? 'selected' : ''}>Slovak</option>
                    <option value="sl" ${S.language === 'sl' ? 'selected' : ''}>Slovenian</option>
                    <option value="so" ${S.language === 'so' ? 'selected' : ''}>Somali</option>
                    <option value="es" ${S.language === 'es' ? 'selected' : ''}>Spanish</option>
                    <option value="sw" ${S.language === 'sw' ? 'selected' : ''}>Swahili</option>
                    <option value="sv" ${S.language === 'sv' ? 'selected' : ''}>Swedish</option>
                    <option value="ta" ${S.language === 'ta' ? 'selected' : ''}>Tamil</option>
                    <option value="te" ${S.language === 'te' ? 'selected' : ''}>Telugu</option>
                    <option value="th" ${S.language === 'th' ? 'selected' : ''}>Thai</option>
                    <option value="tr" ${S.language === 'tr' ? 'selected' : ''}>Turkish</option>
                    <option value="uk" ${S.language === 'uk' ? 'selected' : ''}>Ukrainian</option>
                    <option value="ur" ${S.language === 'ur' ? 'selected' : ''}>Urdu</option>
                    <option value="uz" ${S.language === 'uz' ? 'selected' : ''}>Uzbek</option>
                    <option value="vi" ${S.language === 'vi' ? 'selected' : ''}>Vietnamese</option>
                    <option value="cy" ${S.language === 'cy' ? 'selected' : ''}>Welsh</option>
                    <option value="zu" ${S.language === 'zu' ? 'selected' : ''}>Zulu</option>
                </select>
            </div>

            <!-- Gender -->
            <div class="vo-form-group">
                <label class="vo-form-label">Gender</label>
                <div class="vo-seg-group" id="vo-gender-seg">
                    <button class="vo-seg-btn ${S.gender === 'all' ? 'active' : ''}" onclick="Voiceover._setGender('all')">All</button>
                    <button class="vo-seg-btn ${S.gender === 'male' ? 'active' : ''}" onclick="Voiceover._setGender('male')">Male</button>
                    <button class="vo-seg-btn ${S.gender === 'female' ? 'active' : ''}" onclick="Voiceover._setGender('female')">Female</button>
                </div>
            </div>

            <!-- Voice Search & List -->
            <div class="vo-form-group">
                <label class="vo-form-label">Voice Search</label>
                <div class="vo-search-wrap" style="margin-bottom: 12px;">
                    <i data-lucide="search"></i>
                    <input class="vo-input" id="vo-search" type="text" placeholder="Search by voice name…" value="${S.search}" oninput="Voiceover._set('search', this.value)">
                </div>
                <div class="vo-voice-list" id="vo-voice-list">
                    ${skelRows(5)}
                </div>
            </div>

            <!-- Voice Style Chips -->
            <div class="vo-form-group">
                <label class="vo-form-label">Voice Style</label>
                <div class="vo-chip-group" id="vo-style-chips">
                    ${['all', 'narration', 'news', 'conversational', 'calm', 'energetic'].map(s =>
            `<button class="vo-chip ${S.style === s ? 'active' : ''}" onclick="Voiceover._set('style','${s}')">${s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}</button>`
        ).join('')}
                </div>
            </div>

            <!-- Speed -->
            <div class="vo-slider-row">
                <div class="vo-slider-header">
                    <span class="vo-slider-label">Speed</span>
                    <span class="vo-slider-value" id="vo-speed-val">${S.speed.toFixed(1)}x</span>
                </div>
                <input type="range" class="vo-slider" id="vo-speed" min="0.5" max="2.0" step="0.05" value="${S.speed}" oninput="Voiceover._updateSlider('speed', this.value)">
            </div>

            <!-- Pitch -->
            <div class="vo-slider-row">
                <div class="vo-slider-header">
                    <span class="vo-slider-label">Pitch</span>
                    <span class="vo-slider-value" id="vo-pitch-val">${S.pitch}%</span>
                </div>
                <input type="range" class="vo-slider" id="vo-pitch" min="-20" max="20" step="1" value="${S.pitch}" oninput="Voiceover._updateSlider('pitch', this.value)">
            </div>

            <!-- Volume -->
            <div class="vo-slider-row">
                <div class="vo-slider-header">
                    <span class="vo-slider-label">Volume</span>
                    <span class="vo-slider-value" id="vo-volume-val">${S.volume}%</span>
                </div>
                <input type="range" class="vo-slider" id="vo-volume" min="0" max="100" step="1" value="${S.volume}" oninput="Voiceover._updateSlider('volume', this.value)">
            </div>

            <!-- Output Format -->
            <div class="vo-form-group">
                <label class="vo-form-label">Output Format</label>
                <div class="vo-seg-group" id="vo-format-seg">
                    <button class="vo-seg-btn ${S.outputFormat === 'mp3' ? 'active' : ''}" onclick="Voiceover._setFormat('mp3')">MP3</button>
                    <button class="vo-seg-btn ${S.outputFormat === 'wav' ? 'active' : ''}" onclick="Voiceover._setFormat('wav')">WAV</button>
                </div>
            </div>

            <!-- Normalize -->
            <div class="vo-toggle-row">
                <label class="vo-toggle">
                    <input type="checkbox" ${S.normalize ? 'checked' : ''} onchange="Voiceover._set('normalize', this.checked)">
                    <span class="vo-toggle-track"></span>
                </label>
                <span class="vo-toggle-label">Normalize audio (Recommended)</span>
            </div>
        </div>`;
    }

    // ── Render: Script Card ─────────────────────────────────────────────────
    function renderScriptCard() {
        const charCount = S.script.length;
        const isValid = charCount > 0 && charCount <= 5000;
        return `
        <div class="vo-card">
            <div class="vo-script-header">
                <div class="vo-script-header-left">
                    <div class="vo-script-title">Script</div>
                    <div class="vo-script-helper">Enter or paste your script below</div>
                </div>
                <div class="vo-char-badge ${isValid ? 'valid' : ''}" id="vo-char-badge">
                    <span id="vo-char-count">${charCount}</span> characters
                    ${isValid ? '<i data-lucide="check-circle" style="width:14px;height:14px;"></i>' : ''}
                </div>
            </div>
            <textarea class="vo-script-area" id="vo-script-input" placeholder="Write or paste your voiceover script here…" oninput="Voiceover._onScriptInput(this)">${S.script}</textarea>
            <div class="vo-script-actions">
                <button class="vo-btn-action preview" id="vo-preview-btn" onclick="Voiceover._previewVoice()" ${!S.selectedVoiceId ? 'disabled' : ''}>
                    <i data-lucide="play"></i> Preview Audio
                </button>
                <button class="vo-btn-action generate" id="vo-generate-btn" onclick="Voiceover._generate()" ${(!S.selectedVoiceId || !S.script.trim()) ? 'disabled' : ''}>
                    <i data-lucide="sparkles"></i> Generate Audio
                </button>
            </div>
            <div id="vo-preview-container"></div>
        </div>`;
    }

    // ── Render: Voice Library Contents ───────────────────────────────────────
    function renderVoiceLibrary() {
        const listEl = document.getElementById('vo-voice-list');
        const countEl = document.getElementById('vo-lib-count');
        if (!listEl) return;

        const voices = filteredVoices();
        if (countEl) countEl.textContent = `${voices.length} voices found`;

        listEl.className = `vo-voice-list ${S.viewMode === 'grid' ? 'grid-view' : ''}`;

        if (!voices.length) {
            listEl.innerHTML = `
                <div class="vo-empty-state">
                    <i data-lucide="mic-off"></i>
                    <h4>No voices found</h4>
                    <p>Try adjusting your filters.</p>
                </div>`;
            if (window.refreshIcons) window.refreshIcons();
            return;
        }

        listEl.innerHTML = voices.map(v => {
            const isSelected = v.id === S.selectedVoiceId;
            const displayName = v.display_name || v.name || v.id;
            const gender = (v.gender || '').toLowerCase();
            const styles = v.style || [];
            const gTag = gender ? `<span class="vo-voice-tag ${gender}">${gender}</span>` : '';
            const sTags = styles.map(s => `<span class="vo-voice-tag">${s}</span>`).join('');

            return `
            <div class="vo-voice-row ${isSelected ? 'selected' : ''}" data-voice-id="${v.id}" onclick="Voiceover._selectVoice('${v.id}')">
                <div class="vo-voice-info">
                    <div class="vo-voice-name">${displayName}</div>
                </div>
                <div class="vo-voice-actions">
                    <button class="vo-voice-play ${isSelected ? '' : ''}" onclick="event.stopPropagation(); Voiceover._playVoicePreview('${v.id}')">Preview</button>
                    ${isSelected ? `<span class="vo-selected-text">Selected</span>` : ''}
                </div>
            </div>`;
        }).join('');

        if (window.refreshIcons) window.refreshIcons();
    }

    // ── Render: Generated Results (Right Column) ────────────────────────────
    function renderResultsColumn() {
        return `
        <div class="vo-card vo-results-card">
            <div class="vo-results-header">
                <div class="vo-results-header-left">
                    <span class="vo-results-title">Generated Results</span>
                    <span class="vo-results-count" id="vo-results-count">0</span>
                </div>
                <div class="vo-results-header-right">
                    <button class="vo-btn-clear" onclick="Voiceover._clearResults()">Clear</button>
                </div>
            </div>
            <div class="vo-results-list" id="vo-results-list">
                <div class="vo-empty-state">
                    <i data-lucide="mic"></i>
                    <h4>No voiceovers generated yet</h4>
                    <p>Select a voice and enter your script to generate audio.</p>
                </div>
            </div>
            <button class="vo-view-more" onclick="Voiceover._loadMoreHistory()">
                <i data-lucide="clock"></i> View More History
            </button>
        </div>`;
    }

    // ── Render: Results List Contents ────────────────────────────────────────
    function renderResultsList() {
        const listEl = document.getElementById('vo-results-list');
        const countEl = document.getElementById('vo-results-count');
        if (!listEl) return;

        if (countEl) countEl.textContent = _results.length;

        if (!_results.length) {
            listEl.innerHTML = `
                <div class="vo-empty-state">
                    <i data-lucide="mic"></i>
                    <h4>No voiceovers generated yet</h4>
                    <p>Select a voice and enter your script to generate audio.</p>
                </div>`;
            if (window.refreshIcons) window.refreshIcons();
            return;
        }

        listEl.innerHTML = _results.map((r, idx) => {
            const voiceLabel = r.voice_label || r.voice || getVoiceLabel(r.voice_id || r.voice_name);
            const excerpt = (r.script_excerpt || r.script_text || '').substring(0, 150);
            const audioUrl = r.audio_url || r.audio_path || '';
            const wavUrl = r.wav_url || '';
            const duration = r.duration || 0;
            const created = r.created_at ? timeAgo(r.created_at) : '';

            return `
            <div class="vo-result-item" data-result-idx="${idx}">
                <div class="vo-result-top">
                    <div>
                        <span class="vo-result-voice">${voiceLabel}</span>
                        <span class="vo-result-time" style="margin-left:8px;">· ${created}</span>
                    </div>
                    <button class="vo-result-more" title="More"><i data-lucide="more-horizontal"></i></button>
                </div>
                <div class="vo-result-excerpt">${excerpt}</div>
                <div class="vo-result-wave" id="vo-rwave-${idx}">${resultWaveBars()}</div>
                <div class="vo-result-playback">
                    <button class="vo-result-play-btn" id="vo-rplay-${idx}" onclick="Voiceover._playResult(${idx})" title="Play">
                        <i data-lucide="play"></i>
                    </button>
                    <span class="vo-result-duration" id="vo-rdur-${idx}">00:00 / ${fmtDuration(duration)}</span>
                    <span class="vo-result-vol"><i data-lucide="volume-2"></i></span>
                </div>
                <div class="vo-result-actions">
                    ${audioUrl ? `<button class="vo-result-btn download-mp3" onclick="Voiceover._downloadResult('${audioUrl}','mp3')"><i data-lucide="download"></i> Download MP3</button>` : ''}
                    ${wavUrl ? `<button class="vo-result-btn download-wav" onclick="Voiceover._downloadResult('${wavUrl}','wav')"><i data-lucide="download"></i> Download WAV</button>` : `<button class="vo-result-btn download-wav" disabled style="opacity:0.3;cursor:not-allowed;"><i data-lucide="download"></i> Download WAV</button>`}
                    <button class="vo-result-btn add-project" onclick="Voiceover._addToProject(${idx})"><i data-lucide="folder-plus"></i> Add to Project</button>
                </div>
            </div>`;
        }).join('');

        if (window.refreshIcons) window.refreshIcons();
    }

    // ── Actions ─────────────────────────────────────────────────────────────

    // Select voice
    function _selectVoice(id) {
        S.selectedVoiceId = id;
        renderVoiceLibrary();
        _updateButtonStates();
        if (window.showToast) window.showToast(`Voice selected: ${getVoiceLabel(id)}`, 'info');
    }

    async function _playVoicePreview(id) {
        if (_currentPreviewAudio && _currentPreviewId === id) {
            const btn = document.querySelector(`.vo-voice-row[data-voice-id="${id}"] .vo-voice-play`);
            if (!_currentPreviewAudio.paused) {
                _currentPreviewAudio.pause();
                if (btn) { btn.classList.remove('playing'); btn.textContent = 'Preview'; }
                _stopVisualizer();
            } else {
                _currentPreviewAudio.play();
                if (btn) { btn.classList.add('playing'); btn.textContent = 'Stop'; }
                _startVisualizer(`.vo-voice-row[data-voice-id="${id}"] .vo-mini-wave`);
            }
            return;
        }

        stopAllAudio();
        _currentPreviewId = id;
        const btn = document.querySelector(`.vo-voice-row[data-voice-id="${id}"] .vo-voice-play`);
        if (btn) { btn.classList.add('playing'); btn.textContent = 'Stop'; }

        const previewText = S.script.trim() ? S.script.substring(0, 100) : 'This is a preview of the selected voice. How does it sound?';

        try {
            const res = await fetch('/api/voiceover/preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    voice_id: id,
                    text: previewText,
                    speed: S.speed,
                    pitch: S.pitch,
                    volume: S.volume,
                    format: S.outputFormat,
                }),
            });
            if (!res.ok) throw new Error('Preview failed');
            const data = await res.json();

            _currentPreviewAudio = new Audio(data.audio_url);
            _currentPreviewAudio.play();
            _startVisualizer(`.vo-voice-row[data-voice-id="${id}"] .vo-mini-wave`);

            _currentPreviewAudio.onended = () => {
                if (btn) { btn.classList.remove('playing'); btn.textContent = 'Preview'; }
                _currentPreviewAudio = null;
                _stopVisualizer();
            };
        } catch (e) {
            if (btn) { btn.classList.remove('playing'); btn.textContent = 'Preview'; }
            _stopVisualizer();
            if (window.showToast) window.showToast('Voice preview failed: ' + e.message, 'error');
        }
    }

    // Preview button handler
    async function _previewVoice() {
        if (!S.selectedVoiceId) return;
        await _playVoicePreview(S.selectedVoiceId);
    }

    // Generate voiceover
    async function _generate() {
        if (!S.selectedVoiceId || !S.script.trim() || _isGenerating) return;
        _isGenerating = true;
        _updateButtonStates();

        const genBtn = document.getElementById('vo-generate-btn');
        const container = genBtn.closest('.vo-card');
        
        // Setup progress UI
        let progressContainer = document.getElementById('vo-progress-container');
        if (!progressContainer) {
            progressContainer = document.createElement('div');
            progressContainer.id = 'vo-progress-container';
            progressContainer.style = 'margin-top: 16px; border-radius: 8px; background: rgba(124, 58, 237, 0.1); height: 10px; overflow: hidden; position: relative; width: 100%;';
            const progressBar = document.createElement('div');
            progressBar.id = 'vo-progress-bar';
            progressBar.style = 'height: 100%; width: 0%; background: linear-gradient(90deg, var(--vo-purple), var(--vo-blue)); transition: width 0.3s ease; border-radius: 8px;';
            progressContainer.appendChild(progressBar);
            // Append right before preview container or at end of card
            const previewContainer = document.getElementById('vo-preview-container');
            if (previewContainer) {
                container.insertBefore(progressContainer, previewContainer);
            } else {
                container.appendChild(progressContainer);
            }
        }
        
        const progressBar = document.getElementById('vo-progress-bar');
        progressContainer.style.display = 'block';
        progressBar.style.width = '0%';

        if (genBtn) genBtn.innerHTML = '<div class="spinner" style="width:18px;height:18px;border:2px solid rgba(255,255,255,0.2);border-top-color:#fff;border-radius:50%;animation:voSpin 0.8s linear infinite;"></div> Generating…';

        const voId = 'vo_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
        let pollInterval;

        try {
            // Start polling progress
            pollInterval = setInterval(async () => {
                try {
                    const res = await fetch('/api/voiceover/progress/' + voId);
                    if (res.ok) {
                        const data = await res.json();
                        const p = Math.max(0, Math.min(100, data.progress || 0));
                        progressBar.style.width = p + '%';
                    }
                } catch(e) {}
            }, 1500);

            const res = await fetch('/api/voiceover/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    script_text: S.script,
                    voice_name: S.selectedVoiceId,
                    speed: S.speed,
                    vo_id: voId
                }),
            });
            
            clearInterval(pollInterval);
            progressBar.style.width = '100%';

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.detail || 'Generation failed');
            }
            const data = await res.json();

            if (data.error) throw new Error(data.error);

            // Add to results
            const newResult = {
                id: data.id,
                voice_id: S.selectedVoiceId,
                voice_label: getVoiceLabel(S.selectedVoiceId),
                script_excerpt: S.script.substring(0, 150),
                script_text: S.script,
                audio_url: data.audio_path || data.audio_url,
                wav_url: data.wav_url || '',
                duration: data.duration || 0,
                created_at: new Date().toISOString(),
            };

            _results.unshift(newResult);
            renderResultsList();

            if (window.showToast) window.showToast('Voiceover generated!', 'success');

        } catch (e) {
            clearInterval(pollInterval);
            progressContainer.style.display = 'none';
            if (window.showToast) window.showToast('Generation failed: ' + e.message, 'error');
        }

        setTimeout(() => {
            if (progressContainer) progressContainer.style.display = 'none';
            _isGenerating = false;
            _updateButtonStates();
            if (genBtn) genBtn.innerHTML = '<i data-lucide="mic"></i> Generate Voiceover';
            if (window.refreshIcons) window.refreshIcons();
        }, 1000);
    }

    // Play result
    function _playResult(idx) {
        const r = _results[idx];
        if (!r) return;

        const btn = document.getElementById(`vo-rplay-${idx}`);
        const durEl = document.getElementById(`vo-rdur-${idx}`);

        if (_currentResultAudio && _currentResultAudio._idx === idx) {
            if (!_currentResultAudio.paused) {
                _currentResultAudio.pause();
                if (btn) { btn.classList.remove('playing'); btn.innerHTML = '<i data-lucide="play"></i>'; }
                _stopVisualizer();
            } else {
                _currentResultAudio.play();
                if (btn) { btn.classList.add('playing'); btn.innerHTML = '<i data-lucide="pause"></i>'; }
                _startVisualizer(`#vo-rwave-${idx}`);
            }
            if (window.refreshIcons) window.refreshIcons();
            return;
        }

        stopAllAudio();

        const audioUrl = r.audio_url || r.audio_path;
        if (!audioUrl) return;

        _currentResultAudio = new Audio(audioUrl);
        _currentResultAudio._idx = idx;
        if (btn) { btn.classList.add('playing'); btn.innerHTML = '<i data-lucide="pause"></i>'; }

        _currentResultAudio.ontimeupdate = () => {
            if (durEl && _currentResultAudio) {
                durEl.textContent = `${fmtDuration(_currentResultAudio.currentTime)} / ${fmtDuration(r.duration || _currentResultAudio.duration)}`;
            }
        };

        _currentResultAudio.onended = () => {
            if (btn) { btn.classList.remove('playing'); btn.innerHTML = '<i data-lucide="play"></i>'; }
            if (durEl) durEl.textContent = `00:00 / ${fmtDuration(r.duration)}`;
            _currentResultAudio = null;
            _stopVisualizer();
            if (window.refreshIcons) window.refreshIcons();
        };

        _currentResultAudio.play();
        _startVisualizer(`#vo-rwave-${idx}`);
        if (window.refreshIcons) window.refreshIcons();
    }

    // Download
    function _downloadResult(url, fmt) {
        const a = document.createElement('a');
        a.href = url;
        a.download = `voiceover.${fmt}`;
        a.click();
    }

    // Add to project
    function _addToProject(idx) {
        if (window.showToast) window.showToast('Added to project! (Use the editor to attach this audio.)', 'success');
    }

    // Clear results
    function _clearResults() {
        _results = [];
        renderResultsList();
    }

    // Load history from backend
    async function _loadHistory() {
        try {
            const res = await fetch('/api/voiceover/history?limit=10');
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                // Merge with existing results avoiding duplicates
                const existingIds = new Set(_results.map(r => r.id));
                data.forEach(item => {
                    if (!existingIds.has(item.id)) {
                        _results.push({
                            id: item.id,
                            voice_id: item.voice_name,
                            voice_label: getVoiceLabel(item.voice_name),
                            script_excerpt: (item.script_text || '').substring(0, 150),
                            script_text: item.script_text,
                            audio_url: item.audio_path,
                            wav_url: '',
                            duration: item.duration || 0,
                            created_at: item.created_at,
                        });
                    }
                });
                renderResultsList();
            }
        } catch { /* ignore */ }
    }

    function _loadMoreHistory() {
        _loadHistory();
        if (window.showToast) window.showToast('Loading history…', 'info');
    }

    // Script input handler
    function _onScriptInput(el) {
        S.script = el.value;
        const badge = document.getElementById('vo-char-badge');
        const countEl = document.getElementById('vo-char-count');
        if (countEl) countEl.textContent = S.script.length;
        if (badge) {
            const valid = S.script.length > 0 && S.script.length <= 5000;
            badge.className = `vo-char-badge ${valid ? 'valid' : ''}`;
            badge.innerHTML = `<span id="vo-char-count">${S.script.length}</span> characters ${valid ? '<i data-lucide="check-circle" style="width:14px;height:14px;"></i>' : ''}`;
            if (window.refreshIcons) window.refreshIcons();
        }
        _updateButtonStates();
    }

    // Slider handlers
    function _updateSlider(key, val) {
        const numVal = parseFloat(val);
        S[key] = numVal;
        const displayEl = document.getElementById(`vo-${key}-val`);
        if (displayEl) {
            if (key === 'speed') displayEl.textContent = numVal.toFixed(1) + 'x';
            else if (key === 'pitch') displayEl.textContent = numVal + '%';
            else if (key === 'volume') displayEl.textContent = Math.round(numVal) + '%';
        }
    }

    // Segmented button helpers
    function _setGender(val) {
        S.gender = val;
        document.querySelectorAll('#vo-gender-seg .vo-seg-btn').forEach(b => {
            b.classList.toggle('active', b.textContent.trim().toLowerCase() === val);
        });
        renderVoiceLibrary();
    }

    function _setFormat(val) {
        S.outputFormat = val;
        document.querySelectorAll('#vo-format-seg .vo-seg-btn').forEach(b => {
            b.classList.toggle('active', b.textContent.trim().toLowerCase() === val);
        });
    }

    function _setView(mode) {
        S.viewMode = mode;
        document.querySelectorAll('.vo-view-btn').forEach(b => {
            b.classList.toggle('active', b.getAttribute('title').toLowerCase() === mode);
        });
        renderVoiceLibrary();
    }

    // Update button disabled states
    function _updateButtonStates() {
        const previewBtn = document.getElementById('vo-preview-btn');
        const genBtn = document.getElementById('vo-generate-btn');
        if (previewBtn) previewBtn.disabled = !S.selectedVoiceId;
        if (genBtn) genBtn.disabled = !S.selectedVoiceId || !S.script.trim() || _isGenerating;
    }

    // ── Main Render ─────────────────────────────────────────────────────────
    async function render() {
        stopAllAudio();

        const main = document.getElementById('main-content');
        main.innerHTML = `
        <div class="vo-page">
            <!-- Header -->
            <div class="vo-page-header">
                <div class="vo-page-header-text">
                    <h1><i data-lucide="audio-waveform"></i> AI Voiceover</h1>
                    <p>Generate realistic AI voiceovers from text in seconds.</p>
                </div>
                <div class="vo-header-actions">
                    <button class="vo-btn-header secondary" onclick="Voiceover._importScript()">
                        <i data-lucide="upload"></i> Import Script
                    </button>
                    <button class="vo-btn-header secondary" onclick="Voiceover._loadMoreHistory()"><i data-lucide="history"></i> History</button>
                </div>
            </div>

            <!-- 2-Column Grid -->
            <div class="vo-grid">
                <!-- Left: Settings & Voices -->
                <div style="display:flex;flex-direction:column;gap:20px;">
                    ${renderSettingsColumn()}
                </div>

                <!-- Right: Script & Results -->
                <div style="display:flex;flex-direction:column;gap:20px;">
                    ${renderScriptCard()}
                    ${renderResultsColumn()}
                </div>
            </div>
        </div>`;

        if (window.refreshIcons) window.refreshIcons();

        // Load voices
        try {
            const voiceData = await API.request('/api/voiceover/voices/list');
            _voices = (voiceData || []).map(v => {
                // Normalize voice object
                const lang = v.lang || v.language || 'en-US';
                const parts = lang.split('-');
                const locale = parts[1] || 'US';
                const name = v.name || v.id;
                // Determine gender from name if not provided
                let gender = v.gender || '';
                if (!gender) {
                    const lowerName = name.toLowerCase();
                    const femaleNames = ['ana', 'aria', 'ava', 'emma', 'jenny', 'michelle', 'libby', 'maisie', 'sonia', 'natasha', 'clara', 'emily', 'molly', 'ezinne', 'asilia', 'imani', 'rosa', 'leah', 'luna', 'neerja', 'yan'];
                    gender = femaleNames.some(f => lowerName.includes(f)) ? 'female' : 'male';
                }

                // Format name "Ana (Female, US)" to "Ana - US"
                let cleanName = (v.display_name || v.name || v.id).replace(/\s*\(.*\)/, '').trim();
                let displayName = `${cleanName} - ${locale}`;

                return {
                    id: v.id,
                    display_name: displayName,
                    name: v.name || v.id,
                    locale: locale,
                    language: lang,
                    gender: gender.toLowerCase(),
                    accent: locale,
                    style: v.style || (v.engine === 'piper' ? ['narration'] : ['conversational']),
                    engine: v.engine || 'edge',
                    preview_url: v.preview_url || null,
                };
            });
            renderVoiceLibrary();
        } catch (e) {
            const listEl = document.getElementById('vo-voice-list');
            if (listEl) {
                listEl.innerHTML = `
                    <div class="vo-error-state">
                        <i data-lucide="alert-circle"></i>
                        <span>Could not load voices.</span>
                        <button class="vo-error-retry" onclick="Voiceover.render()">Retry</button>
                    </div>`;
            }
        }

        // Load history
        _loadHistory();

        if (window.refreshIcons) window.refreshIcons();
    }

    // Import script from file
    function _importScript() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.txt,.srt,.md';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const text = await file.text();
            S.script = text;
            const scriptInput = document.getElementById('vo-script-input');
            if (scriptInput) scriptInput.value = text;
            _onScriptInput({ value: text });
            if (window.showToast) window.showToast(`Imported ${file.name}`, 'success');
        };
        input.click();
    }


    function _toggleTheme() {
        const bd = document.body;
        if (bd.getAttribute('data-theme') === 'light') {
            bd.removeAttribute('data-theme');
        } else {
            bd.setAttribute('data-theme', 'light');
        }
    }
    // ── Public API ──────────────────────────────────────────────────────────
    return {
        render,
        _set,
        _setGender,
        _setFormat,
        _setView,
        _updateSlider,
        _selectVoice,
        _playVoicePreview,
        _previewVoice,
        _generate,
        _playResult,
        _downloadResult,
        _addToProject,
        _clearResults,
        _loadMoreHistory,
        _onScriptInput,
        _importScript,
        _toggleTheme,
    };
})();
