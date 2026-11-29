import base64
import logging

import httpx
from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.conversation import orchestrator, session_store
from app.ai.speech import sarvam
from app.core.config import settings
from app.core.security import make_token, parse_token, require_admin, require_doctor
from app.db.database import Consultation, EmergencyEvent, Provider, SymptomLog, get_db
from app.schemas.conversation import TurnRequest, TurnResponse
from app.services import booking_service as bs
from app.services import provider_service as ps

log = logging.getLogger("arogyaai.api")
router = APIRouter(prefix="/api")


# ---------------- config / health ----------------
@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/config")
def config():
    from app.ai.llm import gemini_client
    return {"demo_mode": settings.demo_mode, "gemini": gemini_client.available(), "sarvam": sarvam.available(),
            "emergency_number": "112",
            "notes": {"voice": "Sarvam" if sarvam.available() else "Browser speech (add SARVAM_API_KEY for Sarvam)",
                      "llm": "Gemini" if gemini_client.available() else "Offline demo engine (add GEMINI_API_KEY)"}}


# ---------------- voice / conversation ----------------
@router.post("/turn", response_model=TurnResponse)
async def turn(req: TurnRequest):
    if not req.text.strip():
        raise HTTPException(400, "Empty text")
    return await orchestrator.handle_turn(req.session_id, req.text.strip()[:2000], req.language_hint)


@router.post("/sessions/{session_id}/reset")
def reset(session_id: str):
    session_store.reset(session_id)
    return {"ok": True}


@router.post("/stt")
async def stt(file: UploadFile = File(...)):
    if not sarvam.available():
        raise HTTPException(503, "Sarvam key not configured - use browser speech recognition")
    try:
        return await sarvam.transcribe(await file.read(), file.filename or "audio.webm", file.content_type or "audio/webm")
    except httpx.HTTPError as e:
        raise HTTPException(502, f"Speech service error: {e}")


class TTSReq(BaseModel):
    text: str
    language: str = "en-IN"


@router.post("/tts")
async def tts(req: TTSReq):
    if not sarvam.available():
        raise HTTPException(503, "Sarvam key not configured - use browser speech synthesis")
    try:
        audio = await sarvam.synthesize(req.text, req.language)
    except httpx.HTTPError as e:
        raise HTTPException(502, f"Speech service error: {e}")
    if not audio:
        raise HTTPException(422, "Language not supported for spoken output")
    return {"audio_base64": audio, "format": "wav"}


# ---------------- providers ----------------
@router.get("/providers/search")
def providers_search(lat: float, lng: float, mode: str = "clinic", specialty: str | None = None, db: Session = Depends(get_db)):
    if mode not in ("clinic", "home"):
        raise HTTPException(400, "mode must be clinic or home")
    return {"mode": mode, "providers": ps.search(db, lat, lng, mode, specialty)}


class RegisterReq(BaseModel):
    kind: str = "doctor"
    name: str = Field(min_length=2, max_length=120)
    specialty: str = "General Physician"
    registration_number: str = Field(min_length=3, max_length=60)
    qualifications: str = ""
    address: str = ""
    lat: float
    lng: float
    phone: str = Field(min_length=6, max_length=30)
    languages: str = "English"
    home_visit: bool = False
    service_radius_km: float = 0


@router.post("/providers/register")
def register(req: RegisterReq, db: Session = Depends(get_db)):
    if req.kind not in ("doctor", "clinic", "hospital"):
        raise HTTPException(400, "Invalid kind")
    if db.query(Provider).filter(Provider.registration_number == req.registration_number).first():
        raise HTTPException(409, "This registration number is already submitted")
    p = Provider(**req.model_dump(), status="pending", available=False, is_demo=False)
    db.add(p)
    db.commit()
    return {"id": p.id, "status": "pending", "message": "Submitted. An admin will verify your registration before you appear to patients."}


# ---------------- auth ----------------
class DoctorLogin(BaseModel):
    registration_number: str
    phone: str


@router.post("/auth/doctor")
def doctor_login(req: DoctorLogin, db: Session = Depends(get_db)):
    p = db.query(Provider).filter(Provider.registration_number == req.registration_number, Provider.phone == req.phone).first()
    if not p:
        raise HTTPException(401, "Registration number or phone does not match")
    return {"token": make_token("doctor", p.id), "provider": ps.serialize(p)}


class AdminLogin(BaseModel):
    pin: str


@router.post("/auth/admin")
def admin_login(req: AdminLogin):
    if req.pin != settings.admin_pin:
        raise HTTPException(401, "Wrong PIN")
    return {"token": make_token("admin")}


