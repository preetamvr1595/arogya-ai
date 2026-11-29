export type L = "en-IN" | "hi-IN" | "kn-IN";
const D: Record<string, Record<L, string>> = {
  found_home: { "en-IN": "I found {n} registered doctors for a home visit. The first is {name}, about {km} kilometres away. Say the number of the doctor you want, or say book.",
    "hi-IN": "मुझे घर आने वाले {n} पंजीकृत डॉक्टर मिले। पहले हैं {name}, लगभग {km} किलोमीटर दूर। डॉक्टर का नंबर बोलिए, या बुक बोलिए।",
    "kn-IN": "ಮನೆಗೆ ಬರುವ {n} ನೋಂದಾಯಿತ ವೈದ್ಯರು ಸಿಕ್ಕಿದ್ದಾರೆ. ಮೊದಲನೆಯವರು {name}, ಸುಮಾರು {km} ಕಿಲೋಮೀಟರ್ ದೂರ. ಡಾಕ್ಟರ್ ನಂಬರ್ ಹೇಳಿ, ಅಥವಾ ಬುಕ್ ಎನ್ನಿ." },
  found_clinic: { "en-IN": "I found {n} nearby providers. The nearest is {name}, about {km} kilometres away. Say a number to choose, then say book or navigate.",
    "hi-IN": "मुझे पास के {n} प्रदाता मिले। सबसे नज़दीक {name} है, लगभग {km} किलोमीटर। नंबर बोलकर चुनिए, फिर बुक या नेविगेट बोलिए।",
    "kn-IN": "ಹತ್ತಿರದ {n} ವೈದ್ಯರು/ಕ್ಲಿನಿಕ್ ಸಿಕ್ಕಿವೆ. ಹತ್ತಿರದ್ದು {name}, ಸುಮಾರು {km} ಕಿ.ಮೀ. ನಂಬರ್ ಹೇಳಿ, ನಂತರ ಬುಕ್ ಅಥವಾ ನ್ಯಾವಿಗೇಟ್ ಎನ್ನಿ." },
  none_found: { "en-IN": "I could not find any registered providers for that near you right now. You can try the clinic option, or call your local doctor.",
    "hi-IN": "अभी आपके पास कोई पंजीकृत प्रदाता नहीं मिला। आप क्लिनिक विकल्प आज़मा सकते हैं।", "kn-IN": "ಈಗ ನಿಮ್ಮ ಹತ್ತಿರ ನೋಂದಾಯಿತ ವೈದ್ಯರು ಸಿಗಲಿಲ್ಲ. ಕ್ಲಿನಿಕ್ ಆಯ್ಕೆ ಪ್ರಯತ್ನಿಸಿ." },
  picked: { "en-IN": "{name} selected. Say book to send a request, or navigate for directions.", "hi-IN": "{name} चुना गया। रिक्वेस्ट भेजने के लिए बुक बोलिए, या रास्ते के लिए नेविगेट।",
    "kn-IN": "{name} ಆಯ್ಕೆಯಾಗಿದೆ. ವಿನಂತಿ ಕಳುಹಿಸಲು ಬುಕ್ ಎನ್ನಿ, ಅಥವಾ ದಾರಿಗೆ ನ್ಯಾವಿಗೇಟ್ ಎನ್ನಿ." },
  consent_home: { "en-IN": "To request a home visit from {name}, I will share your location and a short summary of your symptoms with this doctor only after they accept. Do you allow this? Say yes or no.",
    "hi-IN": "{name} से घर पर विज़िट के लिए, डॉक्टर के स्वीकार करने के बाद ही मैं आपकी लोकेशन और लक्षणों का संक्षिप्त सार साझा करूँगा। क्या आप अनुमति देते हैं? हाँ या नहीं बोलिए।",
    "kn-IN": "{name} ಅವರನ್ನು ಮನೆಗೆ ಕರೆಯಲು, ಅವರು ಒಪ್ಪಿಕೊಂಡ ನಂತರ ಮಾತ್ರ ನಿಮ್ಮ ಸ್ಥಳ ಮತ್ತು ಲಕ್ಷಣಗಳ ಸಾರಾಂಶ ಹಂಚುತ್ತೇನೆ. ಅನುಮತಿ ಇದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎನ್ನಿ." },
  consent_clinic: { "en-IN": "I will send an appointment request to {name} with a short summary of your symptoms. Do you allow this? Say yes or no.",
    "hi-IN": "मैं {name} को आपके लक्षणों के संक्षिप्त सार के साथ अपॉइंटमेंट रिक्वेस्ट भेजूँगा। क्या आप अनुमति देते हैं?",
    "kn-IN": "{name} ಅವರಿಗೆ ನಿಮ್ಮ ಲಕ್ಷಣಗಳ ಸಾರಾಂಶದೊಂದಿಗೆ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ವಿನಂತಿ ಕಳುಹಿಸುತ್ತೇನೆ. ಅನುಮತಿ ಇದೆಯೇ?" },
  sent: { "en-IN": "Request sent to {name}. It is not confirmed until the doctor accepts. I will show you the status.",
    "hi-IN": "{name} को रिक्वेस्ट भेज दी गई। डॉक्टर के स्वीकार करने तक यह पक्की नहीं है।", "kn-IN": "{name} ಅವರಿಗೆ ವಿನಂತಿ ಕಳುಹಿಸಲಾಗಿದೆ. ಅವರು ಒಪ್ಪುವವರೆಗೆ ಇದು ದೃಢಪಟ್ಟಿಲ್ಲ." },
  cancelled: { "en-IN": "Okay, I did not send anything.", "hi-IN": "ठीक है, मैंने कुछ नहीं भेजा।", "kn-IN": "ಸರಿ, ನಾನು ಏನೂ ಕಳುಹಿಸಿಲ್ಲ." },
  loc_denied: { "en-IN": "I couldn't get your location, so I'm using a demo location. Real results need location permission.",
    "hi-IN": "लोकेशन नहीं मिली, इसलिए डेमो लोकेशन इस्तेमाल कर रहा हूँ।", "kn-IN": "ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ, ಹಾಗಾಗಿ ಡೆಮೊ ಸ್ಥಳ ಬಳಸುತ್ತಿದ್ದೇನೆ." },
  route: { "en-IN": "Route to {name}: {km} kilometres, about {min} minutes.", "hi-IN": "{name} तक रास्ता: {km} किलोमीटर, लगभग {min} मिनट।", "kn-IN": "{name} ವರೆಗೆ ದಾರಿ: {km} ಕಿ.ಮೀ, ಸುಮಾರು {min} ನಿಮಿಷ." },
  pick_first: { "en-IN": "Please choose a doctor first - say a number like one or two.", "hi-IN": "पहले डॉक्टर चुनिए - एक या दो बोलिए।", "kn-IN": "ಮೊದಲು ಡಾಕ್ಟರ್ ಆಯ್ಕೆ ಮಾಡಿ - ಒಂದು ಅಥವಾ ಎರಡು ಎನ್ನಿ." },
};
export function tr(key: string, lang: string, vars: Record<string, string | number> = {}): string {
  const l = (["en-IN", "hi-IN", "kn-IN"].includes(lang) ? lang : "en-IN") as L;
  return D[key][l].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
