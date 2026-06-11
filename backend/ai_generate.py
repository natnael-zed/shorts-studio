"""
ai_generate.py - AI script and commentary generation using Ollama.
Connects to a locally running Ollama instance.
"""

import json

try:
    import ollama as ollama_client
    OLLAMA_AVAILABLE = True
except ImportError:
    OLLAMA_AVAILABLE = False

# Default model for text generation
DEFAULT_MODEL = "llama3.2"


def check_ollama() -> dict:
    """Check if Ollama is running and available."""
    if not OLLAMA_AVAILABLE:
        return {"available": False, "error": "ollama package not installed"}

    try:
        models = ollama_client.list()
        model_names = [m.model for m in models.models] if hasattr(models, 'models') else []
        return {
            "available": True,
            "models": model_names,
        }
    except Exception as e:
        return {"available": False, "error": f"Cannot connect to Ollama: {str(e)}"}


def list_models() -> list:
    """List available Ollama models."""
    if not OLLAMA_AVAILABLE:
        return []
    try:
        models = ollama_client.list()
        return [m.model for m in models.models] if hasattr(models, 'models') else []
    except Exception:
        return []


def generate_script(prompt: str, style: str = "viral", model: str = None) -> dict:
    """
    Generate a video script or commentary using Ollama.

    Args:
        prompt: The user's prompt/topic
        style: One of 'viral', 'educational', 'funny', 'dramatic'
        model: Which Ollama model to use (defaults to DEFAULT_MODEL)
    """
    if not OLLAMA_AVAILABLE:
        return {"error": "ollama package not installed. Run: pip install ollama"}

    used_model = model or DEFAULT_MODEL

    style_instructions = {
        "viral": "Write in a viral, attention-grabbing TikTok/YouTube Shorts style. Use hooks, dramatic pauses, and engaging language. Keep it punchy and fast-paced.",
        "educational": "Write in an educational, informative style. Clear explanations, interesting facts, and a logical flow.",
        "funny": "Write in a funny, comedic style. Use humor, jokes, and witty observations. Keep it light and entertaining.",
        "dramatic": "Write in a dramatic, cinematic style. Build tension, use powerful language, and create an emotional impact.",
    }

    system_prompt = f"""You are a professional short-form video script writer. 
{style_instructions.get(style, style_instructions['viral'])}

RULES:
- The script should be 30-60 seconds when read aloud
- Start with a HOOK (the first line must grab attention)
- Keep sentences short and punchy
- Use natural spoken language (not formal writing)
- End with a call to action or cliffhanger
- Return ONLY the script text, no stage directions or formatting
- Do NOT include emojis or hashtags"""

    try:
        response = ollama_client.chat(
            model=used_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Write a short-form video script about: {prompt}"},
            ],
        )
        script_text = response.message.content.strip()
        return {
            "script": script_text,
            "model": used_model,
            "style": style,
            "word_count": len(script_text.split()),
            "estimated_duration": round(len(script_text.split()) / 2.5, 1),  # ~150 wpm
        }
    except Exception as e:
        return {"error": f"Ollama generation failed: {str(e)}"}


def generate_commentary(video_title: str, video_description: str = "", model: str = None) -> dict:
    """
    Generate commentary text for a video based on its title and description.
    """
    if not OLLAMA_AVAILABLE:
        return {"error": "ollama package not installed. Run: pip install ollama"}

    used_model = model or DEFAULT_MODEL

    system_prompt = """You are a professional video commentator for short-form content.
Generate engaging commentary for a video. The commentary should:
- Be 20-40 seconds when read aloud
- Sound natural and conversational
- Add context, reaction, or analysis to the video content
- Be suitable for a voiceover
- Return ONLY the commentary text"""

    user_msg = f"Write commentary for this video:\nTitle: {video_title}"
    if video_description:
        user_msg += f"\nDescription: {video_description}"

    try:
        response = ollama_client.chat(
            model=used_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_msg},
            ],
        )
        text = response.message.content.strip()
        return {
            "commentary": text,
            "model": used_model,
            "word_count": len(text.split()),
            "estimated_duration": round(len(text.split()) / 2.5, 1),
        }
    except Exception as e:
        return {"error": f"Ollama generation failed: {str(e)}"}


def generate_hook(topic: str, count: int = 5, model: str = None) -> dict:
    """
    Generate multiple viral hook options for a video.
    """
    if not OLLAMA_AVAILABLE:
        return {"error": "ollama package not installed. Run: pip install ollama"}

    used_model = model or DEFAULT_MODEL

    try:
        response = ollama_client.chat(
            model=used_model,
            messages=[
                {
                    "role": "system",
                    "content": f"Generate exactly {count} viral video hook lines for short-form content. Each hook should be one sentence that grabs attention immediately. Return them as a numbered list, one per line. No explanations.",
                },
                {"role": "user", "content": f"Topic: {topic}"},
            ],
        )
        hooks_text = response.message.content.strip()
        # Parse the numbered list
        hooks = []
        for line in hooks_text.split("\n"):
            line = line.strip()
            if line and line[0].isdigit():
                # Remove the number prefix
                parts = line.split(".", 1) if "." in line else line.split(")", 1)
                hook = parts[-1].strip() if len(parts) > 1 else line
                hooks.append(hook)
            elif line:
                hooks.append(line)

        return {
            "hooks": hooks[:count],
            "model": used_model,
            "topic": topic,
        }
    except Exception as e:
        return {"error": f"Ollama generation failed: {str(e)}"}
