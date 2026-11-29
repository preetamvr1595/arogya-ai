"""Offline rule-based conversation engine.

Used when no Gemini key is configured (or Gemini fails), so the app always
works. Produces the same LLMOutput shape as the real model. Prompts are short
templates in English / Hindi / Kannada.
"""
import re

from app.schemas.conversation import LLMOutput, SymptomUpdate

SYMPTOM_WORDS = {
    "fever": ["fever", "jwara", "ಜ್ವರ", "bukhar", "बुखार", "temperature"],
    "body pain": ["body pain", "body ache", "ಮೈ ಕೈ ನೋವು", "badan dard", "बदन दर्द", "maiyella novu"],
    "headache": ["headache", "head ache", "talenovu", "ತಲೆನೋವು", "sir dard", "सिरदर्द", "tale novu"],
    "cough": ["cough", "khansi", "ಕೆಮ್ಮು", "खांसी", "kemmu"],
    "cold": ["cold", "runny nose", "sardi", "सर्दी", "shamme"],
    "sore throat": ["sore throat", "throat pain", "gale mein dard", "ಗಂಟಲು ನೋವು"],
    "stomach pain": ["stomach pain", "stomach ache", "hotte novu", "ಹೊಟ್ಟೆ ನೋವು", "pet dard", "पेट दर्द"],
    "vomiting": ["vomit", "vomiting", "ವಾಂತಿ", "ulti", "उल्टी", "vaanti"],
    "loose motions": ["diarrhea", "diarrhoea", "loose motion", "dast", "दस्त"],
    "tiredness": ["tired", "weakness", "weak", "fatigue", "ಸುಸ್ತು", "thakan", "थकान", "sustu", "agtide"],
}

T = {
    "ack": {"en-IN": "I understand.", "hi-IN": "ठीक है, मैं समझ गया।", "kn-IN": "ಸರಿ, ನನಗೆ ಅರ್ಥವಾಯಿತು."},
    "q_duration": {"en-IN": "Since when have you had these symptoms?",
                   "hi-IN": "ये लक्षण कब से हैं?", "kn-IN": "ಈ ಲಕ್ಷಣಗಳು ಯಾವಾಗಿನಿಂದ ಇವೆ?"},
    "q_temp": {"en-IN": "Have you measured your temperature? If yes, what was it?",
               "hi-IN": "क्या आपने बुखार नापा है? कितना था?", "kn-IN": "ತಾಪಮಾನ ಅಳೆದಿದ್ದೀರಾ? ಎಷ್ಟಿತ್ತು?"},
    "q_redflag": {"en-IN": "Are you having any difficulty breathing, chest discomfort, or confusion?",
                  "hi-IN": "क्या आपको सांस लेने में तकलीफ, सीने में दर्द या भ्रम है?",
                  "kn-IN": "ಉಸಿರಾಟದ ತೊಂದರೆ, ಎದೆ ನೋವು ಅಥವಾ ಗೊಂದಲ ಇದೆಯೇ?"},
    "q_meds": {"en-IN": "Have you taken any medicine for this?",
               "hi-IN": "क्या आपने इसके लिए कोई दवा ली है?", "kn-IN": "ಇದಕ್ಕೆ ಯಾವುದಾದರೂ ಔಷಧ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಾ?"},
    "q_symptom": {"en-IN": "Please tell me what you are feeling, in your own words.",
                  "hi-IN": "कृपया बताइए आपको क्या तकलीफ है।", "kn-IN": "ದಯವಿಟ್ಟು ನಿಮಗೆ ಏನು ತೊಂದರೆ ಇದೆ ಎಂದು ಹೇಳಿ."},
    "reassure": {"en-IN": "Please don't worry, we'll go step by step.",
                 "hi-IN": "चिंता मत कीजिए, हम धीरे-धीरे देखेंगे।", "kn-IN": "ಚಿಂತಿಸಬೇಡಿ, ನಾವು ಹಂತ ಹಂತವಾಗಿ ನೋಡೋಣ."},
    "self_care": {"en-IN": "Here is some basic care you can follow at home while you watch your symptoms. These are general tips, not a diagnosis.",
                  "hi-IN": "लक्षणों पर नज़र रखते हुए आप घर पर ये सामान्य उपाय अपना सकते हैं। ये निदान नहीं, सिर्फ़ सामान्य सलाह है।",
                  "kn-IN": "ಲಕ್ಷಣಗಳನ್ನು ಗಮನಿಸುತ್ತಾ ಮನೆಯಲ್ಲಿ ಈ ಸಾಮಾನ್ಯ ಸಲಹೆಗಳನ್ನು ಪಾಲಿಸಬಹುದು. ಇದು ರೋಗನಿರ್ಣಯ ಅಲ್ಲ."},
    "care_options": {"en-IN": "I think it is a good idea to see a doctor. Would you like to visit a nearby clinic, or request a doctor to visit you at home?",
                     "hi-IN": "मुझे लगता है डॉक्टर को दिखाना अच्छा रहेगा। क्या आप पास के क्लिनिक जाना चाहेंगे, या डॉक्टर को घर बुलाना चाहेंगे?",
                     "kn-IN": "ವೈದ್ಯರನ್ನು ನೋಡುವುದು ಒಳ್ಳೆಯದು. ಹತ್ತಿರದ ಕ್ಲಿನಿಕ್‌ಗೆ ಹೋಗುತ್ತೀರಾ, ಅಥವಾ ಡಾಕ್ಟರ್ ಮನೆಗೆ ಬರಬೇಕಾ?"},
    "clinic": {"en-IN": "Sure. I'll show nearby registered doctors and clinics.",
               "hi-IN": "ज़रूर, मैं पास के पंजीकृत डॉक्टर और क्लिनिक दिखाता हूँ।", "kn-IN": "ಸರಿ, ಹತ್ತಿರದ ನೋಂದಾಯಿತ ವೈದ್ಯರು ಮತ್ತು ಕ್ಲಿನಿಕ್‌ಗಳನ್ನು ತೋರಿಸುತ್ತೇನೆ."},
    "home": {"en-IN": "Certainly. I'll check registered doctors who do home visits near you.",
             "hi-IN": "ज़रूर, मैं देखता हूँ कौन से पंजीकृत डॉक्टर आपके पास घर आकर देखते हैं।",
             "kn-IN": "ಖಂಡಿತ, ಮನೆಗೆ ಬಂದು ನೋಡುವ ನೋಂದಾಯಿತ ವೈದ್ಯರನ್ನು ಹುಡುಕುತ್ತೇನೆ."},
}