# ---------------- admin ----------------
@router.get("/admin/providers")
def admin_list(status: str | None = None, _=Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(Provider)
    if status:
        q = q.filter(Provider.status == status)
    return [ps.serialize(p) for p in q.order_by(Provider.created_at.desc()).all()]


class Decision(BaseModel):
    approve: bool


@router.post("/admin/providers/{pid}/decision")
def admin_decide(pid: int, d: Decision, _=Depends(require_admin), db: Session = Depends(get_db)):
    p = db.get(Provider, pid)
    if not p:
        raise HTTPException(404, "Not found")
    p.status = "approved" if d.approve else "rejected"
    p.available = d.approve
    db.commit()
    return ps.serialize(p)


@router.get("/admin/overview")
def admin_overview(_=Depends(require_admin), db: Session = Depends(get_db)):
    return {"providers": db.query(Provider).count(), "pending": db.query(Provider).filter(Provider.status == "pending").count(),
            "consultations": db.query(Consultation).count(),
            "emergency_events": db.query(EmergencyEvent).count()}


@router.get("/admin/consultations")
def admin_consults(_=Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(Consultation).order_by(Consultation.created_at.desc()).limit(50).all()
    return [{"id": c.id, "provider_id": c.provider_id, "status": c.status, "type": c.type, "created_at": c.created_at.isoformat()} for c in rows]


@router.get("/admin/insights")
def admin_insights(_=Depends(require_admin), db: Session = Depends(get_db)):
    """Anonymous community-health signal. Demo rows (if any) are counted separately and flagged."""
    from sqlalchemy import func
    rows = db.query(SymptomLog.symptom, func.count()).filter(SymptomLog.is_demo.is_(False)).group_by(SymptomLog.symptom).order_by(func.count().desc()).limit(8).all()
    urg = dict(db.query(SymptomLog.urgency, func.count()).filter(SymptomLog.is_demo.is_(False)).group_by(SymptomLog.urgency).all())
    lang = dict(db.query(SymptomLog.language, func.count()).filter(SymptomLog.is_demo.is_(False)).group_by(SymptomLog.language).all())
    demo = db.query(SymptomLog).filter(SymptomLog.is_demo.is_(True)).count()
    drows = []
    if demo:
        drows = db.query(SymptomLog.symptom, func.count()).filter(SymptomLog.is_demo.is_(True)).group_by(SymptomLog.symptom).order_by(func.count().desc()).limit(8).all()
    return {"top_symptoms": [{"name": n, "count": c} for n, c in rows], "urgency": urg, "languages": lang,
            "demo_rows": demo, "demo_top_symptoms": [{"name": n, "count": c} for n, c in drows],
            "note": "Aggregated from anonymous symptom mentions; no user, session or location data is stored here."}


@router.post("/admin/insights/demo-data")
def admin_insights_demo(_=Depends(require_admin), db: Session = Depends(get_db)):
    """Clearly flagged SAMPLE rows so the panel can be shown on a fresh install."""
    if db.query(SymptomLog).filter(SymptomLog.is_demo.is_(True)).count():
        return {"added": 0}
    import random
    rnd = random.Random(7)
    mix = [("fever", 38), ("cough", 26), ("headache", 21), ("body pain", 17), ("stomach pain", 11), ("vomiting", 8), ("sore throat", 7)]
    n = 0
    for sym, cnt in mix:
        for _ in range(cnt):
            db.add(SymptomLog(symptom=sym, urgency=rnd.choice(["routine"] * 4 + ["urgent"]), language=rnd.choice(["kn-IN", "kn-IN", "hi-IN", "en-IN"]), is_demo=True)); n += 1
    db.commit()
    return {"added": n}


@router.delete("/admin/insights/demo-data")
def admin_insights_clear(_=Depends(require_admin), db: Session = Depends(get_db)):
    n = db.query(SymptomLog).filter(SymptomLog.is_demo.is_(True)).delete()
    db.commit()
    return {"removed": n}


# ---------------- patient bookings ----------------
class BookReq(BaseModel):
    provider_id: int
    type: str = "home"
    patient_name: str = "Patient"
    patient_phone: str = ""
    summary: str = ""
    lat: float | None = None
    lng: float | None = None
    address: str = ""
    location_consent: bool = False
    summary_consent: bool = False


@router.post("/bookings")
def book(req: BookReq, db: Session = Depends(get_db)):
    if req.type not in ("home", "clinic"):
        raise HTTPException(400, "type must be home or clinic")
    c = bs.create(db, req.provider_id, req.patient_name, req.patient_phone, req.type, req.summary, req.lat, req.lng,
                  req.address, req.location_consent, req.summary_consent)
    return {"id": c.id, "status": c.status, "token": make_token("patient", c.id)}


def _patient_consult(cid: int, token: str | None, db: Session) -> Consultation:
    data = parse_token(token or "")
    if not data or data["r"] != "patient" or data["s"] != cid:
        raise HTTPException(403, "Not allowed")
    c = db.get(Consultation, cid)
    if not c:
        raise HTTPException(404, "Not found")
    return c


@router.get("/bookings/{cid}")
def booking_status(cid: int, x_patient_token: str | None = Header(default=None), db: Session = Depends(get_db)):
    c = _patient_consult(cid, x_patient_token, db)
    return bs.patient_view(c, db.get(Provider, c.provider_id))


@router.post("/bookings/{cid}/cancel")
def booking_cancel(cid: int, x_patient_token: str | None = Header(default=None), db: Session = Depends(get_db)):
    c = _patient_consult(cid, x_patient_token, db)
    bs.transition(db, c, "cancelled")
    return bs.patient_view(c, db.get(Provider, c.provider_id))


# ---------------- doctor ----------------
@router.get("/doctor/requests")
def doctor_requests(auth=Depends(require_doctor), db: Session = Depends(get_db)):
    rows = db.query(Consultation).filter(Consultation.provider_id == auth["s"]).order_by(Consultation.created_at.desc()).all()
    p = db.get(Provider, auth["s"])
    return {"provider": ps.serialize(p), "requests": [bs.doctor_view(c) for c in rows]}


class DocDecision(BaseModel):
    accept: bool


@router.post("/doctor/bookings/{cid}/decision")
def doctor_decision(cid: int, d: DocDecision, auth=Depends(require_doctor), db: Session = Depends(get_db)):
    c = db.get(Consultation, cid)
    if not c or c.provider_id != auth["s"]:
        raise HTTPException(404, "Not found")
    bs.transition(db, c, "accepted" if d.accept else "declined")
    return bs.doctor_view(c)


class StatusReq(BaseModel):
    status: str


@router.post("/doctor/bookings/{cid}/status")
def doctor_status(cid: int, s: StatusReq, auth=Depends(require_doctor), db: Session = Depends(get_db)):
    if s.status not in ("on_the_way", "completed"):
        raise HTTPException(400, "Invalid status")
    c = db.get(Consultation, cid)
    if not c or c.provider_id != auth["s"]:
        raise HTTPException(404, "Not found")
    bs.transition(db, c, s.status)
    return bs.doctor_view(c)


class Avail(BaseModel):
    available: bool


@router.post("/doctor/availability")
def doctor_availability(a: Avail, auth=Depends(require_doctor), db: Session = Depends(get_db)):
    p = db.get(Provider, auth["s"])
    if p.status != "approved":
        raise HTTPException(403, "Your registration is not approved yet")
    p.available = a.available
    db.commit()
    return ps.serialize(p)


# ---------------- maps ----------------
@router.get("/route")
async def route(from_lat: float, from_lng: float, to_lat: float, to_lng: float):
    """Driving route via OSRM; falls back to a straight line (and says so)."""
    straight = ps.haversine_km(from_lat, from_lng, to_lat, to_lng)
    fallback = {"source": "straight_line", "distance_km": round(straight, 2), "duration_min": max(3, round(straight / 25 * 60)),
                "geometry": [[from_lat, from_lng], [to_lat, to_lng]], "steps": []}
    try:
        url = f"https://router.project-osrm.org/route/v1/driving/{from_lng},{from_lat};{to_lng},{to_lat}"
        async with httpx.AsyncClient(timeout=8) as client:
            r = await client.get(url, params={"overview": "full", "geometries": "geojson", "steps": "true"})
            r.raise_for_status()
            rt = r.json()["routes"][0]
        steps = []
        for leg in rt.get("legs", []):
            for s in leg.get("steps", []):
                m = s.get("maneuver", {})
                steps.append({"text": f"{m.get('type', '')} {m.get('modifier', '')} onto {s.get('name') or 'the road'}".strip(),
                              "distance_m": round(s.get("distance", 0))})
        return {"source": "osrm", "distance_km": round(rt["distance"] / 1000, 2), "duration_min": max(1, round(rt["duration"] / 60)),
                "geometry": [[lat, lng] for lng, lat in rt["geometry"]["coordinates"]], "steps": steps}
    except Exception as e:  # noqa: BLE001
        log.info("route fallback: %s", e)
        return fallback


# ---------------- emergency ----------------
class EmergencyLog(BaseModel):
    session_id: str = ""
    consent: bool
    trigger: str = "manual button"


@router.post("/emergency/event")
def emergency_event(req: EmergencyLog, db: Session = Depends(get_db)):
    """Records the user's explicit choice. The call itself is a tel:112 handoff on the device."""
    ev = EmergencyEvent(session_id=req.session_id, trigger=req.trigger, consent=req.consent,
                        handoff_status="consented" if req.consent else "declined")
    db.add(ev)
    db.commit()
    return {"id": ev.id, "number": "112", "tel": "tel:112",
            "note": "ArogyaAI opens your phone dialer. Emergency services decide on any ambulance dispatch."}
