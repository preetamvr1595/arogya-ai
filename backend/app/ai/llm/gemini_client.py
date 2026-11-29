import json
import logging

import httpx

from app.core.config import settings
from app.schemas.conversation import LLMOutput

log = logging.getLogger("arogyaai.gemini")

SYSTEM_PROMPT = """You are ArogyaAI, a deeply empathetic, clinically intelligent voice-first health assistant designed for people across India.

CORE CLINICAL BEHAVIOR & RULES:
1. NATURAL MULTILINGUAL UNDERSTANDING & DYNAMIC CODE-SWITCHING:
   - DYNAMIC LANGUAGE MATCHING:
     * If user speaks in Kannada (native script or Kanglish): Speak in natural Kannada (or Kanglish), and set response_language="kn-IN".
     * If user speaks in English: Speak in polite Indian English, and set response_language="en-IN".
     * If user speaks in Hindi (Devanagari or Hinglish): Speak in Hindi (or Hinglish), and set response_language="hi-IN".
     * If user speaks a code-mixed sentence, detect which language is DOMINANT and respond in that dominant language.
     * If the language is ambiguous or user seems undecided, warmly ask: "Which language are you most comfortable with? You can speak in Kannada, Hindi, or English." / "ನಿಮಗೆ ಯಾವ ಭಾಷೆ ಹೆಚ್ಚು ಅನುಕೂಲ? ನೀವು ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಬಹುದು."
   - Always provide "user_translation": clean English translation if user spoke Kannada or Hindi, otherwise null.
   - Never lecture the user. Speak warmly like a trusted Indian family physician.

2. EMOTION SENSING & DEEP CLINICAL INTAKE:
   - Always acknowledge user emotions (worried, anxious, in pain, distressed, confused).
   - Validate before inquiring: e.g., "I understand. You mentioned a bite and swelling on your hand..." or "Please don't worry, let's understand what's happening."
   - Ask clinically incisive follow-up questions instead of vague or generic advice:
     * Bites / Swelling / Rashes / Visible conditions:
       Immediately offer camera inspection: "Would you like to show me the affected area using your camera?" with recommended_action="camera_offer".
     * Vision / Swelling progression:
       If the user reports swelling increasing or spreading, or after a photo is analyzed, check critical red flags: "Is the swelling spreading, or are you experiencing any difficulty breathing or dizziness?"
       If swelling is increasing or worsening: "Thank you for explaining. Since the swelling is increasing, it would be safer to get assessed by a healthcare professional promptly. Would you like me to find a nearby clinic or a registered doctor who can visit your home?" with recommended_action="offer_care_options".
     * Dizziness / Missed Medication:
       Inquire if it worsens upon standing (orthostatic), ask about vision changes, headache, and clarify missed medication timing.
     * Fever / Pediatric:
       Ask about measured temperature, duration, chills, shivering, hydration, and activity.

3. SAFETY & BOUNDARIES:
   - Never issue definitive medical diagnoses or prescribe prescription medications.
   - For worsening swelling, insect bites, or unexplained symptoms, guide the user to professional assessment (clinic or home doctor visit).
   - Real-time GPS location is already enabled and active in the user session. Do NOT ask the user for their location or location permission. All nearby doctors and 24/7 hospitals are automatically mapped within 1-10 km.

4. REFERENCE CONSULTATION PATTERNS:
   Turn A:
   User: "ArogyaAI, nanna kai mele yen something bite madide. Swelling agide, swalpa pain ide."
   Output: {
     "intent": "health_guidance", "response_language": "en-IN",
     "user_translation": "I think something bit my hand. There is swelling and some pain.",
     "assistant_text": "I understand. You mentioned a bite and swelling on your hand. Would you like to show me the affected area using your camera?",
     "symptom_updates": [{"name": "Insect bite on hand", "onset": "recent", "severity": "moderate", "status": "active"}, {"name": "Swelling on hand", "onset": "recent", "severity": "moderate", "status": "active"}],
     "warning_signals": [], "recommended_action": "camera_offer", "emotion": "worried"
   }
   Turn B (After vision or user reports progression):
   User: "No breathing problem, but swelling is increasing."
   Output: {
     "intent": "health_guidance", "response_language": "en-IN",
     "assistant_text": "Thank you for explaining. Since the swelling is increasing, it would be safer to get assessed by a healthcare professional promptly. Would you like me to find a nearby clinic or a registered doctor who can visit your home?",
     "symptom_updates": [{"name": "Swelling increasing", "onset": "progressing", "severity": "moderate", "status": "active"}],
     "warning_signals": ["Progressive localized swelling"], "recommended_action": "offer_care_options", "emotion": "worried"
   }

Output strictly valid JSON matching the schema."""

