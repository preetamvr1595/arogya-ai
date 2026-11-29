import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api";

type Cfg = { sarvam: boolean };
export type LangPref = "auto" | "en-IN" | "kn-IN" | "hi-IN";

const SR: any = typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : undefined;

/** Voice I/O. Uses Sarvam (via our API) when configured, otherwise the browser's Web Speech API. */
export function useVoice(cfg: Cfg) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState("");
  const recRef = useRef<any>(null);
  const mediaRef = useRef<{ rec: MediaRecorder; stream: MediaStream; stop: () => void } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const supported = cfg.sarvam ? typeof MediaRecorder !== "undefined" : !!SR;

  const stopListening = useCallback(() => {
    try { recRef.current?.stop(); } catch { /* ignore */ }
    mediaRef.current?.stop();
    setListening(false);
  }, []);

  /** Interrupt: stop speaking right away. */
  const interrupt = useCallback(() => {
    window.speechSynthesis?.cancel();
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    setSpeaking(false);
  }, []);

  const listen = useCallback(
    (lang: string, onFinal: (text: string, detectedLang?: string) => void, onError?: (msg: string) => void) => {
      interrupt();
      setInterim("");
      if (cfg.sarvam) {
        navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
          const rec = new MediaRecorder(stream);
          const chunks: BlobPart[] = [];
          const ctx = new AudioContext();
          const analyser = ctx.createAnalyser();
          ctx.createMediaStreamSource(stream).connect(analyser);
          const buf = new Uint8Array(analyser.fftSize);
          let lastVoice = Date.now(), heard = false, done = false;
          const finish = () => {
            if (done) return; done = true;
            clearInterval(timer);
            if (rec.state !== "inactive") rec.stop();
          };
          // simple voice-activity detection: stop after ~1.6s of silence once speech was heard
          const timer = window.setInterval(() => {
            analyser.getByteTimeDomainData(buf);
            const rms = Math.sqrt(buf.reduce((s, v) => s + (v - 128) ** 2, 0) / buf.length);
            if (rms > 6) { heard = true; lastVoice = Date.now(); }
            if ((heard && Date.now() - lastVoice > 1600) || Date.now() - lastVoice > 9000) finish();
          }, 150);
          rec.ondataavailable = (e) => chunks.push(e.data);
          rec.onstop = async () => {
            stream.getTracks().forEach((t) => t.stop()); ctx.close(); setListening(false); mediaRef.current = null;
            if (!heard) return;
            try { const r = await api.stt(new Blob(chunks, { type: rec.mimeType || "audio/webm" })); if (r.text) onFinal(r.text, r.language); }
            catch { onError?.("Could not understand the audio. Please try again or type."); }
          };
          mediaRef.current = { rec, stream, stop: finish };
          rec.start(); setListening(true);
        }).catch(() => onError?.("Microphone permission was denied."));
        return;
      }
      if (!SR) { onError?.("This browser has no speech recognition. Please use Chrome or type your message."); return; }
      const r = new SR();
      r.lang = lang; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      r.onresult = (e: any) => {
        let txt = "", fin = false;
        for (let i = e.resultIndex; i < e.results.length; i++) { txt += e.results[i][0].transcript; if (e.results[i].isFinal) fin = true; }
        setInterim(txt);
        if (fin) { setInterim(""); onFinal(txt.trim(), lang); }
      };
      r.onerror = (e: any) => { setListening(false); if (e.error !== "no-speech" && e.error !== "aborted") onError?.(`Speech error: ${e.error}`); };
      r.onend = () => setListening(false);
      recRef.current = r;
      try { r.start(); setListening(true); } catch { /* already started */ }
    }, [cfg.sarvam, interrupt]);

  /** Speak text; resolves when finished or interrupted. */
  const speak = useCallback(async (text: string, lang: string) => {
    interrupt();
    setSpeaking(true);
    try {
      if (cfg.sarvam) {
        try {
          const { audio_base64 } = await api.tts(text, lang);
          const a = new Audio(`data:audio/wav;base64,${audio_base64}`);
          audioRef.current = a;
          await new Promise<void>((res) => { a.onended = () => res(); a.onerror = () => res(); a.play().catch(() => res()); });
          return;
        } catch { /* fall through to browser voice */ }
      }
      if (!window.speechSynthesis) return;
      await new Promise<void>((res) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang; u.rate = document.documentElement.classList.contains("easy") ? 0.8 : 0.95;
        const v = window.speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-").startsWith(lang.slice(0, 2)));
        if (v) u.voice = v;
        u.onend = () => res(); u.onerror = () => res();
        window.speechSynthesis.speak(u);
      });
    } finally { setSpeaking(false); }
  }, [cfg.sarvam, interrupt]);

  useEffect(() => () => { interrupt(); stopListening(); }, [interrupt, stopListening]);

  return { listening, speaking, interim, supported, listen, stopListening, speak, interrupt };
}
