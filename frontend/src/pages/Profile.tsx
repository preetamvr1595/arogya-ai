import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, ChevronRight, Contact as ContactIcon, Eye, FileText, ShieldCheck, Stethoscope, Thermometer, Activity, Users } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { prefs } from "../services/prefs";
import { useSession } from "../stores/session";

export default function Profile() {
  const S = useSession();
  const c = prefs.contact();
  const [name, setName] = useState(c?.name ?? ""); const [phone, setPhone] = useState(c?.phone ?? "");
  const [easy, setEasy] = useState(prefs.easy()); const [saved, setSaved] = useState(false);
  const field = "w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base";
  const symptoms: any[] = S.state.symptoms ?? [];
  const temp = S.state.measurements?.temperature_f;
  const appt = (() => { try { const b = JSON.parse(localStorage.getItem("arogya_booking") || "null"); return b ? `/visit/${b.id}` : null; } catch { return null; } })();
  const tile = (I: any, label: string, value: string) => (
    <div className="rounded-3xl bg-surface p-3 card-shadow"><p className="flex items-center gap-1.5 text-xs font-semibold text-muted"><I size={14} className="text-primary" /> {label}</p><p className="mt-1 text-lg font-bold">{value}</p></div>);
  const row = (to: string, I: any, label: string) => (
    <Link key={label} to={to} className="flex items-center gap-3 border-b border-line py-3 last:border-0"><I size={18} className="text-primary" /><span className="flex-1 font-semibold">{label}</span><ChevronRight size={18} className="text-muted" /></Link>);
  return (
    <div className="pb-28">
      <PageHeader title="My profile" subtitle="Health overview and settings" back={false} />
      <div className="flex flex-col gap-4 p-4">
        <section aria-label="Health overview">
          <h2 className="mb-2 text-lg">Health overview</h2>
          <div className="grid grid-cols-2 gap-3">
            {tile(Activity, "Symptoms", symptoms.length ? String(symptoms.length) : "None yet")}
            {tile(Thermometer, "Temperature", temp ? `${temp} °F` : "Not given")}
            {tile(ShieldCheck, "Urgency", S.urgency)}
            {tile(Users, "Trusted contact", c ? c.name : "Not set")}
          </div>
          <p className="mt-2 text-xs text-muted">From your current conversation only. Nothing is stored on a server against your name.</p>
        </section>

        <section className="rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
          <h2 className="flex items-center gap-2 text-lg"><ContactIcon size={18} className="text-primary" /> Trusted emergency contact</h2>
          <p className="mt-1 text-sm text-muted">In an emergency ArogyaAI can open a message to this person with your location. It stays on this device and you always tap Send yourself.</p>
          <div className="mt-3 grid gap-2">
            <input className={field} placeholder="Name (e.g. Amma)" aria-label="Contact name" value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
            <input className={field} inputMode="tel" placeholder="Phone with country code, e.g. +91 98xxxxxxxx" aria-label="Contact phone" value={phone} onChange={(e) => { setPhone(e.target.value); setSaved(false); }} />
            <div className="flex gap-2">
              <button onClick={() => { if (name.trim() && phone.trim()) { prefs.setContact({ name: name.trim(), phone: phone.trim() }); setSaved(true); } }} className="rounded-full bg-primary px-6 py-3 font-bold text-white">Save contact</button>
              {c && <button onClick={() => { prefs.setContact(null); setName(""); setPhone(""); setSaved(false); }} className="rounded-full bg-white px-6 py-3 font-bold ring-1 ring-slate-300">Remove</button>}
            </div>
            {saved && <p role="status" className="text-sm font-semibold text-success">Saved on this device.</p>}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
          <h2 className="flex items-center gap-2 text-lg"><Eye size={18} className="text-primary" /> Easy mode</h2>
          <p className="mt-1 text-sm text-muted">Bigger text and a slower voice - helpful for elders and low-vision users.</p>
          <label className="mt-3 flex items-center gap-3 font-semibold"><input type="checkbox" className="h-5 w-5 accent-primary" checked={easy} onChange={(e) => { setEasy(e.target.checked); prefs.setEasy(e.target.checked); }} /> Use easy mode</label>
        </section>

        <section className="rounded-3xl bg-white px-4 ring-1 ring-line card-shadow" aria-label="Menu">
          {row(appt ?? "/talk", CalendarCheck, "My appointment")}
          {row("/brief", FileText, "Health brief")}
          {row("/doctor", Stethoscope, "Doctor portal")}
          {row("/admin", ShieldCheck, "Admin")}
        </section>
      </div>
    </div>
  );
}
