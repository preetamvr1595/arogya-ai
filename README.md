# ArogyaAI

> Multilingual, voice-first community healthcare triage and telemedicine access platform.

## Highlights

- **Voice-Driven Interaction**: Real-time voice symptom intake supporting Kannada, Hindi, and English with auto-detection.
- **Two-Tier Triage**:
  - Deterministic safety rule engine to catch urgent medical red flags instantly.
  - Contextual reasoning layer using modern language models with strict schema validation.
- **Provider Routing**: Locates nearest registered clinics and doctors with turn-by-turn routing via OpenStreetMap and Leaflet.
- **Emergency Handoff**: One-tap 112 emergency routing accompanied by instant first-aid recommendations.
- **Health Summary**: Exports a one-page symptom brief for doctors and caregivers.
- **Accessibility**: Includes Easy Mode with high contrast and adjusted speech pacing for elderly citizens.

---

## Architecture Overview

```
User Voice Input (Kannada / Hindi / English)
       │
       ▼
Voice Processing Layer (Web Speech API / Speech Services)
       │
       ▼
Deterministic Clinical Safety Engine (FastAPI)
       ├─► [Red Flag Detected] ──► Emergency 112 Dispatch & First Aid
       │
       └─► [Advisory Path] ─────► Structured Care Advice & Clinic Booking
                                         │
                                         ▼
                              Provider Routing (OSRM & Leaflet)
```

---

## Project Structure

```
arogyaai/
├── apps/
│   └── web/              # React, TypeScript, TailwindCSS frontend
├── services/
│   └── api/              # FastAPI, SQLAlchemy, SQLite/PostgreSQL backend
├── database/             # Database initialization and schemas
├── docs/                 # Technical specifications and guides
├── docker-compose.yml    # Container orchestration configuration
└── README.md
```

---

## Getting Started

### Backend Setup

```bash
cd services/api
python -m venv .venv

# Activate environment:
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The interactive API documentation is available at `http://localhost:8000/docs`.

### Frontend Setup

```bash
cd apps/web
npm install
npm run dev
```

The web client runs at `http://localhost:5173`.

---

## Demo Credentials

- **Doctor Dashboard (`/doctor`)**: Registration `DEMO-0001`, Phone `+91 00000 00001`
- **Admin Portal (`/admin`)**: PIN `2026`

---

## License

This project is licensed under the MIT License.
