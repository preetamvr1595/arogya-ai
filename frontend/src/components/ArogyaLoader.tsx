import React, { useEffect, useState } from "react";
import ArogyaMotionLogo from "./ArogyaMotionLogo";

export interface ArogyaLoaderProps {
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
  size?: number;
  className?: string;
}

const DEFAULT_MESSAGES = [
  "Connecting to Arogya Healthcare Engine...",
  "Calibrating clinical diagnostic nodes...",
  "Querying verified healthcare network...",
  "Synthesizing voice & symptom telemetry...",
];

export default function ArogyaLoader({
  label,
  sublabel,
  fullScreen = false,
  size = 88,
  className = "",
}: ArogyaLoaderProps) {
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    if (label) return;
    const timer = setInterval(() => {
      setMsgIdx((prev) => (prev + 1) % DEFAULT_MESSAGES.length);
    }, 2400);
    return () => clearInterval(timer);
  }, [label]);

  const displayLabel = label || DEFAULT_MESSAGES[msgIdx];

  const content = (
    <div className={`flex flex-col items-center justify-center text-center p-6 select-none ${className}`}>
      {/* Motion Graphics Animated Logo with glowing lens */}
      <div className="relative group">
        {/* Subtle background radar ring */}
        <div className="absolute inset-0 rounded-full border border-cyan-500/30 animate-ping opacity-30" style={{ transform: "scale(1.4)" }} />
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-500/20 to-blue-600/20 blur-2xl animate-pulse" />
        
        {/* Center lens */}
        <div className="relative p-3 rounded-full bg-slate-900/80 border border-cyan-500/40 backdrop-blur-xl shadow-[0_0_30px_rgba(14,165,233,0.3)]">
          <ArogyaMotionLogo size={size} animated glow />
        </div>
      </div>

      {/* Rotating status pill and message */}
      <div className="mt-5 space-y-2 max-w-xs">
        <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 border border-cyan-400/30 px-3.5 py-1 text-xs font-bold text-cyan-300 shadow-sm animate-pulse">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping" />
          <span>Arogya Connect Live</span>
        </div>

        <p className="text-sm font-semibold text-slate-100 tracking-wide transition-all duration-300">
          {displayLabel}
        </p>

        {sublabel && (
          <p className="text-xs text-slate-400 font-medium">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#07070c]/90 backdrop-blur-md animate-fadeIn">
        {content}
      </div>
    );
  }

  return content;
}