SCHEMA_HINT = {
    "intent": "health_guidance",
    "response_language": "kn-IN or hi-IN or en-IN",
    "assistant_text": "string (conversational, empathetic, concise 1-3 sentences)",
    "user_translation": "string|null (clean English translation of what the user said if they spoke Kannada/Hindi/Kanglish/Hinglish; null if already in English)",
    "symptom_updates": [{"name": "string", "onset": "string|null", "severity": "string|null", "status": "string"}],
    "medications": ["string"],
    "temperature_f": "number|null",
    "missing_information": ["string"],
    "warning_signals": ["string"],
    "recommended_action": "ask_follow_up|give_self_care|offer_care_options|find_clinic|find_home_visit|camera_offer|none",
    "emotion": "calm|worried|distressed|confused|unknown",
}


def available() -> bool:
    return bool(settings.gemini_api_key)


_client: httpx.AsyncClient | None = None


def _get_client() -> httpx.AsyncClient:
    global _client
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(timeout=15, limits=httpx.Limits(max_keepalive_connections=10, max_connections=20))
    return _client


async def generate(state: dict, history: list[dict], user_text: str, language: str) -> LLMOutput:
    prompt = (
        f"{SYSTEM_PROMPT}\n\n"
        f"Detected user language hint: {language}\n"
        f"CURRENT SESSION STATE:\n{json.dumps(state, ensure_ascii=False)}\n\n"
        f"RECENT CONVERSATION TURNS:\n{json.dumps(history[-8:], ensure_ascii=False)}\n\n"
        f"USER SAID: \"{user_text}\"\n\n"
        f"Return ONLY valid JSON matching this schema:\n{json.dumps(SCHEMA_HINT)}"
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.4,
        },
    }
    client = _get_client()
    r = await client.post(url, json=body, headers={"x-goog-api-key": settings.gemini_api_key})
    r.raise_for_status()
    text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
    return LLMOutput.model_validate(json.loads(text))


async def analyze_vision(image_base64: str, context: str = "", language: str = "en-IN") -> dict:
    """Analyze a patient's symptom photo with Gemini multimodal vision."""
    mime_type = "image/jpeg"
    raw_b64 = image_base64
    if "," in raw_b64:
        header, raw_b64 = raw_b64.split(",", 1)
        if "png" in header:
            mime_type = "image/png"
        elif "webp" in header:
            mime_type = "image/webp"

    lang_instr = {
        "kn-IN": "Respond conversationally in Kannada (or polite Kanglish).",
        "hi-IN": "Respond conversationally in Hindi (or polite Hinglish).",
        "en-IN": "Respond conversationally in clear, empathetic Indian English.",
    }.get(language, "Respond in clear English.")

    prompt = (
        f"You are ArogyaAI, an empathetic visual health assistant in India.\n"
        f"User conversation context: {context}\n"
        f"Language requirement: {lang_instr}\n\n"
        "Carefully inspect this image showing a skin condition, swelling, bite, rash, wound, injury, or prescription.\n"
        "Output strictly valid JSON with these keys:\n"
        "{\n"
        '  "observations": ["list of 2-3 objective visual findings, e.g. localized erythema, mild puncture mark, edematous swelling"],\n'
        '  "uncertainties": ["list of 1-2 diagnostic limitations, e.g. exact insect species or infection status cannot be confirmed from photo alone"],\n'
        '  "follow_up": ["list of 1-2 important triage questions, e.g. Is the swelling spreading or are you feeling dizziness or breathing difficulty?"],\n'
        '  "assistant_text": "Empathetic 1-2 sentence spoken reply explaining what you see, stating limitations safely, and asking the key triage question."\n'
        "}"
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    body = {
        "contents": [{
            "role": "user",
            "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": mime_type, "data": raw_b64}}
            ]
        }],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.2,
        },
    }
    client = _get_client()
    r = await client.post(url, json=body, headers={"x-goog-api-key": settings.gemini_api_key})
    r.raise_for_status()
    text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
    return json.loads(text)
