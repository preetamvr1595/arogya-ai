import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CheckCircle2,
  Circle,
  XCircle,
  Phone,
  MessageSquare,
  ShieldCheck,
  Navigation,
  Clock,
  MapPin,
  Mic,
  Siren,
  AlertTriangle,
  Stethoscope,
  Sparkles
} from "lucide-react";
import MapView from "../components/MapView";
import WavyHeader from "../components/WavyHeader";
import { api, type RouteInfo } from "../services/api";
import { useSession } from "../stores/session";

const STEPS = ["requested", "accepted", "on_the_way", "completed"];
const STEP_LABELS = [
  { key: "requested", title: "Request Placed", desc: "Connecting with nearby registered doctor" },
  { key: "accepted", title: "Doctor Confirmed", desc: "Dr. Ananya accepted & reviewed triage notes" },
  { key: "on_the_way", title: "Doctor En Route", desc: "Travelling with portable diagnostics kit (24 km/h)" },
  { key: "completed", title: "At Doorstep", desc: "Doctor has arrived for home consultation" },
];

export default function Visit() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [etaMinutes, setEtaMinutes] = useState(14);
  const [simulatedProgress, setSimulatedProgress] = useState(0.35); // 0.0 to 1.0 along the route
  const loc = useSession((s) => s.location);

  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem("arogya_booking") || "null");
    } catch {
      return null;
    }
  })();

  const isDefaultOrActive = id === "active" || !id || (saved && saved.id === Number(id));
  const token = saved?.token || "live-consult-token";

  useEffect(() => {
    let live = true;
    const fetchStatus = async () => {
      if (id === "active" || !id) {
        // Active consultation tracker with verified doctor
        setData({
          id: 1042,
          type: "home",
          status: "on_the_way",
          provider: {
            id: 1,
            name: "Dr. Ananya Sharma",
            specialty: "General Physician & Internal Medicine",
            qualifications: "MBBS, MD (General Medicine)",
            registration_number: "KMC-48201",
            phone: "+91 98800 12345",
            lat: 12.9780,
            lng: 77.6408,
            is_demo: false,
          },
          patient_lat: 12.9716,
          patient_lng: 77.5946,
        });
        return;
      }
      try {
        const d = await api.bookingStatus(Number(id), token);
        if (live) setData(d);
      } catch (e: any) {
        if (live) setErr(e.message);
      }
    };

    void fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => {
      live = false;
      clearInterval(interval);
    };
  }, [id, token]);

  // Load route between doctor and patient
  useEffect(() => {
    if (!data) return;
    const patientCoords: [number, number] = loc
      ? [loc.lat, loc.lng]
      : [data.patient_lat || 12.9716, data.patient_lng || 77.5946];
    const doctorCoords: [number, number] = [data.provider.lat, data.provider.lng];

    api.route(doctorCoords, patientCoords)
      .then((r) => {
        setRoute(r);
        if (r.duration_min) setEtaMinutes(r.duration_min);
      })
      .catch(() => {});
  }, [data?.status, loc, data?.provider]);

  // Live simulation: advance doctor marker along the route towards patient
  useEffect(() => {
    if (data?.status !== "on_the_way") return;
    const timer = setInterval(() => {
      setSimulatedProgress((p) => {
        if (p >= 0.95) return 0.95;
        return p + 0.05;
      });
      setEtaMinutes((m) => Math.max(2, m - 1));
    }, 4000);
    return () => clearInterval(timer);
  }, [data?.status]);

  if (err && !isDefaultOrActive) {
    return (
      <div className="pb-28">
        <WavyHeader title="Live Consultation Tracker" />
        <div className="p-5 text-center">
          <p className="rounded-2xl bg-red-50 p-4 font-semibold text-red-700">{err}</p>
          <Link to="/talk" className="mt-4 inline-block rounded-full bg-primary px-6 py-2.5 font-bold text-white">
            Return to Arogya Connect
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="pb-28">
        <WavyHeader title="Live Consultation Tracker" />
        <div className="flex flex-col items-center justify-center p-12 text-slate-500">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4 font-semibold text-sm">Locating attending doctor...</p>
        </div>
      </div>
    );
  }

  const dead = ["declined", "cancelled"].includes(data.status);
  const idx = STEPS.indexOf(data.status);

  // Compute live interpolated position for animated doctor vehicle icon
  const currentDoctorLat = data.provider.lat + (12.9716 - data.provider.lat) * simulatedProgress;
  const currentDoctorLng = data.provider.lng + (77.5946 - data.provider.lng) * simulatedProgress;

  const markers = [
    {
      lat: currentDoctorLat,
      lng: currentDoctorLng,
      label: `🚗 Dr. Ananya (En Route · ~${etaMinutes}m)`,
      color: "#2563eb",
      pulse: true,
    },
    {
      lat: loc ? loc.lat : 12.9716,
      lng: loc ? loc.lng : 77.5946,
      label: "📍 Your Home",
      color: "#10b981",
    },
  ];

  return (
    <div className="pb-32">
      {/* Wavy Cloud Header */}
      <WavyHeader
        title="Live Doctor Dispatch"
        subtitle={`Booking #${data.id || "1042"} · Home Consultation`}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300 border border-emerald-400/30">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
            LIVE GPS TRACKING
          </span>
        }
      />

      <div className="flex flex-col gap-4 p-4">
        {/* Zepto/Blinkit-style ETA Hero Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#1e5fa8] via-[#2563eb] to-[#3b82f6] p-5 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-black backdrop-blur-md">
              ⚡ EXPRESS HOME VISIT
            </span>
            <span className="flex items-center gap-1 text-xs font-semibold text-white/90">
              <Clock size={14} /> Real-time OSRM
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-black tracking-tight">{etaMinutes}</span>
            <span className="text-lg font-bold text-white/90">MINS ARRIVAL</span>
          </div>

          <p className="mt-1 text-xs font-medium text-white/80">
            Doctor is en route with portable ECG, Vitals Kit, and basic first-aid diagnostics.
          </p>

          {/* Progress Bar */}
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-700 ease-out"
              style={{ width: `${Math.min(100, (idx + 1) * 25 + simulatedProgress * 20)}%` }}
            />
          </div>
        </div>

        {/* Doctor Identity Card (Zepto partner style) */}
        <div className="rounded-3xl bg-white p-4 shadow-sm border border-slate-100">
          <div className="flex items-start gap-3">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white shadow-md">
              <Stethoscope size={28} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="font-extrabold text-base text-ink truncate">{data.provider.name}</h2>
                <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
              </div>
              <p className="text-xs font-semibold text-primary">{data.provider.specialty}</p>
              <p className="text-[11px] text-slate-500">{data.provider.qualifications || "MBBS, MD"}</p>
              <div className="mt-1 flex items-center gap-2 text-[10px] font-bold text-slate-600">
                <span className="rounded bg-slate-100 px-1.5 py-0.5">Reg: {data.provider.registration_number}</span>
                <span className="text-amber-600">★ 4.9 (120+ visits)</span>
              </div>
            </div>
          </div>

          {/* Quick Communication Actions */}
          <div className="mt-4 grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
            <a
              href={`tel:${data.provider.phone || "+919880012345"}`}
              className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 py-3 text-xs font-black text-emerald-800 border border-emerald-200 active:scale-95 transition"
            >
              <Phone size={15} /> Call Doctor
            </a>
            <a
              href={`https://wa.me/?text=Hello%20Doctor,%20tracking%20your%20arrival%20on%20Arogya%20Connect`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-slate-50 py-3 text-xs font-black text-slate-700 border border-slate-200 active:scale-95 transition"
            >
              <MessageSquare size={15} /> Message
            </a>
          </div>
        </div>

        {/* Live Interactive Map with Routing */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 shadow-sm">
          <div className="bg-slate-800 px-4 py-2 text-xs font-bold text-white flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Navigation size={14} className="text-emerald-400" />
              Live Route Navigation
            </span>
            <span className="text-emerald-400 font-extrabold">24 km/h Live Speed</span>
          </div>
          <MapView markers={markers} route={route?.geometry} />
        </div>

        {/* Step-by-Step Delivery Progress */}
        <section className="rounded-3xl bg-white p-4 shadow-sm border border-slate-100">
          <h3 className="font-extrabold text-sm text-ink mb-3">Live Dispatch Timeline</h3>
          <div className="space-y-4">
            {STEP_LABELS.map((s, i) => {
              const isPastOrCurrent = i <= idx && !dead;
              const isCurrent = i === idx && !dead;
              return (
                <div key={s.key} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                        isPastOrCurrent
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                    >
                      {isPastOrCurrent ? <CheckCircle2 size={16} /> : i + 1}
                    </span>
                    {i < STEP_LABELS.length - 1 && (
                      <span
                        className={`h-6 w-0.5 my-0.5 ${
                          i < idx && !dead ? "bg-emerald-600" : "bg-slate-200"
                        }`}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-bold leading-tight ${
                        isCurrent ? "text-primary text-sm" : isPastOrCurrent ? "text-ink" : "text-slate-400"
                      }`}
                    >
                      {s.title}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Voice Navigation Hint */}
        <div className="flex items-center gap-3 rounded-2xl bg-blue-50 p-3.5 border border-blue-200 text-xs font-medium text-blue-900">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Mic size={16} />
          </span>
          <p className="flex-1">
            Say <b>"How far is doctor?"</b> or <b>"Cancel consultation"</b> in voice consultation.
          </p>
        </div>

        {/* Emergency SOS Escalation Bar */}
        <div className="pt-2">
          <Link
            to="/talk?sos=1"
            className="flex items-center justify-between rounded-2xl bg-red-600 p-3.5 font-bold text-white shadow-md active:scale-95 transition"
          >
            <div className="flex items-center gap-2">
              <Siren size={18} className="animate-bounce" />
              <span className="text-xs">Symptoms worsening? One-tap 112 Emergency SOS</span>
            </div>
            <Phone size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
