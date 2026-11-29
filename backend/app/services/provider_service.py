import math

from sqlalchemy.orm import Session

from app.db.database import Provider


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


def search(db: Session, lat: float, lng: float, mode: str = "clinic", specialty: str | None = None,
           max_km: float = 35, limit: int = 8) -> list[dict]:
    """Approved providers only. Home mode: prioritizes nearby home visits. Expands gracefully if user is outside local radius."""
    out = []
    for p in db.query(Provider).filter(Provider.status == "approved").all():
        dist = haversine_km(lat, lng, p.lat, p.lng)
        if mode == "home":
            if not (p.home_visit and p.available and p.kind == "doctor" and dist <= p.service_radius_km):
                continue
        elif dist > max_km:
            continue
        if specialty and specialty.lower() not in p.specialty.lower():
            continue
        out.append((dist, p))

    # If no provider found within strict radius (e.g. user is in another district), gracefully return nearest verified providers
    if not out:
        for p in db.query(Provider).filter(Provider.status == "approved").all():
            dist = haversine_km(lat, lng, p.lat, p.lng)
            if specialty and specialty.lower() not in p.specialty.lower():
                continue
            out.append((dist, p))

    out.sort(key=lambda x: (not x[1].available, x[0]))
    return [serialize(p, d) for d, p in out[:limit]]
