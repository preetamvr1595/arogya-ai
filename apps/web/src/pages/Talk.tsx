import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Logo from "../components/Logo";
import {
  ArrowLeft,
  Navigation,
  RotateCcw,
  Send,
  Siren,
  Stethoscope,
  FileText,
  Home as HomeIcon,
  Sparkles,
  HeartPulse,
  PhoneCall,
  Volume2
} from "lucide-react";
import VoiceOrb from "../components/VoiceOrb";
import MapView from "../components/MapView";
import ProviderCard from "../components/ProviderCard";
import EmergencyModal from "../components/EmergencyModal";
import WavyHeader from "../components/WavyHeader";
import { useVoice, type LangPref } from "../hooks/useVoice";
import { api, type Provider, type RouteInfo } from "../services/api";
import { useSession } from "../stores/session";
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
  const [typed, setTyped] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const autoListen = useRef(true);
  const respondRef = useRef<((t: string) => Promise<void>) | null>(null);

  const phase = voice.listening ? "listening" : voice.speaking ? "speaking" : S.phase;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [S.messages.length]);

  useEffect(() => {
    if (S.emergency) setShowEmergency(true);
  }, [S.emergency]);

  const sayOnce = useRef(false);
  useEffect(() => {
    const q = qs.get("say");
    if (q && !sayOnce.current) {
      sayOnce.current = true;
      setTyped(true);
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
        S.set({ location: loc });
        if (loc.demo) await say(tr("loc_denied", lang), lang);
      }
      const r = await api.search(loc.lat, loc.lng, mode);
      S.set({ providers: r.providers, careMode: mode, pendingLocation: null, selected: null });
      setRoute(null);
      if (!r.providers.length) {
        await say(tr("none_found", lang), lang);
        return;
      }
      const p = r.providers[0];
      await say(
        tr(mode === "home" ? "found_home" : "found_clinic", lang, {
          n: r.providers.length,
          name: p.name,
          km: p.distance_km ?? "?",
        }),
        lang
      );
    },
    [S, getLocation, say]
  );

  const navigateTo = useCallback(
    async (p: Provider) => {
      const lang = useSession.getState().language;
      const loc = useSession.getState().location ?? DEMO_LOC;
      const r = await api.route([loc.lat, loc.lng], [p.lat, p.lng]);
      setRoute(r);
      await say(
        tr("route", lang, { name: p.name, km: r.distance_km, min: r.duration_min }) +
          (r.source === "straight_line" ? " (straight-line estimate)" : ""),
        lang
      );
    },
    [say]
  );

  const doBooking = useCallback(
    async (c: NonNullable<Confirm>) => {
      const st = useSession.getState();
      const lang = st.language;
      const loc = st.location ?? DEMO_LOC;
      const symptoms = (st.state.symptoms ?? []).map((s: any) => s.name + (s.onset ? ` (${s.onset})` : "")).join(", ");
      const temp = st.state.measurements?.temperature_f;
      const summary = `Symptoms: ${symptoms || "not specified"}.${temp ? ` Temperature ${temp} F.` : ""}`;
      const b = await api.book({
        provider_id: c.provider.id,
        type: c.mode,
        patient_name: "Patient",
        summary,
        summary_consent: true,
        lat: loc.lat,
        lng: loc.lng,
        location_consent: c.mode === "home",
        address: "Indiranagar, Bengaluru (Live GPS)",
      });
      localStorage.setItem("arogya_booking", JSON.stringify({ id: b.id, token: b.token, provider: c.provider.name }));
      S.set({ booking: { id: b.id, token: b.token } });
      await say(tr("sent", lang, { name: c.provider.name }), lang);
      nav(`/visit/${b.id}`);
    },
    [S, nav, say]
  );

  const respond = useCallback(
    async (raw: string, detected?: string) => {
      const msg = raw.trim();
      if (!msg) return;
      setErr("");
      const st = useSession.getState();
      st.add({ role: "user", text: msg });
      const lang = st.language;
      const cmd = parseCommand(msg);
      try {
        if (confirm) {
          if (cmd?.kind === "yes") {
            const c = confirm;
            setConfirm(null);
            await doBooking(c);
            return;
          }
          if (cmd?.kind === "no") {
            setConfirm(null);
            await say(tr("cancelled", lang), lang);
            return;
          }
        }
        if (st.pendingLocation && !st.state.pending_emergency) {
          if (cmd?.kind === "yes") {
            await loadProviders(st.pendingLocation);
            return;
          }
          if (cmd?.kind === "no") {
            S.set({ pendingLocation: null });
            await say(tr("cancelled", lang), lang);
            return;
          }
        }
        if (st.providers.length && !st.state.pending_emergency) {
          if (cmd?.kind === "select" && cmd.index < st.providers.length) {
            const p = st.providers[cmd.index];
            S.set({ selected: p });
            await say(tr("picked", lang, { name: p.name }), lang);
            return;
          }
          if (cmd?.kind === "navigate" || cmd?.kind === "book") {
            const p = st.selected ?? (st.providers.length === 1 ? st.providers[0] : null);
            if (!p) {
              await say(tr("pick_first", lang), lang);
              return;
            }
            S.set({ selected: p });
            if (cmd.kind === "navigate") {
              await navigateTo(p);
              return;
            }
            setConfirm({ provider: p, mode: st.careMode ?? "clinic" });
            await say(tr(st.careMode === "home" ? "consent_home" : "consent_clinic", lang, { name: p.name }), lang);
            return;
          }
        }

        S.setPhase("thinking");
        const hint = langPref !== "auto" ? langPref : detected;
        const t = await api.turn(st.sessionId, msg, hint);
        const action = S.applyTurn(t);
        S.setPhase("idle");
        await voice.speak(t.assistant_text, t.language);

        if (action.type === "emergency_handoff") {
          setConsented(true);
          api.emergencyEvent(st.sessionId, true, (t.safety_reasons ?? []).join(", ") || "conversation").catch(() => {});
        }
        if (
          autoListen.current &&
          !typed &&
          (action.type === "none" ||
            action.type === "request_location" ||
            action.type === "emergency_prompt" ||
            action.type === "offer_care_options" ||
            action.type === "show_guidance")
        ) {
          voice.listen(langPref === "auto" ? t.language : langPref, (x, d) => void respond(x, d), (m) => setErr(m));
        }
      } catch (e: any) {
        S.setPhase("idle");
        setErr(e.message || "Something went wrong");
      }
    },
    [S, confirm, doBooking, langPref, loadProviders, navigateTo, say, typed, voice]
  );

  respondRef.current = respond;

  const onOrb = () => {
    if (voice.speaking) {
      voice.interrupt();
      voice.listen(langPref === "auto" ? S.language : langPref, (x, d) => void respond(x, d), setErr);
      return;
    }
    if (voice.listening) {
      voice.stopListening();
      return;
    }
    setTyped(false);
    voice.listen(langPref === "auto" ? S.language : langPref, (x, d) => void respond(x, d), setErr);
  };

  const emergencyAnswer = (yes: boolean) => {
    if (useSession.getState().state.pending_emergency) {
      void respond(yes ? "yes call now" : "no");
      return;
    }
    if (yes) {
      setConsented(true);
      api.emergencyEvent(S.sessionId, true, "manual emergency button").catch(() => {});
    } else {
      api.emergencyEvent(S.sessionId, false, "manual emergency button").catch(() => {});
      setShowEmergency(false);
    }
  };

  const markers = [
    ...(S.location
      ? [
          {
            lat: S.location.lat,
            lng: S.location.lng,
            label: S.location.demo ? "You (demo location)" : "You",
            color: "#1d9a6c",
            pulse: true,
          },
        ]
      : []),
    ...S.providers.map((p) => ({
      lat: p.lat,
      lng: p.lng,
      label: p.name,
      id: p.id,
      color: S.selected?.id === p.id ? "#b3261e" : "#2f6fb5",
    })),
  ];

  const urgencyChip =
    {
      emergency: "bg-red-500 text-white shadow-sm",
      urgent: "bg-amber-400 text-amber-950 shadow-sm",
      routine: "bg-emerald-500 text-white shadow-sm",
      undetermined: "bg-white/20 text-white backdrop-blur",
    }[S.urgency] ?? "bg-white/20 text-white";

  return (
    <div className="flex min-h-screen flex-col pb-32">
      {showEmergency && S.emergency && (
        <EmergencyModal
          reasons={S.emergency.reasons}
          consented={consented}
          declined={S.emergency.declined}
          demoSafe={demoSafe}
          setDemoSafe={setDemoSafe}
          onYes={() => emergencyAnswer(true)}
          onNo={() => emergencyAnswer(false)}
          onClose={() => setShowEmergency(false)}
        />
      )}

      {/* Organic Curved Cloud Header */}
      <WavyHeader
        back={true}
        onBack={() => {
          voice.interrupt();
          voice.stopListening();
          nav("/");
        }}
        title="ArogyaAI Clinical Triage"
        subtitle="Voice Health Companion · Kannada · Hindi · English"
        badge={
          <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>AI Voice & Triage Active</span>
          </div>
        }
        right={
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${urgencyChip}`}>
              {S.urgency}
            </span>
            <button
              onClick={() => {
                voice.interrupt();
                voice.stopListening();
                void api.reset(S.sessionId);
                S.resetAll();
                setRoute(null);
                setConfirm(null);
                setConsented(false);
              }}
              aria-label="New conversation"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/20 text-white backdrop-blur-md active:scale-95 transition"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        }
      >
        {/* Language Selection Chips */}
        <div className="relative z-10 flex gap-1.5" role="group" aria-label="Language">
          {(["auto", "en-IN", "kn-IN", "hi-IN"] as LangPref[]).map((l) => (
            <button
              key={l}
              onClick={() => setLangPref(l)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition shadow-sm ${
                langPref === l
                  ? "bg-white text-primary font-black shadow-md"
                  : "bg-white/15 text-white/90 hover:bg-white/25"
              }`}
            >
              {l === "auto" ? "🌐 Auto-Detect" : l === "en-IN" ? "English" : l === "kn-IN" ? "ಕನ್ನಡ" : "हिन्दी"}
            </button>
          ))}
        </div>
      </WavyHeader>

      <div className="flex flex-1 flex-col gap-3.5 px-4 pt-3">
        {/* Animated Voice Orb */}
        <div className="flex flex-col items-center justify-center py-2">
          <VoiceOrb phase={phase as any} onClick={onOrb} big={S.messages.length === 0} />
          <p className="mt-2 text-xs font-bold text-slate-500">
            {phase === "listening" ? "Listening to your voice..." : phase === "speaking" ? "ArogyaAI is speaking..." : "Tap orb to speak in your language"}
          </p>
        </div>

        {voice.interim && (
          <p className="rounded-2xl bg-white p-3 text-center text-xs italic text-slate-600 shadow-sm border border-slate-100 animate-pulse">
            "{voice.interim}"
          </p>
        )}

        {err && (
          <p role="alert" className="rounded-2xl bg-red-50 p-3 text-xs font-semibold text-red-800 border border-red-200">
            {err}
          </p>
        )}

        {/* First time prompt helper */}
        {S.messages.length === 0 && (
          <div className="rounded-3xl bg-white p-4 text-xs text-slate-700 shadow-sm border border-slate-100">
            <p className="font-bold text-ink mb-1 flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-500" /> Try speaking naturally:
            </p>
            <ul className="space-y-1 text-slate-600 pl-4 list-disc">
              <li><i>"Nange ninne ratri inda fever ide, body pain kuda ide"</i> (Kannada)</li>
              <li><i>"Mujhe kal se sar dard aur bukhar hai"</i> (Hindi)</li>
              <li><i>"I don't want to travel, can a doctor come to my home?"</i> (English)</li>
            </ul>
          </div>
        )}

        {/* Chat History Messages */}
        <div className="flex flex-col gap-2.5" aria-live="polite">
          {S.messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                m.role === "user"
                  ? "self-end rounded-br-md bg-gradient-to-r from-primary to-blue-600 text-white font-medium"
                  : "self-start rounded-bl-md bg-white border border-slate-100 text-ink"
              }`}
            >
              {m.text}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Curated Clinical Self-Care Guidance Card */}
        {S.guidance.length > 0 && (
          <section className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-sm" aria-label="Self-care guidance">
            <h3 className="flex items-center gap-2 font-bold text-sm text-emerald-900">
              <Sparkles size={16} className="text-emerald-700" /> {S.guidance[0].title}
            </h3>
            <ul className="mt-2 space-y-1 list-disc pl-5 text-xs text-emerald-950">
              {S.guidance[0].steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs font-bold text-amber-800">Seek medical attention if:</p>
            <ul className="list-disc pl-5 text-[11px] text-amber-900">
              {S.guidance[0].see_doctor_if.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Symptom Context Card */}
        {S.state.symptoms?.length > 0 && (
          <section className="rounded-2xl bg-white p-3.5 text-xs shadow-sm border border-slate-100 flex items-center justify-between">
            <div>
              <p className="font-extrabold text-ink">Recorded Symptoms</p>
              <p className="text-slate-600 mt-0.5">
                {S.state.symptoms.map((s: any) => s.name + (s.onset ? ` (${s.onset})` : "")).join(" · ")}
                {S.state.measurements?.temperature_f ? ` · Temp: ${S.state.measurements.temperature_f}°F` : ""}
              </p>
            </div>
            <Link to="/brief" className="rounded-xl bg-blue-50 px-3 py-1.5 font-bold text-primary text-[11px] hover:bg-blue-100">
              Health Brief
            </Link>
          </section>
        )}

        {/* Care Navigation Buttons */}
        {!S.providers.length && (S.pendingLocation || (S.state.symptoms?.length ?? 0) > 0) && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => void loadProviders("clinic")}
              className="flex items-center justify-center gap-2 rounded-2xl bg-white p-3 text-xs font-bold text-slate-800 shadow-sm border border-slate-200 active:scale-95 transition"
            >
              <Navigation size={16} className="text-primary" /> Nearest Clinic
            </button>
            <button
              onClick={() => void loadProviders("home")}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-primary to-blue-600 p-3 text-xs font-bold text-white shadow-md active:scale-95 transition"
            >
              <HomeIcon size={16} /> Home Doctor Visit
            </button>
          </div>
        )}

        {/* Providers & Interactive Map */}
        {S.providers.length > 0 && (
          <section className="flex flex-col gap-3" aria-label="Care options">
            <div className="overflow-hidden rounded-3xl border border-slate-200 shadow-sm">
              <MapView
                markers={markers}
                route={route?.geometry}
                onSelect={(id) => S.set({ selected: S.providers.find((p) => p.id === id) ?? null })}
              />
            </div>

            {route && (
              <p className="text-xs font-bold text-slate-700">
                Route Distance: {route.distance_km} km · Travel time: ~{route.duration_min} min
              </p>
            )}

            {S.providers.map((p, i) => (
              <ProviderCard
                key={p.id}
                p={p}
                index={i}
                selected={S.selected?.id === p.id}
                onPick={() => {
                  S.set({ selected: p });
                }}
              />
            ))}

            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={!S.selected}
                onClick={() => S.selected && navigateTo(S.selected)}
                className="rounded-2xl bg-white p-3 text-xs font-bold shadow-sm border border-slate-200 disabled:opacity-40"
              >
                Navigate Route
              </button>
              <button
                disabled={!S.selected}
                onClick={() => {
                  if (S.selected) {
                    setConfirm({ provider: S.selected, mode: S.careMode ?? "clinic" });
                    void say(
                      tr(S.careMode === "home" ? "consent_home" : "consent_clinic", S.language, {
                        name: S.selected.name,
                      }),
                      S.language
                    );
                  }
                }}
                className="rounded-2xl bg-primary p-3 text-xs font-bold text-white shadow-md disabled:opacity-40"
              >
                {S.careMode === "home" ? "Request Home Visit" : "Book Clinic Visit"}
              </button>
            </div>

            {confirm && (
              <div className="rounded-3xl border-2 border-primary bg-blue-50/80 p-4 shadow-md">
                <p className="font-extrabold text-sm text-ink">Authorize consultation with {confirm.provider.name}?</p>
                <p className="mt-1 text-xs text-slate-600">
                  {confirm.mode === "home"
                    ? "Share your GPS location & symptom summary. Disclosed to doctor only after they accept."
                    : "Share your symptom brief with the clinic."}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      const c = confirm;
                      setConfirm(null);
                      void doBooking(c);
                    }}
                    className="rounded-xl bg-primary py-2.5 text-xs font-bold text-white shadow-sm"
                  >
                    Yes, Confirm Visit
                  </button>
                  <button
                    onClick={() => setConfirm(null)}
                    className="rounded-xl bg-white py-2.5 text-xs font-semibold text-slate-700 border border-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Fixed Bottom Input Bar */}
      <div className="fixed bottom-0 left-1/2 z-20 w-full max-w-[460px] -translate-x-1/2 bg-white/95 p-3 backdrop-blur-md border-t border-slate-100 shadow-lg">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setShowEmergency(true);
              if (!S.emergency) S.set({ emergency: { reasons: ["emergency button pressed"] } });
            }}
            aria-label="Emergency 112"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red-600 text-white shadow-md active:scale-95 transition"
          >
            <Siren size={20} className="animate-pulse" />
          </button>
          <div className="flex flex-1 items-center gap-2 rounded-2xl bg-slate-100 px-4 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary transition">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask symptoms or remedies..."
              aria-label="Type message"
              onKeyDown={(e) => {
                if (e.key === "Enter" && text.trim()) {
                  setTyped(true);
                  const t = text;
                  setText("");
                  void respond(t);
                }
              }}
              className="h-11 w-full bg-transparent text-sm outline-none"
            />
          </div>
          <button
            onClick={() => {
              if (text.trim()) {
                setTyped(true);
                const t = text;
                setText("");
                void respond(t);
              }
            }}
            aria-label="Send"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary text-white shadow-md active:scale-95 transition"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
