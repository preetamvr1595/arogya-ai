import { Mic, Square } from "lucide-react";
import type { Phase } from "../stores/session";

export default function VoiceOrb({ phase, onClick, big }: { phase: Phase; onClick: () => void; big?: boolean }) {
  const active = phase === "listening";
  const label = { idle: "Tap to speak", listening: "Listening... tap to stop", thinking: "Thinking...", speaking: "Speaking - tap to interrupt" }[phase];
  const size = big ? "h-32 w-32" : "h-20 w-20";
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        {(active || phase === "speaking") && <span className="pulse-ring absolute inset-0 rounded-full bg-accent/40" />}
        <button onClick={onClick} aria-label={label} className={`relative grid ${size} place-items-center rounded-full bg-primary text-white shadow-xl transition active:scale-95 hover:bg-primary-dark`}>
          {active ? <Square size={big ? 44 : 30} fill="white" /> : <Mic size={big ? 46 : 32} />}
        </button>
      </div>
      <div className="flex h-9 items-end gap-1" aria-hidden>
        {(active || phase === "speaking") ? [0, 1, 2, 3, 4, 5, 6].map((i) => <span key={i} className="wave-bar" style={{ animationDelay: `${i * 0.12}s` }} />) : null}
      </div>
      <p className="text-base font-medium text-muted" role="status">{label}</p>
    </div>
  );
}
