import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Logo from "../components/Logo";
import {
  FileText,
  Home as HomeIcon,
  Sparkles,
  Send,
  Siren,
  Mic,
  MessageSquare,
  Square,
  MoreVertical,
  X,
  Navigation,
  RotateCcw,
  Stethoscope,
  Activity,
  Camera,
  Trash2,
  Share2,
  Calendar as CalendarIcon,
  ExternalLink,
  Globe,
  CheckCircle2,
} from "lucide-react";
import SpeakingOrbComponent, {
  type SpeakingOrbHandle,
  type OrbVisualState,
} from "../components/SpeakingOrbComponent";
import CameraCaptureModal from "../components/CameraCaptureModal";
import ArogyaLoader from "../components/ArogyaLoader";
import MapView from "../components/MapView";
import ProviderCard from "../components/ProviderCard";
import EmergencyModal from "../components/EmergencyModal";
import { useVoice, type LangPref } from "../hooks/useVoice";
import { api, type Provider, type RouteInfo } from "../services/api";
import { useSession, type Phase } from "../stores/session";
import { parseCommand } from "../services/commands";
import { tr } from "../services/i18n";
import { getGoogleCalendarUrl, downloadICSFile } from "../services/calendar";

const DEFAULT_LOC = { lat: 12.9716, lng: 77.5946 };
type Confirm = { provider: Provider; mode: "home" | "clinic" } | null;

export type ExtendedOrbState =
  | "listening"
  | "thinking"
  | "searching"
  | "speaking"
  | "done"
  | "camera"
  | "analysing"
  | "emergency";

