import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  HeartPulse,
  LogOut,
  Phone,
  Shield,
  Stethoscope,
  Thermometer,
  Activity,
  Users,
  User,
  AlertTriangle,
} from "lucide-react";
import { prefs } from "../services/prefs";
import { useSession } from "../stores/session";
import { auth } from "../services/auth";

export default function Profile() {
  const S = useSession();
  const nav = useNavigate();
  const user = auth.getUser();
  const c = prefs.contact();
  const [name, setName] = useState(c?.name ?? "Rohit Kumar");
  const [phone, setPhone] = useState(c?.phone ?? "+91 98765 43210");
  const [easy, setEasy] = useState(prefs.easy());
  const [saved, setSaved] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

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
    window.location.href = "/";
  };

  return (
    <div className="w-full pb-28 bg-[#f8fafc] text-slate-800 min-h-full select-none relative">
      {/* 1. Profile Header with Ethereal Royal Blue Gradient & Undulating Wave (Matching Reference Image) */}
      <header className="bg-gradient-to-b from-[#005fb8] via-[#0066cc] to-[#004f9e] text-white pt-4 pb-10 px-5 relative overflow-hidden">
        {/* Subtle decorative background watermarks */}
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none blur-2xl" />
        <div className="absolute top-1/2 -left-10 w-36 h-36 rounded-full bg-cyan-400/10 pointer-events-none blur-xl" />

        <div className="relative z-10 mb-2">
          <h1 className="text-2xl font-black tracking-tight text-white">My Profile</h1>
          <p className="text-xs font-medium text-sky-100 mt-0.5">Account, health overview & settings</p>
        </div>

        {/* Organic Fluid Cloud Wave with Undulating Motion */}
        <div className="absolute -bottom-1 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none z-10">
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="relative block h-7 w-full text-[#f8fafc]"
            fill="currentColor"
          >
            {/* Layer 1: Translucent background fluid wave */}
            <path
              d="M0,0 C150,90 350,-40 500,45 C650,130 900,-30 1200,30 L1200,120 L0,120 Z"
              fill="rgba(248, 250, 252, 0.45)"
              className="wave-layer-1"
            />
            {/* Layer 2: Main foreground organic wave */}
            <path
              d="M0,25 C180,85 320,10 480,55 C640,100 820,15 980,65 C1080,95 1150,40 1200,50 L1200,120 L0,120 Z"
              fill="#f8fafc"
              className="wave-layer-2"
            />
          </svg>
        </div>
      </header>

      <div className="flex flex-col gap-4 p-4 -mt-2">
        {/* 2. User Identity Card (Exact match to Reference Image) */}
        <section className="rounded-3xl bg-white p-4 border border-slate-100/90 shadow-[0_4px_20px_rgba(30,95,168,0.06)] flex items-center justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-tr from-[#0284c7] to-[#38bdf8] text-white shadow-md font-black text-2xl ring-4 ring-sky-50">
              {user?.name ? user.name.charAt(0).toUpperCase() : "R"}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-base font-black text-slate-900 truncate">
                  {user?.name || "Rohit Kumar"}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                  Verified <CheckCircle2 size={11} className="text-emerald-500 fill-emerald-100" />
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">{user?.email || "rohit.kumar@arogya.health"}</p>
              <p className="text-[11px] text-[#0284c7] font-semibold mt-0.5 capitalize">
                Authentication: {user?.provider || "Email"}
              </p>
            </div>
          </div>
          <ChevronRight size={18} className="text-slate-400 shrink-0 ml-2" />
        </section>

        {/* 3. HEALTH OVERVIEW — 4 Cards (2x2 Grid) */}
        <section aria-label="Health overview">
          <h3 className="mb-2 text-xs font-black text-slate-800 uppercase tracking-wider">HEALTH OVERVIEW</h3>
          <div className="grid grid-cols-2 gap-3">
            {/* 1. Symptoms */}
            <div className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_10px_rgba(30,95,168,0.04)] flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-50 text-[#0284c7]">
                <Activity size={19} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 tracking-wider">Symptoms</p>
                <p className="text-xs font-black text-slate-900 mt-0.5 truncate">
                  {symptoms.length ? `${symptoms.length} active` : "None yet"}
                </p>
              </div>
            </div>

            {/* 2. Temperature */}
            <div className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_10px_rgba(30,95,168,0.04)] flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-50 text-[#0284c7]">
                <Thermometer size={19} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 tracking-wider">Temperature</p>
                <p className="text-xs font-black text-slate-900 mt-0.5 truncate">
                  {temp ? `${temp} °F` : "Not given"}
                </p>
              </div>
            </div>

            {/* 3. Urgency */}
            <div className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_10px_rgba(30,95,168,0.04)] flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-50 text-[#0284c7]">
                <Clock size={19} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 tracking-wider">Urgency</p>
                <p className="text-xs font-black text-slate-900 mt-0.5 capitalize truncate">
                  {S.urgency || "undetermined"}
                </p>
              </div>
            </div>

            {/* 4. Trusted Contact */}
            <div className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_10px_rgba(30,95,168,0.04)] flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-50 text-[#0284c7]">
                <Users size={19} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 tracking-wider">Trusted contact</p>
                <p className="text-xs font-black text-slate-900 mt-0.5 truncate leading-tight">
                  {name || (c ? c.name : "Rohit Kumar")}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] text-slate-500 flex items-center gap-1.5 px-1 leading-tight">
            <span className="grid h-3.5 w-3.5 place-items-center rounded-full border border-slate-400 text-[9px] font-bold shrink-0">
              i
            </span>
            <span>From your current conversation only. Nothing is stored on an external server against your name.</span>
          </p>
        </section>

        {/* 4. Trusted Emergency Contact (Capsule inputs and buttons matching Reference Image) */}
        <section className="rounded-3xl bg-white p-4 border border-slate-100 shadow-[0_4px_16px_rgba(30,95,168,0.05)]">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-sky-50 text-[#0284c7]">
              <Shield size={20} />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 leading-tight">Trusted emergency contact</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                In an emergency Arogya Connect can prepare an SMS to this person with your location. You always tap Send yourself.
              </p>
            </div>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {/* Name Input Capsule */}
            <div className="rounded-full bg-white border border-slate-200 px-4 py-2 flex items-center gap-2.5 shadow-sm focus-within:border-[#0284c7] transition">
              <User size={16} className="text-slate-400 shrink-0" />
              <input
                className="w-full bg-transparent text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none"
                placeholder="Rohit Kumar"
                aria-label="Contact name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSaved(false);
                }}
              />
            </div>

            {/* Phone Input Capsule */}
            <div className="rounded-full bg-white border border-slate-200 px-4 py-2 flex items-center gap-2.5 shadow-sm focus-within:border-[#0284c7] transition">
              <Phone size={16} className="text-slate-400 shrink-0" />
              <input
                className="w-full bg-transparent text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none"
                inputMode="tel"
                placeholder="Phone with country code, e.g. +91 98765 43210"
                aria-label="Contact phone"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setSaved(false);
                }}
              />
            </div>

            {/* Action Buttons Row */}
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={() => {
                  if (name.trim() && phone.trim()) {
                    prefs.setContact({ name: name.trim(), phone: phone.trim() });
                    setSaved(true);
                  }
                }}
                className="flex-1 rounded-full bg-[#0284c7] hover:bg-[#0369a1] py-2.5 px-4 font-bold text-xs text-white shadow-md active:scale-95 transition text-center"
              >
                Save contact
              </button>
              <button
                onClick={() => {
                  prefs.setContact(null);
                  setName("");
                  setPhone("");
                  setSaved(false);
                }}
                className="flex-1 rounded-full bg-white border border-slate-200 py-2.5 px-4 font-bold text-xs text-slate-700 hover:bg-slate-50 active:scale-95 transition text-center"
              >
                Remove
              </button>
            </div>
            {saved && (
              <p role="status" className="text-xs font-semibold text-emerald-600 text-center pt-1">
                ✓ Saved on this device.
              </p>
            )}
          </div>
        </section>

        {/* 5. Easy Mode Card */}
        <section className="rounded-3xl bg-white p-4 border border-slate-100 shadow-[0_4px_16px_rgba(30,95,168,0.05)] flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
              <Eye size={17} className="text-[#0284c7]" /> Easy mode
            </h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Bigger text and a slower voice - helpful for elders and low-vision users.
            </p>
            <label className="mt-2.5 inline-flex items-center gap-2.5 font-bold text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#0284c7] rounded"
                checked={easy}
                onChange={(e) => {
                  setEasy(e.target.checked);
                  prefs.setEasy(e.target.checked);
                }}
              />
              <span>Use easy mode</span>
            </label>
          </div>
          <ChevronRight size={18} className="text-slate-400 shrink-0" />
        </section>

        {/* 6. Navigation Quick Links Menu */}
        <section className="rounded-3xl bg-white px-4 border border-slate-100 shadow-[0_4px_16px_rgba(30,95,168,0.05)] divide-y divide-slate-100" aria-label="Menu">
          <Link
            to={appt ?? "/talk"}
            className="flex items-center gap-3 py-3.5 hover:text-[#0284c7] transition"
          >
            <Calendar size={18} className="text-[#0284c7]" />
            <span className="flex-1 font-bold text-xs text-slate-800">My appointment</span>
            <ChevronRight size={16} className="text-slate-400" />
          </Link>
          <Link
            to="/brief"
            className="flex items-center gap-3 py-3.5 hover:text-[#0284c7] transition"
          >
            <FileText size={18} className="text-[#0284c7]" />
            <span className="flex-1 font-bold text-xs text-slate-800">Health brief</span>
            <ChevronRight size={16} className="text-slate-400" />
          </Link>
          <Link
            to="/doctor"
            className="flex items-center gap-3 py-3.5 hover:text-[#0284c7] transition"
          >
            <Stethoscope size={18} className="text-[#0284c7]" />
            <span className="flex-1 font-bold text-xs text-slate-800">Doctor portal</span>
            <ChevronRight size={16} className="text-slate-400" />
          </Link>
          <Link
            to="/admin"
            className="flex items-center gap-3 py-3.5 hover:text-[#0284c7] transition"
          >
            <Shield size={18} className="text-[#0284c7]" />
            <span className="flex-1 font-bold text-xs text-slate-800">Admin</span>
            <ChevronRight size={16} className="text-slate-400" />
          </Link>
        </section>

        {/* 7. Log Out Action Button */}
        <section className="pt-1">
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-red-50/80 hover:bg-red-100 border border-red-200/80 py-3 px-4 text-xs font-black text-red-600 active:scale-[0.98] transition shadow-sm cursor-pointer"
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
