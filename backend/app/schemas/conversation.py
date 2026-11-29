from typing import Any, Literal

from pydantic import BaseModel, Field


class SymptomUpdate(BaseModel):
    name: str
    onset: str | None = None
    severity: str | None = None
    status: str | None = "reported"


class LLMOutput(BaseModel):
    """The only shape the backend accepts from the LLM."""
    intent: str = "health_guidance"
    response_language: str = "en-IN"
    assistant_text: str
    symptom_updates: list[SymptomUpdate] = Field(default_factory=list)
    medications: list[str] = Field(default_factory=list)
    temperature_f: float | None = None
    missing_information: list[str] = Field(default_factory=list)
    warning_signals: list[str] = Field(default_factory=list)
    recommended_action: Literal[
        "ask_follow_up", "give_self_care", "offer_care_options",
        "find_clinic", "find_home_visit", "camera_offer", "none"] = "ask_follow_up"
    emotion: Literal["calm", "worried", "distressed", "confused", "unknown"] = "unknown"
    user_translation: str | None = None


class TurnRequest(BaseModel):
    session_id: str
    text: str
    language_hint: str | None = None  # e.g. kn-IN from the speech engine
    demo_script: bool = False
    lat: float | None = None
    lng: float | None = None
    location_name: str | None = None


class Action(BaseModel):
    type: Literal["none", "request_location", "show_providers", "emergency_prompt",
                  "emergency_handoff", "show_guidance", "offer_care_options", "camera_offer"] = "none"
    data: dict[str, Any] = Field(default_factory=dict)


class TurnResponse(BaseModel):
    session_id: str
    assistant_text: str
    language: str
    urgency: str
    state: dict[str, Any]
    action: Action = Field(default_factory=Action)
    guidance: list[dict[str, Any]] = Field(default_factory=list)
    engine: str = "demo"
    safety_reasons: list[str] = Field(default_factory=list)
    user_translation: str | None = None
    audio_base64: str | None = None
