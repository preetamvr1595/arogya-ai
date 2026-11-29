"""Conversation orchestrator.

Order of authority on every turn:
  1. Safety engine (deterministic) - can override everything.
  2. Pending emergency consent handling.
  3. LLM (Gemini) or the offline demo engine for natural conversation.
  4. Backend decides which actions are allowed; the LLM only suggests.
"""
import logging

from app.ai.conversation import demo_engine, session_store
from app.ai.knowledge import guidance as kb
from app.ai.llm import gemini_client
from app.ai.llm import groq_client
from app.ai.speech import sarvam
from app.ai.safety import triage_engine as triage
from app.db.database import AuditLog, EmergencyEvent, SessionLocal, SymptomLog
from app.schemas.conversation import Action, LLMOutput, TurnResponse

log = logging.getLogger("arogyaai.orchestrator")

EMERGENCY_TEXT = {
    "en-IN": "What you describe may need immediate medical help. Please don't wait for a routine appointment. Shall I help you call emergency services (112) now? Say yes or no.",
    "hi-IN": "आपने जो बताया उसमें तुरंत चिकित्सा मदद की ज़रूरत हो सकती है। कृपया सामान्य अपॉइंटमेंट का इंतज़ार न करें। क्या मैं आपको अभी आपातकालीन सेवा (112) से जोड़ूँ? हाँ या नहीं बोलिए।",
    "kn-IN": "ನೀವು ಹೇಳಿದ್ದಕ್ಕೆ ತಕ್ಷಣದ ವೈದ್ಯಕೀಯ ಸಹಾಯ ಬೇಕಾಗಬಹುದು. ದಯವಿಟ್ಟು ಸಾಮಾನ್ಯ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗೆ ಕಾಯಬೇಡಿ. ಈಗ ತುರ್ತು ಸೇವೆ (112) ಗೆ ಕರೆ ಮಾಡಲು ಸಹಾಯ ಮಾಡಲೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.",
}
EMERGENCY_YES = {
    "en-IN": "Connecting you to 112 now. Stay on the line and follow the operator's instructions. Tell them your location and what happened. I have not dispatched anything myself - the emergency service decides that.",
    "hi-IN": "अभी 112 से जोड़ रहा हूँ। लाइन पर बने रहें और ऑपरेटर की बात मानें। उन्हें अपनी लोकेशन और क्या हुआ बताइए। एम्बुलेंस भेजने का फ़ैसला आपातकालीन सेवा करती है, मैं नहीं।",
    "kn-IN": "ಈಗ 112 ಗೆ ಸಂಪರ್ಕಿಸುತ್ತಿದ್ದೇನೆ. ಲೈನ್‌ನಲ್ಲಿ ಇರಿ ಮತ್ತು ಆಪರೇಟರ್ ಹೇಳಿದಂತೆ ಮಾಡಿ. ನಿಮ್ಮ ಸ್ಥಳ ಮತ್ತು ಏನಾಯಿತು ಎಂದು ಹೇಳಿ. ಆಂಬ್ಯುಲೆನ್ಸ್ ಕಳುಹಿಸುವ ನಿರ್ಧಾರ ತುರ್ತು ಸೇವೆಯದು.",
}
EMERGENCY_NO = {
    "en-IN": "Okay, I won't call. But please get help quickly - the number is 112 any time. Is someone with you?",
    "hi-IN": "ठीक है, मैं कॉल नहीं करूँगा। पर कृपया जल्दी मदद लें - 112 कभी भी डायल करें। क्या कोई आपके साथ है?",
    "kn-IN": "ಸರಿ, ನಾನು ಕರೆ ಮಾಡುವುದಿಲ್ಲ. ಆದರೆ ದಯವಿಟ್ಟು ಬೇಗ ಸಹಾಯ ಪಡೆಯಿರಿ - 112 ಯಾವಾಗ ಬೇಕಾದರೂ ಡಯಲ್ ಮಾಡಿ. ನಿಮ್ಮ ಜೊತೆ ಯಾರಾದರೂ ಇದ್ದಾರೆಯೇ?",
}
EMERGENCY_UNCLEAR = {
    "en-IN": "I didn't catch that. Should I call emergency services (112) now? Please say yes or no.",
    "hi-IN": "मैं समझ नहीं पाया। क्या मैं अभी 112 पर कॉल करवाऊँ? हाँ या नहीं बोलिए।",
    "kn-IN": "ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ಈಗ 112 ಗೆ ಕರೆ ಮಾಡಲೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.",
}
LOCATION_ASK = {
    "en-IN": "May I use your current location to find providers near you?",
    "hi-IN": "क्या मैं पास के प्रदाता ढूँढने के लिए आपकी लोकेशन इस्तेमाल कर सकता हूँ?",
    "kn-IN": "ನಿಮ್ಮ ಹತ್ತಿರದ ವೈದ್ಯರನ್ನು ಹುಡುಕಲು ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಬಳಸಬಹುದೇ?",
}


