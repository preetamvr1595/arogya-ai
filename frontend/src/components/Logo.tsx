import React from "react";
import ArogyaMotionLogo from "./ArogyaMotionLogo";

export interface LogoProps {
  size?: number;
  variant?: "icon" | "full" | "motion";
  showText?: boolean;
  className?: string;
}

export default function Logo({
  size = 32,
  variant = "motion",
  showText = false,
  className = "",
}: LogoProps) {
  if (variant === "full" || showText) {
    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <ArogyaMotionLogo size={size} animated glow />
        <div className="h-6 w-px bg-slate-700/80 mx-0.5" />
        <div className="flex flex-col text-left leading-tight">
          <span className="font-black text-sm tracking-tight text-white flex items-center">
            Arogya<span className="text-cyan-400 ml-0.5">Connect</span>
          </span>
          <span className="text-[9px] font-bold text-slate-400 tracking-wider uppercase">
            AI Healthcare
          </span>
        </div>
      </div>
    );
  }

  if (variant === "icon") {
    return (
      <img
        src="/logo-icon.png"
        alt="Arogya Connect Logo"
        width={size}
        height={size}
        className={`inline-block object-contain drop-shadow-[0_2px_10px_rgba(14,165,233,0.3)] ${className}`}
      />
    );
  }

  return (
    <ArogyaMotionLogo
      size={size}
      animated
      glow
      className={className}
    />
  );
}
