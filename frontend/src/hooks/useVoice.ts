import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api";

type Cfg = { sarvam: boolean };
export type LangPref = "auto" | "en-IN" | "kn-IN" | "hi-IN";

const SR: any = typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : undefined;

export interface OrbHandle {
  say: (
    text: string,
    opts?: {
      voice?: SpeechSynthesisVoice;
      audio?: HTMLAudioElement;
      words?: Array<{ w: string; start: number; end: number }>;
    }
  ) => void;
}

/** Voice I/O. Uses Web Speech API for real-time fast recognition, and Sarvam AI for natural Indian TTS voice. */
export function useVoice(cfg: Cfg) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState("");
  const recRef = useRef<any>(null);
  const mediaRef = useRef<{ rec: MediaRecorder; stream: MediaStream; stop: () => void } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const supported = !!SR || (cfg.sarvam && typeof MediaRecorder !== "undefined");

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

      // 1. When Sarvam AI is enabled, use Sarvam's multilingual code-mixed speech recognition
      if (cfg.sarvam && typeof MediaRecorder !== "undefined") {
        startSarvamRecording(lang, onFinal, onError);
        return;
      }

      // 2. Fallback: Browser Web Speech API
      if (SR) {
        const r = new SR();
        r.lang = lang === "auto" ? "en-IN" : lang;
        r.interimResults = true;
        r.continuous = false;
        r.maxAlternatives = 1;
        let finalHeard = false;

        r.onresult = (e: any) => {
          let txt = "", fin = false;
          for (let i = e.resultIndex; i < e.results.length; i++) {
            txt += e.results[i][0].transcript;
            if (e.results[i].isFinal) fin = true;
          }
          setInterim(txt);
          if (fin && txt.trim()) {
            finalHeard = true;
            setInterim("");
            setListening(false);
            onFinal(txt.trim(), lang === "auto" ? undefined : lang);
          }
        };

        r.onerror = (e: any) => {
          setListening(false);
          if (e.error !== "no-speech" && e.error !== "aborted") {
            onError?.(`Speech error: ${e.error}`);
          }
        };

        r.onend = () => {
          setListening(false);
        };

        recRef.current = r;
        try {
          r.start();
          setListening(true);
          return;
        } catch {
          // fall through
        }
      }

      onError?.("This browser does not support voice input. Please use Chrome/Edge or type your message.");
    },
    [cfg.sarvam, interrupt]
  );

  const startSarvamRecording = (lang: string, onFinal: (text: string, detectedLang?: string) => void, onError?: (msg: string) => void) => {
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
      const timer = window.setInterval(() => {
        analyser.getByteTimeDomainData(buf);
        const rms = Math.sqrt(buf.reduce((s, v) => s + (v - 128) ** 2, 0) / buf.length);
        if (rms > 1.2) { heard = true; lastVoice = Date.now(); }
        if ((heard && Date.now() - lastVoice > 900) || Date.now() - lastVoice > 10000) finish();
      }, 150);

      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
        setListening(false);
        mediaRef.current = null;
        if (chunks.length === 0) {
          onError?.("No voice detected. Please hold the mic and speak clearly.");
          return;
        }
        try {
          const r = await api.stt(new Blob(chunks, { type: "audio/webm" }), lang);
          if (r.text && r.text.trim()) {
            onFinal(r.text.trim(), r.language);
          } else {
            onError?.("I couldn't hear clearly. Please tap the mic and try speaking again.");
          }
        } catch (e: any) {
          onError?.(e.message || "Could not reach speech server. Please check your connection.");
        }
      };

      mediaRef.current = { rec, stream, stop: finish };
      rec.start(250);
      setListening(true);
    }).catch(() => onError?.("Microphone permission was denied."));
  };

  /** Speak text using Sarvam AI natural Indian voice (attaches to Speaking Orb if provided). */
  const speak = useCallback(
    async (text: string, lang: string, orb?: OrbHandle | null, preloadedAudioBase64?: string) => {
      interrupt();
      setSpeaking(true);
      try {
        if (preloadedAudioBase64) {
          const a = new Audio(`data:audio/wav;base64,${preloadedAudioBase64}`);
          audioRef.current = a;
          if (orb && typeof orb.say === "function") {
            orb.say(text, { audio: a });
          } else {
            a.play().catch(() => {});
          }
          await new Promise<void>((res) => {
            a.onended = () => res();
            a.onerror = () => res();
          });
          return;
        }

        if (cfg.sarvam) {
          try {
            const { audio_base64 } = await api.tts(text, lang);
            if (audio_base64) {
              const a = new Audio(`data:audio/wav;base64,${audio_base64}`);
              audioRef.current = a;
              if (orb && typeof orb.say === "function") {
                orb.say(text, { audio: a });
              } else {
                a.play().catch(() => {});
              }
              await new Promise<void>((res) => {
                a.onended = () => res();
                a.onerror = () => res();
              });
              return;
            }
          } catch (e) {
            console.warn("Sarvam TTS request failed, falling back to browser voice", e);
          }
        }

        // Fallback: browser speech synthesis
        if (orb && typeof orb.say === "function") {
          orb.say(text);
          return;
        }

        if (!window.speechSynthesis) return;
        await new Promise<void>((res) => {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = lang;
          u.rate = document.documentElement.classList.contains("easy") ? 0.8 : 0.95;
          const v = window.speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-").startsWith(lang.slice(0, 2)));
          if (v) u.voice = v;
          u.onend = () => res();
          u.onerror = () => res();
          window.speechSynthesis.speak(u);
        });
      } finally {
        setSpeaking(false);
      }
    },
    [cfg.sarvam, interrupt]
  );

  useEffect(() => () => { interrupt(); stopListening(); }, [interrupt, stopListening]);

  return { listening, speaking, interim, supported, listen, stopListening, speak, interrupt };
}
