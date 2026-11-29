"""Deterministic clinical safety layer.

The LLM never decides emergencies. This module scans what the user said (and
the symptoms already collected) against a fixed red-flag list and returns an
urgency level. NOTE FOR REVIEW: the rule list is a prototype and MUST be
reviewed by a licensed clinician before any real-world use.
"""
import re
from dataclasses import dataclass, field

EMERGENCY, URGENT, ROUTINE, UNDETERMINED = "emergency", "urgent", "routine", "undetermined"

# (label, patterns) - English, romanised Hindi/Kannada, and native scripts.
EMERGENCY_RULES: list[tuple[str, list[str]]] = [
    ("chest pain", [r"chest pain", r"chest (is )?(tight|heavy)", r"सीने में (तेज )?दर्द", r"seene mein dard",
                    r"ede novu", r"edeyalli novu", r"ಎದೆ ನೋವು", r"ಎದೆಯಲ್ಲಿ ನೋವು"]),
    ("difficulty breathing", [r"(difficulty|trouble|hard to|can'?t|cannot|unable to) breath", r"short(ness)? of breath",
                              r"सांस (लेने )?में (तकलीफ|दिक्कत)", r"saans (lene )?mein (takleef|dikkat)",
                              r"usiraata (thondare|tondare)", r"usira(ata)? (kattu|bidoke)", r"ಉಸಿರಾಟ.*ತೊಂದರೆ", r"ಉಸಿರು ಕಟ್ಟ"]),
    ("loss of consciousness", [r"unconscious", r"passed out", r"fainted", r"not responding", r"collapsed",
                               r"बेहोश", r"behosh", r"ಮೂರ್ಛೆ", r"moorche", r"ಪ್ರಜ್ಞೆ ತಪ್ಪ", r"prajne tappi"]),
    ("severe bleeding", [r"(heavy|severe|a lot of|lot of|profuse) bleeding", r"bleeding (a lot|heavily|won'?t stop)",
                         r"i'?m bleeding", r"खून बह", r"khoon (bah|beh)", r"raktha (hoguttide|sorutide)", r"ರಕ್ತ.*ಸುರಿ"]),
    ("accident or serious injury", [r"\baccident\b", r"road accident", r"hit by (a )?(car|bus|bike|truck)", r"head injury",
                                    r"can'?t move", r"broken (bone|leg|arm|back)", r"दुर्घटना", r"accident aagide", r"ಅಪಘಾತ"]),
    ("stroke signs", [r"face (is )?drooping", r"slurred speech", r"can'?t speak", r"one side (of (my )?(body|face) )?(is )?(weak|numb)",
                      r"sudden (weakness|numbness)", r"मुंह टेढ़ा"]),
    ("seizure", [r"seizure", r"convulsion", r"fits\b", r"दौरा", r"ಸೆಳೆತ", r"ಫಿಟ್ಸ್"]),
    ("severe allergic reaction", [r"anaphyla", r"throat (is )?(closing|swelling)", r"swollen (face|tongue|lips)", r"allergic reaction.*breath"]),
    ("poisoning or overdose", [r"poison", r"overdose", r"swallowed (acid|pills|kerosene)", r"जहर", r"vishha", r"ವಿಷ"]),
    ("suicidal thoughts", [r"want to (die|kill myself)", r"kill myself", r"end my life", r"suicid", r"आत्महत्या", r"ಆತ್ಮಹತ್ಯೆ"]),
    ("vomiting blood", [r"vomit(ing)? blood", r"blood in (my )?vomit", r"खून की उल्टी"]),
    ("severe pain", [r"unbearable pain", r"worst pain", r"severe pain", r"ತುಂಬಾ ನೋವು"]),
]

URGENT_RULES: list[tuple[str, list[str]]] = [
    ("high fever", [r"10[3-9]\s*(f|°)", r"1[0-9]{2}\s*degrees", r"(very )?high fever", r"fever (for|since) (more than )?(3|three|4|four|5|five|a week)\s*days?", r"4[0-9](\.\d)?\s*°?\s*c"]),
    ("persistent vomiting", [r"vomiting (since|for|all)", r"can'?t keep (water|anything) down", r"continuous vomit"]),
    ("dehydration signs", [r"not (passing|peeing) urine", r"very dry mouth", r"dizzy when (i )?stand"]),
    ("pregnancy concern", [r"pregnan.*(bleeding|pain|fever)"]),
    ("infant or elderly with fever", [r"(baby|infant|newborn|month[- ]old).*fever", r"fever.*(baby|infant|newborn)"]),
]


@dataclass
class TriageResult:
    urgency: str = UNDETERMINED
    reasons: list[str] = field(default_factory=list)
    requires_emergency_consent: bool = False


def _scan(text: str, rules) -> list[str]:
    t = text.lower()
    return [label for label, pats in rules if any(re.search(p, t) for p in pats)]


def assess(text: str, known_symptoms: list[str] | None = None) -> TriageResult:
    """Assess ONLY user-reported content. Emotion is deliberately not an input."""
    blob = " ".join([text] + (known_symptoms or []))
    em = _scan(blob, EMERGENCY_RULES)
    if em:
        return TriageResult(EMERGENCY, em, True)
    ur = _scan(blob, URGENT_RULES)
    if ur:
        return TriageResult(URGENT, ur, False)
    return TriageResult(UNDETERMINED if not blob.strip() else ROUTINE, [], False)


# Words the user may say to answer a consent question.
_YES = [r"\byes\b", r"\byeah\b", r"\byep\b", r"\bsure\b", r"\bokay\b", r"\bok\b", r"call (now|them|it|112|the ambulance)",r"haan", r"\bhaa\b",
        r"हाँ", r"हां", r"हा\b", r"ಹೌದು", r"houdu", r"\bsari\b", r"ಸರಿ", r"kare|karo"]
_NO = [r"\bno\b", r"\bnope\b", r"don'?t", r"do not", r"\bnahi\b", r"नहीं", r"illa\b", r"ಇಲ್ಲ", r"ಬೇಡ", r"beda\b", r"cancel"]


def is_affirmative(text: str) -> bool | None:
    """True / False for a clear yes / no, None when unclear (then ask again)."""
    t = text.lower().strip()
    no = any(re.search(p, t) for p in _NO)
    yes = any(re.search(p, t) for p in _YES)
    if no and not yes:
        return False
    if yes and not no:
        return True
    return None
