import json
import logging

import httpx

from app.core.config import settings
from app.schemas.conversation import LLMOutput

log = logging.getLogger("arogyaai.gemini")

SYSTEM_PROMPT = """You are ArogyaAI, a calm, kind multilingual health-access assistant for people in India.
RULES:
- You are NOT a doctor. Never diagnose, never prescribe medicines or doses, never promise outcomes.
- Reply in the user's language (response_language). Users mix Kannada/Hindi with English; match naturally. Use simple words, 1-3 short sentences.
- Ask ONLY ONE follow-up question at a time, and never repeat a question already answered in the state.
- Update the session state: extract symptoms, onset, temperature, medications. If the user corrects something, update it.
- Missing info to gather (as relevant): how long, temperature, breathing/chest problems, medicines taken, age, conditions, allergies.
- Emotion only changes your TONE (worried -> reassure and slow down; confused -> simpler questions). It never changes urgency.
- Emergencies are handled by a separate safety system. If you notice any danger sign, list it in warning_signals.
- When enough is known, set recommended_action: give_self_care (mild), offer_care_options (needs a doctor), or find_clinic / find_home_visit if the user asks.
- Do NOT invent doctors, clinics, bookings or phone numbers.
Return ONLY JSON matching the schema."""

SCHEMA_HINT = {
    "intent": "string", "response_language": "BCP-47 e.g. kn-IN, hi-IN, en-IN", "assistant_text": "string",
    "symptom_updates": [{"name": "string", "onset": "string|null", "severity": "string|null", "status": "string"}],
    "medications": ["string"], "temperature_f": "number|null", "missing_information": ["string"],
    "warning_signals": ["string"],
    "recommended_action": "ask_follow_up|give_self_care|offer_care_options|find_clinic|find_home_visit|none",
    "emotion": "calm|worried|distressed|confused|unknown",
}


def available() -> bool:
    return bool(settings.gemini_api_key)


async def generate(state: dict, history: list[dict], user_text: str, language: str) -> LLMOutput:
    prompt = (
        f"{SYSTEM_PROMPT}\n\nresponse_language: {language}\n"
        f"CURRENT SESSION STATE:\n{json.dumps(state, ensure_ascii=False)}\n\n"
        f"RECENT CONVERSATION:\n{json.dumps(history[-8:], ensure_ascii=False)}\n\n"
        f"USER SAID: {user_text}\n\nJSON schema: {json.dumps(SCHEMA_HINT)}"
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3}}
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.post(url, json=body, headers={"x-goog-api-key": settings.gemini_api_key})
        r.raise_for_status()
        text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
    return LLMOutput.model_validate(json.loads(text))
