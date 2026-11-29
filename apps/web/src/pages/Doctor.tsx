import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Clock, MapPin } from "lucide-react";
import MapView from "../components/MapView";
import PageHeader from "../components/PageHeader";
import { api, type DoctorRequest, type Provider, type RouteInfo } from "../services/api";

const field = "w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base";

function Register() {
  const [f, setF] = useState({ kind: "doctor", name: "", specialty: "General Physician", registration_number: "", qualifications: "", address: "", phone: "", languages: "English",
    lat: "", lng: "", home_visit: true, service_radius_km: "8" });
  const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const set = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }));
  const locate = () => navigator.geolocation?.getCurrentPosition((p) => { set("lat", String(p.coords.latitude)); set("lng", String(p.coords.longitude)); }, () => setErr("Location denied - enter coordinates manually."));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setMsg("");
    try {
      const r = await api.register({ ...f, lat: parseFloat(f.lat), lng: parseFloat(f.lng), service_radius_km: parseFloat(f.service_radius_km) || 0 });
      setMsg(r.message);
    } catch (e: any) { setErr(e.message); }
  };
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
      <h2 className="text-lg font-bold">Register as a provider</h2>
      <select className={field} value={f.kind} onChange={(e) => set("kind", e.target.value)} aria-label="Type"><option value="doctor">Doctor</option><option value="clinic">Clinic</option><option value="hospital">Hospital</option></select>
      <input required className={field} placeholder="Full name" value={f.name} onChange={(e) => set("name", e.target.value)} />
      <input className={field} placeholder="Specialty" value={f.specialty} onChange={(e) => set("specialty", e.target.value)} />
      <input required className={field} placeholder="Medical council registration number" value={f.registration_number} onChange={(e) => set("registration_number", e.target.value)} />
      <input className={field} placeholder="Qualifications" value={f.qualifications} onChange={(e) => set("qualifications", e.target.value)} />
      <input className={field} placeholder="Clinic address" value={f.address} onChange={(e) => set("address", e.target.value)} />
      <input required className={field} placeholder="Phone (used to log in)" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
      <input className={field} placeholder="Languages" value={f.languages} onChange={(e) => set("languages", e.target.value)} />
      <div className="grid grid-cols-2 gap-2"><input required className={field} placeholder="Latitude" value={f.lat} onChange={(e) => set("lat", e.target.value)} /><input required className={field} placeholder="Longitude" value={f.lng} onChange={(e) => set("lng", e.target.value)} /></div>
      <button type="button" onClick={locate} className="rounded-xl bg-surface py-2 font-semibold"><MapPin className="mr-1 inline" size={16} />Use my current location</button>
      <label className="flex items-center gap-2"><input type="checkbox" checked={f.home_visit} onChange={(e) => set("home_visit", e.target.checked)} /> I offer home visits</label>
      {f.home_visit && <input className={field} placeholder="Home-visit radius (km)" value={f.service_radius_km} onChange={(e) => set("service_radius_km", e.target.value)} />}
      <p className="text-xs text-slate-500">You will appear to patients only after an admin verifies your registration against the official medical register.</p>
      <button className="rounded-full bg-primary py-3 font-bold text-white">Submit for verification</button>
      {msg && <p className="rounded-xl bg-success-bg p-3 text-success">{msg}</p>}
      {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{err}</p>}
    </form>
  );
}

