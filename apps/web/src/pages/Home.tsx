import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Building2,
  FileText,
  HeartPulse,
  Home as HomeIcon,
  Mic,
  Search,
  ShieldCheck,
  Siren,
  Stethoscope,
  Users,
  CalendarCheck,
  MapPin,
  Thermometer,
  Brain,
  Wind,
  Pill,
  Sparkles,
  Zap,
  Volume2,
  ChevronRight,
  Clock,
  PhoneCall,
  CheckCircle2
} from "lucide-react";
import Logo from "../components/Logo";

const say = (s: string) => `/talk?say=${encodeURIComponent(s)}`;

const QUICK_ACTIONS = [
  { icon: Stethoscope, label: "Home Doctor", tag: "⚡ 15 min", to: say("I don't want to travel, can a doctor come to my home?"), color: "bg-blue-600 text-white" },
  { icon: Building2, label: "Nearby Clinic", tag: "Walk-in", to: say("Show nearby doctors and clinics"), color: "bg-emerald-600 text-white" },
  { icon: Siren, label: "112 SOS", tag: "Emergency", to: "/talk?sos=1", color: "bg-red-600 text-white animate-pulse" },
  { icon: Sparkles, label: "Home Remedies", tag: "Safe Tips", to: say("Suggest safe home remedies for my symptoms"), color: "bg-amber-500 text-white" },
  { icon: FileText, label: "Health Brief", tag: "Summary", to: "/brief", color: "bg-indigo-600 text-white" },
  { icon: Users, label: "Easy Mode", tag: "Elders", to: "/me", color: "bg-teal-600 text-white" },
  { icon: CalendarCheck, label: "Active Visit", tag: "Live Map", to: "/visit/active", color: "bg-sky-600 text-white" },
  { icon: ShieldCheck, label: "Safety Rules", tag: "Verified", to: "/me", color: "bg-slate-700 text-white" },
];

const REMEDIES = [
  {
    id: "kadha",
    title: "Tulsi & Ginger Herbal Tea (Kadha)",
    forSymptom: "Cold, Cough & Mild Fever",
    desc: "Boil water with crushed ginger, 4-5 tulsi leaves, and a pinch of black pepper. Sip warm to soothe throat irritation.",
    time: "5 mins prep",
    safe: "Natural soothing · No medicine"
  },
  {
    id: "hydration",
    title: "ORS & Coconut Water Rehydration",
    forSymptom: "Fever, Fatigue & Vomiting",
    desc: "Drink tender coconut water or standard ORS in small, frequent sips to restore essential electrolytes and reduce weakness.",
    time: "Immediate",
    safe: "Safe for all ages · Clinician recommended"
  },
  {
    id: "steam",
    title: "Warm Water Steam Inhalation",
    forSymptom: "Blocked Nose & Sinus Pressure",
    desc: "Inhale warm steam for 5-7 minutes with a towel over your head. Relieves nasal congestion and eases breathing.",
    time: "7 mins",
    safe: "External use only · Keep safe distance"
  },
  {
    id: "compress",
    title: "Cool Forehead Compress & Dim Room",
    forSymptom: "Headache & Throbbing Tension",
    desc: "Place a clean cloth dipped in room-temperature water on your forehead and rest in a dark, quiet room away from screens.",
    time: "15 mins rest",
    safe: "Non-medicinal tension relief"
  }
];

const CONDITIONS = [
  { icon: Thermometer, title: "Fever & Chills", tag: "High Temp", desc: "Body ache, chills, shivering, or feeling burning hot.", say: "I have a fever and body pain" },
  { icon: Wind, title: "Cold, Cough & Throat", tag: "Respiratory", desc: "Runny nose, sneezing, chest congestion, or scratchy throat.", say: "I have a cold and cough" },
  { icon: Brain, title: "Headache & Fatigue", tag: "Neurological", desc: "Throbbing temples, tension, tiredness, or dizzy feeling.", say: "I have a headache and weakness" },
  { icon: Pill, title: "Stomach Pain & Nausea", tag: "Digestive", desc: "Cramps, loose motions, vomiting, or indigestion.", say: "I have stomach pain and vomiting" },
];

function nextBooking(): string | null {
  try {
    const b = JSON.parse(localStorage.getItem("arogya_booking") || "null");
    return b ? `/visit/${b.id}` : null;
  } catch {
    return null;
  }
}

