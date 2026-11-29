import { Link, useNavigate } from "react-router-dom";
import { Bell, Building2, FileText, HeartPulse, Home as HomeIcon, Mic, Search, ShieldCheck, Siren, Stethoscope, Users, CalendarCheck, MapPin, Thermometer, Brain, Wind, Pill } from "lucide-react";
import Logo from "../components/Logo";

const say = (s: string) => `/talk?say=${encodeURIComponent(s)}`;

const ROUND = [
  { icon: Search, label: "Search", to: "/talk" },
  { icon: Stethoscope, label: "Find doctor", to: say("Show nearby doctors and clinics") },
  { icon: HomeIcon, label: "Home visit", to: say("I don't want to travel, can a doctor come to my home?") },
  { icon: Building2, label: "Hospital", to: say("Show nearby hospital") },
  { icon: Siren, label: "Emergency", to: "/talk?sos=1" },
  { icon: FileText, label: "Brief", to: "/brief" },
  { icon: Users, label: "Family", to: "/me" },
  { icon: ShieldCheck, label: "Safety", to: "/me" },
];

const CONDITIONS = [
  { icon: Brain, title: "Headache / Stress", desc: "Throbbing, tension or pressure in the head. Tell me what you feel.", say: "I have a headache" },
  { icon: Wind, title: "Common Cold", desc: "Runny nose, sneezing, cough or a sore throat.", say: "I have a cold and cough" },
  { icon: Thermometer, title: "Fever", desc: "High temperature, body ache, chills or tiredness.", say: "I have a fever and body pain" },
  { icon: Pill, title: "Stomach upset", desc: "Stomach pain, vomiting or loose motions.", say: "I have stomach pain and vomiting" },
];

function nextBooking(): string | null {
  try { const b = JSON.parse(localStorage.getItem("arogya_booking") || "null"); return b ? `/visit/${b.id}` : null; } catch { return null; }
}

export default function Home({ notes }: { notes?: { voice: string; llm: string } }) {
  const nav = useNavigate();
  const hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const appt = nextBooking();
  return (
    <div className="pb-28">
      <header className="header-wave bg-primary px-5 pb-8 pt-5 text-white">
        <div className="relative z-10 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-white/20"><Logo size={30} /></div>
          <div className="min-w-0 flex-1"><p className="text-sm text-white/90">{greet}</p><p className="truncate text-lg font-bold">Welcome to ArogyaAI</p></div>
          <Link to="/me" aria-label="Profile and settings" className="grid h-10 w-10 place-items-center rounded-full bg-white/20"><Bell size={18} /></Link>
        </div>
        <p className="relative z-10 mt-5 text-2xl font-bold leading-snug">How are you feeling today?</p>
        <button onClick={() => nav("/talk")} className="relative z-10 mt-4 flex w-full items-center gap-3 rounded-full bg-white py-3 pl-5 pr-2 text-left text-muted shadow-md" aria-label="Tap to speak">
          <Search size={18} /><span className="flex-1 text-sm">Tell me your symptoms in Kannada, Hindi or English</span>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-white"><Mic size={18} /></span>
        </button>
      </header>

      <div className="grid grid-cols-4 gap-x-2 gap-y-4 px-4 pt-6" aria-label="Quick access">
        {ROUND.map(({ icon: I, label, to }) => (
          <Link key={label} to={to} className="flex flex-col items-center gap-1.5 text-center">
            <span className={`grid h-14 w-14 place-items-center rounded-full card-shadow ${label === "Emergency" ? "bg-emergency text-white" : "bg-white text-primary"}`}><I size={22} /></span>
            <span className="text-[11px] font-semibold leading-tight text-ink">{label}</span>
          </Link>
        ))}
      </div>

      <section className="mt-6 px-4" aria-label="Common concerns">
        <h2 className="text-lg">What's troubling you?</h2>
        <div className="mt-3 grid gap-3">
          {CONDITIONS.map(({ icon: I, title, desc, say: s }) => (
            <div key={title} className="flex items-center gap-3 rounded-3xl bg-surface p-4 card-shadow">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{title}</p>
                <p className="mt-1 text-xs leading-snug text-muted">{desc}</p>
                <Link to={say(s)} className="mt-3 inline-block rounded-full bg-white px-4 py-2 text-xs font-bold text-primary-dark shadow-sm">Talk to ArogyaAI</Link>
              </div>
              <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-white/80 text-primary"><I size={38} /></span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 px-4" aria-label="What do you need">
        <h2 className="text-lg">What do you need?</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[{ icon: Stethoscope, label: "Talk to ArogyaAI", to: "/talk" }, { icon: FileText, label: "Health brief", to: "/brief" }, { icon: MapPin, label: "Find clinic", to: say("Show nearby doctors and clinics") }, { icon: CalendarCheck, label: "My appointment", to: appt ?? "/talk" }].map(({ icon: I, label, to }) => (
            <Link key={label} to={to} className="flex flex-col items-center gap-2 rounded-3xl bg-white p-5 text-center card-shadow">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-surface text-primary"><I size={26} /></span><span className="text-sm font-bold">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      <Link to="/talk?sos=1" className="mx-4 mt-6 flex items-center gap-3 rounded-3xl bg-emergency p-4 font-bold text-white card-shadow"><Siren /> Emergency assistance (112)</Link>

      <section className="mx-4 mt-6 rounded-3xl bg-surface p-4 text-sm" aria-label="Safety">
        <p className="flex items-center gap-2 font-bold"><HeartPulse size={16} className="text-primary" /> How ArogyaAI keeps you safe</p>
        <ul className="mt-2 list-disc pl-5 text-muted">
          <li>General guidance only - never a diagnosis or a prescription.</li>
          <li>Danger signs are caught by fixed safety rules, not the AI's guess.</li>
          <li>Emergency calls and sharing your location always need your yes.</li>
        </ul>
        <p className="mt-3 text-xs text-muted">For doctors and admins: <Link to="/doctor" className="font-bold text-primary-dark underline">Doctor portal</Link> · <Link to="/admin" className="font-bold text-primary-dark underline">Admin</Link></p>
        {notes && <p className="mt-2 text-xs text-muted">Running with: {notes.voice} · {notes.llm}</p>}
      </section>
    </div>
  );
}
