# Arogya Connect --- implementation.md

## 1. Product and Scope
- **Product:** Arogya Connect
- **Assistant:** Arogya
- **Platform:** Responsive web application (React 18 + Vite + TypeScript + TailwindCSS 4, not native mobile)
- **Backend:** Pure Python FastAPI modular monolith
- **Core Loop:** Speak → Arogya understands → Arogya asks → user shows → Arogya sees → Arogya reasons → Arogya speaks → Arogya connects care.

## 2. Multimodal Vision Pipeline
- Intent detection: wound, swelling, bite, rash, burn, bruise, cut.
- Camera capture: `navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })`
- Backend endpoint: `POST /api/vision/analyze`
- Returns structured clinical observations, image quality evaluation, uncertainties, and follow-up guidance.
- Temporary processing guarantee with user privacy controls.

## 3. Multilingual Speech Pipeline
- Supports Kannada, Hindi, and English natural code-switching.
- Deterministic clinical safety rules override LLM for emergency signals.