function Dashboard({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [prov, setProv] = useState<Provider | null>(null);
  const [reqs, setReqs] = useState<DoctorRequest[]>([]);
  const [err, setErr] = useState("");
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [focus, setFocus] = useState<DoctorRequest | null>(null);
  const load = useCallback(async () => {
    try { const r = await api.doctorRequests(token); setProv(r.provider); setReqs(r.requests); } catch (e: any) { setErr(e.message); }
  }, [token]);
  useEffect(() => { void load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [load]);

  const act = async (fn: () => Promise<unknown>) => { setErr(""); try { await fn(); await load(); } catch (e: any) { setErr(e.message); } };
  const navigate = async (r: DoctorRequest) => {
    if (!prov || r.patient_lat == null || r.patient_lng == null) return;
    setFocus(r); setRoute(await api.route([prov.lat, prov.lng], [r.patient_lat, r.patient_lng]));
  };
  const pending = reqs.filter((r) => r.status === "requested");
  if (!prov) return <p>{err || "Loading..."}</p>;
  const markers = [{ lat: prov.lat, lng: prov.lng, label: "You", color: "#2f6fb5" },
    ...(focus && focus.patient_lat != null ? [{ lat: focus.patient_lat, lng: focus.patient_lng!, label: "Patient (shared with consent)", color: "#b3261e", pulse: true }] : [])];
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
        <div><p className="font-bold">{prov.name}</p>
          <p className="flex items-center gap-1 text-sm text-slate-600">{prov.status === "approved" ? <><BadgeCheck size={14} className="text-success" /> Approved</> : <><Clock size={14} /> {prov.status} - awaiting admin</>}{prov.is_demo && " · demo"}</p></div>
        <div className="flex gap-2">
          <button disabled={prov.status !== "approved"} onClick={() => act(() => api.doctorAvailability(token, !prov.available))} className={`rounded-full px-3 py-2 text-sm font-semibold ${prov.available ? "bg-success text-white" : "bg-slate-200"}`}>{prov.available ? "Available" : "Offline"}</button>
          <button onClick={onLogout} className="rounded-full px-3 py-2 text-sm ring-1 ring-slate-300">Log out</button>
        </div>
      </div>
      {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{err}</p>}
      <h2 className="text-lg font-bold">Requests {pending.length > 0 && <span className="ml-1 rounded-full bg-emergency px-2 text-sm text-white">{pending.length} new</span>}</h2>
      {reqs.length === 0 && <p className="text-slate-500">No requests yet.</p>}
      {reqs.map((r) => (
        <div key={r.id} className="rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
          <div className="flex justify-between"><p className="font-bold">#{r.id} · {r.type === "home" ? "Home visit" : "Clinic appointment"}</p><span className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold">{r.status}</span></div>
          <p className="text-sm text-slate-700">{r.summary || "No summary shared."}</p>
          {r.type === "home" && r.location_hidden_until_accept && <p className="mt-1 text-xs text-slate-500">Patient location is hidden until you accept.</p>}
          {r.patient_phone && <p className="text-sm">Phone: {r.patient_phone}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {r.status === "requested" && <>
              <button onClick={() => act(() => api.doctorDecision(token, r.id, true))} className="rounded-xl bg-primary px-4 py-2 font-semibold text-white">Accept</button>
              <button onClick={() => act(() => api.doctorDecision(token, r.id, false))} className="rounded-xl bg-white px-4 py-2 ring-1 ring-slate-300">Decline</button></>}
            {r.status === "accepted" && <>
              {r.type === "home" && <button onClick={() => navigate(r)} className="rounded-xl bg-white px-4 py-2 font-semibold ring-1 ring-slate-300">Show route</button>}
              <button onClick={() => act(() => api.doctorStatus(token, r.id, "on_the_way"))} className="rounded-xl bg-info px-4 py-2 font-semibold text-white">I'm on my way</button></>}
            {r.status === "on_the_way" && <>
              {r.type === "home" && <button onClick={() => navigate(r)} className="rounded-xl bg-white px-4 py-2 font-semibold ring-1 ring-slate-300">Show route</button>}
              <button onClick={() => act(() => api.doctorStatus(token, r.id, "completed"))} className="rounded-xl bg-primary px-4 py-2 font-semibold text-white">Mark completed</button></>}
          </div>
        </div>
      ))}
      {focus && <section className="grid gap-2"><MapView markers={markers} route={route?.geometry} />
        {route && <p className="text-sm font-semibold">{route.distance_km} km · ~{route.duration_min} min {route.source === "straight_line" && "(straight-line estimate)"}</p>}
        {focus.patient_address && <p className="text-sm">Address: {focus.patient_address}</p>}</section>}
    </div>
  );
}

export default function Doctor() {
  const [token, setToken] = useState(localStorage.getItem("arogya_doc") || "");
  const [tab, setTab] = useState<"login" | "register">("login");
  const [reg, setReg] = useState(""); const [phone, setPhone] = useState(""); const [err, setErr] = useState("");
  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    try { const r = await api.doctorLogin(reg, phone); localStorage.setItem("arogya_doc", r.token); setToken(r.token); } catch (e: any) { setErr(e.message); }
  };
  return (
    <div className="pb-28">
     <PageHeader title="Doctor dashboard" subtitle="Requests, availability and routes" />
     <div className="flex flex-col gap-4 p-4">
      {token ? <Dashboard token={token} onLogout={() => { localStorage.removeItem("arogya_doc"); setToken(""); }} /> : (
        <>
          <div className="flex gap-2"><button onClick={() => setTab("login")} className={`rounded-full px-4 py-2 font-semibold ${tab === "login" ? "bg-primary text-white" : "bg-white ring-1 ring-slate-300"}`}>Log in</button>
            <button onClick={() => setTab("register")} className={`rounded-full px-4 py-2 font-semibold ${tab === "register" ? "bg-primary text-white" : "bg-white ring-1 ring-slate-300"}`}>Register</button></div>
          {tab === "register" ? <Register /> : (
            <form onSubmit={login} className="grid gap-3 rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
              <input required className={field} placeholder="Registration number" value={reg} onChange={(e) => setReg(e.target.value)} />
              <input required className={field} placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <button className="rounded-full bg-primary py-3 font-bold text-white">Log in</button>
              {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{err}</p>}
              <p className="text-xs text-slate-500">Demo login: registration number <b>DEMO-0001</b>, phone <b>+91 00000 00001</b>. Prototype sign-in only - production would use OTP.</p>
            </form>
          )}
        </>
      )}
     </div>
    </div>
  );
}
