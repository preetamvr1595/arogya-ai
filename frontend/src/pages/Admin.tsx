import { useCallback, useEffect, useState } from "react";
import { Check, X, BarChart3 } from "lucide-react";
import { api, type Provider } from "../services/api";
import PageHeader from "../components/PageHeader";

export default function Admin() {
  const [token, setToken] = useState(sessionStorage.getItem("arogya_admin") || "");
  const [pin, setPin] = useState(""); const [err, setErr] = useState("");
  const [list, setList] = useState<Provider[]>([]); const [ov, setOv] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState("pending");
  const [ins, setIns] = useState<Awaited<ReturnType<typeof api.adminInsights>> | null>(null);
  const loadIns = useCallback(async () => { try { setIns(await api.adminInsights(token)); } catch { /* ignore */ } }, [token]);
  useEffect(() => { if (token) void loadIns(); }, [token, loadIns]);
  const load = useCallback(async () => {
    try { setList(await api.adminProviders(token)); setOv(await api.adminOverview(token)); } catch (e: any) { setErr(e.message); if (/token|allowed/i.test(e.message)) { sessionStorage.removeItem("arogya_admin"); setToken(""); } }
  }, [token]);
  useEffect(() => { if (token) void load(); }, [token, load]);
  const login = async (e: React.FormEvent) => { e.preventDefault(); setErr(""); try { const r = await api.adminLogin(pin); sessionStorage.setItem("arogya_admin", r.token); setToken(r.token); } catch (e: any) { setErr(e.message); } };

  if (!token) return (
    <div><PageHeader title="Admin sign-in" /><form onSubmit={login} className="mx-auto mt-6 grid max-w-sm gap-3 rounded-3xl bg-white p-5 ring-1 ring-line card-shadow">
      <input type="password" className="rounded-xl border border-slate-300 px-3 py-3" placeholder="Admin PIN" value={pin} onChange={(e) => setPin(e.target.value)} />
      <button className="rounded-full bg-primary py-3 font-bold text-white">Sign in</button>
      {err && <p role="alert" className="text-red-700">{err}</p>}
      <p className="text-xs text-slate-500">Demo PIN is set by ADMIN_PIN (default 2026). Change it before any real use.</p>
    </form></div>
  );
  const shown = list.filter((p) => filter === "all" || p.status === filter);
  return (
    <div>
     <PageHeader title="Admin" subtitle="Provider verification and community signals" />
     <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4 pb-10">
      <div className="grid grid-cols-4 gap-2 text-center text-sm">
        {[["Providers", ov.providers], ["Pending", ov.pending], ["Consultations", ov.consultations], ["Emergency events", ov.emergency_events]].map(([k, v]) => (
          <div key={k as string} className="rounded-xl bg-white p-3 ring-1 ring-line"><p className="text-2xl font-extrabold text-primary">{v ?? 0}</p><p>{k}</p></div>))}
      </div>
      {ins && (() => {
        const useDemo = ins.demo_top_symptoms.length > 0;
        const merged = new Map<string, number>();
        [...ins.top_symptoms, ...ins.demo_top_symptoms].forEach((r) => merged.set(r.name, (merged.get(r.name) ?? 0) + r.count));
        const rows = [...merged.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8);
        const max = Math.max(1, ...rows.map((r) => r.count));
        return (
          <section className="rounded-3xl bg-white p-4 ring-1 ring-line card-shadow" aria-label="Community health signals">
            <div className="flex items-start justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xl font-semibold"><BarChart3 size={20} className="text-primary" /> Community health signals</h2>
              {useDemo && <span className="rounded-full bg-warn-bg px-2 py-0.5 text-xs font-bold text-warn">INCLUDES SAMPLE DATA</span>}
            </div>
            <p className="text-xs text-muted">Anonymous symptom mentions across conversations. Spotting a rising cluster (say, fever + cough in one area) can help health workers act early. No names, sessions or locations are stored here.</p>
            {rows.length === 0 ? <p className="mt-3 text-sm text-muted">No conversations yet.</p> : (
              <ul className="mt-3 grid gap-2">{rows.map((r) => (
                <li key={r.name} className="flex items-center gap-2 text-sm"><span className="w-28 shrink-0 capitalize">{r.name}</span>
                  <span className="h-3 rounded-full bg-accent" style={{ width: `${(r.count / max) * 100}%`, minWidth: 6 }} /><span className="tabular-nums text-muted">{r.count}</span></li>))}</ul>)}
            <div className="mt-3 flex gap-2">
              {ins.demo_rows === 0 ? <button onClick={async () => { await api.adminDemoInsights(token, true); loadIns(); }} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold ring-1 ring-slate-300">Load sample data for demo</button>
                : <button onClick={async () => { await api.adminDemoInsights(token, false); loadIns(); }} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold ring-1 ring-slate-300">Clear sample data</button>}
            </div>
          </section>);
      })()}
      <div className="flex gap-2">{["pending", "approved", "rejected", "all"].map((f) => <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 text-sm font-semibold ${filter === f ? "bg-primary text-white" : "bg-white ring-1 ring-slate-300"}`}>{f}</button>)}</div>
      {err && <p role="alert" className="text-red-700">{err}</p>}
      {shown.length === 0 && <p className="text-slate-500">Nothing here.</p>}
      {shown.map((p) => (
        <div key={p.id} className="rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
          <div className="flex justify-between"><p className="font-bold">{p.name} <span className="text-sm font-normal text-slate-500">({p.kind})</span></p><span className="rounded-full bg-surface px-2 text-xs font-bold leading-6">{p.status}</span></div>
          <p className="text-sm text-slate-700">{p.specialty} · {p.qualifications || "no qualifications given"}</p>
          <p className="text-sm text-slate-700">Reg. no: <b>{p.registration_number}</b> · {p.phone} · {p.home_visit ? `home visits within ${p.service_radius_km} km` : "no home visits"}</p>
          {p.is_demo ? <p className="mt-1 text-xs text-warn">Demo record - not a real doctor.</p> : <p className="mt-1 text-xs text-slate-500">Check this registration number on the official medical register before approving.</p>}
          {p.status === "pending" && <div className="mt-3 flex gap-2">
            <button onClick={async () => { await api.adminDecide(token, p.id, true); load(); }} className="flex items-center gap-1 rounded-xl bg-primary px-4 py-2 font-semibold text-white"><Check size={16} /> Approve</button>
            <button onClick={async () => { await api.adminDecide(token, p.id, false); load(); }} className="flex items-center gap-1 rounded-xl bg-white px-4 py-2 ring-1 ring-slate-300"><X size={16} /> Reject</button></div>}
        </div>
      ))}
     </div>
    </div>
  );
}
