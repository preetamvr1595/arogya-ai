"""Offline rule-based conversation engine.

Used when no Gemini key is configured (or Gemini fails), so the app always
works. Produces the same LLMOutput shape as the real model. Prompts are short
templates in English / Hindi / Kannada.
"""
import re

from app.schemas.conversation import LLMOutput, SymptomUpdate

SYMPTOM_WORDS = {
    "fever": ["fever", "jwara", "ಜ್ವರ", "bukhar", "बुखार", "temperature", "chills"],
    "body pain": ["body pain", "body ache", "ಮೈ ಕೈ ನೋವು", "badan dard", "बदन दर्द", "maiyella novu"],
    "headache": ["headache", "head ache", "talenovu", "ತಲೆನೋವು", "sir dard", "सिरदर्द", "tale novu"],
    "cough": ["cough", "khansi", "ಕೆಮ್ಮು", "खांसी", "kemmu"],
    "cold": ["cold", "runny nose", "sardi", "सर्दी", "shamme", "kaph"],
    "sore throat": ["sore throat", "throat pain", "gale mein dard", "ಗಂಟಲು ನೋವು"],
    "stomach pain": ["stomach pain", "stomach ache", "hotte novu", "ಹೊಟ್ಟೆ ನೋವು", "pet dard", "पेट दर्द"],
    "vomiting": ["vomit", "vomiting", "ವಾಂತಿ", "ulti", "उल्टी", "vaanti"],
    "loose motions": ["diarrhea", "diarrhoea", "loose motion", "dast", "दस्त"],
    "tiredness": ["tired", "weakness", "weak", "fatigue", "ಸುಸ್ತು", "thakan", "थकान", "sustu", "agtide"],
}

