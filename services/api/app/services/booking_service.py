from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.db.database import Consultation, Provider

ACTIVE = ("accepted", "on_the_way")
TRANSITIONS = {
    "requested": {"accepted", "declined", "cancelled"},
    "accepted": {"on_the_way", "cancelled", "completed"},
    "on_the_way": {"completed", "cancelled"},
}


def create(db: Session, provider_id: int, patient_name: str, patient_phone: str, type_: str, summary: str,
           lat: float | None, lng: float | None, address: str, location_consent: bool, summary_consent: bool) -> Consultation:
    p = db.get(Provider, provider_id)
    if not p or p.status != "approved":
        raise HTTPException(404, "Provider not found or not approved")
    if type_ == "home" and not p.home_visit:
        raise HTTPException(400, "This provider does not offer home visits")
    if type_ == "home" and not (location_consent and lat is not None and lng is not None):
        raise HTTPException(400, "Location consent is required for a home consultation")
    c = Consultation(provider_id=provider_id, patient_name=patient_name or "Patient", patient_phone=patient_phone,
                     type=type_, status="requested", summary=summary if summary_consent else "",
                     patient_lat=lat if location_consent else None, patient_lng=lng if location_consent else None,
                     patient_address=address if location_consent else "", location_consent=location_consent,
                     summary_consent=summary_consent)
    db.add(c)
    db.commit()
    return c


def transition(db: Session, c: Consultation, new: str) -> Consultation:
    if new not in TRANSITIONS.get(c.status, set()):
        raise HTTPException(409, f"Cannot change from {c.status} to {new}")
    if new == "accepted":
        p = db.get(Provider, c.provider_id)
        if not p.available:
            raise HTTPException(409, "Provider is not available")
        # no double booking: provider may hold one active visit at a time
        clash = db.query(Consultation).filter(Consultation.provider_id == c.provider_id,
                                              Consultation.status.in_(ACTIVE), Consultation.id != c.id).first()
        if clash:
            raise HTTPException(409, "You already have an active consultation. Complete it first.")
    c.status = new
    db.commit()
    return c


def patient_view(c: Consultation, p: Provider) -> dict:
    return {"id": c.id, "status": c.status, "type": c.type, "provider": {"id": p.id, "name": p.name, "phone": p.phone if c.status != "requested" else "",
            "lat": p.lat, "lng": p.lng, "specialty": p.specialty, "is_demo": p.is_demo},
            "created_at": c.created_at.isoformat(), "updated_at": c.updated_at.isoformat()}


def doctor_view(c: Consultation) -> dict:
    """Precise location and phone are revealed ONLY after the doctor accepts."""
    revealed = c.status in ("accepted", "on_the_way", "completed") and c.location_consent
    return {"id": c.id, "status": c.status, "type": c.type, "patient_name": c.patient_name,
            "patient_phone": c.patient_phone if c.status in ("accepted", "on_the_way") else "",
            "summary": c.summary if c.summary_consent else "",
            "patient_lat": c.patient_lat if revealed else None, "patient_lng": c.patient_lng if revealed else None,
            "patient_address": c.patient_address if revealed else "", "location_hidden_until_accept": not revealed,
            "created_at": c.created_at.isoformat()}
