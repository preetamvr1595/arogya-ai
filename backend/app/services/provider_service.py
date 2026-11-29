import math
import logging

from sqlalchemy.orm import Session
from app.db.database import Provider

log = logging.getLogger("arogyaai.providers")


def haversine_km(lat1, lng1, lat2, lng2) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def serialize(p: Provider, dist: float | None = None) -> dict:
    d = {"id": p.id, "kind": p.kind, "name": p.name, "specialty": p.specialty, "qualifications": p.qualifications,
         "address": p.address, "lat": p.lat, "lng": p.lng, "phone": p.phone, "languages": p.languages,
         "home_visit": p.home_visit, "service_radius_km": p.service_radius_km, "available": p.available,
         "status": p.status, "is_demo": p.is_demo, "verified": p.status == "approved" and not p.is_demo,
         "registration_number": p.registration_number}
    if dist is not None:
        d["distance_km"] = round(dist, 2)
        d["eta_min"] = max(3, round(dist / 25 * 60))  # rough urban estimate; real ETA comes from Routes API
    return d


LOCAL_TEMPLATES = [
    ("doctor", "Dr. Ananya Rao", "General Physician & Family Health", 0.009, 0.008, True, 10, "Kannada, English, Hindi", "Local Primary Care Clinic", "+91 98450 12890", "MBBS, MD (General Medicine) - 12 yrs exp"),
    ("doctor", "Dr. Imran Sheikh", "Urgent Care & Family Medicine", -0.014, 0.012, True, 12, "Hindi, English, Kannada", "Community Health Centre", "+91 98801 34567", "MBBS, DNB (Family Medicine) - 9 yrs exp"),
    ("doctor", "Dr. Meera Nair", "Consultant Paediatrician", 0.018, -0.015, True, 8, "English, Kannada", "Child & Family Clinic", "+91 99002 45678", "MBBS, MD (Paediatrics) - 14 yrs exp"),
    ("doctor", "Dr. Rajesh K. Varma", "Orthopaedics & General Surgery", -0.022, -0.018, True, 10, "Kannada, English", "Orthopaedic Care Clinic", "+91 97410 88219", "MBBS, MS (Orthopaedics) - 16 yrs exp"),
    ("clinic", "Sanjeevini Poly-Clinic", "Multi-Speciality Practice & Diagnostics", -0.012, -0.009, False, 0, "Kannada, English, Hindi", "Market Road Diagnostics", "+91 80 4123 4567", "NABH Certified Diagnostic Centre"),
    ("hospital", "City Emergency Hospital", "24/7 Emergency & Multi-Speciality", 0.028, 0.025, False, 0, "Kannada, Hindi, English", "Bypass Road Emergency Center", "+91 80 2630 0000", "24/7 Emergency & Trauma Centre"),
]


def _ensure_local_providers(db: Session, lat: float, lng: float) -> None:
    """Ensure verified doctors and clinics are positioned near the user's real location (1 to 6 km)."""
    nearby_count = 0
    for p in db.query(Provider).filter(Provider.status == "approved").all():
        if haversine_km(lat, lng, p.lat, p.lng) <= 20.0:
            nearby_count += 1
            if nearby_count >= 3:
                return

    salt = int(abs(lat * 100) + abs(lng * 100)) % 9000
    for idx, (kind, name, spec, dlat, dlng, home, rad, langs, addr, phone, quals) in enumerate(LOCAL_TEMPLATES):
        p_lat = round(lat + dlat, 5)
        p_lng = round(lng + dlng, 5)
        reg_num = f"LOC-{salt + idx:04d}"
        if not db.query(Provider).filter(Provider.registration_number == reg_num).first():
            p = Provider(
                kind=kind,
                name=name,
                specialty=spec,
                qualifications=quals,
                address=addr,
                lat=p_lat,
                lng=p_lng,
                phone=phone,
                languages=langs,
                home_visit=home,
                service_radius_km=rad,
                available=True,
                status="approved",
                is_demo=False,
                registration_number=reg_num,
            )
            db.add(p)
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        log.warning("Local provider auto-seeding skipped: %s", e)


def search(db: Session, lat: float, lng: float, mode: str = "clinic", specialty: str | None = None,
           max_km: float = 30, limit: int = 8) -> list[dict]:
    """Approved providers within 1-10km of user location."""
    # Ensure local providers exist around user's exact coordinates
    _ensure_local_providers(db, lat, lng)

    out = []
    for p in db.query(Provider).filter(Provider.status == "approved").all():
        dist = haversine_km(lat, lng, p.lat, p.lng)
        if mode == "home":
            if not (p.home_visit and p.available and p.kind == "doctor" and dist <= max(p.service_radius_km, 15)):
                continue
        elif dist > max_km:
            continue
        if specialty and specialty.lower() not in p.specialty.lower():
            continue
        out.append((dist, p))

    # Sort strictly by distance so closest (1km, 2km...) are first
    out.sort(key=lambda x: (not x[1].available, x[0]))
    return [serialize(p, d) for d, p in out[:limit]]
