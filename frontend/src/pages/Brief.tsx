import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Printer, Share2 } from "lucide-react";
import { useSession } from "../stores/session";
import PageHeader from "../components/PageHeader";

export default function Brief() {
  const S = useSession();
  const [done, setDone] = useState("");
  const symptoms: any[] = S.state.symptoms ?? [];
  const temp = S.state.measurements?.temperature_f;
  const meds: string[] = S.state.medications ?? [];
  const when = new Date().toLocaleString();
  const text = [
    `Arogya Connect health brief - ${when}`,
    `Symptoms: ${symptoms.map((s) => s.name + (s.onset ? ` (since ${s.onset})` : "")).join(", ") || "none recorded"}`,
    temp ? `Temperature reported: ${temp} F` : "",
    meds.length ? `Medicines mentioned: ${meds.join(", ")}` : "",
    `Safety flags: ${(S.state.warning_signals ?? []).join(", ") || "none"}`,
    `Urgency (rule-based): ${S.urgency}`,
    "Self-reported by the patient. Not a diagnosis.",
  ].filter(Boolean).join("\n");
  const share = async () => {
    try { if (navigator.share) { await navigator.share({ title: "Health brief", text }); return; } } catch { /* cancelled */ }
    await navigator.clipboard.writeText(text); setDone("Copied");
  };
  if (!symptoms.length) return (
    <div><PageHeader title="Health brief" back={false} /><div className="p-5"><p className="text-muted">Nothing to show yet. <Link to="/talk" className="font-semibold text-primary underline">Talk to Arogya Connect</Link> about your symptoms first.</p></div></div>
  );
  return (
    <div className="pb-28"><PageHeader title="Health brief" subtitle="Show this to your doctor" back={false} />
     <div className="flex flex-col gap-4 p-4">
      <p className="text-sm text-muted">A one-page summary of what you told Arogya Connect, to show a doctor so you don't repeat yourself.</p>
      <article className="rounded-3xl bg-white p-5 ring-1 ring-line card-shadow">
        <p className="text-xs text-muted">{when}</p>
        <h2 className="mt-1 text-lg">Reported symptoms</h2>
        <ul className="mt-1 list-disc pl-5">{symptoms.map((s) => <li key={s.name}><b>{s.name}</b>{s.onset ? ` - since ${s.onset}` : ""}</li>)}</ul>
        {temp && <p className="mt-3"><b>Temperature:</b> {temp} °F</p>}
        {meds.length > 0 && <p className="mt-1"><b>Medicines mentioned:</b> {meds.join(", ")}</p>}
        <p className="mt-1"><b>Safety flags:</b> {(S.state.warning_signals ?? []).join(", ") || "none"}</p>
        <p className="mt-1"><b>Urgency (rule-based):</b> {S.urgency}</p>
        <p className="mt-4 border-t border-line pt-2 text-xs text-muted">Self-reported by the patient through Arogya Connect. This is not a diagnosis.</p>
      </article>
      <div className="no-print grid grid-cols-3 gap-2">
        <button onClick={() => window.print()} className="flex items-center justify-center gap-1 rounded-full bg-white py-3 font-bold ring-1 ring-slate-300"><Printer size={16} /> Print</button>
        <button onClick={async () => { await navigator.clipboard.writeText(text); setDone("Copied"); }} className="flex items-center justify-center gap-1 rounded-full bg-white py-3 font-bold ring-1 ring-slate-300"><Copy size={16} /> Copy</button>
        <button onClick={share} className="flex items-center justify-center gap-1 rounded-full bg-primary py-3 font-bold text-white"><Share2 size={16} /> Share</button>
      </div>
      {done && <p role="status" className="text-sm font-semibold text-success">{done}</p>}
     </div>
    </div>
  );
}
