from app.ai.safety import triage_engine as t

def test_emergency_english():
    for s in ["I'm having severe chest pain and difficulty breathing", "Help me! I met with an accident. I'm bleeding and I can't move",
              "he passed out", "my father has slurred speech and face drooping", "I want to kill myself"]:
        assert t.assess(s).urgency == t.EMERGENCY, s

def test_emergency_indic():
    for s in ["ನನಗೆ ಎದೆ ನೋವು ಇದೆ", "सीने में दर्द हो रहा है", "usiraata thondare aagtide", "accident aagide"]:
        assert t.assess(s).urgency == t.EMERGENCY, s

def test_mild_not_emergency():
    r = t.assess("nange fever ide, swalpa headache, body pain")
    assert r.urgency == t.ROUTINE and not r.requires_emergency_consent

def test_urgent_high_fever():
    assert t.assess("temperature is 104 F").urgency == t.URGENT

def test_consent_parsing():
    assert t.is_affirmative("yes call now") is True
    assert t.is_affirmative("no don't call") is False
    assert t.is_affirmative("hmm what") is None
    assert t.is_affirmative("ಹೌದು") is True
    assert t.is_affirmative("नहीं") is False
