"""Seed demo providers. Every record is flagged is_demo=True and named 'Demo ...'
so nobody mistakes them for real, verified doctors."""
from sqlalchemy.orm import Session

from app.db.database import Provider

CENTERS = {
    "Bengaluru": (12.9716, 77.5946),
    "Davangere": (14.4644, 75.9218),
    "Jaipur": (26.9124, 75.7873),
}
TEMPLATES = [
    # kind, name, specialty, dlat, dlng, home, radius, languages
    ("doctor", "Demo Dr. Ananya Rao", "General Physician", 0.010, 0.008, True, 8, "Kannada, English, Hindi"),
    ("doctor", "Demo Dr. Imran Sheikh", "General Physician", -0.012, 0.015, True, 10, "Hindi, English"),
    ("doctor", "Demo Dr. Meera Nair", "Paediatrics", 0.018, -0.011, True, 6, "English, Kannada"),
    ("clinic", "Demo Sanjeevini Clinic", "General Practice", -0.006, -0.009, False, 0, "Kannada, English"),
    ("hospital", "Demo City Care Hospital", "Multi-speciality", 0.022, 0.019, False, 0, "Kannada, Hindi, English"),
]


def seed_demo(db: Session) -> None:
    if db.query(Provider).count():
        return
    n = 1
    for city, (lat, lng) in CENTERS.items():
        for kind, name, spec, dlat, dlng, home, radius, langs in TEMPLATES:
            db.add(Provider(kind=kind, name=f"{name} ({city})", specialty=spec, lat=lat + dlat, lng=lng + dlng,
                            address=f"Demo address, {city}", phone="+91 00000 0000" + str(n % 10),
                            registration_number=f"DEMO-{n:04d}", qualifications="MBBS (demo record)" if kind == "doctor" else "",
                            languages=langs, home_visit=home, service_radius_km=radius, available=True,
                            status="approved", is_demo=True))
            n += 1
    db.commit()