T = {
    "ack": {
        "en-IN": "I understand your symptoms.",
        "hi-IN": "ठीक है, मैं आपके लक्षण समझ गया।",
        "kn-IN": "ಸರಿ, ನಿಮ್ಮ ಲಕ್ಷಣಗಳು ನನಗೆ ಅರ್ಥವಾಯಿತು."
    },
    "q_duration": {
        "en-IN": "Since when have you been having these symptoms?",
        "hi-IN": "ये लक्षण आपको कब से महसूस हो रहे हैं?",
        "kn-IN": "ಈ ಲಕ್ಷಣಗಳು ನಿಮಗೆ ಯಾವಾಗಿನಿಂದ ಇವೆ?"
    },
    "q_temp": {
        "en-IN": "Have you measured your body temperature? If yes, what was the reading?",
        "hi-IN": "क्या आपने अपना बुखार नापा है? तापमान कितना था?",
        "kn-IN": "ನೀವು ಜ್ವರದ ತಾಪಮಾನ ಅಳೆದಿದ್ದೀರಾ? ಎಷ್ಟಿತ್ತು?"
    },
    "q_redflag": {
        "en-IN": "Are you having any chest pain, severe breathing difficulty, or confusion?",
        "hi-IN": "क्या आपको सीने में तेज दर्द, सांस लेने में बहुत तकलीफ या चक्कर आ रहे हैं?",
        "kn-IN": "ಉಸಿರಾಟದ ತೀವ್ರ ತೊಂದರೆ, ಎದೆ ನೋವು ಅಥವಾ ಗೊಂದಲ ಇದೆಯೇ?"
    },
    "q_meds": {
        "en-IN": "Have you taken any medication for this so far?",
        "hi-IN": "क्या आपने इसके लिए अभी तक कोई दवा ली है?",
        "kn-IN": "ಇದಕ್ಕಾಗಿ ನೀವು ಯಾವುದೇ ಔಷಧ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಾ?"
    },
    "q_symptom": {
        "en-IN": "Please tell me what you are feeling in your own words. I understand Kannada, Hindi, and English.",
        "hi-IN": "कृपया बताइए आपको क्या तकलीफ है। मैं हिन्दी, कन्नड़ और अंग्रेज़ी समझता हूँ।",
        "kn-IN": "ದಯವಿಟ್ಟು ನಿಮಗೆ ಏನು ತೊಂದರೆ ಇದೆ ಎಂದು ಹೇಳಿ. ನಾನು ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಬಲ್ಲೆ."
    },
    "reassure": {
        "en-IN": "Please stay calm, I am here with you and we will guide you step by step.",
        "hi-IN": "घबराइए मत, मैं आपके साथ हूँ और हम कदम दर कदम आपकी मदद करेंगे।",
        "kn-IN": "ಚಿಂತಿಸಬೇಡಿ, ನಾನು ನಿಮ್ಮೊಂದಿಗಿದ್ದೇನೆ. ನಾವು ಹಂತ ಹಂತವಾಗಿ ನೋಡೋಣ."
    },
    "self_care": {
        "en-IN": "Here are safe home remedies while you monitor your health: drink warm fluids, take adequate rest, stay hydrated with tender coconut or ORS, and keep warm. These are supportive self-care tips, not a prescription.",
        "hi-IN": "लक्षणों पर नज़र रखते हुए आप ये सुरक्षित घरेलू उपाय अपना सकते हैं: गुनगुना पानी पिएं, पर्याप्त आराम करें, नारियल पानी या ORS से शरीर में पानी की कमी न होने दें। यह सामान्य देखभाल है, दवाई नहीं।",
        "kn-IN": "ಮನೆಯಲ್ಲಿ ಪಾಲಿಸಬಹುದಾದ ಸುರಕ್ಷಿತ ಮನೆಮದ್ದುಗಳು: ಬೆಚ್ಚಗಿನ ನೀರು ಕುಡಿಯಿರಿ, ವಿಶ್ರಾಂತಿ ತೆಗೆದುಕೊಳ್ಳಿ, ಎಳನೀರು ಅಥವಾ ORS ನಿಂದ ದೇಹದಲ್ಲಿ ನೀರಿನಂಶ ಕಾಪಾಡಿಕೊಳ್ಳಿ. ಇದು ಸಾಮಾನ್ಯ ಸಲಹೆ, ಔಷಧಿಯಲ್ಲ."
    },
    "care_options_suffering": {
        "en-IN": "I can sense you are in notable pain and discomfort. A timely doctor assessment is strongly advised. Would you like a verified doctor to visit your home directly, or would you prefer to visit a nearby clinic or hospital?",
        "hi-IN": "मैं समझ सकता हूँ कि आपको काफी तकलीफ हो रही है। डॉक्टर की जांच तुरंत करवाना सही रहेगा। क्या आप चाहेंगे कि डॉक्टर आपके घर आकर देखें, या आप पास के क्लिनिक/अस्पताल जाना चाहेंगे?",
        "kn-IN": "ನಿಮಗೆ ಸಾಕಷ್ಟು ನೋವು ಮತ್ತು ತೊಂದರೆ ಇರುವುದು ತಿಳಿಯುತ್ತಿದೆ. ತಕ್ಷಣ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸುವುದು ಸೂಕ್ತ. ವೈದ್ಯರು ನಿಮ್ಮ ಮನೆಗೆ ಬಂದು ನೋಡಬೇಕಾ, ಅಥವಾ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆ/ಕ್ಲಿನಿಕ್‌ಗೆ ಹೋಗಲು ಬಯಸುತ್ತೀರಾ?"
    },
    "care_options": {
        "en-IN": "Based on your symptoms, a clinical evaluation is recommended. Would you like to visit a nearby clinic, or request a verified doctor to visit you at home?",
        "hi-IN": "लक्षणों को देखते हुए डॉक्टर को दिखाना सबसे अच्छा रहेगा। क्या आप पास के क्लिनिक जाना चाहेंगे, या डॉक्टर को घर बुलाना चाहेंगे?",
        "kn-IN": "ಲಕ್ಷಣಗಳನ್ನು ಗಮನಿಸಿದಾಗ ವೈದ್ಯರನ್ನು ನೋಡುವುದು ಒಳ್ಳೆಯದು. ಹತ್ತಿರದ ಕ್ಲಿನಿಕ್‌ಗೆ ಹೋಗುತ್ತೀರಾ, ಅಥವಾ ಡಾಕ್ಟರ್ ಮನೆಗೆ ಬಂದು ನೋಡಬೇಕಾ?"
    },
    "clinic": {
        "en-IN": "Understood. Showing nearby verified doctors, clinics, and hospitals with directions.",
        "hi-IN": "ज़रूर, मैं पास के पंजीकृत डॉक्टर और क्लिनिक के रास्ते दिखा रहा हूँ।",
        "kn-IN": "ಸರಿ, ಹತ್ತಿರದ ನೋಂದಾಯಿತ ವೈದ್ಯರು ಮತ್ತು ಕ್ಲಿನಿಕ್‌ಗಳ ಮಾರ್ಗಗಳನ್ನು ತೋರಿಸುತ್ತಿದ್ದೇನೆ."
    },
    "home": {
        "en-IN": "Certainly. Checking verified doctors providing home consultations in your area.",
        "hi-IN": "ज़रूर, मैं आपके क्षेत्र में घर आकर देखने वाले पंजीकृत डॉक्टरों को खोज रहा हूँ।",
        "kn-IN": "ಖಂಡಿತ, ನಿಮ್ಮ ಏರಿಯಾದಲ್ಲಿ ಮನೆಗೆ ಬಂದು ನೋಡುವ ನೋಂದಾಯಿತ ವೈದ್ಯರನ್ನು ಹುಡುಕುತ್ತಿದ್ದೇನೆ."
    },
    "emergency_accident": {
        "en-IN": "This sounds like an urgent emergency. We must connect you to emergency response immediately. May I have your permission to connect you to 112 emergency services?",
        "hi-IN": "यह गंभीर आपातकालीन स्थिति लग रही है। क्या मैं तुरंत आपातकालीन सेवा 112 से संपर्क करने की आपकी अनुमति ले सकता हूँ?",
        "kn-IN": "ಇದು ಗಂಭೀರ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಂತೆ ಕಾಣುತ್ತಿದೆ. ತುರ್ತು ಸೇವೆ 112 ಗೆ ಕರೆ ಮಾಡಲು ನಿಮ್ಮ ಅನುಮತಿ ನೀಡುತ್ತೀರಾ?"
    },
    "camera_offer": {
        "en-IN": "I notice you mentioned a visible concern. Would you like to show me the affected area using your camera?",
        "hi-IN": "क्या आप कैमरा चालू करके वह प्रभावित हिस्सा दिखाना चाहेंगे?",
        "kn-IN": "ನೀವು ಕ್ಯಾಮೆರಾ ಬಳಸಿ ಬಾಧಿತ ಜಾಗವನ್ನು ತೋರಿಸಲು ಇಷ್ಟಪಡುತ್ತೀರಾ?"
    }
}