export default function Home({ notes }: { notes?: { voice: string; llm: string } }) {
  const nav = useNavigate();
  const hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const appt = nextBooking();
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);

  // Audio remedy speech synthesizer
  const playRemedyAudio = (remedy: typeof REMEDIES[0]) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (playingAudio === remedy.id) {
      setPlayingAudio(null);
      return;
    }
    const utter = new SpeechSynthesisUtterance(`${remedy.title}. For ${remedy.forSymptom}. ${remedy.desc}. Remember, this is a supportive self-care tip, not a prescription.`);
    utter.rate = 0.95;
    utter.onend = () => setPlayingAudio(null);
    setPlayingAudio(remedy.id);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="pb-32">
      {/* Top Blinkit/Zepto-style Location & Express Delivery Pill */}
      <div className="bg-[#174d8a] px-4 py-2 text-xs font-semibold text-white/95 flex items-center justify-between shadow-inner">
        <div className="flex items-center gap-1.5 truncate">
          <MapPin size={14} className="text-emerald-400 shrink-0" />
          <span className="truncate">Home - Bengaluru (GPS Active)</span>
          <span className="text-white/60">▼</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-400/40 text-emerald-300 font-bold text-[11px]">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          <span>⚡ Dr. Home Visit in ~18m</span>
        </div>
      </div>

      {/* Organic Curved Cloud Header */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#1e5fa8] via-[#2f6fb5] to-[#4085d3] px-5 pt-4 pb-12 text-white">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -left-12 bottom-6 h-36 w-36 rounded-full bg-cyan-300/15 blur-xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 backdrop-blur-md shadow-sm border border-white/20">
            <Logo size={30} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-white/80">{greet}</p>
            <p className="truncate text-lg font-black tracking-tight drop-shadow-sm">Welcome to ArogyaAI</p>
          </div>
          <Link
            to="/me"
            aria-label="Profile and settings"
            className="grid h-10 w-10 place-items-center rounded-full bg-white/20 backdrop-blur-md hover:bg-white/30 active:scale-95 transition"
          >
            <Bell size={18} />
          </Link>
        </div>

        {/* Doctor Duty Badge */}
        <div className="relative z-10 mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-md border border-white/20">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>4 Registered Doctors & 2 Clinics Online Nearby</span>
        </div>

        <p className="relative z-10 mt-3 text-2xl font-black leading-snug drop-shadow-sm">
          How are you feeling today?
        </p>

        {/* Zepto-style Voice Search Bar */}
        <button
          onClick={() => nav("/talk")}
          className="relative z-10 mt-4 flex w-full items-center gap-3 rounded-2xl bg-white p-2.5 pl-4 text-left shadow-xl ring-2 ring-white/20 active:scale-[0.99] transition"
          aria-label="Tap to speak"
        >
          <Search size={18} className="text-slate-400" />
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-bold text-slate-800 truncate">
              Speak in Kannada, Hindi, or English
            </span>
            <span className="block text-[11px] text-slate-400 truncate">
              "Fever and headache since yesterday..."
            </span>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-tr from-primary to-blue-500 text-white shadow-md">
            <Mic size={20} className="animate-pulse" />
          </span>
        </button>

        {/* Cloud Wave SVG Curve matching user image */}
        <div className="absolute -bottom-1 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none z-10">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block h-8 w-full text-[#f1f6fd]" fill="currentColor">
            <path d="M0,0 C150,90 350,-40 500,45 C650,130 900,-30 1200,30 L1200,120 L0,120 Z" fill="rgba(241, 246, 253, 0.4)" />
            <path d="M0,25 C180,85 320,10 480,55 C640,100 820,15 980,65 C1080,95 1150,40 1200,50 L1200,120 L0,120 Z" fill="#f1f6fd" />
          </svg>
        </div>
      </header>

      {/* Zepto-style Quick Service Actions (8 Rounded Cards) */}
      <div className="px-4 pt-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-600">Quick Access Services</h2>
          <span className="text-[11px] font-bold text-primary flex items-center gap-1">Instant Care <Zap size={12} className="fill-current" /></span>
        </div>
        <div className="grid grid-cols-4 gap-2.5" aria-label="Quick access">
          {QUICK_ACTIONS.map(({ icon: I, label, tag, to, color }) => (
            <Link
              key={label}
              to={to}
              className="flex flex-col items-center justify-between rounded-2xl bg-white p-2.5 text-center shadow-sm border border-slate-100 hover:shadow-md transition active:scale-95"
            >
              <span className={`grid h-12 w-12 place-items-center rounded-2xl shadow-sm ${color}`}>
                <I size={22} />
              </span>
              <span className="mt-2 text-[11px] font-bold leading-tight text-ink line-clamp-1">{label}</span>
              <span className="mt-0.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-600">
                {tag}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Active Consultation Banner (if booked) */}
      {appt && (
        <div className="mx-4 mt-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white shadow-lg flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-white animate-ping" />
              <span>Live Consultation En Route</span>
            </div>
            <p className="font-extrabold text-base mt-0.5">Doctor is on the way to your home</p>
            <p className="text-xs text-white/90">Track live GPS route and arrival time</p>
          </div>
          <Link
            to={appt}
            className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-md hover:bg-emerald-50 active:scale-95 transition"
          >
            Track Doctor
          </Link>
        </div>
      )}

      {/* Blinkit-Style "Instant Natural Remedies" Section */}
      <section className="mt-6 px-4" aria-label="Natural remedies">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-ink flex items-center gap-1.5">
              <span>🌿 Safe Home Remedies</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">Free Care</span>
            </h2>
            <p className="text-xs text-muted">Evidence-based supportive tips while you monitor your health</p>
          </div>
          <Link to={say("Tell me home remedies")} className="text-xs font-bold text-primary flex items-center">
            View All <ChevronRight size={14} />
          </Link>
        </div>

        <div className="mt-3 grid gap-3">
          {REMEDIES.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 transition hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                      {r.forSymptom}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                      <Clock size={10} /> {r.time}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-extrabold text-sm text-ink">{r.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{r.desc}</p>
                  <p className="mt-2 text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 size={12} /> {r.safe}
                  </p>
                </div>
                <button
                  onClick={() => playRemedyAudio(r)}
                  aria-label="Listen to remedy"
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${
                    playingAudio === r.id ? "bg-emerald-600 text-white animate-pulse" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Volume2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* "What's Troubling You?" Symptom Cards */}
      <section className="mt-6 px-4" aria-label="Common concerns">
        <h2 className="text-lg font-black text-ink">What's troubling you today?</h2>
        <p className="text-xs text-muted">Tap any symptom to start immediate AI voice consultation</p>

        <div className="mt-3 grid gap-2.5">
          {CONDITIONS.map(({ icon: I, title, tag, desc, say: s }) => (
            <Link
              key={title}
              to={say(s)}
              className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 hover:border-primary/40 hover:shadow-md transition active:scale-[0.99]"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-primary">
                <I size={24} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-sm text-ink">{title}</p>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-500">
                    {tag}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate">{desc}</p>
              </div>
              <ChevronRight size={18} className="text-slate-400 shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Emergency 112 Direct Handoff Banner */}
      <div className="mx-4 mt-6">
        <Link
          to="/talk?sos=1"
          className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-red-600 to-rose-700 p-4 font-bold text-white shadow-lg active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/20 backdrop-blur">
              <Siren size={22} className="animate-bounce" />
            </span>
            <div>
              <p className="text-xs uppercase tracking-wider text-red-200 font-extrabold">Emergency SOS</p>
              <p className="text-sm font-black">Accident or Severe Emergency (112 Handoff)</p>
            </div>
          </div>
          <PhoneCall size={20} className="shrink-0" />
        </Link>
      </div>

      {/* Safety & Clinical Governance Footer Card */}
      <section className="mx-4 mt-6 rounded-2xl bg-white p-4 text-xs shadow-sm border border-slate-100 text-slate-600" aria-label="Safety">
        <p className="flex items-center gap-2 font-bold text-sm text-ink">
          <HeartPulse size={16} className="text-primary" /> ArogyaAI Clinical Safety Guarantee
        </p>
        <ul className="mt-2 space-y-1 list-disc pl-4 text-slate-500">
          <li>Guidance & triage only — never acts as an independent prescribing physician.</li>
          <li>Red-flag warning signs bypass chatbots to trigger instant 112 emergency calling.</li>
          <li>Doctor home visits & clinic routes are powered by registered professional directories.</li>
        </ul>
        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
          <span>Role portals:</span>
          <div className="flex gap-3 font-bold text-primary">
            <Link to="/doctor" className="underline">Doctor Portal</Link>
            <Link to="/admin" className="underline">Admin & Analytics</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
