"""Session state: Redis when REDIS_URL is set and reachable, else in-memory."""
import json
import logging

from app.core.config import settings

log = logging.getLogger("arogyaai.sessions")
_mem: dict[str, dict] = {}
_redis = None

if settings.redis_url:
    try:
        import redis  # type: ignore
        _redis = redis.Redis.from_url(settings.redis_url, decode_responses=True)
        _redis.ping()
        log.info("Session store: Redis")
    except Exception as e:  # noqa: BLE001
        log.warning("Redis unavailable (%s); using in-memory sessions", e)
        _redis = None


def new_state(session_id: str) -> dict:
    return {"session_id": session_id, "response_language": "en-IN", "symptoms": [], "medications": [],
            "measurements": {"temperature_f": None}, "warning_signals": [], "urgency": "undetermined",
            "asked": [], "answered": [], "turns": 0, "pending_emergency": False, "last_asked": None,
            "emotion": "unknown", "history": []}


def load(session_id: str) -> dict:
    if _redis:
        raw = _redis.get(f"sess:{session_id}")
        if raw:
            return json.loads(raw)
    elif session_id in _mem:
        return _mem[session_id]
    return new_state(session_id)


def save(state: dict) -> None:
    if _redis:
        _redis.setex(f"sess:{state['session_id']}", 3600, json.dumps(state, ensure_ascii=False))
    else:
        _mem[state["session_id"]] = state


def reset(session_id: str) -> None:
    if _redis:
        _redis.delete(f"sess:{session_id}")
    _mem.pop(session_id, None)