def t(key: str, lang: str) -> str:
    return T[key].get(lang) or T[key]["en-IN"]


def detect_language(text: str, hint: str | None = None) -> str:
    if re.search(r"[ಀ-೿]", text):
        return "kn-IN"
    if re.search(r"[ऀ-ॿ]", text):
        return "hi-IN"
    if hint in ("kn-IN", "hi-IN", "en-IN"):
        return hint
    low = text.lower()
    if re.search(r"\b(ide|agtide|nange|ninne|swalpa|maadi|beku|illa|houdu)\b", low):
        return "kn-IN"
    if re.search(r"\b(hai|hain|mujhe|nahi|bukhar|kal|aaj|dard|kab)\b", low):
        return "hi-IN"
    return "en-IN"


HOME_PAT = [r"home (visit|consult)", r"come to (my )?home", r"at home", r"ghar", r"घर", r"mane(ge)? ?(bar|baa)", r"ಮನೆ", r"don'?t want to travel"]
CLINIC_PAT = [r"nearest (doctor|clinic|hospital)", r"find (a )?(doctor|clinic|hospital)", r"nearby (doctor|clinic|hospital)", r"show .*(doctor|clinic|hospital)",
              r"doctor near", r"clinic", r"hospital", r"ಕ್ಲಿನಿಕ್", r"ಆಸ್ಪತ್ರೆ", r"अस्पताल", r"क्लिनिक"]
EMO_WORRY = [r"worried", r"scared", r"afraid", r"frightened", r"tension", r"bhaya", r"darr", r"डर", r"ಭಯ"]
EMO_CONFUSED = [r"don'?t know", r"not sure", r"confused", r"samajh nahi", r"gottilla", r"ಗೊತ್ತಿಲ್ಲ"]