def _audit(session_id: str, action: str, detail: dict) -> None:
    try:
        with SessionLocal() as db:
            db.add(AuditLog(session_id=session_id, action=action, detail=detail))
            db.commit()
    except Exception:  # noqa: BLE001
        log.exception("audit failed")


def _lang(state: dict, text: str, hint: str | None) -> str:
    detected = demo_engine.detect_language(text, hint)
    # keep the session language unless the user clearly switched
    if detected != "en-IN" or hint == "en-IN" or not state.get("turns"):
        return detected
    return state.get("response_language", "en-IN")


def _merge(state: dict, out: LLMOutput) -> None:
    for u in out.symptom_updates:
        existing = next((s for s in state["symptoms"] if s["name"] == u.name), None)
        if existing:  # a correction updates, never duplicates
            if u.onset:
                existing["onset"] = u.onset
            if u.severity:
                existing["severity"] = u.severity
        else:
            state["symptoms"].append(u.model_dump())
    # a statement like "since yesterday" applies to symptoms lacking onset
    for m in out.medications:
        if m not in state["medications"]:
            state["medications"].append(m)
    if out.temperature_f is not None:
        state["measurements"]["temperature_f"] = out.temperature_f
    for w in out.warning_signals:
        if w not in state["warning_signals"]:
            state["warning_signals"].append(w)
    state["emotion"] = out.emotion
    mapping = {"duration": "duration", "temperature": "temp", "red_flags": "redflag", "medications": "meds"}
    for m in out.missing_information:
        if m in mapping and mapping[m] not in state["asked"]:
            state["asked"].append(mapping[m])
            state["last_asked"] = mapping[m]


def _log_symptoms(state: dict, new_names: list[str], lang: str) -> None:
    """Anonymous counts only - powers the admin community-insights panel."""
    if not new_names:
        return
    try:
        with SessionLocal() as db:
            for n in new_names:
                db.add(SymptomLog(symptom=n, urgency=state.get("urgency", "routine"), language=lang))
            db.commit()
    except Exception:  # noqa: BLE001
        log.exception("symptom log failed")


def _emergency_event(session_id: str, trigger: str) -> int:
    with SessionLocal() as db:
        ev = EmergencyEvent(session_id=session_id, trigger=trigger, handoff_status="prompted")
        db.add(ev)
        db.commit()
        return ev.id


def _emergency_update(event_id: int | None, consent: bool, status: str) -> None:
    if not event_id:
        return
    with SessionLocal() as db:
        ev = db.get(EmergencyEvent, event_id)
        if ev:
            ev.consent, ev.handoff_status = consent, status
            db.commit()


