import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Logo from "../components/Logo";
import { ArrowLeft, Navigation, RotateCcw, Send, Siren, Stethoscope, FileText, Home as HomeIcon } from "lucide-react";
import VoiceOrb from "../components/VoiceOrb";
import MapView from "../components/MapView";
import ProviderCard from "../components/ProviderCard";
import EmergencyModal from "../components/EmergencyModal";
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
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [S.messages.length]);
  useEffect(() => { if (S.emergency) setShowEmergency(true); }, [S.emergency]);
  const sayOnce = useRef(false);
  useEffect(() => {
    const q = qs.get("say");
    if (q && !sayOnce.current) { sayOnce.current = true; setTyped(true); window.setTimeout(() => void respondRef.current?.(q), 300); }
  }, [qs]); // eslint-disable-line
  useEffect(() => {
    if (qs.get("sos") === "1") { setShowEmergency(true); if (!useSession.getState().emergency) useSession.getState().set({ emergency: { reasons: ["manual emergency button"] } }); }
  }, [qs]);

  const say = useCallback(async (msg: string, lang: string) => {
    useSession.getState().add({ role: "assistant", text: msg, lang });
    await voice.speak(msg, lang);
  }, [voice]);

  const getLocation = useCallback((): Promise<{ lat: number; lng: number; demo?: boolean }> => new Promise((res) => {
    if (!navigator.geolocation) return res(DEMO_LOC);
    navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(DEMO_LOC), { timeout: 8000 });
  }), []);

  const loadProviders = useCallback(async (mode: "home" | "clinic") => {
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
    if (!r.providers.length) { await say(tr("none_found", lang), lang); return; }
    const p = r.providers[0];
    await say(tr(mode === "home" ? "found_home" : "found_clinic", lang, { n: r.providers.length, name: p.name, km: p.distance_km ?? "?" }), lang);
  }, [S, getLocation, say]);

  const navigateTo = useCallback(async (p: Provider) => {
    const lang = useSession.getState().language;
    const loc = useSession.getState().location ?? DEMO_LOC;
    const r = await api.route([loc.lat, loc.lng], [p.lat, p.lng]);
    setRoute(r);
    await say(tr("route", lang, { name: p.name, km: r.distance_km, min: r.duration_min }) + (r.source === "straight_line" ? " (straight-line estimate)" : ""), lang);
  }, [say]);

  const doBooking = useCallback(async (c: NonNullable<Confirm>) => {
    const st = useSession.getState();
    const lang = st.language;
    const loc = st.location ?? DEMO_LOC;
    const symptoms = (st.state.symptoms ?? []).map((s: any) => s.name + (s.onset ? ` (${s.onset})` : "")).join(", ");
    const temp = st.state.measurements?.temperature_f;
    const summary = `Symptoms: ${symptoms || "not specified"}.${temp ? ` Temperature ${temp} F.` : ""}`;
    const b = await api.book({ provider_id: c.provider.id, type: c.mode, patient_name: "Patient", summary, summary_consent: true,
      lat: loc.lat, lng: loc.lng, location_consent: c.mode === "home", address: "Shared location" });
    localStorage.setItem("arogya_booking", JSON.stringify({ id: b.id, token: b.token, provider: c.provider.name }));
    S.set({ booking: { id: b.id, token: b.token } });
    await say(tr("sent", lang, { name: c.provider.name }), lang);
    nav(`/visit/${b.id}`);
  }, [S, nav, say]);

  const respond = useCallback(async (raw: string, detected?: string) => {
    const msg = raw.trim();
    if (!msg) return;
    setErr("");
    const st = useSession.getState();
    st.add({ role: "user", text: msg });
    const lang = st.language;
    const cmd = parseCommand(msg);
    try {
      // 0) emergency consent is handled by the server safety layer - never short-circuit it here
      // 1) booking consent
      if (confirm) {
        if (cmd?.kind === "yes") { const c = confirm; setConfirm(null); await doBooking(c); return; }
        if (cmd?.kind === "no") { setConfirm(null); await say(tr("cancelled", lang), lang); return; }
      }
      // 2) location consent
      if (st.pendingLocation && !st.state.pending_emergency) {
        if (cmd?.kind === "yes") { await loadProviders(st.pendingLocation); return; }
        if (cmd?.kind === "no") { S.set({ pendingLocation: null }); await say(tr("cancelled", lang), lang); return; }
      }
      // 3) voice care-navigation commands once providers are on screen
      if (st.providers.length && !st.state.pending_emergency) {
        if (cmd?.kind === "select" && cmd.index < st.providers.length) {
          const p = st.providers[cmd.index]; S.set({ selected: p }); await say(tr("picked", lang, { name: p.name }), lang); return;
        }
        if (cmd?.kind === "navigate" || cmd?.kind === "book") {
          const p = st.selected ?? (st.providers.length === 1 ? st.providers[0] : null);
          if (!p) { await say(tr("pick_first", lang), lang); return; }
          S.set({ selected: p });
          if (cmd.kind === "navigate") { await navigateTo(p); return; }
          setConfirm({ provider: p, mode: st.careMode ?? "clinic" });
          await say(tr(st.careMode === "home" ? "consent_home" : "consent_clinic", lang, { name: p.name }), lang);
          return;
        }
      }
      // 4) normal conversation (server decides language, safety, actions)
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
      if (autoListen.current && !typed && (action.type === "none" || action.type === "request_location" || action.type === "emergency_prompt" || action.type === "offer_care_options" || action.type === "show_guidance")) {
        voice.listen(langPref === "auto" ? t.language : langPref, (x, d) => void respond(x, d), (m) => setErr(m));
      }
    } catch (e: any) {
      S.setPhase("idle");
      setErr(e.message || "Something went wrong");
    }
  }, [S, confirm, doBooking, langPref, loadProviders, navigateTo, say, typed, voice]);

  respondRef.current = respond;

  const onOrb = () => {
    if (voice.speaking) { voice.interrupt(); voice.listen(langPref === "auto" ? S.language : langPref, (x, d) => void respond(x, d), setErr); return; }
    if (voice.listening) { voice.stopListening(); return; }
    setTyped(false);
    voice.listen(langPref === "auto" ? S.language : langPref, (x, d) => void respond(x, d), setErr);
  };

  const emergencyAnswer = (yes: boolean) => {
    // Server-detected emergencies use the server consent flow; the manual button is handled locally.
    if (useSession.getState().state.pending_emergency) { void respond(yes ? "yes call now" : "no"); return; }
    if (yes) { setConsented(true); api.emergencyEvent(S.sessionId, true, "manual emergency button").catch(() => {}); }
    else { api.emergencyEvent(S.sessionId, false, "manual emergency button").catch(() => {}); setShowEmergency(false); }
  };
  const markers = [
    ...(S.location ? [{ lat: S.location.lat, lng: S.location.lng, label: S.location.demo ? "You (demo location)" : "You", color: "#1d9a6c", pulse: true }] : []),
    ...S.providers.map((p) => ({ lat: p.lat, lng: p.lng, label: p.name, id: p.id, color: S.selected?.id === p.id ? "#b3261e" : "#2f6fb5" })),
  ];
  const urgencyChip = { emergency: "bg-red-100 text-red-800", urgent: "bg-warn-bg text-warn", routine: "bg-success-bg text-success", undetermined: "bg-white text-primary-dark" }[S.urgency] ?? "bg-slate-100";

  return (
    <div className="flex min-h-screen flex-col pb-28">
      {showEmergency && S.emergency && (
        <EmergencyModal reasons={S.emergency.reasons} consented={consented} declined={S.emergency.declined} demoSafe={demoSafe} setDemoSafe={setDemoSafe}
          onYes={() => emergencyAnswer(true)} onNo={() => emergencyAnswer(false)} onClose={() => setShowEmergency(false)} />
      )}

      <header className="header-wave bg-primary px-4 pb-5 pt-4 text-white">
        <div className="relative z-10 flex items-center gap-3">
          <button onClick={() => { voice.interrupt(); voice.stopListening(); nav("/"); }} aria-label="Back to home" className="grid h-10 w-10 place-items-center rounded-full bg-white/20"><ArrowLeft size={20} /></button>
          <div className="grid h-10 w-10 place-items-center rounded-full bg-white/20"><Logo size={24} /></div>
          <div className="min-w-0 flex-1"><p className="font-bold leading-tight">ArogyaAI</p><p className="flex items-center gap-1 text-xs text-white/90"><span className="h-2 w-2 rounded-full bg-green-300" /> Online</p></div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${urgencyChip}`}>{S.urgency}</span>
          <button onClick={() => { voice.interrupt(); voice.stopListening(); void api.reset(S.sessionId); S.resetAll(); setRoute(null); setConfirm(null); setConsented(false); }}
            aria-label="New conversation" className="grid h-10 w-10 place-items-center rounded-full bg-white/20"><RotateCcw size={16} /></button>
        </div>
        <div className="relative z-10 mt-3 flex gap-1.5" role="group" aria-label="Language">
          {(["auto", "en-IN", "kn-IN", "hi-IN"] as LangPref[]).map((l) => (
            <button key={l} onClick={() => setLangPref(l)} className={`rounded-full px-3 py-1 text-xs font-bold ${langPref === l ? "bg-white text-primary-dark" : "bg-white/20 text-white"}`}>
              {l === "auto" ? "Auto" : l === "en-IN" ? "English" : l === "kn-IN" ? "ಕನ್ನಡ" : "हिन्दी"}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-4 pt-4">
        <div className="flex justify-center py-1"><VoiceOrb phase={phase as any} onClick={onOrb} big={S.messages.length === 0} /></div>
        {voice.interim && <p className="rounded-2xl bg-white p-3 text-center italic text-muted ring-1 ring-line">{voice.interim}</p>}
        {!voice.supported && <p className="rounded-2xl bg-warn-bg p-3 text-sm text-warn">Voice input isn't available in this browser. Use Chrome, or type below.</p>}
        {err && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">{err}</p>}

        {S.messages.length === 0 && (
          <div className="rounded-3xl bg-surface p-4 text-sm text-ink/80">
            Try saying: <i>"Nange ninne ratri inda fever ide, body pain kuda ide"</i>, <i>"Mujhe kal se bukhar hai"</i> or <i>"I have a fever and headache"</i>.
          </div>
        )}

        <div className="flex flex-col gap-2" aria-live="polite">
          {S.messages.map((m) => (
            <div key={m.id} className={`max-w-[85%] rounded-3xl px-4 py-3 text-[15px] leading-snug ${m.role === "user" ? "self-end rounded-br-md bg-primary text-white" : "self-start rounded-bl-md bg-white ring-1 ring-line card-shadow"}`}>{m.text}</div>
          ))}
          <div ref={endRef} />
        </div>

      {S.guidance.length > 0 && (
        <section className="rounded-3xl border border-success/30 bg-white p-4 card-shadow" aria-label="Self-care guidance">
          <h3 className="flex items-center gap-2 font-bold text-primary"><Stethoscope size={18} /> {S.guidance[0].title}</h3>
          <ul className="mt-2 list-disc pl-5 text-sm">{S.guidance[0].steps.map((s) => <li key={s}>{s}</li>)}</ul>
          <p className="mt-2 text-sm font-semibold text-warn">See a doctor if:</p>
          <ul className="list-disc pl-5 text-sm">{S.guidance[0].see_doctor_if.map((s) => <li key={s}>{s}</li>)}</ul>
          <p className="mt-2 text-xs text-slate-500">General information, not a diagnosis. Content status: {S.guidance[0].reviewed}.</p>
        </section>
      )}

      {(S.state.symptoms?.length > 0) && (
        <section className="rounded-3xl bg-white p-4 text-sm ring-1 ring-line card-shadow" aria-label="Health context">
          <p className="font-semibold">What I understood</p>
          <p>{S.state.symptoms.map((s: any) => s.name + (s.onset ? ` (${s.onset})` : "")).join(" · ")}
            {S.state.measurements?.temperature_f ? ` · temp ${S.state.measurements.temperature_f}°F` : ""}</p>
          <Link to="/brief" className="mt-2 inline-flex items-center gap-1 font-semibold text-primary underline"><FileText size={14} /> Open health brief for the doctor</Link>
        </section>
      )}

      {!S.providers.length && (S.pendingLocation || (S.state.symptoms?.length ?? 0) > 0) && (
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => void loadProviders("clinic")} className="rounded-2xl bg-white p-3 font-semibold ring-1 ring-slate-300 flex items-center justify-center gap-2"><Navigation size={18} /> Nearby clinics</button>
          <button onClick={() => void loadProviders("home")} className="rounded-2xl bg-white p-3 font-semibold ring-1 ring-slate-300 flex items-center justify-center gap-2"><HomeIcon size={18} /> Home visit</button>
        </div>
      )}

      {S.providers.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="Care options">
          <MapView markers={markers} route={route?.geometry} onSelect={(id) => S.set({ selected: S.providers.find((p) => p.id === id) ?? null })} />
          {route && <p className="text-sm text-slate-700"><b>{route.distance_km} km · ~{route.duration_min} min</b> {route.source === "straight_line" && "(straight-line estimate; routing service unreachable)"}</p>}
          {route && route.steps.length > 0 && <ol className="max-h-32 overflow-auto rounded-xl bg-white p-3 text-sm ring-1 ring-line">{route.steps.slice(0, 12).map((s, i) => <li key={i}>{s.text} ({s.distance_m} m)</li>)}</ol>}
          {S.providers.map((p, i) => <ProviderCard key={p.id} p={p} index={i} selected={S.selected?.id === p.id} onPick={() => { S.set({ selected: p }); }} />)}
          <div className="grid grid-cols-2 gap-2">
            <button disabled={!S.selected} onClick={() => S.selected && navigateTo(S.selected)} className="rounded-2xl bg-white p-3 font-semibold ring-1 ring-slate-300 disabled:opacity-40">Navigate</button>
            <button disabled={!S.selected} onClick={() => { if (S.selected) { setConfirm({ provider: S.selected, mode: S.careMode ?? "clinic" }); void say(tr(S.careMode === "home" ? "consent_home" : "consent_clinic", S.language, { name: S.selected.name }), S.language); } }}
              className="rounded-2xl bg-primary p-3 font-semibold text-white disabled:opacity-40">{S.careMode === "home" ? "Request home visit" : "Request appointment"}</button>
          </div>
          {confirm && (
            <div className="rounded-2xl border-2 border-primary bg-surface p-4">
              <p className="font-semibold">Allow sharing with {confirm.provider.name}?</p>
              <p className="text-sm text-slate-700">{confirm.mode === "home" ? "Your location and a short symptom summary - revealed to the doctor only after they accept." : "A short symptom summary."}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => { const c = confirm; setConfirm(null); void doBooking(c); }} className="rounded-xl bg-primary py-3 font-bold text-white">Yes, allow</button>
                <button onClick={() => setConfirm(null)} className="rounded-xl bg-white py-3 font-semibold ring-1 ring-slate-300">No</button>
              </div>
            </div>
          )}
        </section>
      )}

      </div>

      <div className="fixed bottom-0 left-1/2 z-20 w-full max-w-[460px] -translate-x-1/2 bg-cream/95 p-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <button onClick={() => { setShowEmergency(true); if (!S.emergency) S.set({ emergency: { reasons: ["manual emergency button"] } }); }} aria-label="Emergency"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emergency text-white"><Siren /></button>
          <div className="flex flex-1 items-center gap-2 rounded-full bg-white px-4 shadow ring-1 ring-line focus-within:ring-2 focus-within:ring-primary">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" aria-label="Type a message"
              onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) { setTyped(true); const t = text; setText(""); void respond(t); } }}
              className="h-12 w-full bg-transparent text-base outline-none focus-visible:outline-none" />
          </div>
          <button onClick={() => { if (text.trim()) { setTyped(true); const t = text; setText(""); void respond(t); } }} aria-label="Send" className="grid h-12 w-12 place-items-center rounded-full bg-primary text-white"><Send size={18} /></button>
        </div>
      </div>
    </div>
  );
}
