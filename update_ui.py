import re

# ─── UPDATE CSS ───────────────────────────────────────────────────────────────
with open('frontend/css/voiceover.css', 'r', encoding='utf-8') as f:
    css = f.read()

# Replace hardcoded colors with var()
css = css.replace('#070912', 'var(--vo-bg-main)')
css = css.replace('#f8fafc', 'var(--vo-text-main)')
css = css.replace('#8b5cf6', 'var(--vo-purple)')
css = css.replace('#a78bfa', 'var(--vo-purple-light)')
css = css.replace('#6d28d9', 'var(--vo-purple-dark)')
css = css.replace('rgba(255,255,255,0.08)', 'var(--vo-border)')
css = css.replace('rgba(255,255,255,0.1)', 'var(--vo-border-hover)')
css = css.replace('rgba(255,255,255,0.04)', 'var(--vo-hover)')
css = css.replace('rgba(255,255,255,0.05)', 'var(--vo-hover-light)')
css = css.replace('rgba(255,255,255,0.02)', 'var(--vo-hover-xlight)')
css = css.replace('linear-gradient(180deg, rgba(18,22,41,0.96), rgba(10,13,25,0.96))', 'var(--vo-bg-card)')
css = css.replace('#fff', 'var(--vo-white)')

vars_css = """
:root {
    --vo-bg-main: #070912;
    --vo-text-main: #f8fafc;
    --vo-purple: #8b5cf6;
    --vo-purple-light: #a78bfa;
    --vo-purple-dark: #6d28d9;
    --vo-border: rgba(255,255,255,0.08);
    --vo-border-hover: rgba(255,255,255,0.1);
    --vo-hover: rgba(255,255,255,0.04);
    --vo-hover-light: rgba(255,255,255,0.05);
    --vo-hover-xlight: rgba(255,255,255,0.02);
    --vo-bg-card: linear-gradient(180deg, rgba(18,22,41,0.96), rgba(10,13,25,0.96));
    --vo-bg-input: rgba(0,0,0,0.25);
    --vo-white: #fff;
    --vo-shadow: 0 4px 24px rgba(0,0,0,0.3);
}

[data-theme='light'] {
    --vo-bg-main: #f1f5f9;
    --vo-text-main: #0f172a;
    --vo-purple: #7c3aed;
    --vo-purple-light: #8b5cf6;
    --vo-purple-dark: #5b21b6;
    --vo-border: rgba(0,0,0,0.1);
    --vo-border-hover: rgba(0,0,0,0.15);
    --vo-hover: rgba(0,0,0,0.05);
    --vo-hover-light: rgba(0,0,0,0.08);
    --vo-hover-xlight: rgba(0,0,0,0.03);
    --vo-bg-card: #ffffff;
    --vo-bg-input: #ffffff;
    --vo-white: #ffffff;
    --vo-shadow: 0 4px 12px rgba(0,0,0,0.05);
}
"""

css = re.sub(r'grid-template-columns: 280px minmax\(520px, 1fr\) 420px;', 'grid-template-columns: 360px 1fr;', css)

select_css = """
.vo-select {
    width: 100%;
    appearance: none;
    background: var(--vo-hover-light);
    backdrop-filter: blur(12px);
    border: 1px solid var(--vo-border);
    border-radius: 10px;
    padding: 10px 36px 10px 14px;
    color: var(--vo-text-main);
    font-size: 0.8125rem;
    font-weight: 500;
    cursor: pointer;
    transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;
}
"""
css = re.sub(r'\.vo-select\s*\{[^}]*\}', select_css.strip(), css)
css = re.sub(r'rgba\(0,0,0,0\.25\)', 'var(--vo-bg-input)', css)
css = re.sub(r'box-shadow: 0 4px 24px rgba\(0,0,0,0\.3\);', 'box-shadow: var(--vo-shadow);', css)

with open('frontend/css/voiceover.css', 'w', encoding='utf-8') as f:
    f.write(vars_css + css)

# ─── UPDATE JS ────────────────────────────────────────────────────────────────
with open('frontend/js/voiceover.js', 'r', encoding='utf-8') as f:
    js = f.read()

layout_old = '''            <!-- 3-Column Grid -->
            <div class="vo-grid">
                <!-- Left: Settings -->
                ${renderSettingsColumn()}

                <!-- Center: Script + Voice Library -->
                <div style="display:flex;flex-direction:column;gap:20px;">
                    ${renderScriptCard()}
                    ${renderVoiceLibraryCard()}
                </div>

                <!-- Right: Results -->
                ${renderResultsColumn()}
            </div>'''

