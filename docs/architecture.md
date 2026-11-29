# ArogyaAI - voice-first healthcare access (hackathon prototype)

Talk (Kannada / Hindi / English, mixed) -> contextual questions -> safe self-care tips -> nearby clinic or **home visit** from a registered doctor -> maps for patient and doctor -> consent-based **112 emergency handoff**.

## Run (no API keys needed)
```bash
# terminal 1 - Pure Python API
cd backend && python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# terminal 2 - Web App
cd frontend && npm install && npm run dev      # http://localhost:5173
```
Or: `docker compose up --build` -> http://localhost:8080 (untested in the build session; see notes).

Tests: `cd backend && pytest`

## Demo logins
- Doctor: registration `DEMO-0001`, phone `+91 00000 00001` (Bengaluru demo doctor). `DEMO-0006` / `+91 00000 00006` is Davangere, `DEMO-0011` / `+91 00000 00011` Jaipur.
- Admin PIN: `2026` (env `ADMIN_PIN`).
- Without GPS permission the app uses a Bengaluru demo location.

## New in this version
- Soft-blue mobile-app UI (curved header, round quick-access icons, condition cards, floating pill nav, chat bubbles, top-doctor cards, splash screen).
- First-aid steps shown while connecting to 112, and a one-tap "Alert my trusted contact" (opens SMS/WhatsApp with your location; you tap Send). Set the contact in Me.
- Health brief: one-page symptom summary to print, copy or share with a doctor.
- Easy mode (bigger text, slower voice) in Me.
- Admin "Community health signals": anonymous symptom counts. Sample data is clearly labelled.
- Voice commands: "first one", "book", "navigate", "yes/no" in all three languages.

## Demo script (3 min)
1. `/talk` -> say "Nange ninne ratri inda fever ide, body pain kuda ide" and answer the questions.
2. Say "I don't want to travel, can a doctor come to my home?" -> "yes" -> "first one" -> "book" -> "yes".
3. `/doctor` in another tab -> log in -> Accept -> Show route -> "I'm on my way". Patient page updates live.
4. `/talk` -> "I'm having severe chest pain and difficulty breathing" -> yes -> demo-safe dialer handoff.

## Architecture
React+TS+Tailwind (web) -> FastAPI. Per turn: **deterministic safety engine** (`ai/safety/triage_engine.py`) -> pending-emergency consent -> Gemini (structured JSON, Pydantic-validated) or the offline engine -> backend decides allowed actions. Voice: Sarvam STT/TTS when keys are set, else browser Web Speech.

## Honest limits
- Not built: medicine reminders, family-circle sharing, pharmacy/lab ordering, online login (OTP).
- Safety rules and self-care content are **prototype text and need clinician review** before real use. No medicines or doses are given.
- Emotion only softens tone; it never sets urgency.
- The app opens a `tel:112` handoff; it cannot dispatch an ambulance.
- All seeded providers are fictional and labelled "Demo record". Real doctors appear only after admin approval.
- Maps: OpenStreetMap + Leaflet (keyless) with OSRM routing, falling back to a straight line. Google Maps is not wired in. Nearest-provider search uses haversine in Python, not PostGIS.
- Sarvam/Gemini clients follow the REST shapes from memory and have **not been run against live keys**; model names come from your plan. Check them against the current docs.
- Auth is a prototype (registration no. + phone, admin PIN). Use OTP/JWT before real use.