def t(key: str, lang: str) -> str:
    return T[key].get(lang) or T[key]["en-IN"]


def detect_language(text: str, hint: str | None = None) -> str:
    if hint in ("kn-IN", "hi-IN"):
        return hint
    if re.search(r"[ಀ-೿]", text):
        return "kn-IN"
    if re.search(r"[ऀ-ॿ]", text):
        return "hi-IN"
    low = text.lower()
    if re.search(r"\b(ide|agtide|nange|nanage|nanna|ninne|swalpa|maadi|madide|mele|kai|kannu|tale|suttu|novullide|novu|baavu|agide|baruttide|beku|illa|houdu|tumba|yavaga|hege|dayavittu|kelsa|oota|neeru|gottilla|yen|enu|yakendare|kaadide)\b", low):
        return "kn-IN"
    if re.search(r"\b(hai|hain|mujhe|mera|meri|nahi|bukhar|sujan|kaat|liya|ho|gaya|gayi|lag|raha|rahi|kal|aaj|dard|kab|bahut|bohot|kripya|kya|karna|chahiye|abhi|subah|shaam|dawa|goli|chakkar)\b", low):
        return "hi-IN"
    if hint in ("en-IN",):
        return hint
    return "en-IN"


HOME_PAT = [r"home (visit|consult)", r"come to (my )?home", r"at home", r"ghar", r"घर", r"mane(ge)? ?(bar|baa)", r"ಮನೆ", r"don'?t want to travel", r"house"]
CLINIC_PAT = [r"nearest (doctor|clinic|hospital)", r"find (a )?(doctor|clinic|hospital)", r"nearby (doctor|clinic|hospital)", r"show .*(doctor|clinic|hospital)",
              r"doctor near", r"clinic", r"hospital", r"ಕ್ಲಿನಿಕ್", r"ಆಸ್ಪತ್ರೆ", r"अस्पताल", r"क्लिनिक"]
