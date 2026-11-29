import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import MapView from "../components/MapView";
import PageHeader from "../components/PageHeader";
import { api, type RouteInfo } from "../services/api";
import { useSession } from "../stores/session";

const STEPS = ["requested", "accepted", "on_the_way", "completed"];
const LABEL: Record<string, string> = { requested: "Request sent", accepted: "Doctor accepted", on_the_way: "Doctor is on the way", completed: "Visit completed" };

export default function Visit() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const loc = useSession((s) => s.location);
  const saved = (() => { try { return JSON.parse(localStorage.getItem("arogya_booking") || "null"); } catch { return null; } })();
  const token = saved?.id === Number(id) ? saved.token : "";

  useEffect(() => {
    let live = true;
    const tick = async () => {
      try { const d = await api.bookingStatus(Number(id), token); if (live) setData(d); } catch (e: any) { if (live) setErr(e.message); }
    };
    void tick(); const t = setInterval(tick, 3000);
    return () => { live = false; clearInterval(t); };
  }, [id, token]);

  useEffect(() => {
    if (!data || !loc || !["accepted", "on_the_way"].includes(data.status)) return;
    api.route([data.provider.lat, data.provider.lng], [loc.lat, loc.lng]).then(setRoute).catch(() => {});
  }, [data?.status, loc]); // eslint-disable-line

  if (err) return <div><PageHeader title="Appointment" /><p className="p-5 text-red-700">{err}. <Link className="font-bold underline" to="/talk">Back</Link></p></div>;
  if (!data) return <div><PageHeader title="Appointment" /><p className="p-5">Loading...</p></div>;
  const dead = ["declined", "cancelled"].includes(data.status);
  const idx = STEPS.indexOf(data.status);
  const markers = [
    { lat: data.provider.lat, lng: data.provider.lng, label: data.provider.name, color: "#2f6fb5" },
    ...(loc ? [{ lat: loc.lat, lng: loc.lng, label: "You", color: "#1d9a6c", pulse: true }] : []),
  ];
  return (
    <div className="pb-28">
     <PageHeader title={data.type === "home" ? "Home consultation" : "Appointment"} subtitle={`${data.provider.name} · ${data.provider.specialty}`} />
     <div className="flex flex-col gap-4 p-4">
      {data.provider.is_demo && <p className="text-xs font-semibold text-warn">Demo record - not a real doctor.</p>}
      {data.status === "requested" && <p className="rounded-xl bg-warn-bg p-3 text-warn">Waiting for the doctor to accept. This is <b>not confirmed</b> yet.</p>}
      {data.status === "accepted" && <p className="rounded-xl bg-success-bg p-3 text-success"><b>Confirmed.</b> The doctor accepted your request.</p>}
      {dead && <p className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-red-800"><XCircle size={18} /> This request was {data.status}. You can choose another doctor.</p>}
      <ol className="rounded-3xl bg-white p-4 ring-1 ring-line card-shadow">
        {STEPS.map((s, i) => (
          <li key={s} className={`flex items-center gap-3 py-2 ${i <= idx && !dead ? "font-semibold text-primary" : "text-slate-400"}`}>
            {i <= idx && !dead ? <CheckCircle2 /> : <Circle />} {LABEL[s]}
          </li>
        ))}
      </ol>
      <MapView markers={markers} route={route?.geometry} />
      {route && <p className="text-sm"><b>Doctor route: {route.distance_km} km · ~{route.duration_min} min</b></p>}
      {data.provider.phone && <p className="text-sm">Doctor phone: <a className="underline" href={`tel:${data.provider.phone}`}>{data.provider.phone}</a></p>}
      <div className="flex gap-2">
        {!dead && data.status !== "completed" && <button onClick={async () => { await api.cancelBooking(Number(id), token); }} className="rounded-full bg-white px-5 py-3 font-bold ring-1 ring-slate-300">Cancel request</button>}
        <Link to="/talk" className="rounded-full bg-primary px-5 py-3 font-bold text-white">Back to ArogyaAI</Link>
      </div>
     </div>
    </div>
  );
}