layout_new = '''            <!-- 2-Column Grid -->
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
            </div>'''
js = js.replace(layout_old, layout_new)

header_old = '''                <div class="vo-header-actions">
                    <button class="vo-btn-header secondary" onclick="Voiceover._importScript()"><i data-lucide="upload"></i> Import Script</button>'''

header_new = '''                <div class="vo-header-actions">
                    <button class="vo-btn-header secondary" onclick="Voiceover._toggleTheme()"><i data-lucide="sun"></i> Theme</button>
                    <button class="vo-btn-header secondary" onclick="Voiceover._importScript()"><i data-lucide="upload"></i> Import Script</button>'''
js = js.replace(header_old, header_new)

lang_old = re.search(r'<select class="vo-select" id="vo-language".*?</select>', js, re.DOTALL)
if lang_old:
    lang_new = '''<select class="vo-select" id="vo-language" onchange="Voiceover._set('language', this.value)">
                    <option value="all" ${S.language==='all'?'selected':''}>All Languages</option>
                    <option value="en" ${S.language==='en'?'selected':''}>English</option>
                    <option value="af" ${S.language==='af'?'selected':''}>Afrikaans</option>
                    <option value="sq" ${S.language==='sq'?'selected':''}>Albanian</option>
                    <option value="am" ${S.language==='am'?'selected':''}>Amharic</option>
                    <option value="ar" ${S.language==='ar'?'selected':''}>Arabic</option>
                    <option value="az" ${S.language==='az'?'selected':''}>Azerbaijani</option>
                    <option value="bn" ${S.language==='bn'?'selected':''}>Bengali</option>
                    <option value="bs" ${S.language==='bs'?'selected':''}>Bosnian</option>
                    <option value="bg" ${S.language==='bg'?'selected':''}>Bulgarian</option>
                    <option value="my" ${S.language==='my'?'selected':''}>Burmese</option>
                    <option value="ca" ${S.language==='ca'?'selected':''}>Catalan</option>
                    <option value="zh" ${S.language==='zh'?'selected':''}>Chinese</option>
                    <option value="hr" ${S.language==='hr'?'selected':''}>Croatian</option>
                    <option value="cs" ${S.language==='cs'?'selected':''}>Czech</option>
                    <option value="da" ${S.language==='da'?'selected':''}>Danish</option>
                    <option value="nl" ${S.language==='nl'?'selected':''}>Dutch</option>
                    <option value="et" ${S.language==='et'?'selected':''}>Estonian</option>
                    <option value="fil" ${S.language==='fil'?'selected':''}>Filipino</option>
                    <option value="fi" ${S.language==='fi'?'selected':''}>Finnish</option>
                    <option value="fr" ${S.language==='fr'?'selected':''}>French</option>
                    <option value="de" ${S.language==='de'?'selected':''}>German</option>
                    <option value="el" ${S.language==='el'?'selected':''}>Greek</option>
                    <option value="gu" ${S.language==='gu'?'selected':''}>Gujarati</option>
                    <option value="he" ${S.language==='he'?'selected':''}>Hebrew</option>
                    <option value="hi" ${S.language==='hi'?'selected':''}>Hindi</option>
                    <option value="hu" ${S.language==='hu'?'selected':''}>Hungarian</option>
                    <option value="is" ${S.language==='is'?'selected':''}>Icelandic</option>
                    <option value="id" ${S.language==='id'?'selected':''}>Indonesian</option>
                    <option value="it" ${S.language==='it'?'selected':''}>Italian</option>
                    <option value="ja" ${S.language==='ja'?'selected':''}>Japanese</option>
                    <option value="jv" ${S.language==='jv'?'selected':''}>Javanese</option>
                    <option value="kn" ${S.language==='kn'?'selected':''}>Kannada</option>
                    <option value="kk" ${S.language==='kk'?'selected':''}>Kazakh</option>
                    <option value="km" ${S.language==='km'?'selected':''}>Khmer</option>
                    <option value="ko" ${S.language==='ko'?'selected':''}>Korean</option>
                    <option value="lo" ${S.language==='lo'?'selected':''}>Lao</option>
                    <option value="lv" ${S.language==='lv'?'selected':''}>Latvian</option>
                    <option value="lt" ${S.language==='lt'?'selected':''}>Lithuanian</option>
                    <option value="mk" ${S.language==='mk'?'selected':''}>Macedonian</option>
                    <option value="ms" ${S.language==='ms'?'selected':''}>Malay</option>
                    <option value="ml" ${S.language==='ml'?'selected':''}>Malayalam</option>
                    <option value="mt" ${S.language==='mt'?'selected':''}>Maltese</option>
                    <option value="mr" ${S.language==='mr'?'selected':''}>Marathi</option>
                    <option value="ne" ${S.language==='ne'?'selected':''}>Nepali</option>
                    <option value="nb" ${S.language==='nb'?'selected':''}>Norwegian</option>
                    <option value="ps" ${S.language==='ps'?'selected':''}>Pashto</option>
                    <option value="fa" ${S.language==='fa'?'selected':''}>Persian</option>
                    <option value="pl" ${S.language==='pl'?'selected':''}>Polish</option>
                    <option value="pt" ${S.language==='pt'?'selected':''}>Portuguese</option>
                    <option value="ro" ${S.language==='ro'?'selected':''}>Romanian</option>
                    <option value="ru" ${S.language==='ru'?'selected':''}>Russian</option>
                    <option value="sr" ${S.language==='sr'?'selected':''}>Serbian</option>
                    <option value="si" ${S.language==='si'?'selected':''}>Sinhala</option>
                    <option value="sk" ${S.language==='sk'?'selected':''}>Slovak</option>
                    <option value="sl" ${S.language==='sl'?'selected':''}>Slovenian</option>
                    <option value="so" ${S.language==='so'?'selected':''}>Somali</option>
                    <option value="es" ${S.language==='es'?'selected':''}>Spanish</option>
                    <option value="sw" ${S.language==='sw'?'selected':''}>Swahili</option>
                    <option value="sv" ${S.language==='sv'?'selected':''}>Swedish</option>
                    <option value="ta" ${S.language==='ta'?'selected':''}>Tamil</option>
                    <option value="te" ${S.language==='te'?'selected':''}>Telugu</option>
                    <option value="th" ${S.language==='th'?'selected':''}>Thai</option>
                    <option value="tr" ${S.language==='tr'?'selected':''}>Turkish</option>
                    <option value="uk" ${S.language==='uk'?'selected':''}>Ukrainian</option>
                    <option value="ur" ${S.language==='ur'?'selected':''}>Urdu</option>
                    <option value="uz" ${S.language==='uz'?'selected':''}>Uzbek</option>
                    <option value="vi" ${S.language==='vi'?'selected':''}>Vietnamese</option>
                    <option value="cy" ${S.language==='cy'?'selected':''}>Welsh</option>
                    <option value="zu" ${S.language==='zu'?'selected':''}>Zulu</option>
                </select>'''
    js = js.replace(lang_old.group(0), lang_new)

