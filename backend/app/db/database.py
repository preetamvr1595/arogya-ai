from datetime import datetime, timezone

from sqlalchemy import (JSON, Boolean, DateTime, Float, ForeignKey, Integer,
                        String, Text, create_engine)
from sqlalchemy.orm import (DeclarativeBase, Mapped, mapped_column,
                            sessionmaker)

from pathlib import Path

from app.core.config import settings

db_url = settings.database_url
if db_url.startswith("sqlite:///./") or db_url in ("sqlite:///arogyaai.db", "sqlite://arogyaai.db"):
    db_file = Path(__file__).resolve().parent.parent.parent / "arogyaai.db"
    db_url = f"sqlite:///{db_file.as_posix()}"
elif db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+psycopg2://", 1)
elif db_url.startswith("postgresql://") and not db_url.startswith("postgresql+"):
    db_url = db_url.replace("postgresql://", "postgresql+psycopg2://", 1)

connect_args = {"check_same_thread": False} if db_url.startswith("sqlite") else {}
engine = create_engine(db_url, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def now():
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class Provider(Base):
    """Doctor, clinic or hospital. Only status == 'approved' is searchable."""
    __tablename__ = "providers"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    kind: Mapped[str] = mapped_column(String(20), default="doctor")  # doctor|clinic|hospital
    name: Mapped[str] = mapped_column(String(120))
    specialty: Mapped[str] = mapped_column(String(80), default="General Physician")
    registration_number: Mapped[str] = mapped_column(String(60), default="")
    qualifications: Mapped[str] = mapped_column(String(200), default="")
    address: Mapped[str] = mapped_column(String(240), default="")
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    phone: Mapped[str] = mapped_column(String(30), default="")
    languages: Mapped[str] = mapped_column(String(120), default="English")
    home_visit: Mapped[bool] = mapped_column(Boolean, default=False)
    service_radius_km: Mapped[float] = mapped_column(Float, default=0)
    available: Mapped[bool] = mapped_column(Boolean, default=True)
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending|approved|rejected
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Consultation(Base):
    __tablename__ = "consultations"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    provider_id: Mapped[int] = mapped_column(ForeignKey("providers.id"))
    patient_name: Mapped[str] = mapped_column(String(120), default="Patient")
    patient_phone: Mapped[str] = mapped_column(String(30), default="")
    type: Mapped[str] = mapped_column(String(20), default="home")  # home|clinic
    # requested -> accepted -> on_the_way -> completed ; or declined / cancelled
    status: Mapped[str] = mapped_column(String(20), default="requested")
    summary: Mapped[str] = mapped_column(Text, default="")
    # Precise location is only revealed to the doctor after acceptance.
    patient_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    patient_lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    patient_address: Mapped[str] = mapped_column(String(240), default="")
    location_consent: Mapped[bool] = mapped_column(Boolean, default=False)
    summary_consent: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, onupdate=now)


class EmergencyEvent(Base):
    __tablename__ = "emergency_events"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    session_id: Mapped[str] = mapped_column(String(80), default="")
    trigger: Mapped[str] = mapped_column(String(240), default="")
    consent: Mapped[bool] = mapped_column(Boolean, default=False)
    handoff_status: Mapped[str] = mapped_column(String(30), default="prompted")  # prompted|consented|declined
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class AuditLog(Base):
    __tablename__ = "audit_log"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    session_id: Mapped[str] = mapped_column(String(80), default="")
    action: Mapped[str] = mapped_column(String(80))
    detail: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class SymptomLog(Base):
    """Anonymous aggregate signal: no session id, no user id, no location."""
    __tablename__ = "symptom_log"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    symptom: Mapped[str] = mapped_column(String(60))
    urgency: Mapped[str] = mapped_column(String(20), default="routine")
    language: Mapped[str] = mapped_column(String(10), default="en-IN")
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