export default function Talk({ cfg }: { cfg: { sarvam: boolean; gemini: boolean } }) {
  const S = useSession();
  const nav = useNavigate();
  const [qs] = useSearchParams();
  const voice = useVoice(cfg);
  const [langPref, setLangPref] = useState<LangPref>("auto");
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [consented, setConsented] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraOffer, setCameraOffer] = useState(false);
  const [isAnalysingVision, setIsAnalysingVision] = useState(false);
  const [consultationPhotos, setConsultationPhotos] = useState<string[]>([]);
  const [visionObservations, setVisionObservations] = useState<string[]>([]);
  const [tavilyHospitals, setTavilyHospitals] = useState<Array<{ title: string; url: string; content: string }>>([]);
  const [loadingTavily, setLoadingTavily] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const respondRef = useRef<((t: string, detectedLang?: string) => Promise<void>) | null>(null);
  const orbRef = useRef<SpeakingOrbHandle>(null);

  const orbPhase: ExtendedOrbState = isAnalysingVision
    ? "analysing"
    : showCamera
    ? "camera"
    : S.emergency
    ? "emergency"
    : voice.listening
    ? "listening"
    : S.careMode || (S.providers.length > 0 && !confirm)
    ? "searching"
    : S.phase === "thinking"
    ? "thinking"
    : voice.speaking || S.phase === "speaking"
    ? "speaking"
    : "listening";

  const visualOrbState: OrbVisualState =
    orbPhase === "searching"
      ? "searching"
      : orbPhase === "thinking" || orbPhase === "analysing"
      ? "thinking"
      : orbPhase === "speaking"
      ? "speaking"
      : "listening";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [S.messages.length, showChatDrawer]);

  useEffect(() => {
    if (S.emergency) setShowEmergency(true);
  }, [S.emergency]);

  const sayOnce = useRef(false);
  useEffect(() => {
    const q = qs.get("say");
    if (q && !sayOnce.current) {
      sayOnce.current = true;
      setShowChatDrawer(true);
      window.setTimeout(() => void respondRef.current?.(q), 300);
    }
  }, [qs]);

  useEffect(() => {
    if (qs.get("sos") === "1") {
      setShowEmergency(true);
      if (!useSession.getState().emergency) {
        useSession.getState().set({ emergency: { reasons: ["emergency distress call requested"] } });
      }
    }
  }, [qs]);

  const say = useCallback(
    async (msg: string, lang: string) => {
      useSession.getState().add({ role: "assistant", text: msg, lang });
      useSession.getState().setPhase("speaking");
      await voice.speak(msg, lang, orbRef.current);
      useSession.getState().setPhase("idle");
    },
    [voice]
  );

  const getLocation = useCallback((): Promise<{ lat: number; lng: number; area_name?: string }> => {
    return new Promise((res) => {
      let resolved = false;
      const finish = (loc: { lat: number; lng: number; area_name?: string }) => {
        if (!resolved) {
          resolved = true;
          res(loc);
        }
      };

      // Failsafe timer: if browser permission prompt hangs or device has no GPS lock, resolve in 2.5s
      const timer = window.setTimeout(() => {
        finish(DEFAULT_LOC);
      }, 2500);

      if (!navigator.geolocation) {
        clearTimeout(timer);
        return finish(DEFAULT_LOC);
      }

      navigator.geolocation.getCurrentPosition(
        async (p) => {
          clearTimeout(timer);
          const coords = { lat: p.coords.latitude, lng: p.coords.longitude };
          // Attempt quick reverse-geocode for locality name if possible
          try {
            const r = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&zoom=14`,
              { headers: { "Accept-Language": "en" } }
            );
            if (r.ok) {
              const data = await r.json();
              const addr = data.address || {};
              const area = addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.village;
              finish({ ...coords, area_name: area });
              return;
            }
          } catch {
            /* ignore reverse geocode timeout */
          }
          finish(coords);
        },
        () => {
          clearTimeout(timer);
          finish(DEFAULT_LOC);
        },
        { timeout: 2500, enableHighAccuracy: false, maximumAge: 120000 }
      );
    });
  }, []);

  const loadProviders = useCallback(
    async (mode: "home" | "clinic") => {
      const lang = useSession.getState().language;
      let loc = useSession.getState().location;
      if (!loc) {
        loc = await getLocation();
        useSession.getState().set({ location: loc });
      }
      useSession.getState().set({ careMode: mode, pendingLocation: null });
      setLoadingTavily(true);
      try {
        // Parallel fetch: local registered providers + Tavily AI 24/7 web search for nearby emergency hospitals
        const [searchRes, tavilyRes] = await Promise.allSettled([
          api.search(loc.lat, loc.lng, mode),
          api.searchHospitals(loc.lat, loc.lng, loc.area_name),
        ]);

        if (tavilyRes.status === "fulfilled" && tavilyRes.value.results) {
          setTavilyHospitals(tavilyRes.value.results);
        }

        if (searchRes.status === "fulfilled") {
          const { providers } = searchRes.value;
          useSession.getState().set({ providers });
          if (providers.length) {
            const p = providers[0];
            useSession.getState().set({ selected: p });
            const key = mode === "home" ? "providers_found_home" : "providers_found";
            await say(tr(key, lang, { n: providers.length, name: p.name }), lang);
          } else {
            await say(tr("no_providers", lang), lang);
          }
        }
      } catch (e: any) {
        setErr(e.message || "Failed to load providers");
      } finally {
        setLoadingTavily(false);
      }
    },
    [getLocation, say]
  );

  const doBooking = useCallback(
    async (c: { provider: Provider; mode: "home" | "clinic" }) => {
      const lang = useSession.getState().language;
      const loc = useSession.getState().location ?? DEFAULT_LOC;
      try {
        const res = await api.book({
          provider_id: c.provider.id,
          mode: c.mode,
          location_consent: true,
          patient_lat: loc.lat,
          patient_lng: loc.lng,
          patient_phone: "+91 98888 77777",
          symptoms_brief: JSON.stringify(useSession.getState().state.symptoms ?? []),
        });
        useSession.getState().set({ booking: { id: res.id, token: res.token } });

        const bookingData = {
          id: res.id,
          token: res.token,
          providerName: c.provider.name,
          specialty: c.provider.specialty,
          address: c.provider.address,
          mode: c.mode,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          status: "confirmed",
        };

        // Persist to localStorage for User Dashboard & Calendar sync
        try {
          localStorage.setItem(
            "arogya_booking",
            JSON.stringify({ ...c.provider, id: res.id, token: res.token, mode: c.mode })
          );
          const existing = JSON.parse(localStorage.getItem("arogya_all_bookings") || "[]");
          existing.unshift(bookingData);
          localStorage.setItem("arogya_all_bookings", JSON.stringify(existing.slice(0, 10)));
        } catch {
          /* ignore storage error */
        }

        // Add confirmed booking card directly to conversation messages
        useSession.getState().add({
          role: "assistant",
          text:
            c.mode === "home"
              ? `Appointment confirmed! Dr. ${c.provider.name} is dispatched for a Home Visit. Token: ${res.token}.`
              : `Appointment confirmed with Dr. ${c.provider.name} at the clinic. Token: ${res.token}.`,
          bookingInfo: bookingData,
        });

        if (c.mode === "home") {
          await say(tr("booking_confirmed_home", lang, { name: c.provider.name }), lang);
          nav(`/visit/${res.id}`);
        } else {
          await say(tr("booking_confirmed_clinic", lang, { name: c.provider.name }), lang);
        }
      } catch (e: any) {
        setErr(e.message || "Booking failed");
      }
    },
    [nav, say]
  );

  const navigateTo = useCallback(async (p: Provider) => {
    const loc = useSession.getState().location ?? DEFAULT_LOC;
    try {
      const r = await api.route([loc.lat, loc.lng], [p.lat, p.lng]);
      setRoute(r);
    } catch {
      setRoute(null);
    }
  }, []);

  const handlePhotoCaptured = async (base64Image: string) => {
    setShowCamera(false);
    setIsAnalysingVision(true);
    setConsultationPhotos((prev) => [...prev, base64Image]);
    useSession.getState().add({
      role: "user",
      text: "Shared photo of affected area for clinical inspection",
      image: base64Image,
    });
    const S_curr = useSession.getState();
    const lang = S_curr.language;

    try {
      const res = await api.analyzeVision(
        S_curr.sessionId,
        base64Image,
        S_curr.messages.map((m) => m.text).join(" "),
        lang
      );
      setVisionObservations(res.observations);
      setIsAnalysingVision(false);
      useSession.getState().add({
        role: "assistant",
        text: res.assistant_text,
        lang: res.language,
      });
      useSession.getState().setPhase("speaking");
      await voice.speak(res.assistant_text, res.language, orbRef.current);
      useSession.getState().setPhase("idle");
    } catch (e: any) {
      setIsAnalysingVision(false);
      setErr(e.message || "Vision analysis failed");
      await say("I couldn't process the image clearly. Please describe what you see.", lang);
    }
  };

  const respond = useCallback(
    async (userText: string, detectedLang?: string) => {
      if (!userText.trim()) return;
      setErr("");
      const S_curr = useSession.getState();
      const lang = S_curr.language;

      if (cameraOffer) {
        const cmd = parseCommand(userText);
        if (cmd?.kind === "yes") {
          setCameraOffer(false);
          setShowCamera(true);
          return;
        }
        if (cmd?.kind === "no") {
          setCameraOffer(false);
          await say("That's okay. You can continue describing your symptoms by voice.", lang);
          return;
        }
      }

      if (confirm) {
        const cmd = parseCommand(userText);
        if (cmd?.kind === "yes") {
          const c = confirm;
          setConfirm(null);
          await doBooking(c);
          return;
        }
        if (cmd?.kind === "no") {
          setConfirm(null);
          await say(tr("declined", lang), lang);
          return;
        }
      }

      if (S_curr.emergency && !consented) {
        const cmd = parseCommand(userText);
        if (cmd?.kind === "yes") {
          setConsented(true);
          setShowEmergency(true);
          await say(tr("emergency_connecting", lang), lang);
          return;
        }
        if (cmd?.kind === "no") {
          useSession.getState().set({ emergency: { ...S_curr.emergency, declined: true } });
          await say(tr("emergency_declined", lang), lang);
          return;
        }
      }

      if (S_curr.providers.length > 0) {
        const cmd = parseCommand(userText);
        if (cmd?.kind === "select" && S_curr.providers[cmd.index]) {
          const p = S_curr.providers[cmd.index];
          useSession.getState().set({ selected: p });
          await say(tr("doctor_picked", lang, { name: p.name }), lang);
          return;
        }
        if (cmd?.kind === "navigate" && S_curr.selected) {
          await navigateTo(S_curr.selected);
          await say(tr("navigation_started", lang, { name: S_curr.selected.name }), lang);
          return;
        }
        if (cmd?.kind === "book" && S_curr.selected) {
          setConfirm({ provider: S_curr.selected, mode: S_curr.careMode ?? "clinic" });
          await say(
            tr(S_curr.careMode === "home" ? "consent_home" : "consent_clinic", lang, {
              name: S_curr.selected.name,
            }),
            lang
          );
          return;
        }
      }

      let loc = S_curr.location;
      if (!loc) {
        loc = await getLocation();
        useSession.getState().set({ location: loc });
      }

      useSession.getState().add({ role: "user", text: userText, lang: detectedLang || lang });
      useSession.getState().setPhase("thinking");

      try {
        const turn = await api.turn(
          S_curr.sessionId,
          userText,
          langPref === "auto" ? detectedLang : langPref,
          loc?.lat,
          loc?.lng,
          loc?.area_name
        );

        const action = useSession.getState().applyTurn(turn);
        useSession.getState().setPhase("speaking");
        await voice.speak(turn.assistant_text, turn.language, orbRef.current, turn.audio_base64);
        useSession.getState().setPhase("idle");

        if (action.type === "camera_offer") {
          setCameraOffer(true);
        }
        if ((action.type === "request_location" || action.type === "offer_care_options") && !S_curr.providers.length) {
          void loadProviders((action.data?.then as "home" | "clinic") ?? "clinic");
        }
      } catch (e: any) {
        useSession.getState().setPhase("idle");
        setErr(e.message || "Something went wrong reaching the AI engine.");
      }
    },
    [cameraOffer, confirm, consented, doBooking, langPref, loadProviders, navigateTo, say, voice]
  );

  useEffect(() => {
    respondRef.current = respond;
  }, [respond]);

  const toggleMic = async () => {
    if (voice.listening) {
      orbRef.current?.stopListen();
      voice.stopListening();
      useSession.getState().setPhase("idle");
    } else {
      if (voice.speaking) {
        voice.interrupt();
      }
      try {
        await orbRef.current?.listen();
      } catch {
        /* ignore audio visualization error fallback */
      }
      voice.listen(
        langPref,
        (transcript, detectedLang) => {
          orbRef.current?.stopListen();
          if (transcript.trim()) {
            void respond(transcript, detectedLang);
          }
        },
        (err) => {
          orbRef.current?.stopListen();
          setErr(err);
        }
      );
    }
  };

  const stopConversation = () => {
    voice.interrupt();
    orbRef.current?.stopListen();
    voice.stopListening();
    if (orbRef.current) {
      orbRef.current.setState("done");
    }
    useSession.getState().setPhase("idle");
  };

  const lastAssistantMsg = [...S.messages].reverse().find((m) => m.role === "assistant");
  const lastUserMsg = [...S.messages].reverse().find((m) => m.role === "user");

  const markers = [
    ...(S.location ? [{ lat: S.location.lat, lng: S.location.lng, label: "You" }] : []),
    ...S.providers.map((p, i) => ({
      lat: p.lat,
      lng: p.lng,
      label: `#${i + 1} ${p.name}`,
      color: S.selected?.id === p.id ? "primary" : undefined,
    })),
  ];

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#eaf4fe] via-[#f0f7ff] to-[#e4f0fc] text-slate-800 flex flex-col justify-between overflow-hidden selection:bg-cyan-500/30">
      {/* Background ambient lighting glow */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 25%, rgba(56, 189, 248, 0.18) 0%, transparent 60%), radial-gradient(circle at 50% 85%, rgba(14, 165, 233, 0.12) 0%, transparent 65%)",
        }}
      />

      {/* Medical Cross Watermarks (Matching Brand Theme) */}
      <div className="absolute top-28 right-6 text-sky-200/60 font-black text-2xl pointer-events-none select-none z-0">
        +
      </div>
      <div className="absolute bottom-40 left-5 text-sky-200/50 font-black text-xl pointer-events-none select-none z-0">
        +
      </div>
      <div className="absolute top-64 left-6 text-sky-200/40 font-black text-lg pointer-events-none select-none z-0">
        +
      </div>

      {/* Floating Top Bar (Pixel-perfect match to Reference Image 2) */}
      <header className="relative z-20 px-3.5 pt-2 select-none">
        <div className="rounded-full bg-white shadow-[0_4px_20px_rgba(30,95,168,0.08)] border border-slate-100 px-3 py-2 flex items-center justify-between">
          {/* Left: Home Pill Button */}
          <Link
            to="/"
            aria-label="Home Dashboard"
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-[#0284c7] hover:bg-sky-50 active:scale-95 transition"
          >
            <HomeIcon size={17} className="text-[#0284c7]" />
            <span className="text-[13px] font-bold">Home</span>
          </Link>

          {/* Center: Official Logo + ArogyaAI Branding */}
          <div className="flex items-center gap-2">
            <Logo size={28} />
            <div className="leading-tight text-left">
              <h1 className="text-sm font-black text-slate-900 tracking-tight">
                Arogya<span className="text-[#0284c7]">AI</span>
              </h1>
              <p className="text-[9px] font-semibold text-slate-500">Voice & Vision AI</p>
            </div>
          </div>

          {/* Right: Camera Button + 3-Dot Options */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowCamera(true)}
              aria-label="Open Camera"
              className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 active:scale-95 transition border border-emerald-100/80 shadow-sm"
              title="Show visible symptom to ArogyaAI"
            >
              <Camera size={17} />
            </button>

            <div className="relative">
              <button
                onClick={() => setShowMenu((prev) => !prev)}
                aria-label="Options Menu"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-50 text-slate-700 hover:bg-slate-100 active:scale-95 transition border border-slate-100 shadow-sm"
              >
                <MoreVertical size={18} />
              </button>

            {/* Dropdown Menu */}
            {showMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white p-2 text-xs shadow-2xl border border-blue-100 z-50 text-slate-800 animate-fadeIn">
                <div className="p-2 border-b border-slate-100">
                  <p className="font-extrabold text-slate-500 text-[10px] uppercase tracking-wider mb-1">
                    Language Preference
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {(["auto", "kn-IN", "hi-IN", "en-IN"] as LangPref[]).map((l) => (
                      <button
                        key={l}
                        onClick={() => {
                          setLangPref(l);
                          setShowMenu(false);
                        }}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold capitalize transition ${
                          langPref === l ? "bg-[#0284c7] text-white" : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {l === "auto" ? "Auto Detect" : l === "kn-IN" ? "ಕನ್ನಡ" : l === "hi-IN" ? "हिंदी" : "English"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="py-1">
                  <Link
                    to="/"
                    onClick={() => setShowMenu(false)}
                    className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-700 hover:bg-blue-50 hover:text-[#0284c7]"
                  >
                    <HomeIcon size={14} className="text-[#0284c7]" />
                    <span>Home / Dashboard</span>
                  </Link>
                  <Link
                    to="/me"
                    onClick={() => setShowMenu(false)}
                    className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-700 hover:bg-blue-50 hover:text-[#0284c7]"
                  >
                    <Activity size={14} className="text-[#0284c7]" />
                    <span>My Profile & Settings</span>
                  </Link>
                  <button
                    onClick={() => {
                      setShowCamera(true);
                      setShowMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl p-2 font-bold text-emerald-700 hover:bg-emerald-50"
                  >
                    <Camera size={14} className="text-emerald-600" />
                    <span>Show Camera to Arogya Connect</span>
                  </button>
                  <Link
                    to="/doctor"
                    onClick={() => setShowMenu(false)}
                    className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Stethoscope size={14} className="text-emerald-600" />
                    <span>Doctor Dashboard</span>
                  </Link>
                  <Link
                    to="/admin"
                    onClick={() => setShowMenu(false)}
                    className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Activity size={14} className="text-indigo-600" />
                    <span>Admin & Analytics Portal</span>
                  </Link>
                  <Link
                    to="/brief"
                    onClick={() => setShowMenu(false)}
                    className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <FileText size={14} className="text-blue-600" />
                    <span>View Symptom Brief</span>
                  </Link>
                  <button
                    onClick={() => {
                      useSession.getState().resetAll();
                      voice.interrupt();
                      setConsultationPhotos([]);
                      setVisionObservations([]);
                      setShowMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl p-2 font-bold text-rose-600 hover:bg-rose-50"
                  >
                    <RotateCcw size={14} />
                    <span>Reset Conversation</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>

      {/* Main Center Stage: 12,000 Particle Speaking Orb + Live Captions + Real-time Status Badge */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-2 text-center my-auto w-full max-w-2xl mx-auto">
        {/* Speaking Orb with live word particle flight and captions */}
        <div className="relative w-full max-w-[440px] mx-auto py-1">
          {/* Subtle light ambient glow */}
          <div className="absolute inset-0 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none scale-90" />
          <SpeakingOrbComponent
            ref={orbRef}
            state={visualOrbState}
            rest="listening"
            level={voice.listening ? 0.75 : 0.3}
            onClick={toggleMic}
            onEnd={() => {
              useSession.getState().setPhase("idle");
            }}
          />
        </div>

        {/* Dynamic Status Message: Listening, Thinking, Speaking, Analysing */}
        <div className="mt-3 flex flex-col items-center gap-2 max-w-sm w-full">
          <div
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-black tracking-wide border shadow-md backdrop-blur-md transition-all ${
              orbPhase === "analysing"
                ? "bg-purple-100 text-purple-900 border-purple-300 shadow-purple-500/10 animate-pulse"
                : orbPhase === "camera"
                ? "bg-emerald-100 text-emerald-900 border-emerald-300 shadow-emerald-500/10"
                : orbPhase === "emergency"
                ? "bg-red-100 text-red-900 border-red-400 shadow-red-500/20 animate-pulse"
                : orbPhase === "listening"
                ? "bg-sky-100 text-[#0369a1] border-sky-300 shadow-sky-500/15 animate-pulse"
                : orbPhase === "thinking"
                ? "bg-amber-100 text-amber-900 border-amber-300 shadow-amber-500/15"
                : orbPhase === "speaking"
                ? "bg-emerald-100 text-emerald-900 border-emerald-300 shadow-emerald-500/15"
                : "bg-white/90 text-slate-700 border-slate-200 shadow-sm"
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                orbPhase === "analysing"
                  ? "bg-purple-600 animate-spin"
                  : orbPhase === "camera"
                  ? "bg-emerald-600 animate-ping"
                  : orbPhase === "emergency"
                  ? "bg-red-600 animate-ping"
                  : orbPhase === "listening"
                  ? "bg-[#0284c7] animate-ping"
                  : orbPhase === "thinking"
                  ? "bg-amber-600 animate-spin"
                  : orbPhase === "speaking"
                  ? "bg-emerald-600 animate-bounce"
                  : "bg-slate-400"
              }`}
            />
            <span>
              {orbPhase === "analysing"
                ? "Analysing what you showed me..."
                : orbPhase === "camera"
                ? "Camera Active"
                : orbPhase === "emergency"
                ? "Emergency Attention Required"
                : orbPhase === "listening"
                ? "Listening..."
                : orbPhase === "thinking"
                ? "Thinking..."
                : orbPhase === "speaking"
                ? "Speaking..."
                : "Tap Mic to Speak"}
            </span>
          </div>

          {/* Transcript / Spoken Message Preview */}
          <div className="min-h-[50px] flex items-center justify-center px-2">
            {isAnalysingVision ? (
              <div className="py-2">
                <ArogyaLoader
                  size={48}
                  label="Analyzing symptom photo with Arogya Vision AI..."
                  sublabel="Correlating visual patterns with clinical knowledge"
                />
              </div>
            ) : orbPhase === "speaking" && lastAssistantMsg ? (
              <p className="text-xs text-slate-800 line-clamp-3 font-semibold bg-white/90 p-3 rounded-2xl border border-blue-100 shadow-sm backdrop-blur-md">
                "{lastAssistantMsg.text}"
              </p>
            ) : orbPhase === "listening" ? (
              <p className="text-xs text-[#0369a1] font-bold italic animate-pulse">
                {voice.interim ? `"${voice.interim}..."` : `"Listening in ${langPref === "auto" ? "any language" : langPref}..."`}
              </p>
            ) : lastUserMsg ? (
              <div className="space-y-0.5">
                <p className="text-xs text-slate-600 line-clamp-2 font-medium">
                  You: "{lastUserMsg.text}"
                </p>
                {lastUserMsg.translation && (
                  <p className="text-[11px] text-[#0369a1] italic font-normal">
                    "{lastUserMsg.translation}"
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 font-medium">
                Speak symptoms or tap camera to show visible conditions
              </p>
            )}
          </div>

          {/* Camera Offer Interactive Banner */}
          {cameraOffer && (
            <div className="w-full mt-2 rounded-2xl bg-white/95 p-3.5 border border-emerald-300 text-center animate-fadeIn shadow-lg">
              <p className="text-xs font-bold text-emerald-900">
                Arogya Connect noticed a visible symptom.
              </p>
              <div className="mt-2 flex items-center justify-center gap-2">
                <button
                  onClick={() => {
                    setCameraOffer(false);
                    setShowCamera(true);
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-md active:scale-95 transition"
                >
                  <Camera size={14} />
                  <span>Open camera</span>
                </button>
                <button
                  onClick={() => setCameraOffer(false)}
                  className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Describe by voice
                </button>
              </div>
            </div>
          )}

          {/* Care Options Interactive Banner */}
          {lastAssistantMsg?.action?.type === "offer_care_options" && !S.providers.length && (
            <div className="w-full mt-2 rounded-2xl bg-white/95 p-3.5 border border-blue-200 text-center animate-fadeIn shadow-lg">
              <p className="text-xs font-bold text-slate-900 mb-2">
                Would you like to connect with a healthcare professional?
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => void loadProviders("clinic")}
                  className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-slate-700 active:scale-95 transition"
                >
                  <Navigation size={13} className="text-cyan-400" />
                  <span>Find Nearby Clinic</span>
                </button>
                <button
                  onClick={() => void loadProviders("home")}
                  className="flex items-center gap-1.5 rounded-xl bg-[#0284c7] px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#0369a1] active:scale-95 transition"
                >
                  <HomeIcon size={13} />
                  <span>Home Doctor Visit</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Error notification if any */}
        {err && (
          <div className="mt-2 rounded-xl bg-red-100 border border-red-300 px-3 py-1.5 text-xs font-bold text-red-800">
            {err}
          </div>
        )}
      </main>

      {/* Bottom Controls Bar: 3 Core Buttons Matching Reference Image 1 exactly
          [ Chat (left) ]  [ Concentric Glowing Mic: Tap to Speak (middle) ]  [ Stop (right) ] */}
      <footer className="relative z-20 pb-8 pt-3 px-6">
        <div className="flex items-end justify-center gap-7 max-w-xs mx-auto">
          {/* 1. Left: Chat Button */}
          <button
            onClick={() => setShowChatDrawer(true)}
            aria-label="Open Chat Drawer"
            className="group flex flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer"
          >
            <div className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-[0_4px_16px_rgba(30,95,168,0.08)] border border-slate-100 text-slate-700 group-hover:bg-slate-50 transition ring-4 ring-white/80">
              <MessageSquare size={22} className="text-slate-700" />
            </div>
            <span className="text-xs font-bold text-slate-700">Chat</span>
          </button>

          {/* 2. Middle: Concentric Glowing Mic - Tap to Speak */}
          <button
            onClick={toggleMic}
            aria-label={voice.listening ? "Turn off Mic" : "Tap to Speak"}
            className="group relative flex flex-col items-center gap-2 active:scale-95 transition cursor-pointer"
          >
            {/* Concentric Glowing Orbital Rings */}
            <div className="relative grid place-items-center">
              {/* Outer soft glowing ring */}
              <span
                className={`absolute h-24 w-24 rounded-full bg-sky-200/50 transition-all duration-500 ${
                  voice.listening ? "scale-110 animate-ping opacity-80" : "animate-pulse opacity-60"
                }`}
              />
              {/* Middle glowing ring */}
              <span
                className={`absolute h-20 w-20 rounded-full bg-sky-300/40 transition-all duration-300 ${
                  voice.listening ? "scale-105" : ""
                }`}
              />

              {/* Elevated circular Mic button with crisp white ring */}
              <div
                className={`relative grid h-16 w-16 place-items-center rounded-full ring-4 ring-white shadow-[0_6px_24px_rgba(2,132,199,0.45)] transition-all duration-300 ${
                  voice.listening
                    ? "bg-gradient-to-tr from-[#0284c7] to-cyan-400 text-white scale-105"
                    : "bg-[#0284c7] hover:bg-[#0369a1] text-white"
                }`}
              >
                <Mic size={28} className={voice.listening ? "animate-pulse" : ""} />
              </div>
            </div>
            <span className="text-xs font-extrabold text-[#0284c7]">
              {voice.listening ? "Listening..." : "Tap to Speak"}
            </span>
          </button>

          {/* 3. Right: Stop Button */}
          <button
            onClick={stopConversation}
            aria-label="Stop Conversation"
            className="group flex flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer"
          >
            <div className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-[0_4px_16px_rgba(30,95,168,0.08)] border border-rose-100 ring-4 ring-rose-50 text-red-600 group-hover:bg-rose-50 transition">
              <Square size={18} fill="#dc2626" className="text-red-600 rounded-sm" />
            </div>
            <span className="text-xs font-bold text-slate-700">Stop</span>
          </button>
        </div>
      </footer>

      {/* Slide-Up Chat & Care Drawer (contained within the mobile phone viewport) */}
      {showChatDrawer && (
        <div className="absolute inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-end animate-fadeIn">
          <div className="relative bg-white border-t border-blue-100 rounded-t-3xl max-h-[85%] flex flex-col text-slate-800 shadow-2xl overflow-hidden">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/80">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-xl bg-blue-100 text-[#0284c7]">
                  <MessageSquare size={16} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 leading-none">Consultation & Care</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">Real-time symptom chat & triage</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setShowChatDrawer(false);
                    setShowCamera(true);
                  }}
                  className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 active:scale-95 transition"
                >
                  <Camera size={13} />
                  <span>Camera</span>
                </button>
                <button
                  onClick={() => setShowChatDrawer(false)}
                  className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 active:scale-95 transition"
                  aria-label="Close Chat Drawer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Message Feed, Images & Care Cards */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f8fafc]">
              {/* Consultation Photos Thumbnail Strip */}
              {consultationPhotos.length > 0 && (
                <div className="rounded-2xl bg-white p-3 border border-slate-200 shadow-sm space-y-2">
                  <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                    <Camera size={12} className="text-emerald-600" />
                    <span>Visual Evidence ({consultationPhotos.length} photo)</span>
                  </p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {consultationPhotos.map((img, idx) => (
                      <div key={idx} className="relative group shrink-0 rounded-xl overflow-hidden border border-slate-200 w-24 h-24 bg-slate-100">
                        <img src={img} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition">
                          <button
                            onClick={() => setConsultationPhotos((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 rounded-md bg-red-600 text-white"
                            title="Delete Photo"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                    <span className="text-emerald-700 font-semibold">Attached to this consultation</span>
                    <span className="text-slate-400">Temporary processing only</span>
                  </div>
                </div>
              )}

              {/* Vision Structured Observations */}
              {visionObservations.length > 0 && (
                <div className="rounded-2xl bg-purple-50 p-3 text-xs border border-purple-200 text-purple-900 shadow-sm">
                  <p className="font-bold flex items-center gap-1.5 text-purple-800">
                    <Sparkles size={14} /> AI Vision Observations
                  </p>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-purple-900/90">
                    {visionObservations.map((obs, idx) => (
                      <li key={idx}>{obs}</li>
                    ))}
                  </ul>
                  <p className="text-[10px] text-purple-600 mt-1.5 italic">
                    Note: Observations are supportive screening indicators, not a definitive medical diagnosis.
                  </p>
                </div>
              )}

              {/* Message Feed */}
              {S.messages.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <div className="inline-grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[#0284c7] mb-2 border border-blue-100">
                    <MessageSquare size={20} />
                  </div>
                  <p className="text-xs font-bold text-slate-700">No messages yet</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Speak via microphone or type your symptoms below.</p>
                </div>
              ) : (
                S.messages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <span className="text-[10px] font-bold text-slate-400 mb-1 px-1">
                      {m.role === "user"
                        ? `User — speaking in ${
                            m.lang?.includes("kn")
                              ? "Kannada-English"
                              : m.lang?.includes("hi")
                              ? "Hindi-English"
                              : "Voice"
                          }`
                        : "ArogyaAI"}
                    </span>
                    <div
                      className={`max-w-[88%] rounded-2xl p-3.5 text-xs ${
                        m.role === "user"
                          ? "bg-[#0284c7] text-white rounded-br-none shadow-sm"
                          : "bg-slate-50 text-slate-800 rounded-bl-none border border-slate-200 shadow-sm"
                      }`}
                    >
                      <p className="leading-relaxed font-medium">"{m.text}"</p>
                      {m.translation && (
                        <p className="mt-1.5 pt-1.5 border-t border-white/20 text-[11px] text-sky-100 italic font-normal">
                          {m.translation}
                        </p>
                      )}
                      {m.image && (
                        <div className="mt-2 rounded-xl overflow-hidden border border-slate-700 bg-black">
                          <img src={m.image} alt="Symptom evidence" className="w-full max-h-56 object-cover" />
                          <p className="p-1.5 text-[10px] text-slate-400 text-center bg-slate-900/90 font-medium">
                            Illustrative camera preview — user can capture, retake or cancel.
                          </p>
                        </div>
                      )}
                      {m.role === "assistant" && (m.action?.type === "camera_offer" || (cameraOffer && i === S.messages.length - 1)) && (
                        <button
                          onClick={() => {
                            setShowChatDrawer(false);
                            setShowCamera(true);
                          }}
                          className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-emerald-500 active:scale-95 transition"
                        >
                          <Camera size={14} />
                          <span>Open camera</span>
                        </button>
                      )}
                      {m.role === "assistant" && m.action?.type === "offer_care_options" && !S.providers.length && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            onClick={() => void loadProviders("clinic")}
                            className="flex items-center gap-1.5 rounded-xl bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-600 active:scale-95 transition"
                          >
                            <Navigation size={13} className="text-cyan-400" />
                            <span>Find Nearby Clinic</span>
                          </button>
                          <button
                            onClick={() => void loadProviders("home")}
                            className="flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-500 active:scale-95 transition"
                          >
                            <HomeIcon size={13} />
                            <span>Home Doctor Visit</span>
                          </button>
                        </div>
                      )}

                      {/* Automated AI Booking Card with 1-Click Calendar Add & .ics download */}
                      {m.bookingInfo && (
                        <div className="mt-3 rounded-2xl bg-white p-3.5 border border-emerald-200 shadow-md text-slate-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                              <CheckCircle2 size={12} className="text-emerald-600" />
                              CONFIRMED
                            </span>
                            <span className="text-[10px] font-bold text-slate-500">
                              Token #{m.bookingInfo.token}
                            </span>
                          </div>
                          <div>
                            <h4 className="font-extrabold text-sm text-slate-900">{m.bookingInfo.providerName}</h4>
                            <p className="text-[11px] text-[#0284c7] font-semibold">{m.bookingInfo.specialty}</p>
                            <p className="text-[10px] text-slate-500 truncate">{m.bookingInfo.address}</p>
                            <p className="text-[10px] font-medium text-slate-600 mt-1">
                              Mode: <span className="font-bold text-slate-800">{m.bookingInfo.mode === "home" ? "Home Doctor Visit" : "Clinic Appointment"}</span>
                            </p>
                          </div>
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                            <a
                              href={getGoogleCalendarUrl({
                                title: `Arogya Medical Visit: ${m.bookingInfo.providerName}`,
                                description: `Doctor Consultation (${m.bookingInfo.mode === "home" ? "Home Visit" : "Clinic Appointment"}). Token: ${m.bookingInfo.token}. Address: ${m.bookingInfo.address}`,
                                location: m.bookingInfo.address,
                              })}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-blue-50 border border-blue-200 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100 active:scale-95 transition"
                            >
                              <CalendarIcon size={12} className="text-blue-600" />
                              <span>Add to Google Calendar</span>
                            </a>
                            <button
                              onClick={() => {
                                downloadICSFile({
                                  title: `Arogya Medical Visit: ${m.bookingInfo!.providerName}`,
                                  description: `Doctor Consultation (${m.bookingInfo!.mode === "home" ? "Home Visit" : "Clinic Appointment"}). Token: ${m.bookingInfo!.token}. Address: ${m.bookingInfo!.address}`,
                                  location: m.bookingInfo!.address,
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 active:scale-95 transition"
                            >
                              <CalendarIcon size={12} className="text-slate-600" />
                              <span>Download .ics</span>
                            </button>
                            {m.bookingInfo.mode === "home" && (
                              <Link
                                to={`/visit/${m.bookingInfo.id}`}
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-500 active:scale-95 transition"
                              >
                                <Navigation size={12} />
                                <span>Track Route</span>
                              </Link>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}

              {/* Safe Supportive Guidance */}
              {S.guidance?.length > 0 && (
                <div className="rounded-2xl bg-amber-50 p-3.5 text-xs border border-amber-200 text-amber-900 shadow-sm">
                  <p className="font-bold flex items-center gap-1.5 text-amber-800">
                    <Sparkles size={14} /> Supportive Home Tips: {S.guidance[0].title}
                  </p>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-amber-900/90">
                    {S.guidance[0].steps.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Care Navigation: Nearest Clinic / Home Doctor */}
              {!S.providers.length && (S.pendingLocation || (S.state.symptoms?.length ?? 0) > 0) && (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={() => void loadProviders("clinic")}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-white p-2.5 text-xs font-bold text-slate-800 border border-slate-200 shadow-sm hover:bg-slate-50"
                  >
                    <Navigation size={14} className="text-[#0284c7]" /> Nearest Clinic
                  </button>
                  <button
                    onClick={() => void loadProviders("home")}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0284c7] p-2.5 text-xs font-bold text-white shadow-md hover:bg-blue-600"
                  >
                    <HomeIcon size={14} /> Home Doctor Visit
                  </button>
                </div>
              )}

              {/* Provider List & Map */}
              {S.providers.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                    <MapView
                      markers={markers}
                      route={route?.geometry}
                      onSelect={(id) => S.set({ selected: S.providers.find((p) => p.id === id) ?? null })}
                    />
                  </div>
                  {S.providers.map((p, i) => (
                    <ProviderCard
                      key={p.id}
                      p={p}
                      index={i}
                      selected={S.selected?.id === p.id}
                      onPick={() => S.set({ selected: p })}
                    />
                  ))}
                  <button
                    disabled={!S.selected}
                    onClick={() => {
                      if (S.selected) {
                        setConfirm({ provider: S.selected, mode: S.careMode ?? "clinic" });
                      }
                    }}
                    className="w-full rounded-xl bg-primary py-2.5 text-xs font-bold text-white shadow-md disabled:opacity-40"
                  >
                    Confirm {S.careMode === "home" ? "Home Consultation" : "Clinic Appointment"}
                  </button>
                </div>
              )}

              {/* Real-time Tavily AI Web Search: Nearby 24/7 Hospitals */}
              {loadingTavily && (
                <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3 text-center my-2">
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-sky-800">
                    <Globe size={14} className="animate-spin text-[#0284c7]" />
                    <span>Searching verified 24/7 emergency hospitals via Tavily AI...</span>
                  </div>
                </div>
              )}

              {tavilyHospitals.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <Globe size={14} className="text-[#0284c7]" />
                      <span>Live 24/7 Emergency Hospitals (Tavily AI)</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Web Verified
                    </span>
                  </div>

                  <div className="space-y-2">
                    {tavilyHospitals.map((hosp, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-white p-3 border border-slate-200 shadow-sm hover:shadow-md transition text-xs space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-extrabold text-slate-900 leading-snug">{hosp.title}</h4>
                          {hosp.url && (
                            <a
                              href={hosp.url}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 p-1 rounded-lg bg-sky-50 text-[#0284c7] hover:bg-sky-100 transition"
                              title="Open Website / Directions"
                            >
                              <ExternalLink size={13} />
                            </a>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                          {hosp.content}
                        </p>
                        {hosp.url && (
                          <div className="pt-1 flex items-center gap-2">
                            <a
                              href={hosp.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-bold text-[#0284c7] hover:underline flex items-center gap-1"
                            >
                              <span>View details & emergency contacts</span>
                              <ExternalLink size={10} />
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Input Bar inside Drawer */}
            <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type symptoms or questions..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && text.trim()) {
                    const t = text;
                    setText("");
                    void respond(t);
                  }
                }}
                className="flex-1 bg-slate-50 text-slate-800 placeholder-slate-400 text-xs rounded-xl px-3 py-2.5 outline-none border border-slate-200 focus:border-[#0284c7] focus:bg-white transition"
              />
              <button
                onClick={() => {
                  if (text.trim()) {
                    const t = text;
                    setText("");
                    void respond(t);
                  }
                }}
                className="grid h-9 w-9 place-items-center rounded-xl bg-[#0284c7] text-white font-bold hover:bg-blue-600 active:scale-95 transition shadow-sm"
              >
                <Send size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Capture Modal Screen */}
      {showCamera && (
        <CameraCaptureModal
          onCapture={handlePhotoCaptured}
          onClose={() => setShowCamera(false)}
        />
      )}

      {/* Emergency SOS Modal */}
      {S.emergency && (
        <EmergencyModal
          reasons={S.emergency.reasons}
          consented={consented}
          declined={S.emergency.declined}
          onYes={() => {
            setConsented(true);
            void say(tr("emergency_connecting", S.language), S.language);
          }}
          onNo={() => {
            useSession.getState().set({ emergency: { ...S.emergency!, declined: true } });
            void say(tr("emergency_declined", S.language), S.language);
          }}
          onClose={() => {
            setShowEmergency(false);
            useSession.getState().set({ emergency: null });
          }}
        />
      )}
    </div>
  );
}
