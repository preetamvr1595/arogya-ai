import { BadgeCheck, Clock, FlaskConical, Home, MapPin } from "lucide-react";
import type { Provider } from "../services/api";

const initials = (n: string) => n.replace(/^Demo\s+/, "").replace(/^Dr\.?\s+/, "").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export default function ProviderCard({ p, index, selected, onPick }: { p: Provider; index: number; selected: boolean; onPick: () => void }) {
  return (
    <button onClick={onPick} aria-pressed={selected} className={`w-full rounded-3xl p-3 text-left transition card-shadow ${selected ? "bg-surface ring-2 ring-primary" : "bg-white ring-1 ring-line"}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-white">{p.kind === "doctor" ? initials(p.name) : "H"}</span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-primary-dark">#{index + 1} · {p.kind}</p>
          <p className="truncate font-bold leading-tight">{p.name}</p>
          <p className="text-sm text-muted">{p.specialty}</p>
        </div>
        <div className="flex flex-col items-end gap-1 text-[11px]">
          {p.is_demo ? <span className="flex items-center gap-1 rounded-full bg-warn-bg px-2 py-0.5 font-bold text-warn"><FlaskConical size={11} /> Demo</span>
            : p.verified && <span className="flex items-center gap-1 rounded-full bg-success-bg px-2 py-0.5 font-bold text-success"><BadgeCheck size={11} /> Verified</span>}
          {p.home_visit && <span className="flex items-center gap-1 rounded-full bg-info-bg px-2 py-0.5 font-bold text-info"><Home size={11} /> Home visit</span>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {p.distance_km != null && <span className="flex items-center gap-1"><MapPin size={13} /> {p.distance_km} km</span>}
        {p.eta_min != null && <span className="flex items-center gap-1"><Clock size={13} /> ~{p.eta_min} min</span>}
        <span>{p.languages}</span>
      </div>
    </button>
  );
}
