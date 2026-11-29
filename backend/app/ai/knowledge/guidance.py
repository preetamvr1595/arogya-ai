"""Curated self-care guidance. PROTOTYPE CONTENT - each record carries a review
status; the clinician_reviewed flag must be set by a real clinician before
production use. No medicine names or dosages are included on purpose."""

GUIDANCE = [
    {
        "id": "fever-basic", "keywords": ["fever", "jwara", "bukhar", "ಜ್ವರ", "बुखार", "temperature"],
        "title": "Fever - basic care",
        "steps": ["Rest as much as you can.", "Drink fluids often - water, ORS, soup or coconut water.",
                  "Wear light clothing and keep the room comfortable.", "Check your temperature twice a day and note it."],
        "see_doctor_if": ["fever lasts more than 3 days", "temperature goes above 103 F (39.4 C)", "you have a rash, stiff neck, or confusion",
                          "you are pregnant, very young, or elderly"],
        "avoid": ["heavy physical work", "cold baths or alcohol rubs"],
        "source": "Prototype summary of general public-health fever advice", "reviewed": "pending clinician review",
    },
    {
        "id": "headache-basic", "keywords": ["headache", "head pain", "talenovu", "sir dard", "ತಲೆನೋವು", "सिरदर्द"],
        "title": "Headache - basic care",
        "steps": ["Rest in a quiet, dim room.", "Drink water - dehydration is a common trigger.", "Eat regular meals and sleep well."],
        "see_doctor_if": ["sudden, very severe headache", "headache with fever and stiff neck", "headache after a head injury", "vision changes or weakness"],
        "avoid": ["long screen time while it hurts"], "source": "Prototype summary of general headache advice", "reviewed": "pending clinician review",
    },
    {
        "id": "cold-cough", "keywords": ["cold", "cough", "sore throat", "runny nose", "khansi", "ಕೆಮ್ಮು", "खांसी", "सर्दी"],
        "title": "Cold, cough and sore throat - basic care",
        "steps": ["Rest and drink warm fluids.", "Gargle with warm salt water for sore throat.", "Steam inhalation can ease a blocked nose.", "Cover your mouth when coughing."],
        "see_doctor_if": ["breathing becomes difficult", "cough lasts more than 2 weeks", "you cough up blood", "high fever persists"],
        "avoid": ["smoking and smoky places"], "source": "Prototype summary of general respiratory care advice", "reviewed": "pending clinician review",
    },
    {
        "id": "stomach", "keywords": ["stomach", "vomit", "diarrhea", "diarrhoea", "loose motion", "nausea", "hotte novu", "ಹೊಟ್ಟೆ", "पेट"],
        "title": "Upset stomach, vomiting, loose motions - basic care",
        "steps": ["Sip ORS or clean water in small amounts often.", "Eat light food like rice, banana or toast when you can.", "Wash hands well before eating."],
        "see_doctor_if": ["you cannot keep fluids down", "blood in stool or vomit", "signs of dehydration: very dry mouth, little urine, dizziness", "symptoms last more than 2 days"],
        "avoid": ["oily, spicy food", "unclean water"], "source": "Prototype summary of ORS / hydration advice", "reviewed": "pending clinician review",
    },
    {
        "id": "body-pain", "keywords": ["body pain", "body ache", "weakness", "tired", "fatigue", "myalgia", "ಮೈ ಕೈ ನೋವು", "थकान"],
        "title": "Body ache and tiredness - basic care",
        "steps": ["Rest and sleep well.", "Drink enough fluids.", "Gentle stretching may help once you feel better."],
        "see_doctor_if": ["pain is severe or one-sided", "swelling or redness in a limb", "it lasts more than a week"],
        "avoid": ["strenuous exercise while unwell"], "source": "Prototype summary of general advice", "reviewed": "pending clinician review",
    },
    {
        "id": "minor-cut", "keywords": ["cut", "wound", "scrape", "minor bleeding"],
        "title": "Minor cut - basic care",
        "steps": ["Wash your hands, then press a clean cloth on the cut to stop bleeding.", "Rinse gently with clean running water.", "Cover with a clean bandage."],
        "see_doctor_if": ["bleeding does not stop after 10 minutes of pressure", "the cut is deep or gaping", "signs of infection: pus, spreading redness, fever"],
        "avoid": ["putting powders or unclean material on the wound"], "source": "Prototype summary of first-aid advice", "reviewed": "pending clinician review",
    },
]


def retrieve(text: str, symptoms: list[str] | None = None, limit: int = 2) -> list[dict]:
    blob = (text + " " + " ".join(symptoms or [])).lower()
    scored = []
    for g in GUIDANCE:
        hits = sum(1 for k in g["keywords"] if k.lower() in blob)
        if hits:
            scored.append((hits, g))
    scored.sort(key=lambda x: -x[0])
    return [g for _, g in scored[:limit]]
