# Arogya Connect --- uiflowinstruction.md

## 1. Purpose

This document defines the exact user-interface and interaction flow for the Arogya Connect **web application**.

The core interaction must remain one continuous voice-first session.

The user should experience:

**Speak → Arogya understands → Arogya asks → user shows → Arogya sees → Arogya reasons → Arogya speaks → Arogya connects care.**

---

# 2. Global state

Use a centralized consultation state machine.

```text
IDLE → LISTENING → TRANSCRIBING → THINKING → SPEAKING → IDLE
```

Multimodal branch:
```text
LISTENING → CAMERA_OFFER → CAMERA_PERMISSION → CAMERA_PREVIEW → IMAGE_REVIEW → IMAGE_PROCESSING → VISION_ANALYSIS → THINKING → SPEAKING
```

Healthcare branch:
```text
THINKING → SAFETY_CHECK → SELF_CARE / CONSULT DOCTOR / EMERGENCY → MAP / HOME CONSULT
```

---

# 3. Splash flow
1. Dark background.
2. Arogya Connect logo.
3. Cyan glow & subtle particles.
4. Heartbeat/audio-wave detail.
5. Fade into Welcome.

---

# 4. Welcome flow
- Headline: **A new era of Healthcare is here.**
- Subtitle: **Talk naturally. Understand your health. Find the right care.**
- Miniature particle orb.
- Swipe up to meet Arogya (desktop fallback: Continue).

---

# 5. Meet Arogya
- Headline: **Meet Arogya - Your personalized healthcare assistant.**
- Subtitle: **Speak naturally in the language you are comfortable with.**
- Capabilities: **Listen · Understand · Connect**

---

# 6. Authentication
- [ Continue with Google ]
- [ Sign in ]
- [ Create account / Sign up ]

---

# 7. Main Voice & Vision Assistant
- Top-right menu: Home, Doctors, Consultations, Reset.
- Center: Crystalized / 3D Particle Orb.
- Dynamic Status: Listening..., Thinking..., Speaking..., Analysing what you showed me...
- Bottom 3 Controls: [ Chat ] [ Microphone On/Off ] [ Stop ]
- Camera button & contextual camera offer when user describes visible symptoms.