EMO_WORRY = [r"worried", r"scared", r"afraid", r"frightened", r"tension", r"bhaya", r"darr", r"डर", r"ಭಯ", r"anxious", r"panic"]
EMO_PAIN = [r"severe", r"too much", r"cannot bear", r"unbearable", r"tumba novu", r"bahut dard", r"bohot dard", r"bahut takleef", r"screaming", r"ತುಂಬಾ ನೋವು", r"बहुत दर्द"]
EMO_CONFUSED = [r"don'?t know", r"not sure", r"confused", r"samajh nahi", r"gottilla", r"ಗೊತ್ತಿಲ್ಲ"]
REMEDY_PAT = [r"remed(y|ies)", r"home care", r"upchar", r"upay", r"maddu", r"ಮದ್ದು", r"उपाय", r"what can i do", r"tips", r"relief"]
EMERGENCY_PAT = [r"accident", r"blood", r"bleeding", r"chest pain", r"cannot breathe", r"unconscious", r"stroke", r"fracture", r"heart attack"]
VISUAL_PAT = [r"\bbite\b", r"\bswelling\b", r"\bswollen\b", r"\brash\b", r"\bcut\b", r"\bwound\b", r"\bburn\b", r"\bbruise\b", r"\bvisible injury\b", r"\binjury\b", r"kaadide", r"sujan", r"baavu", "खुजली", "ಗಾಯ"]


def wants_visual(text: str) -> bool:
    return any(re.search(p, text.lower()) for p in VISUAL_PAT)


def wants_home(text: str) -> bool:
    return any(re.search(p, text.lower()) for p in HOME_PAT)


def wants_clinic(text: str) -> bool:
    return any(re.search(p, text.lower()) for p in CLINIC_PAT)


def wants_remedy(text: str) -> bool:
    return any(re.search(p, text.lower()) for p in REMEDY_PAT)


def is_emergency_event(text: str) -> bool:
    return any(re.search(p, text.lower()) for p in EMERGENCY_PAT)


def detect_emotion(text: str) -> str:
    low = text.lower()
    if any(re.search(p, low) for p in EMO_PAIN):
        return "in_pain"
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
    for w in ("yesterday", "last night", "this morning", "two days", "three days", "a week", "ninne", "ratri", "kal", "aaj"):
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

    if emotion == "in_pain":
        prefix = "I can hear that you are in a lot of discomfort. "
    elif emotion == "worried":
        prefix = (t("reassure", lang) + " ")
    else:
        prefix = (t("ack", lang) + " ")

    def out(text_, action="ask_follow_up", missing=None):
        return LLMOutput(intent="health_guidance", response_language=lang, assistant_text=text_,
                         symptom_updates=updates, medications=[], temperature_f=ex["temp"],
                         missing_information=missing or [], recommended_action=action, emotion=emotion)

    # 1. Immediate emergency accident check
    if is_emergency_event(text):
        return out(t("emergency_accident", lang), "emergency_prompt")

    # 1b. Visual symptom inquiry check (wound, bite, swelling, rash)
    if wants_visual(text) and "camera" not in asked:
        return out(t("camera_offer", lang), "camera_offer", missing=["camera"])

    # 2. User specifically asking for home visit or clinic
    if wants_home(text):
        return out(t("home", lang), "find_home_visit")
    if wants_clinic(text) and not ex["symptoms"]:
        return out(t("clinic", lang), "find_clinic")

    # 3. User specifically asking for home remedies
    if wants_remedy(text) or (known and "remedy" in text.lower()):
        return out(t("self_care", lang), "give_self_care")

    # 4. Contextual symptom inquiry loop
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

    # 5. Severe suffering or high temp triggers proactive doctor consultation choice
    needs_doctor = (temp is not None and temp >= 101.5) or emotion == "in_pain" or state.get("urgency") == "urgent" or state.get("turns", 0) >= 5
    if needs_doctor:
        msg = t("care_options_suffering" if emotion == "in_pain" else "care_options", lang)
        return out(msg, "offer_care_options")

    return out(t("self_care", lang), "give_self_care")
