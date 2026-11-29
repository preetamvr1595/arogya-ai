"""Minimal signed-token auth for the prototype (HMAC, no external deps).
Replace with a real identity provider (OTP login, JWT) before production."""
import base64
import hashlib
import hmac
import json
import time

from fastapi import Header, HTTPException

from app.core.config import settings


def make_token(role: str, subject: int | None = None, ttl: int = 86400) -> str:
    payload = base64.urlsafe_b64encode(json.dumps({"r": role, "s": subject, "e": int(time.time()) + ttl}).encode()).decode()
    sig = hmac.new(settings.jwt_secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def parse_token(token: str) -> dict | None:
    try:
        payload, sig = token.split(".")
        good = hmac.new(settings.jwt_secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, good):
            return None
        data = json.loads(base64.urlsafe_b64decode(payload))
        return data if data["e"] > time.time() else None
    except Exception:  # noqa: BLE001
        return None


def _auth(authorization: str | None, role: str) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Missing token")
    data = parse_token(authorization[7:])
    if not data or data["r"] != role:
        raise HTTPException(403, "Not allowed")
    return data


def require_admin(authorization: str | None = Header(default=None)) -> dict:
    return _auth(authorization, "admin")


def require_doctor(authorization: str | None = Header(default=None)) -> dict:
    return _auth(authorization, "doctor")
