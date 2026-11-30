import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Building2,
  FileText,
  HeartPulse,
  Mic,
  Search,
  Siren,
  Stethoscope,
  MapPin,
  Thermometer,
  Brain,
  Wind,
  Pill,
  Sparkles,
  Volume2,
  ChevronRight,
  Clock,
  PhoneCall,
  CheckCircle2,
  SlidersHorizontal,
  Star,
  Activity,
  Heart,
  Calendar,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import Logo from "../components/Logo";
import { api, type Provider } from "../services/api";
import { useSession, type BookingCardData } from "../stores/session";
import { prefs } from "../services/prefs";
import { getGoogleCalendarUrl, downloadICSFile } from "../services/calendar";

const say = (s: string) => `/talk?say=${encodeURIComponent(s)}`;

const REMEDIES = [
  {
    id: "kadha",
    title: "Tulsi & Ginger Herbal Tea (Kadha)",
    forSymptom: "Cold, Cough & Mild Throat Irritation",
    desc: "Boil water with crushed ginger, 4-5 fresh tulsi leaves, and a pinch of black pepper. Sip warm to soothe respiratory discomfort.",
    time: "5 mins prep",
    safe: "Natural soothing · Safe for all ages",
  },
  {
    id: "hydration",
    title: "ORS & Tender Coconut Rehydration",
    forSymptom: "Fever, Fatigue & Fluid Loss",
    desc: "Drink tender coconut water or standard WHO-ORS in small, frequent sips to restore essential electrolytes and reduce weakness.",
    time: "Immediate",
    safe: "Safe for all ages · Clinician recommended",
  },
  {
    id: "steam",
    title: "Warm Water Steam Inhalation",
    forSymptom: "Blocked Sinus & Nasal Congestion",
    desc: "Inhale warm steam for 5-7 minutes. Relieves nasal passage blockage and promotes open airflow.",
    time: "7 mins",
    safe: "External use only · Keep safe distance",
  },
  {
    id: "compress",
    title: "Cool Forehead Compress & Dim Room",
    forSymptom: "Headache & Throbbing Tension",
    desc: "Place a clean cloth dipped in cool water on your forehead and rest in a dark, quiet room away from screens.",
    time: "15 mins rest",
    safe: "Non-medicinal tension relief",
  },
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

  // Live location state (defaults to Davanagere, Karnataka matching Reference Image 3)
  const [locName, setLocName] = useState<string>("Davanagere, Karnataka");
  const [locActive, setLocActive] = useState<boolean>(true);
  const [nearbyDoctors, setNearbyDoctors] = useState<Provider[]>([]);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeBookings, setActiveBookings] = useState<BookingCardData[]>([]);

  // Load automated AI bookings from localStorage
  useEffect(() => {
    try {
      const all = JSON.parse(localStorage.getItem("arogya_all_bookings") || "[]");
      if (all && all.length > 0) {
        setActiveBookings(all);
      } else {
        const single = JSON.parse(localStorage.getItem("arogya_booking") || "null");
        if (single) {
          setActiveBookings([
            {
              id: single.id,
              token: single.token || "AR-101",
              providerName: single.name || "Dr. Rajesh Kumar",
              specialty: single.specialty || "General Physician",
              address: single.address || "Bengaluru Clinic",
              mode: single.mode || "home",
              time: "Today",
              status: "confirmed",
            },
          ]);
        }
      }
    } catch {
      /* ignore storage parse */
    }
  }, []);

  const [notifications, setNotifications] = useState([
    {
      id: "1",
      title: "Live GPS Healthcare Active",
      body: "Arogya Connect mapped local verified doctors and clinics around your location.",
      time: "Just now",
      read: false,
      tag: "GPS Link",
    },
    {
      id: "2",
      title: "Voice AI Engine Ready",
      body: "Voice assistant is trained on medical triage protocols in Kannada, Hindi, and English.",
      time: "10m ago",
      read: false,
      tag: "AI Assistant",
    },
    {
      id: "3",
      title: "Emergency Dispatch Standby",
      body: "Ambulance hotline 112 priority routing is active in your registered district.",
      time: "1h ago",
      read: true,
      tag: "Emergency",
    },
  ]);

  const userName = prefs.contact()?.name || "Rohit Kumar";

  // Request actual live GPS from user browser with fast, non-blocking fallback
  useEffect(() => {
    let resolved = false;
    const finishLoc = (lat: number, lng: number) => {
      if (!resolved) {
        resolved = true;
        setLocActive(true);
        useSession.getState().set({ location: { lat, lng } });
        loadNearbyProviders(lat, lng);
      }
    };

    // 2.5s failsafe timer so location defaults seamlessly to Davanagere, Karnataka
    const timer = window.setTimeout(() => {
      if (!resolved) {
        setLocName("Davanagere, Karnataka");
        finishLoc(14.4644, 75.9218);
      }
    }, 2500);

    if (!navigator.geolocation) {
      clearTimeout(timer);
      setLocName("GPS unavailable");
      finishLoc(12.9716, 77.5946);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        clearTimeout(timer);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        finishLoc(lat, lng);

        // Reverse-geocode to get actual live city / district / area name
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`,
            { headers: { "Accept-Language": "en" } }
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data.address || {};
            const city =
              addr.city ||
              addr.town ||
              addr.suburb ||
              addr.village ||
              addr.county ||
              addr.state_district ||
              "Current Location";
            const state = addr.state ? `, ${addr.state}` : "";
            setLocName(`${city}${state}`);
          } else {
            setLocName(`GPS: ${lat.toFixed(2)}°, ${lng.toFixed(2)}°`);
          }
        } catch {
          setLocName(`Live GPS (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`);
        }
      },
      (err) => {
        clearTimeout(timer);
        console.warn("Geolocation permission:", err.message);
        setLocName("Bengaluru Region (Default)");
        finishLoc(12.9716, 77.5946);
      },
      { timeout: 2500, enableHighAccuracy: false, maximumAge: 120000 }
    );
  }, []);

  const loadNearbyProviders = async (lat: number, lng: number) => {
    try {
      const { providers } = await api.search(lat, lng, "clinic");
      setNearbyDoctors(providers);
      useSession.getState().set({ providers });
    } catch {
      // ignore
    } finally {
      setLoadingDocs(false);
    }
  };

  const playRemedyAudio = (remedy: (typeof REMEDIES)[0]) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (playingAudio === remedy.id) {
      setPlayingAudio(null);
      return;
    }
    const utter = new SpeechSynthesisUtterance(
      `${remedy.title}. For ${remedy.forSymptom}. ${remedy.desc}. Remember, this is supportive self-care guidance.`
    );
    utter.rate = 0.95;
    utter.onend = () => setPlayingAudio(null);
    setPlayingAudio(remedy.id);
    window.speechSynthesis.speak(utter);
  };

  const filteredDoctors = nearbyDoctors.filter(
    (d) =>
      !searchQuery ||
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.specialty.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full pb-28 bg-[#f8fafc] text-slate-800 min-h-full select-none relative">
      {/* 1. CareSync Top Header: Live Location + Profile + Greeting (Exact match to Reference Image 3) */}
      <header className="bg-gradient-to-b from-[#005fb8] via-[#0066cc] to-[#004f9e] text-white pt-4 pb-10 px-4 relative overflow-hidden">
        {/* Subtle decorative background watermarks */}
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none blur-2xl" />
        <div className="absolute top-1/2 -left-10 w-36 h-36 rounded-full bg-cyan-400/10 pointer-events-none blur-xl" />

        {/* Top bar: Live Location Pill + Voice AI / Notification Icons */}
        <div className="flex items-center justify-between mb-4 relative z-10">
          {/* Location Detector Pill */}
          <div className="flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20 text-xs font-semibold max-w-[70%] shadow-sm">
            <MapPin size={14} className="text-[#38bdf8] shrink-0" />
            <span className="truncate text-[11px] tracking-tight">{locName}</span>
          </div>

          {/* Right: Voice AI Link + Notification Bell */}
          <div className="flex items-center gap-2">
            <Link
              to="/talk"
              aria-label="Voice AI"
              className="grid h-8 w-8 place-items-center rounded-full bg-white/15 backdrop-blur-md border border-white/20 hover:bg-white/25 active:scale-95 transition"
            >
              <Logo size={20} />
            </Link>
            <button
              onClick={() => setShowNotifications(true)}
              aria-label="Notifications"
              className="relative grid h-8 w-8 place-items-center rounded-full bg-white/15 backdrop-blur-md border border-white/20 hover:bg-white/25 active:scale-95 transition"
            >
              <Bell size={15} />
              {notifications.some((n) => !n.read) && (
                <span className="absolute top-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-transparent animate-pulse" />
              )}
            </button>
          </div>
        </div>

        {/* Greeting & Available Doctors Badge */}
        <div className="relative z-10 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-cyan-100">{greet},</p>
              <h1 className="text-2xl font-black tracking-tight text-white mt-0.5">
                {userName === "Patient" ? "Welcome Rohit Kumar" : `Welcome ${userName}`}
              </h1>
            </div>
            {/* Live dynamic doctor count badge */}
            <div className="flex items-center gap-2 bg-[#0ea5e9]/20 border border-[#38bdf8]/40 text-[#bae6fd] text-xs font-bold px-3 py-1.5 rounded-2xl shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <div className="leading-tight text-right">
                <div>{nearbyDoctors.length > 0 ? nearbyDoctors.length : 3} Doctors</div>
                <div>Available</div>
              </div>
            </div>
          </div>
        </div>

        {/* CareSync Search Bar (Rounded full with circular Mic on the right) */}
        <div className="relative z-10 flex items-center bg-white rounded-full p-1 pl-4 shadow-xl text-slate-700">
          <Search size={18} className="text-slate-400 shrink-0 mr-2" />
          <input
            type="text"
            placeholder="Search doctors, symptoms, clinics..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-xs font-medium text-slate-800 placeholder-slate-400 outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="text-xs text-slate-400 hover:text-slate-600 px-2"
            >
              ✕
            </button>
          )}
          <button
            onClick={() => nav("/talk")}
            aria-label="Start Voice Consultation"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0284c7] hover:bg-[#0369a1] text-white shadow-md active:scale-95 transition"
            title="Start Voice Consultation"
          >
            <Mic size={17} />
          </button>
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
            {/* Layer 2: Main foreground organic wave seamlessly merging into #f8fafc page background */}
            <path
              d="M0,25 C180,85 320,10 480,55 C640,100 820,15 980,65 C1080,95 1150,40 1200,50 L1200,120 L0,120 Z"
              fill="#f8fafc"
              className="wave-layer-2"
            />
          </svg>
        </div>
      </header>

      {/* 2. "What do you need?" CareSync 4 Main Action Cards Grid */}
      <section className="px-4 mt-5" aria-label="Core Services">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">What do you need?</h2>
          <span className="text-[11px] font-bold text-[#0284c7] flex items-center gap-1">
            Verified Care <ShieldCheck size={14} className="text-[#0284c7] inline" />
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {/* Card 1: My Doctor */}
          <Link
            to={say("Connect me with my verified family doctor")}
            className="flex flex-col items-center justify-center rounded-2xl bg-white p-3 text-center border border-slate-100 shadow-[0_2px_10px_rgba(2,132,199,0.06)] hover:shadow-md transition active:scale-95"
          >
            <div className="grid h-12 w-12 place-items-center rounded-full bg-sky-100 text-[#0284c7] shadow-sm">
              <Stethoscope size={22} />
            </div>
            <span className="mt-2 text-[11px] font-bold text-slate-800 leading-tight">My Doctor</span>
            <span className="mt-0.5 text-[10px] font-medium text-slate-400">Consult</span>
          </Link>

          {/* Card 2: Medical Reports */}
          <Link
            to="/brief"
            className="flex flex-col items-center justify-center rounded-2xl bg-white p-3 text-center border border-slate-100 shadow-[0_2px_10px_rgba(2,132,199,0.06)] hover:shadow-md transition active:scale-95"
          >
            <div className="grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-600 shadow-sm">
              <FileText size={22} />
            </div>
            <span className="mt-2 text-[11px] font-bold text-slate-800 leading-tight">Medical Reports</span>
            <span className="mt-0.5 text-[10px] font-medium text-slate-400">Brief</span>
          </Link>

          {/* Card 3: Find Clinic */}
          <Link
            to={say("Show nearby registered clinics and hospitals")}
            className="flex flex-col items-center justify-center rounded-2xl bg-white p-3 text-center border border-slate-100 shadow-[0_2px_10px_rgba(2,132,199,0.06)] hover:shadow-md transition active:scale-95"
          >
            <div className="grid h-12 w-12 place-items-center rounded-full bg-purple-100 text-purple-600 shadow-sm">
              <Building2 size={22} />
            </div>
            <span className="mt-2 text-[11px] font-bold text-slate-800 leading-tight">Find Clinic</span>
            <span className="mt-0.5 text-[10px] font-medium text-slate-400">Walk-in</span>
          </Link>

          {/* Card 4: Home Visit */}
          <Link
            to={say("I need a certified doctor to visit my home")}
            className="flex flex-col items-center justify-center rounded-2xl bg-white p-3 text-center border border-slate-100 shadow-[0_2px_10px_rgba(2,132,199,0.06)] hover:shadow-md transition active:scale-95"
          >
            <div className="grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-amber-600 shadow-sm">
              <UserCheck size={22} />
            </div>
            <span className="mt-2 text-[11px] font-bold text-slate-800 leading-tight">Home Visit</span>
            <span className="mt-0.5 text-[10px] font-medium text-slate-400">Verified</span>
          </Link>
        </div>
      </section>

      {/* 3. CareSync Health Overview Telemetry (4 individual cards in 2x2 grid matching Image 3) */}
      <section className="px-4 mt-5" aria-label="Health Overview">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">Health Overview</h2>
          <span className="text-[11px] font-bold text-[#0284c7]">Live Telemetry</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Heart Rate Metric */}
          <div className="rounded-2xl bg-white p-3.5 border border-rose-100/70 shadow-[0_2px_10px_rgba(225,29,72,0.05)] flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-500 shadow-sm">
              <Heart size={20} className="fill-rose-500 text-rose-500 animate-pulse" />
            </div>
            <div>
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-rose-500">HEART RATE</p>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base font-black text-slate-900">72</span>
                <span className="text-[10px] font-semibold text-slate-500">bpm</span>
              </div>
            </div>
          </div>

          {/* Blood Pressure Metric */}
          <div className="rounded-2xl bg-white p-3.5 border border-sky-100/70 shadow-[0_2px_10px_rgba(2,132,199,0.05)] flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky-100 text-[#0284c7] shadow-sm">
              <Activity size={20} className="text-[#0284c7]" />
            </div>
            <div>
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#0284c7]">BLOOD PRESSURE</p>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base font-black text-slate-900">120/80</span>
                <span className="text-[10px] font-semibold text-slate-500">mmHg</span>
              </div>
            </div>
          </div>

          {/* Blood Sugar Metric */}
          <div className="rounded-2xl bg-white p-3.5 border border-teal-100/70 shadow-[0_2px_10px_rgba(13,148,136,0.05)] flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-teal-100 text-teal-600 shadow-sm">
              <Thermometer size={20} className="text-teal-600" />
            </div>
            <div>
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-teal-600">BLOOD SUGAR</p>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-base font-black text-slate-900">90</span>
                <span className="text-[10px] font-semibold text-slate-500">mg/dL</span>
              </div>
            </div>
          </div>

          {/* Pill Reminder Metric */}
          <div className="rounded-2xl bg-white p-3.5 border border-amber-100/70 shadow-[0_2px_10px_rgba(217,119,6,0.05)] flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-600 shadow-sm">
              <Pill size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-amber-600">DAILY PILL</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xs font-black text-slate-900 leading-none">On Track</span>
                <span className="text-[10px] font-bold text-emerald-600 leading-none">✓ Done</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Active AI Bookings & Appointments Section (Automated by AI) */}
      {activeBookings.length > 0 ? (
        <section className="px-4 mt-5" aria-label="Active Bookings">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5">
              <Calendar size={16} className="text-[#1e5fa8]" />
              <span>Active AI Bookings & Visits</span>
            </h2>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              {activeBookings.length} Active
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {activeBookings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-white p-3.5 border border-slate-200 shadow-[0_2px_12px_rgba(30,95,168,0.06)] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                      {b.mode === "home" ? "Home Doctor Visit" : "Clinic Appointment"}
                    </span>
                  </div>
                  <span className="text-[10px] font-extrabold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                    Token #{b.token}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 leading-snug">{b.providerName}</h3>
                  <p className="text-[11px] font-semibold text-[#1e5fa8]">{b.specialty}</p>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{b.address}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={getGoogleCalendarUrl({
                        title: `Arogya Medical Visit: ${b.providerName}`,
                        description: `Doctor Consultation (${b.mode === "home" ? "Home Visit" : "Clinic Appointment"}). Token: ${b.token}. Address: ${b.address}`,
                        location: b.address,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-blue-50 border border-blue-200 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 active:scale-95 transition"
                    >
                      <Calendar size={12} className="text-blue-600" />
                      <span>Google Calendar</span>
                    </a>
                    <button
                      onClick={() => {
                        downloadICSFile({
                          title: `Arogya Medical Visit: ${b.providerName}`,
                          description: `Doctor Consultation (${b.mode === "home" ? "Home Visit" : "Clinic Appointment"}). Token: ${b.token}. Address: ${b.address}`,
                          location: b.address,
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-100 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200 active:scale-95 transition"
                    >
                      <span>.ics File</span>
                    </button>
                  </div>

                  {b.mode === "home" && (
                    <Link
                      to={`/visit/${b.id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-500 active:scale-95 transition"
                    >
                      <span>Track Route</span>
                      <ChevronRight size={13} />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : appt ? (
        <section className="px-4 mt-4" aria-label="Active Consultation">
          <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 p-3.5 text-white shadow-md flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                <span>Live Consultation En Route</span>
              </div>
              <p className="font-extrabold text-sm mt-0.5 truncate">Doctor on the way to your address</p>
              <p className="text-[10px] text-white/90">Track route & doctor arrival time</p>
            </div>
            <Link
              to={appt}
              className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-md hover:bg-emerald-50 active:scale-95 transition"
            >
              Track Map
            </Link>
          </div>
        </section>
      ) : null}

      {/* 5. CareSync "Top Doctors" / "Verified Specialists" Section (REAL DATA from API) */}
      <section id="top-doctors" className="px-4 mt-5" aria-label="Top Doctors">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">Top Verified Doctors</h2>
            <p className="text-[10px] text-slate-400">Available nearby for clinic appointment or home visit</p>
          </div>
          <Link
            to={say("List all verified doctors near me")}
            className="text-xs font-bold text-primary flex items-center gap-0.5"
          >
            See All <ChevronRight size={13} />
          </Link>
        </div>

        {loadingDocs ? (
          <div className="p-4 rounded-2xl bg-white border border-slate-100 text-center py-8">
            <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-600">Connecting with regional healthcare network...</p>
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="p-4 rounded-2xl bg-white border border-slate-100 text-center py-6">
            <p className="text-xs font-semibold text-slate-500">No doctors match your query. Clear filter to view all.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredDoctors.slice(0, 4).map((doc, idx) => (
              <div
                key={doc.id || idx}
                className="flex items-center justify-between rounded-2xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(30,95,168,0.05)] hover:shadow-md transition"
              >
                {/* Doctor Avatar + Details */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="relative">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-base shadow-sm">
                      {doc.name.replace(/^Dr\.?\s+/, "").split(" ")[0]?.[0] || "D"}
                    </div>
                    <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-emerald-500 text-white text-[9px]">
                      ✓
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-extrabold text-xs text-slate-900 truncate">{doc.name}</h3>
                    </div>
                    <p className="text-[11px] font-medium text-slate-500 truncate">{doc.specialty}</p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                      <span className="flex items-center text-amber-500 font-bold">
                        <Star size={11} className="fill-current mr-0.5" /> 4.9
                      </span>
                      <span>•</span>
                      {doc.distance_km != null ? (
                        <span className="text-slate-600 font-semibold">{doc.distance_km} km away</span>
                      ) : (
                        <span>Verified Regional</span>
                      )}
                      {doc.home_visit && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-700 font-bold">Home visit</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Blue "Appointment" / "Consult" Button matching Image 1 */}
                <Link
                  to={say(`I want to book an appointment with ${doc.name}`)}
                  className="shrink-0 ml-2 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-dark active:scale-95 transition"
                >
                  Appointment
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. "Safe Natural Remedies" Carousel */}
      <section className="px-4 mt-6" aria-label="Evidence-based Home Remedies">
        <div className="flex items-center justify-between mb-2.5">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5">
              <span>🌿 Natural Home Remedies</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-800">
                Self Care
              </span>
            </h2>
            <p className="text-[10px] text-slate-400">Doctor-verified non-medicinal supportive guidance</p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {REMEDIES.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-800 border border-amber-200">
                      {r.forSymptom}
                    </span>
                    <span className="text-[9px] font-medium text-slate-400 flex items-center gap-0.5">
                      <Clock size={10} /> {r.time}
                    </span>
                  </div>
                  <h3 className="mt-1 font-extrabold text-xs text-slate-900">{r.title}</h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{r.desc}</p>
                  <p className="mt-1.5 text-[9px] font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 size={11} /> {r.safe}
                  </p>
                </div>
                <button
                  onClick={() => playRemedyAudio(r)}
                  aria-label="Listen to audio remedy"
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${
                    playingAudio === r.id
                      ? "bg-emerald-600 text-white animate-pulse"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Volume2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Emergency 112 Direct Hotline Banner */}
      <div className="px-4 mt-5">
        <Link
          to="/talk?sos=1"
          className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-red-600 to-rose-700 p-3.5 font-bold text-white shadow-md active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/20 backdrop-blur">
              <Siren size={18} className="animate-bounce" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] uppercase tracking-wider text-red-200 font-extrabold">Emergency Hotline</p>
              <p className="text-xs font-black truncate">Accident / Severe Critical Condition (112)</p>
            </div>
          </div>
          <PhoneCall size={18} className="shrink-0 ml-2" />
        </Link>
      </div>

      {/* 8. Clinical Governance & Portal Links */}
      <footer className="px-4 mt-6">
        <div className="rounded-2xl bg-white p-3.5 text-xs border border-slate-100 text-slate-600 shadow-sm">
          <p className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
            <HeartPulse size={14} className="text-primary" /> Arogya Connect Clinical Governance
          </p>
          <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
            All medical records, home consultation dispatches, and clinic directions are verified under State Medical Council guidelines.
          </p>
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
            <span className="text-slate-400">Professional Portals:</span>
            <div className="flex gap-3 font-bold text-primary">
              <Link to="/doctor" className="hover:underline">Doctor Console</Link>
              <Link to="/admin" className="hover:underline">Registry Portal</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Notifications Slide-Up Modal Portal (Rendered directly into #arogya-phone to fully cover and prevent BottomNav clashes) */}
      {showNotifications &&
        createPortal(
          <div
            className="absolute inset-0 z-[70] bg-black/50 backdrop-blur-sm flex flex-col justify-end animate-fadeIn"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowNotifications(false);
            }}
          >
            <div className="bg-white rounded-t-3xl max-h-[82%] flex flex-col overflow-hidden shadow-2xl border-t border-slate-100 animate-slideUp">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-8 w-8 place-items-center rounded-xl bg-sky-100 text-[#0284c7]">
                    <Bell size={16} />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-900 leading-none">Notifications</h3>
                    <p className="text-[10px] text-slate-500 mt-1">
                      {notifications.filter((n) => !n.read).length} unread updates
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
                    className="text-[11px] font-bold text-[#0284c7] hover:underline px-1"
                  >
                    Mark all read
                  </button>
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Notification Feed with ample bottom padding so no notification or badge is cut */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 pb-10">
                {notifications.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="inline-grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[#0284c7] mb-3">
                      <Bell size={22} />
                    </div>
                    <p className="text-sm font-bold text-slate-700">All caught up!</p>
                    <p className="text-xs text-slate-500 mt-0.5">No new notifications</p>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() =>
                        setNotifications((prev) =>
                          prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
                        )
                      }
                      className={`flex items-start gap-3 px-5 py-4 cursor-pointer transition ${
                        n.read ? "bg-white hover:bg-slate-50" : "bg-sky-50/60 hover:bg-sky-50"
                      }`}
                    >
                      <div
                        className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                          n.read ? "bg-slate-300" : "bg-[#0284c7] animate-pulse"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-xs font-bold truncate ${n.read ? "text-slate-700" : "text-slate-900"}`}>
                            {n.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">{n.time}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed mt-1">{n.body}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="rounded-full bg-sky-100 text-[#0284c7] text-[10px] font-bold px-2.5 py-0.5">
                            {n.tag}
                          </span>
                          {!n.read && (
                            <span className="text-[10px] font-bold text-emerald-600">● Unread</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.getElementById("arogya-phone") || document.body
        )}
    </div>
  );
}