def _resp(state, text, lang, urgency, action=None, guidance=None, engine="demo", reasons=None, user_translation=None, audio_base64=None) -> TurnResponse:
    state["history"].append({"role": "assistant", "text": text})
    state["history"] = state["history"][-20:]
    session_store.save(state)
    public = {k: v for k, v in state.items() if k not in ("history",)}
    return TurnResponse(session_id=state["session_id"], assistant_text=text, language=lang, urgency=urgency,
                        state=public, action=action or Action(), guidance=guidance or [], engine=engine,
                        safety_reasons=reasons or [], user_translation=user_translation, audio_base64=audio_base64)


async def handle_turn(
    session_id: str,
    text: str,
    language_hint: str | None = None,
    lat: float | None = None,
    lng: float | None = None,
    location_name: str | None = None,
) -> TurnResponse:
    state = session_store.load(session_id)
    if lat is not None and lng is not None:
        state["lat"] = lat
        state["lng"] = lng
    if location_name:
        state["location_name"] = location_name
    lang = _lang(state, text, language_hint)
    state["response_language"] = lang
    state["turns"] += 1
    state["history"].append({"role": "user", "text": text})

    # ---- 2. Pending emergency consent (checked before anything else) ----
    if state.get("pending_emergency"):
        answer = triage.is_affirmative(text)
        ev_id = state.get("emergency_event_id")
        if answer is True:
            state["pending_emergency"] = False
            _emergency_update(ev_id, True, "consented")
            _audit(session_id, "emergency_consent_yes", {"event": ev_id})
            return _resp(state, EMERGENCY_YES[lang], lang, triage.EMERGENCY,
                         Action(type="emergency_handoff", data={"number": "112", "tel": "tel:112"}))
        if answer is False:
            state["pending_emergency"] = False
            _emergency_update(ev_id, False, "declined")
            _audit(session_id, "emergency_consent_no", {"event": ev_id})
            return _resp(state, EMERGENCY_NO[lang], lang, triage.EMERGENCY,
                         Action(type="emergency_prompt", data={"number": "112", "tel": "tel:112", "declined": True}))
        # unclear: a *new* danger statement still re-prompts; otherwise ask again
        return _resp(state, EMERGENCY_UNCLEAR[lang], lang, triage.EMERGENCY,
                     Action(type="emergency_prompt", data={"number": "112", "tel": "tel:112"}))

    # ---- 1. Safety engine ----
    result = triage.assess(text)  # only the current utterance can newly trigger
    if result.urgency == triage.EMERGENCY:
        state["urgency"] = triage.EMERGENCY
        state["pending_emergency"] = True
        for r in result.reasons:
            if r not in state["warning_signals"]:
                state["warning_signals"].append(r)
        state["emergency_event_id"] = _emergency_event(session_id, ", ".join(result.reasons))
        _audit(session_id, "emergency_detected", {"reasons": result.reasons})
        return _resp(state, EMERGENCY_TEXT[lang], lang, triage.EMERGENCY,
                     Action(type="emergency_prompt", data={"number": "112", "tel": "tel:112", "reasons": result.reasons}),
                     reasons=result.reasons)
    if result.urgency == triage.URGENT:
        state["urgency"] = triage.URGENT
        for r in result.reasons:
            if r not in state["warning_signals"]:
                state["warning_signals"].append(r)

    # user answered the red-flag question with no danger sign -> mark answered
    if state.get("last_asked") in ("redflag", "meds", "temp", "duration"):
        if state["last_asked"] not in state["answered"]:
            state["answered"].append(state["last_asked"])

    # ---- 3. Conversation engine ----
    engine = "demo"
    out: LLMOutput | None = None
    if gemini_client.available():
        try:
            out = await gemini_client.generate({k: v for k, v in state.items() if k != "history"},
                                               state["history"], text, lang)
            engine = "gemini"
        except Exception as e:  # noqa: BLE001
            log.warning("Gemini failed (%s); trying Groq fallback", e)
    if out is None and groq_client.available():
        try:
            out = await groq_client.generate({k: v for k, v in state.items() if k != "history"},
                                             state["history"], text, lang)
            engine = "groq"
        except Exception as e:  # noqa: BLE001
            log.warning("Groq also failed (%s); using offline demo engine", e)
    if out is None:
        out = demo_engine.respond(state, text, lang)
    if out and getattr(out, "response_language", None) in ("kn-IN", "hi-IN", "en-IN", "ta-IN", "te-IN"):
        lang = out.response_language
        state["response_language"] = lang
    before = {x["name"] for x in state["symptoms"]}
    _merge(state, out)
    _log_symptoms(state, [x["name"] for x in state["symptoms"] if x["name"] not in before], lang)
    # the demo engine reads onset from the utterance; apply it to symptoms lacking one
    onset = demo_engine.extract(text)["onset"]
    if onset:
        for s in state["symptoms"]:
            s["onset"] = s.get("onset") or onset
    if demo_engine.extract(text)["meds_no"] and "meds" not in state["answered"]:
        state["answered"].append("meds")

    # ---- 4. Backend decides allowed actions ----
    action = Action()
    guidance: list[dict] = []
    reply = out.assistant_text
    rec = out.recommended_action
    if state["urgency"] == triage.URGENT and rec in ("give_self_care", "ask_follow_up") and "redflag" in state["asked"]:
        rec = "offer_care_options"
        reply = demo_engine.t("care_options", lang)
    if rec == "give_self_care":
        guidance = kb.retrieve(text, [s["name"] for s in state["symptoms"]])
        if guidance:
            action = Action(type="show_guidance", data={})
            steps = " ".join(guidance[0]["steps"][:3])
            reply = f"{demo_engine.t('self_care', lang)} {steps}" if lang == "en-IN" else demo_engine.t("self_care", lang)
            see = "; ".join(guidance[0]["see_doctor_if"][:2])
            if lang == "en-IN":
                reply += f" See a doctor if: {see}. Would you like me to find a doctor for you?"
        else:
            rec = "offer_care_options"
    if rec == "offer_care_options":
        action = Action(type="offer_care_options", data={})
        reply = reply if reply else demo_engine.t("care_options", lang)
    if rec in ("find_clinic", "find_home_visit"):
        mode = "home" if rec == "find_home_visit" else "clinic"
        if state.get("lat") is not None and state.get("lng") is not None:
            action = Action(type="request_location", data={"then": mode, "already_known": True})
            loc_label = state.get("location_name") or "your location"
            if lang == "kn-IN":
                reply = f"{reply} ನಿಮ್ಮ ಸ್ಥಳದ ({loc_label}) 1 ರಿಂದ 10 ಕಿ.ಮೀ ಒಳಗೆ ಲಭ್ಯವಿರುವ ವೈದ್ಯರು ಮತ್ತು ತುರ್ತು ಆಸ್ಪತ್ರೆಗಳನ್ನು ಹುಡುಕುತ್ತಿದ್ದೇನೆ."
            elif lang == "hi-IN":
                reply = f"{reply} आपकी लोकेशन ({loc_label}) के 1 से 10 किमी के दायरे में डॉक्टर और अस्पताल ढूँढ रहा हूँ।"
            else:
                reply = f"{reply} Finding verified doctors and 24/7 hospitals within 1-10 km of your location ({loc_label})."
        else:
            action = Action(type="request_location", data={"then": mode})
            reply = f"{reply} {LOCATION_ASK[lang]}"
    if rec == "camera_offer":
        action = Action(type="camera_offer", data={"prompt": reply})
    if rec == "ask_follow_up" and out.warning_signals and not state.get("pending_emergency"):
        state["urgency"] = triage.URGENT if state["urgency"] != triage.EMERGENCY else state["urgency"]

    audio_b64 = None
    if sarvam.available():
        try:
            audio_b64 = await sarvam.synthesize(reply, lang)
        except Exception as e:
            log.warning("Audio synthesis during turn failed: %s", e)

    return _resp(state, reply, lang, state["urgency"], action, guidance, engine, user_translation=out.user_translation if out else None, audio_base64=audio_b64)