def wants_home(text: str) -> bool:
    return any(re.search(p, text.lower()) for p in HOME_PAT)


def wants_clinic(text: str) -> bool:
    return any(re.search(p, text.lower()) for p in CLINIC_PAT)


def detect_emotion(text: str) -> str:
    low = text.lower()
    if any(re.search(p, low) for p in EMO_WORRY):
        return "worried"
    if any(re.search(p, low) for p in EMO_CONFUSED):
        return "confused"
    return "calm"


def extract(text: str) -> dict:
    low = text.lower()
    symptoms = [name for name, words in SYMPTOM_WORDS.items() if any(w in low for w in words)]
    temp = None
    m = re.search(r"(\d{2,3}(?:\.\d)?)\s*(?:°|degrees?|deg)?\s*(f|c|fahrenheit|celsius)?", low)
    if m:
        v, unit = float(m.group(1)), (m.group(2) or "")
        if unit.startswith("c") or 35 <= v <= 43:
            temp = round(v * 9 / 5 + 32, 1)
        elif 94 <= v <= 108:
            temp = v
    onset = None
    m = re.search(r"(since|from|for)\s+([a-z0-9 ]{3,25}?)(?:[.,]|$| and | but )", low)
    if m:
        onset = m.group(0).strip(" .,")
    for w in ("yesterday", "last night", "this morning", "two days", "three days", "a week", "ninne", "ratri", "kal"):
        if w in low:
            onset = onset or w
    meds_no = bool(re.search(r"(no|not|haven'?t|nahi|illa).{0,20}(medicine|medication|tablet|dawa|aushadh)|no medicine", low))
    meds_yes = bool(re.search(r"(took|taken|taking|ate|have taken|li hai|tegedukond).{0,25}(medicine|tablet|paracetamol|crocin|dolo)", low))
    return {"symptoms": symptoms, "temp": temp, "onset": onset, "meds_no": meds_no, "meds_yes": meds_yes}


def respond(state: dict, text: str, lang: str) -> LLMOutput:
    """Mutates nothing; returns an LLMOutput. The orchestrator merges it."""
    ex = extract(text)
    emotion = detect_emotion(text)
    known = {s["name"] for s in state.get("symptoms", [])} | set(ex["symptoms"])
    has_fever = "fever" in known
    temp = ex["temp"] if ex["temp"] is not None else state.get("measurements", {}).get("temperature_f")
    asked = set(state.get("asked", []))
    onset_known = bool(ex["onset"]) or any(s.get("onset") for s in state.get("symptoms", []))
    meds_known = bool(ex["meds_no"] or ex["meds_yes"] or state.get("medications") or "meds" in state.get("answered", []))
    updates = [SymptomUpdate(name=s, onset=ex["onset"]) for s in ex["symptoms"]]
    prefix = (t("reassure", lang) + " ") if emotion == "worried" else (t("ack", lang) + " ")

    def out(text_, action="ask_follow_up", missing=None):
        return LLMOutput(intent="health_guidance", response_language=lang, assistant_text=text_,
                         symptom_updates=updates, medications=[], temperature_f=ex["temp"],
                         missing_information=missing or [], recommended_action=action, emotion=emotion)

    if wants_home(text):
        return out(t("home", lang), "find_home_visit")
    if wants_clinic(text) and not ex["symptoms"]:
        return out(t("clinic", lang), "find_clinic")
    if not known:
        return out(t("q_symptom", lang), missing=["symptoms"])
    if not onset_known and "duration" not in asked:
        return out(prefix + t("q_duration", lang), missing=["duration"])
    if has_fever and temp is None and "temp" not in asked:
        return out(prefix + t("q_temp", lang), missing=["temperature"])
    if "redflag" not in asked:
        return out(prefix + t("q_redflag", lang), missing=["red_flags"])
    if not meds_known and "meds" not in asked:
        return out(prefix + t("q_meds", lang), missing=["medications"])
    # enough information gathered
    needs_doctor = (temp is not None and temp >= 102) or state.get("urgency") == "urgent" or state.get("turns", 0) >= 7
    if needs_doctor:
        return out(t("care_options", lang), "offer_care_options")
    return out(t("self_care", lang), "give_self_care")
