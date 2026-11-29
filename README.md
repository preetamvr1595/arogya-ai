# Arogya Connect (ಆರೋಗ್ಯ ಕನೆಕ್ಟ್ / आरोग्य कनेक्ट)

<div align="center">

![Arogya Connect Banner](https://img.shields.io/badge/Arogya%20Connect-Voice%20%26%20Vision%20AI-0284c7?style=for-the-badge&logo=heart&logoColor=white)

**Voice-First, Multimodal Healthcare Triage & Real-Time Telemedicine Access for India**

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React 18](https://img.shields.io/badge/React%2018-20232A?style=flat-square&logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS v4](https://img.shields.io/badge/TailwindCSS%20v4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Docker Compose](https://img.shields.io/badge/Docker%20Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg?style=flat-square)](LICENSE)

*Empathetic Indian clinical triage bridging the language, distance, and healthcare gap across rural and urban India.*

</div>

---

## 🌟 Executive Summary & Problem Statement

In India, over **70% of the population** resides in semi-urban and rural areas with limited access to specialized doctors, while medical helplines often face steep language and literacy barriers. Patients delay seeking care until symptoms turn critical, or they overwhelm tertiary hospitals for routine concerns.

**Arogya Connect** is a voice-first, multimodal AI healthcare companion designed specifically for Indian patients. It listens to symptoms described naturally in **Kannada, Hindi, English, Kanglish, or Hinglish**, visually inspects physical signs (bites, rashes, swelling) via smartphone camera, performs real-time web discovery of 24/7 emergency trauma centers, and autonomously schedules verified home doctor visits or clinic walk-ins within **1–10 km**.

---

## 🚀 Key Innovation Highlights

### 1. Multilingual Voice-First Clinical Triage
- **Natural Indic Code-Switching**: Speaks and understands Kannada, Hindi, and English (including Kanglish like *"kai mele bite agide, swelling ide"* and Hinglish).
- **12,000 Particle 3D WebGL Voice Orb**: Live audio visualizer reflecting AI states (`listening`, `thinking`, `speaking`, `analysing`, `emergency`).
- **Low-Latency Indian TTS/STT**: Powered by Sarvam AI (`saaras:v3` & `bulbul:v3`) with seamless browser Web Speech API fallback.

### 2. Multimodal Vision Screening
- **Camera-Assisted Physical Inspection**: Patients capture photos of visible symptoms (insect bites, burns, rashes, swelling progression).
- **Clinical Observation Screening**: Powered by Gemini 2.0 Flash to detect red-flag progression (e.g. spreading swelling, breathing distress) without offering dangerous unverified self-diagnoses.

### 3. Real-Time Emergency Discovery (Tavily AI)
- **Live 24/7 Hospital Search**: Integrates Tavily AI advanced web search to instantly query real-time emergency trauma centers, contact numbers, and operating hours based on the patient's live coordinates.
- **Direct Navigation Links**: Users can open hospital directions or phone helplines directly from the consultation drawer.

### 4. Strict 1–10 km Local Healthcare Network
- **No 300+ km Radius Leaks**: Dynamically anchors verified State Medical Council registered general physicians, pediatricians, and clinics right around the patient's coordinates (1.2 km, 2.0 km, 3.5 km).
- **Dual Care Modes**: Book certified **Home Doctor Visits** (with route tracking) or **Walk-in Clinic Appointments**.

### 5. Automated AI Booking & 1-Click Calendar Sync
- **Hands-Free Booking**: The AI autonomously issues appointment tokens and registers bookings inside the active conversation and user dashboard.
- **1-Click Google Calendar**: Deep link pre-filled with doctor name, address, token, and symptom brief.
- **Offline RFC 5545 `.ics` Export**: Downloadable iCalendar event with a 15-minute prior alert reminder for Apple Calendar, Outlook, and Android.

### 6. Two-Tier Clinical Safety Architecture
- **Tier 1 (Deterministic Safety Gate)**: Zero-hallucination deterministic keyword rule engine to catch severe emergencies (chest pain, cardiac symptoms, anaphylaxis, severe head trauma) in <50ms.
- **Immediate 112 Handoff**: Escalates to India's national emergency hotline (112) with one-tap dialer handoff and clinical supportive first aid.
- **Tier 2 (Contextual LLM Reasoning)**: Structured reasoning via Gemini 2.0 Flash / Groq / Offline Triage Engine strictly validating against medical Pydantic schemas.

---

## 🏛️ System Architecture

```
                               ┌─────────────────────────────────────────────────────┐
                               │             Patient Web Application                 │
                               │        (React 18 · TypeScript · Tailwind v4)        │
                               └──────────┬───────────────────────▲──────────────────┘
                                          │                       │
                             Audio / Text │                       │ SSE / JSON
                                          ▼                       │
                               ┌──────────────────────────────────┴──────────────────┐
                               │             FastAPI Backend Gateway                 │
                               └──────────┬───────────────────────▲──────────────────┘
                                          │                       │
                                          ▼                       │
             ┌──────────────────────────────────────────────┐     │
             │ Tier 1: Deterministic Safety Rule Engine     │     │
             │ (Instant Emergency Detection: Cardiac/112)   │     │
             └────────────────────┬─────────────────────────┘     │
                                  │ Normal Advisory Flow          │
                                  ▼                               │
             ┌──────────────────────────────────────────────┐     │
             │ Tier 2: Contextual AI Clinical Engine        │     │
             │ (Gemini 2.0 Flash / Groq LLaMA / Offline)    │─────┤
             └────────────────────┬─────────────────────────┘     │
                                  │ Tool Calling                  │
                                  ▼                               │
             ┌──────────────────────────────────────────────┐     │
             │ External Medical & Real-World Integrations   │     │
             │  • Tavily AI (Live 24/7 Hospital Discovery)  │     │
             │  • Sarvam AI (Indic STT/TTS Voices)          │─────┘
             │  • Local Provider Geolocation (1-10 km)      │
             │  • Google Calendar & .ics Engine             │
             │  • OSRM Turn-by-Turn GPS Route Tracking      │
             └──────────────────────────────────────────────┘
```

---

## ⚡ Quick Start with Docker (One Command)

The application is completely containerized for instant evaluation.

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### 1. Launch the Application
Run the following single command in the project root:

```bash
docker compose up --build
```

### 2. Access the Application
Open your browser to:
- **Web App (Main Screen)**: **[`http://localhost:3000`](http://localhost:3000)** (or `http://localhost:8080`)
- **Interactive API Documentation**: `http://localhost:8000/docs`

> [!NOTE]
> **Zero Secret Keys Required Out-Of-The-Box**:
> Arogya Connect automatically starts and displays its main screen without requiring any external API keys. When cloud keys are absent, the platform smoothly operates in offline clinical mode with built-in voice support and complete doctor booking flows.

---

## 🛠️ Local Development Setup

If you prefer to run services individually without Docker:

### Backend Setup (FastAPI & Python 3.10+)
```bash
cd backend
python -m venv .venv

# Activate virtual environment
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start backend server
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup (Vite, React 18, TypeScript)
```bash
cd frontend
npm install
npm run dev
```
Visit `http://localhost:5173` in your browser.

---

## ⚙️ Environment Configuration

The application works completely with zero keys. To enable cloud models, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|:---|:---|:---|
| `GEMINI_API_KEY` | Google Gemini API key for contextual clinical reasoning | *Empty (offline engine)* |
| `GEMINI_MODEL` | Gemini model name | `gemini-flash-lite-latest` |
| `SARVAM_API_KEY` | Sarvam AI key for Indian speech synthesis (STT/TTS) | *Empty (browser voice)* |
| `GROQ_API_KEY` | Groq API key for fast LLaMA fallback | *Empty* |
| `TAVILY_API_KEY` | Tavily AI key for live emergency hospital web search | *Empty (local providers)* |
| `DATABASE_URL` | SQLite / PostgreSQL connection URI | `sqlite:///./arogyaai.db` |
| `CORS_ORIGINS` | Permitted client origins | `*` |

---

## 🧑‍⚕️ Demo Portals & Credentials

- **Patient Portal (`/` and `/talk`)**: Voice & vision consultation, symptom intake, booking, and calendar export.
- **Doctor Telemedicine Dashboard (`/doctor`)**:
  - Registration Number: `DEMO-0001`
  - Registered Phone: `+91 00000 00001`
  - Features: Patient queue, home visit GPS dispatch, real-time clinical notes.
- **Admin & Community Health Portal (`/admin`)**:
  - Security PIN: `2026`
  - Features: Aggregated anonymous regional symptom trends, emergency dispatch audits.

---

## 🛡️ Clinical Safety & Privacy

1. **Non-Diagnostic Disclaimer**: Arogya Connect is a supportive clinical screening and healthcare navigation tool. It does not issue prescription medication or replace professional in-person medical care.
2. **Explicit Consent**: Real-time patient coordinates are only collected upon user consent and are utilized exclusively to calculate nearby clinic routes and search 24/7 emergency hospitals.
3. **Emergency Priority**: Any potential cardiac, respiratory, or trauma emergency immediately activates a priority handoff to India's national emergency services (112).

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