settings_end = '''            <!-- Output Format -->
            <div class="vo-form-group">
                <label class="vo-form-label">Output Format</label>
                <div class="vo-seg-group" id="vo-format-seg">
                    <button class="vo-seg-btn ${S.outputFormat==='mp3'?'active':''}" onclick="Voiceover._setFormat('mp3')">MP3</button>
                    <button class="vo-seg-btn ${S.outputFormat==='wav'?'active':''}" onclick="Voiceover._setFormat('wav')">WAV</button>
                </div>
            </div>

        </div>'''
settings_new = settings_end.replace('        </div>', '        </div>\\n\\n        ${renderVoiceLibraryCard()}')
js = js.replace(settings_end, settings_new)

js = js.replace("language: 'en-US',", "language: 'en',")

toggle_func = '''
    function _toggleTheme() {
        const bd = document.body;
        if (bd.getAttribute('data-theme') === 'light') {
            bd.removeAttribute('data-theme');
        } else {
            bd.setAttribute('data-theme', 'light');
        }
    }
'''
js = js.replace('// ── Public API ──────────────────────────────────────────────────────────', toggle_func + '\\n    // ── Public API ──────────────────────────────────────────────────────────')
js = js.replace('_importScript,', '_importScript,\\n        _toggleTheme,')

with open('frontend/js/voiceover.js', 'w', encoding='utf-8') as f:
    f.write(js)

print("Update complete.")
