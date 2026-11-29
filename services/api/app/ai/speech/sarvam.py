"""Sarvam speech clients (REST). If no key is set, the routes tell the browser
to fall back to the Web Speech API so the demo still works."""
import base64
import logging

import httpx

from app.core.config import settings

log = logging.getLogger("arogyaai.sarvam")
BASE = "https://api.sarvam.ai"

# Bulbul output languages we promise for the demo.
TTS_LANGS = {"kn-IN", "hi-IN", "en-IN"}


def available() -> bool:
    return bool(settings.sarvam_api_key)


async def transcribe(audio: bytes, filename: str = "audio.webm", content_type: str = "audio/webm") -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            f"{BASE}/speech-to-text",
            headers={"api-subscription-key": settings.sarvam_api_key},
            files={"file": (filename, audio, content_type)},
            data={"model": settings.sarvam_stt_model},
        )
        r.raise_for_status()
        j = r.json()
    return {"text": j.get("transcript", ""), "language": j.get("language_code") or "en-IN"}


async def synthesize(text: str, language: str) -> str | None:
    """Returns base64 audio or None when the language is not supported."""
    if language not in TTS_LANGS:
        return None
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            f"{BASE}/text-to-speech",
            headers={"api-subscription-key": settings.sarvam_api_key, "Content-Type": "application/json"},
            json={"text": text[:2500], "target_language_code": language, "model": settings.sarvam_tts_model},
        )
        r.raise_for_status()
        audios = r.json().get("audios") or []
    return audios[0] if audios else None
