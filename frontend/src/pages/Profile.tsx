import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  ChevronRight,
  Contact as ContactIcon,
  Eye,
  FileText,
  ShieldCheck,
  Stethoscope,
  Thermometer,
  Activity,
  Users,
  LogOut,
  User,
  AlertTriangle,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import { prefs } from "../services/prefs";
import { useSession } from "../stores/session";
import { auth } from "../services/auth";

export default function Profile() {
  const S = useSession();
  const nav = useNavigate();
  const user = auth.getUser();
  const c = prefs.contact();
  const [name, setName] = useState(c?.name ?? "");
  const [phone, setPhone] = useState(c?.phone ?? "");
  const [easy, setEasy] = useState(prefs.easy());
  const [saved, setSaved] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const field = "w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-primary";
  const symptoms: any[] = S.state.symptoms ?? [];
  const temp = S.state.measurements?.temperature_f;
  const appt = (() => {
    try {
      const b = JSON.parse(localStorage.getItem("arogya_booking") || "null");
      return b ? `/visit/${b.id}` : null;
    } catch {
      return null;
    }
  })();

  const handleLogout = () => {
    auth.logout();
    setShowLogoutConfirm(false);
    // Reload to trigger initial onboarding/auth screen
    window.location.href = "/";
  };

  const tile = (I: any, label: string, value: string) => (
    <div className="rounded-3xl bg-surface p-3 card-shadow">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
        <I size={14} className="text-primary" /> {label}
      </p>
      <p className="mt-1 text-lg font-bold">{value}</p>
    </div>
  );

  const row = (to: string, I: any, label: string) => (
    <Link
      key={label}
      to={to}
      className="flex items-center gap-3 border-b border-line py-3 last:border-0 hover:text-primary transition"
    >
      <I size={18} className="text-primary" />
      <span className="flex-1 font-semibold">{label}</span>
      <ChevronRight size={18} className="text-muted" />
    </Link>
  );

  return (
    <div className="pb-28">
      <PageHeader title="My Profile" subtitle="Account, health overview & settings" back={false} />

      <div className="flex flex-col gap-4 p-4">
        {/* Active Account Identity Card */}
        <section className="rounded-3xl bg-gradient-to-r from-blue-500/10 via-sky-400/10 to-transparent p-4 border border-blue-200/80 card-shadow">
          <div className="flex items-center gap-3.5">
            <div className="grid h-13 w-13 place-items-center rounded-2xl bg-gradient-to-tr from-[#0284c7] to-[#38bdf8] text-white shadow-md font-black text-xl">
              {user?.name ? user.name.charAt(0).toUpperCase() : <User size={24} />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 truncate">
                  {user?.name || "Rohit Kumar"}
                </h3>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  Verified
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">{user?.email || "patient@arogya.health"}</p>
              <p className="text-[10px] text-primary font-semibold mt-0.5 capitalize">
                Authentication: {user?.provider || "Standard Account"}
              </p>
            </div>
          </div>
        </section>

        {/* Health Overview */}
        <section aria-label="Health overview">
          <h2 className="mb-2 text-sm font-bold text-slate-600 uppercase tracking-wider">Health overview</h2>
          <div className="grid grid-cols-2 gap-3">
            {tile(Activity, "Symptoms", symptoms.length ? String(symptoms.length) : "None yet")}
            {tile(Thermometer, "Temperature", temp ? `${temp} °F` : "Not given")}
            {tile(ShieldCheck, "Urgency", S.urgency)}
            {tile(Users, "Trusted contact", c ? c.name : "Not set")}
          </div>
          <p className="mt-2 text-xs text-muted">
            From your current conversation only. Nothing is stored on an external server against your name.
          </p>
        </section>

        {/* Emergency Contact */}
        <section className="rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <ContactIcon size={18} className="text-primary" /> Trusted emergency contact
          </h2>
          <p className="mt-1 text-xs text-muted leading-relaxed">
            In an emergency Arogya Connect can prepare an SMS to this person with your location. You always tap Send yourself.
          </p>
          <div className="mt-3 grid gap-2">
            <input
              className={field}
              placeholder="Name (e.g. Amma)"
              aria-label="Contact name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
            />
            <input
              className={field}
              inputMode="tel"
              placeholder="Phone with country code, e.g. +91 98xxxxxxxx"
              aria-label="Contact phone"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setSaved(false);
              }}
            />
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => {
                  if (name.trim() && phone.trim()) {
                    prefs.setContact({ name: name.trim(), phone: phone.trim() });
                    setSaved(true);
                  }
                }}
                className="rounded-2xl bg-primary px-5 py-2.5 font-bold text-xs text-white shadow-md hover:brightness-105 active:scale-95 transition"
              >
                Save contact
              </button>
              {c && (
                <button
                  onClick={() => {
                    prefs.setContact(null);
                    setName("");
                    setPhone("");
                    setSaved(false);
                  }}
                  className="rounded-2xl bg-white px-5 py-2.5 font-bold text-xs ring-1 ring-slate-300 hover:bg-slate-50 transition"
                >
                  Remove
                </button>
              )}
            </div>
            {saved && <p role="status" className="text-xs font-semibold text-emerald-600">Saved on this device.</p>}
          </div>
        </section>

        {/* Easy Mode Accessibility */}
        <section className="rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Eye size={18} className="text-primary" /> Easy mode
          </h2>
          <p className="mt-1 text-xs text-muted">Bigger text and a slower voice - helpful for elders and low-vision users.</p>
          <label className="mt-3 flex items-center gap-3 font-semibold text-sm cursor-pointer">
            <input
              type="checkbox"
              className="h-5 w-5 accent-primary rounded"
              checked={easy}
              onChange={(e) => {
                setEasy(e.target.checked);
                prefs.setEasy(e.target.checked);
              }}
            />
            <span>Use easy mode</span>
          </label>
        </section>

        {/* Quick Links Menu */}
        <section className="rounded-3xl bg-white px-4 ring-1 ring-line card-shadow" aria-label="Menu">
          {row(appt ?? "/talk", CalendarCheck, "My appointment")}
          {row("/brief", FileText, "Health brief")}
          {row("/doctor", Stethoscope, "Doctor portal")}
          {row("/admin", ShieldCheck, "Admin")}
        </section>

        {/* Prominent Log Out Action */}
        <section className="pt-2">
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-red-50 hover:bg-red-100/80 border border-red-200 py-3.5 px-4 text-xs font-extrabold text-red-600 active:scale-[0.98] transition shadow-sm cursor-pointer"
          >
            <LogOut size={16} />
            <span>Log Out of Arogya</span>
          </button>
        </section>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 text-center space-y-4 animate-scaleUp">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-500">
              <AlertTriangle size={28} />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-900">Log out of Arogya?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Are you sure you want to log out? You will need to sign back in to access your consultations and medical records.
              </p>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 rounded-2xl bg-slate-100 py-3 text-xs font-bold text-slate-700 hover:bg-slate-200 active:scale-95 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 py-3 text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-95 transition"
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
