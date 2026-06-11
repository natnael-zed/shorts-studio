import subprocess
import re

def run():
    try:
        out = subprocess.check_output(['edge-tts', '--list-voices'], encoding='utf-8')
    except Exception as e:
        print("Error running edge-tts:", e)
        return
    
    voices = []
    lines = out.splitlines()[2:] # Skip header
    for line in lines:
        line = line.strip()
        if not line:
            continue
        parts = line.split()
        if len(parts) >= 2:
            v_id = parts[0]
            gender = parts[1]
            
            # e.g., en-US-AriaNeural
            v_parts = v_id.split('-')
            if len(v_parts) >= 3:
                lang = f"{v_parts[0]}-{v_parts[1]}"
                short_name = v_parts[2].replace('Neural', '').replace('Multilingual', '')
                country = v_parts[1]
                name = f"{short_name} ({gender}, {country})"
                voices.append({
                    "id": v_id,
                    "name": name,
                    "lang": lang,
                    "engine": "edge"
                })
            
    # Format the Python code
    voices_str = "EDGE_VOICES = [\n"
    for v in voices:
        voices_str += f"    {repr(v)},\n"
    voices_str += "]"

    # Read voiceover.py
    with open('backend/voiceover.py', 'r', encoding='utf-8') as f:
        content = f.read()
        
    # Replace the EDGE_VOICES list
    content = re.sub(r'EDGE_VOICES = \[.*?\]', voices_str, content, flags=re.DOTALL)
    
    with open('backend/voiceover.py', 'w', encoding='utf-8') as f:
        f.write(content)
    
    print(f"Voices updated! Added {len(voices)} voices.")

run()
