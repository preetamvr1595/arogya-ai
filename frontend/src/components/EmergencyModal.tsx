import { MessageCircle, PhoneCall, ShieldAlert, X, HeartPulse } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { aidFor } from "../services/firstAid";
import { helpMessage, prefs } from "../services/prefs";
import { useSession } from "../stores/session";

export default function EmergencyModal({ reasons, consented, declined, onYes, onNo, onClose }: {
  reasons: string[]; consented: boolean; declined?: boolean; onYes: () => void; onNo: () => void; onClose: () => void;
  demoSafe?: boolean; setDemoSafe?: (v: boolean) => void;
}) {
  const [tapped, setTapped] = useState(false);
  const contact = prefs.contact();
  const loc = useSession((x) => x.location);
  const alertContact = (via: "sms" | "wa") => {
    const send = (lat?: number, lng?: number) => {
      const body = encodeURIComponent(helpMessage(lat, lng, reasons));
      const phone = contact!.phone.replace(/[^\d+]/g, "");
      window.open(via === "sms" ? `sms:${phone}?body=${body}` : `https://wa.me/${phone.replace("+", "")}?text=${body}`, "_blank");
    };
    if (loc) return send(loc.lat, loc.lng);
    if (!navigator.geolocation) return send();
    navigator.geolocation.getCurrentPosition((p) => send(p.coords.latitude, p.coords.longitude), () => send(), { timeout: 6000 });
  };
  return (
    <div className="absolute inset-0 z-[1000] flex items-end justify-center bg-black/60 p-3 sm:items-center overflow-hidden" role="alertdialog" aria-modal="true" aria-label="Emergency assistance">
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 text-emergency"><ShieldAlert size={28} /><h2 className="text-xl font-bold">Emergency Medical Assistance</h2></div>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-slate-100"><X size={20} /></button>
        </div>
        {reasons.length > 0 && <p className="mt-2 text-sm text-slate-600">Warning signs reported: <b>{reasons.join(", ")}</b></p>}
        <p className="mt-3 text-base">This requires immediate medical attention. Arogya Connect is initiating priority connection to <b>112 Emergency Dispatch</b>.</p>
        {!consented ? (
          <div className="mt-4 grid gap-2">
            <button onClick={onYes} className="flex items-center justify-center gap-2 rounded-2xl bg-emergency px-4 py-4 text-lg font-bold text-white shadow-lg active:scale-95 transition"><PhoneCall /> Yes, Connect to 112 Emergency</button>
            <button onClick={onNo} className="rounded-2xl border border-slate-300 px-4 py-3 font-medium">No, continue consultation</button>
            <p className="text-center text-xs text-slate-500">You can also say "yes" or "no" via voice.</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-2">
            <a href="tel:112" onClick={() => setTapped(true)} className="flex items-center justify-center gap-2 rounded-2xl bg-emergency px-4 py-4 text-lg font-bold text-white shadow-xl hover:brightness-110 active:scale-95 transition">
              <PhoneCall /> Dial 112 Emergency Hotline
            </a>
            <p className="text-sm text-slate-600">Connecting to national emergency services. Stay on the line to confirm your location.</p>
          </div>
        )}
        {consented && (
          <div className="mt-4 rounded-2xl bg-amber-50 border border-amber-200/80 p-3 text-amber-950">
            <p className="flex items-center gap-2 font-bold text-amber-900"><HeartPulse size={18} /> Immediate First-Aid Guidance</p>
            {aidFor(reasons).map((a) => (
              <div key={a.key} className="mt-2"><p className="text-sm font-semibold">{a.title}</p>
                <ul className="list-disc pl-5 text-sm">{a.steps.map((x) => <li key={x}>{x}</li>)}</ul></div>))}
            <p className="mt-2 text-xs text-amber-700/80 font-medium">Standard Clinical First-Aid Protocol.</p>
          </div>
        )}
        {consented && (
          <div className="mt-3 rounded-2xl border border-line p-3">
            {contact ? (<>
              <p className="text-sm font-semibold">Alert Emergency Contact: {contact.name}</p>
              <p className="text-xs text-muted">Sends live GPS coordinates and emergency warning summary.</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button onClick={() => alertContact("sms")} className="rounded-xl bg-white py-2 text-sm font-semibold ring-1 ring-slate-300">SMS Alert</button>
                <button onClick={() => alertContact("wa")} className="flex items-center justify-center gap-1 rounded-xl bg-white py-2 text-sm font-semibold ring-1 ring-slate-300"><MessageCircle size={14} /> WhatsApp Alert</button>
              </div></>) : <p className="text-sm text-muted">Add a trusted contact in <Link to="/me" onClick={onClose} className="font-semibold text-primary underline">My profile</Link> to alert family in an emergency.</p>}
          </div>
        )}
        {declined && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">Direct dialing postponed. You can dial 112 at any moment.</p>}
      </div>
    </div>
  );
}
