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
} from "lucide-react";
import ParticleVoiceOrb from "../components/ParticleVoiceOrb";
import MapView from "../components/MapView";
import ProviderCard from "../components/ProviderCard";
import EmergencyModal from "../components/EmergencyModal";
import { useVoice, type LangPref } from "../hooks/useVoice";
import { api, type Provider, type RouteInfo } from "../services/api";
import { useSession, type Phase } from "../stores/session";
import { parseCommand } from "../services/commands";
import { tr } from "../services/i18n";

const DEMO_LOC = { lat: 12.9716, lng: 77.5946, demo: true };
type Confirm = { provider: Provider; mode: "home" | "clinic" } | null;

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
  const [demoSafe, setDemoSafe] = useState(true);
  const [showEmergency, setShowEmergency] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const respondRef = useRef<((t: string) => Promise<void>) | null>(null);

  const phase: Phase = voice.listening ? "listening" : voice.speaking ? "speaking" : S.phase;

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
      await voice.speak(msg, lang);
    },
    [voice]
  );

  const getLocation = useCallback((): Promise<{ lat: number; lng: number; demo?: boolean }> => {
    return new Promise((res) => {
      if (!navigator.geolocation) return res(DEMO_LOC);
      navigator.geolocation.getCurrentPosition(
        (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => res(DEMO_LOC),
        { timeout: 8000 }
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
      try {
        const { providers } = await api.search(loc.lat, loc.lng, mode);
        useSession.getState().set({ providers });
        if (providers.length) {
          const p = providers[0];
          useSession.getState().set({ selected: p });
          const key = mode === "home" ? "providers_found_home" : "providers_found";
          await say(tr(key, lang, { n: providers.length, name: p.name }), lang);
        } else {
          await say(tr("no_providers", lang), lang);
        }
      } catch (e: any) {
        setErr(e.message || "Failed to load providers");
      }
    },
    [getLocation, say]
  );

  const doBooking = useCallback(
    async (c: { provider: Provider; mode: "home" | "clinic" }) => {
      const lang = useSession.getState().language;
      const loc = useSession.getState().location ?? DEMO_LOC;
      try {
        const res = await api.book({
          provider_id: c.provider.id,
          mode: c.mode,
          patient_lat: loc.lat,
          patient_lng: loc.lng,
          patient_phone: "+91 98888 77777",
          symptoms_brief: JSON.stringify(useSession.getState().state.symptoms ?? []),
        });
        useSession.getState().set({ booking: { id: res.id, token: res.token } });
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
    const loc = useSession.getState().location ?? DEMO_LOC;
    try {
      const r = await api.route([loc.lat, loc.lng], [p.lat, p.lng]);
      setRoute(r);
    } catch {
      setRoute(null);
    }
  }, []);

  const respond = useCallback(
    async (userText: string) => {
      if (!userText.trim()) return;
      setErr("");
      const S_curr = useSession.getState();
      const lang = S_curr.language;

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

      useSession.getState().add({ role: "user", text: userText });
      useSession.getState().setPhase("thinking");

      try {
        const turn = await api.turn(
          S_curr.sessionId,
          userText,
          langPref === "auto" ? undefined : langPref
        );

        const action = useSession.getState().applyTurn(turn);
        useSession.getState().setPhase("speaking");

        await voice.speak(turn.assistant_text, turn.language);
        useSession.getState().setPhase("idle");

        if (action.type === "request_location" && !S_curr.providers.length) {
          await loadProviders((action.data.then as "home" | "clinic") ?? "clinic");
        }
      } catch (e: any) {
        useSession.getState().setPhase("idle");
        setErr(e.message || "Something went wrong reaching the AI engine.");
      }
    },
    [confirm, consented, doBooking, langPref, loadProviders, navigateTo, say, voice]
  );

  useEffect(() => {
    respondRef.current = respond;
  }, [respond]);

  const toggleMic = () => {
    if (voice.listening) {
      voice.stopListening();
      useSession.getState().setPhase("idle");
    } else {
      if (voice.speaking) {
        voice.interrupt();
      }
      voice.listen(
        langPref === "auto" ? "en-IN" : langPref,
        (transcript) => {
          if (transcript.trim()) {
            void respond(transcript);
          }
        },
        (err) => setErr(err)
      );
    }
  };

  const stopConversation = () => {
    voice.interrupt();
    voice.stopListening();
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
    <div className="relative min-h-screen bg-[#070e1e] text-white flex flex-col justify-between overflow-x-hidden selection:bg-cyan-500/30">
      {/* Background ambient lighting glow */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 30%, rgba(14, 165, 233, 0.16) 0%, transparent 60%), radial-gradient(circle at 50% 85%, rgba(99, 102, 241, 0.15) 0%, transparent 65%)",
        }}
      />

      {/* Top Bar: Dashboard Link (Top Left) + Title (Center) + 3-Dot Button (Top Right) */}
      <header className="relative z-20 flex items-center justify-between px-4 py-3.5 bg-slate-900/60 backdrop-blur-xl border-b border-white/10">
        <Link
          to="/"
          aria-label="Patient Dashboard"
          className="flex items-center gap-1.5 rounded-2xl bg-cyan-500/20 px-3.5 py-1.5 text-xs font-black text-cyan-200 hover:bg-cyan-500/30 active:scale-95 transition border border-cyan-400/40 shadow-sm"
        >
          <HomeIcon size={16} className="text-cyan-400" />
          <span>Dashboard</span>
        </Link>

        <div className="flex items-center gap-2">
          <Logo size={24} />
          <div className="text-center">
            <h1 className="text-sm font-black tracking-tight text-white leading-none">ArogyaAI</h1>
            <span className="text-[10px] font-bold text-cyan-300">Voice Consultation</span>
          </div>
        </div>

        {/* 3-Dotted Menu Button in Top Right Corner */}
        <div className="relative">
          <button
            onClick={() => setShowMenu((prev) => !prev)}
            aria-label="Options Menu"
            className="grid h-9 w-9 place-items-center rounded-2xl bg-white/10 text-white hover:bg-white/20 active:scale-95 transition border border-white/10"
          >
            <MoreVertical size={18} />
          </button>

          {/* Dropdown Menu */}
          {showMenu && (
            <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-[#0f172a] p-2 text-xs shadow-2xl border border-slate-700/80 z-50 animate-fadeIn">
              <div className="p-2 border-b border-slate-800">
                <p className="font-extrabold text-slate-300 text-[10px] uppercase tracking-wider mb-1">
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
                        langPref === l ? "bg-cyan-500 text-white" : "text-slate-400 hover:bg-slate-800"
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
                  className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-200 hover:bg-slate-800"
                >
                  <HomeIcon size={14} className="text-cyan-400" />
                  <span>Main Healthcare Dashboard</span>
                </Link>
                <Link
                  to="/doctor"
                  onClick={() => setShowMenu(false)}
                  className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-300 hover:bg-slate-800"
                >
                  <Stethoscope size={14} className="text-emerald-400" />
                  <span>Doctor Dashboard</span>
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setShowMenu(false)}
                  className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-300 hover:bg-slate-800"
                >
                  <Activity size={14} className="text-indigo-400" />
                  <span>Admin & Analytics Portal</span>
                </Link>
                <Link
                  to="/brief"
                  onClick={() => setShowMenu(false)}
                  className="flex items-center gap-2 rounded-xl p-2 font-bold text-slate-300 hover:bg-slate-800"
                >
                  <FileText size={14} className="text-blue-400" />
                  <span>View Symptom Brief</span>
                </Link>
                <button
                  onClick={() => {
                    useSession.getState().resetAll();
                    voice.interrupt();
                    setShowMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl p-2 font-bold text-rose-400 hover:bg-rose-500/10"
                >
                  <RotateCcw size={14} />
                  <span>Reset Conversation</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Center Stage: 3D Particle Voice Orb + Real-time Status Badge */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-2 text-center my-auto">
        {/* Middle Voice AI Particle Design */}
        <div className="relative py-2">
          <ParticleVoiceOrb phase={phase} onClick={toggleMic} />
        </div>

        {/* Small Message Displaying: Listening..., Thinking..., Speaking... */}
        <div className="mt-3 flex flex-col items-center gap-2 max-w-sm w-full">
          <div
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-black tracking-wide border shadow-lg backdrop-blur-md transition-all ${
              phase === "listening"
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/40 shadow-cyan-500/20 animate-pulse"
                : phase === "thinking"
                ? "bg-amber-500/20 text-amber-300 border-amber-400/40 shadow-amber-500/20"
                : phase === "speaking"
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40 shadow-emerald-500/20"
                : "bg-white/10 text-slate-300 border-white/15"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                phase === "listening"
                  ? "bg-cyan-400 animate-ping"
                  : phase === "thinking"
                  ? "bg-amber-400 animate-spin"
                  : phase === "speaking"
                  ? "bg-emerald-400 animate-bounce"
                  : "bg-slate-400"
              }`}
            />
            <span>
              {phase === "listening"
                ? "Listening..."
                : phase === "thinking"
                ? "Thinking..."
                : phase === "speaking"
                ? "Speaking..."
                : "Tap Mic to Speak"}
            </span>
          </div>

          {/* Transcript / Spoken Message Preview */}
          <div className="min-h-[50px] flex items-center justify-center px-2">
            {phase === "speaking" && lastAssistantMsg ? (
              <p className="text-xs text-slate-200 line-clamp-3 font-medium bg-slate-900/60 p-2.5 rounded-2xl border border-white/10 backdrop-blur-md">
                "{lastAssistantMsg.text}"
              </p>
            ) : phase === "listening" ? (
              <p className="text-xs text-cyan-200 italic animate-pulse">
                "Listening in {langPref === "auto" ? "any language" : langPref}..."
              </p>
            ) : lastUserMsg ? (
              <p className="text-xs text-slate-400 line-clamp-2">
                You: "{lastUserMsg.text}"
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Speak symptoms in Kannada, Hindi, or English
              </p>
            )}
          </div>
        </div>

        {/* Error notification if any */}
        {err && (
          <div className="mt-2 rounded-xl bg-red-500/20 border border-red-500/40 px-3 py-1.5 text-xs text-red-200">
            {err}
          </div>
        )}
      </main>

      {/* Below that: Three Buttons
          [ Chat in Left ]  [ Mic On/Off in Middle ]  [ Stop Conversation in Right ] */}
      <footer className="relative z-20 pb-8 pt-4 px-6 bg-gradient-to-t from-[#070e1e] via-[#070e1e]/90 to-transparent">
        <div className="flex items-center justify-center gap-7 max-w-xs mx-auto">
          {/* 1. Left: Chat Button */}
          <button
            onClick={() => setShowChatDrawer(true)}
            aria-label="Open Chat Drawer"
            className="group flex flex-col items-center gap-1 active:scale-95 transition"
          >
            <div className="grid h-12 w-12 place-items-center rounded-full bg-slate-800/90 border border-slate-700 text-slate-200 shadow-md group-hover:bg-slate-700 group-hover:text-cyan-300 transition">
              <MessageSquare size={20} />
            </div>
            <span className="text-[10px] font-bold text-slate-400 group-hover:text-cyan-300">Chat</span>
          </button>

          {/* 2. Middle: Mic On/Off Button */}
          <button
            onClick={toggleMic}
            aria-label={voice.listening ? "Turn off Mic" : "Turn on Mic"}
            className="group relative flex flex-col items-center gap-1 active:scale-90 transition"
          >
            {voice.listening && (
              <span className="absolute -inset-1 rounded-full bg-cyan-400/40 blur-md animate-ping" />
            )}
            <div
              className={`relative grid h-16 w-16 place-items-center rounded-full shadow-2xl transition-all duration-300 ${
                voice.listening
                  ? "bg-gradient-to-tr from-cyan-500 to-blue-500 text-white shadow-cyan-500/50 scale-105"
                  : "bg-gradient-to-tr from-primary to-blue-600 text-white shadow-blue-500/40 hover:brightness-110"
              }`}
            >
              <Mic size={28} className={voice.listening ? "animate-pulse" : ""} />
            </div>
            <span className="text-[11px] font-extrabold text-cyan-300">
              {voice.listening ? "Mic ON" : "Mic OFF"}
            </span>
          </button>

          {/* 3. Right: Stop Conversation Button */}
          <button
            onClick={stopConversation}
            aria-label="Stop Conversation"
            className="group flex flex-col items-center gap-1 active:scale-95 transition"
          >
            <div className="grid h-12 w-12 place-items-center rounded-full bg-red-950/80 border border-red-500/50 text-red-400 shadow-md group-hover:bg-red-900 group-hover:text-red-200 transition">
              <Square size={18} fill="currentColor" />
            </div>
            <span className="text-[10px] font-bold text-red-400 group-hover:text-red-300">Stop</span>
          </button>
        </div>
      </footer>

      {/* Slide-Up Chat & Care Drawer (revealed when Chat button is clicked) */}
      {showChatDrawer && (
        <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm flex flex-col justify-end animate-fadeIn">
          <div className="relative bg-[#0d1527] border-t border-slate-700 rounded-t-3xl max-h-[82vh] flex flex-col text-white shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare size={18} className="text-cyan-400" />
                <h3 className="font-extrabold text-sm text-white">Consultation & Care</h3>
              </div>
              <button
                onClick={() => setShowChatDrawer(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                <X size={16} />
              </button>
            </div>

            {/* Message Feed & Care Cards */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {S.messages.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">
                  No conversation yet. Speak or type below to begin.
                </p>
              ) : (
                S.messages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl p-3 text-xs ${
                        m.role === "user"
                          ? "bg-cyan-600 text-white rounded-br-none"
                          : "bg-slate-800 text-slate-100 rounded-bl-none border border-slate-700"
                      }`}
                    >
                      <p className="leading-relaxed">{m.text}</p>
                    </div>
                  </div>
                ))
              )}

              {/* Safe Supportive Guidance */}
              {S.guidance?.length > 0 && (
                <div className="rounded-2xl bg-amber-950/60 p-3.5 text-xs border border-amber-500/40 text-amber-200">
                  <p className="font-bold flex items-center gap-1.5 text-amber-300">
                    <Sparkles size={14} /> Supportive Home Tips: {S.guidance[0].title}
                  </p>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-amber-100/90">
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
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 p-2.5 text-xs font-bold text-white border border-slate-700 hover:bg-slate-700"
                  >
                    <Navigation size={14} className="text-cyan-400" /> Nearest Clinic
                  </button>
                  <button
                    onClick={() => void loadProviders("home")}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 p-2.5 text-xs font-bold text-white shadow-md hover:bg-cyan-500"
                  >
                    <HomeIcon size={14} /> Home Doctor Visit
                  </button>
                </div>
              )}

              {/* Provider List & Map */}
              {S.providers.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="overflow-hidden rounded-2xl border border-slate-700">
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

              <div ref={endRef} />
            </div>

            {/* Input Bar inside Drawer */}
            <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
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
                className="flex-1 bg-slate-800 text-white text-xs rounded-xl px-3 py-2.5 outline-none border border-slate-700 focus:border-cyan-400"
              />
              <button
                onClick={() => {
                  if (text.trim()) {
                    const t = text;
                    setText("");
                    void respond(t);
                  }
                }}
                className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-500 text-white font-bold"
              >
                <Send size={15} />
              </button>
            </div>
          </div>
        </div>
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
          demoSafe={demoSafe}
          setDemoSafe={setDemoSafe}
        />
      )}
    </div>
  );
}
