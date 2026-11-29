"""Sarvam speech clients (REST). If no key is set, the routes tell the browser
to fall back to the Web Speech API so the demo still works.

Confirmed working (2026-11-29):
  STT: saaras:v2  (via /speech-to-text multipart upload)
  TTS: bulbul:v3  (bulbul:v2 deprecated; bulbul:v4-flash needs special access)
  TRANSLATE: mayura:v1 (auto language detection + multilingual translation)
"""
import base64
import logging

import httpx

from app.core.config import settings

log = logging.getLogger("arogyaai.sarvam")
BASE = "https://api.sarvam.ai"

# Supported output languages for TTS
TTS_LANGS = {"kn-IN", "hi-IN", "en-IN", "ta-IN", "te-IN", "ml-IN", "mr-IN"}

# Speaker map per language (bulbul:v3 verified speakers)
SPEAKER_MAP = {
    "kn-IN": "gokul",
    "hi-IN": "kavya",
    "en-IN": "aditya",
    "ta-IN": "aditya",
    "te-IN": "aditya",
    "ml-IN": "aditya",
    "mr-IN": "aditya",
}


def available() -> bool:
    return bool(settings.sarvam_api_key)


def _headers() -> dict:
    return {"api-subscription-key": settings.sarvam_api_key}


_client: httpx.AsyncClient | None = None


def _get_client() -> httpx.AsyncClient:
    global _client
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(timeout=20, limits=httpx.Limits(max_keepalive_connections=10, max_connections=20))
    return _client


def _normalize_content_type(content_type: str) -> tuple[str, str]:
    ct = (content_type or "").lower()
    if "wav" in ct:
        return "audio.wav", "audio/wav"
    if "mp3" in ct or "mpeg" in ct:
        return "audio.mp3", "audio/mpeg"
    if "ogg" in ct or "opus" in ct:
        return "audio.ogg", "audio/ogg"
    if "aac" in ct:
        return "audio.aac", "audio/aac"
    # Browser recordings in Chrome/Edge send audio/webm;codecs=opus which Sarvam rejects unless clean 'audio/webm'
    return "audio.webm", "audio/webm"


async def transcribe(audio: bytes, filename: str = "audio.webm", content_type: str = "audio/webm", language_code: str = "unknown") -> dict:
    """Send audio to Sarvam STT. Returns {text, language}."""
    fname, clean_ct = _normalize_content_type(content_type)
    client = _get_client()
    r = await client.post(
        f"{BASE}/speech-to-text",
        headers=_headers(),
        files={"file": (fname, audio, clean_ct)},
        data={
            "model": settings.sarvam_stt_model,
            "language_code": language_code if language_code and language_code != "auto" else "unknown",
            "with_timestamps": "false",
            "debug_mode": "false",
        },
    )
    r.raise_for_status()
    j = r.json()
    return {"text": j.get("transcript", ""), "language": j.get("language_code") or "en-IN"}


async def synthesize(text: str, language: str) -> str | None:
    """Returns base64 WAV audio or None when the language is not supported."""
    if language not in TTS_LANGS:
        language = "en-IN"  # fallback to English instead of returning None
    speaker = SPEAKER_MAP.get(language, "aditya")
    client = _get_client()
    r = await client.post(
        f"{BASE}/text-to-speech",
        headers={**_headers(), "Content-Type": "application/json"},
        json={
            "inputs": [text[:2000]],           # Sarvam uses 'inputs' (list), not 'text'
            "target_language_code": language,
            "speaker": speaker,
            "model": settings.sarvam_tts_model,  # bulbul:v3
            "pitch": 0,
            "pace": 1.0,
            "loudness": 1.5,
            "enable_preprocessing": True,
        },
    )
    r.raise_for_status()
    audios = r.json().get("audios") or []
    return audios[0] if audios else None


async def translate(text: str, source_lang: str = "auto", target_lang: str = "en-IN") -> dict:
    """Translate + detect language using Sarvam mayura:v1."""
    client = _get_client()
    r = await client.post(
        f"{BASE}/translate",
        headers={**_headers(), "Content-Type": "application/json"},
        json={
            "input": text[:2000],
            "source_language_code": source_lang,
            "target_language_code": target_lang,
            "model": "mayura:v1",
            "enable_preprocessing": True,
        },
    )
    r.raise_for_status()
    j = r.json()
    return {
        "translated_text": j.get("translated_text", ""),
        "detected_language": j.get("source_language_code", "en-IN"),
    }
