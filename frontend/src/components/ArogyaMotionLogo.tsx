import React from "react";

export interface ArogyaMotionLogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
  glow?: boolean;
}

export default function ArogyaMotionLogo({
  size = 64,
  animated = true,
  className = "",
  glow = true,
}: ArogyaMotionLogoProps) {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Outer ambient glow halo */}
      {glow && (
        <div
          className={`absolute inset-0 rounded-full bg-gradient-to-tr from-blue-600/30 via-cyan-400/20 to-blue-400/30 blur-xl pointer-events-none ${
            animated ? "animate-pulse" : ""
          }`}
          style={{ transform: "scale(1.25)" }}
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox="0 0 420 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-full drop-shadow-[0_4px_16px_rgba(14,165,233,0.35)]"
      >
        <defs>
          {/* Main 'A' deep blue to electric blue gradient */}
          <linearGradient id="arogya-a-grad" x1="60" y1="360" x2="340" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="45%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>

          {/* Left leg shadow overlay for 3D depth */}
          <linearGradient id="arogya-left-leg" x1="100" y1="360" x2="220" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0369a1" />
            <stop offset="70%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>

          {/* Right leg deep navy gradient */}
          <linearGradient id="arogya-right-leg" x1="220" y1="90" x2="360" y2="360" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="60%" stopColor="#0369a1" />
            <stop offset="100%" stopColor="#075985" />
          </linearGradient>

          {/* Orbital swoosh dynamic cyan ribbon */}
          <linearGradient id="arogya-swoosh-grad" x1="30" y1="280" x2="380" y2="280" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#0ea5e9" />
            <stop offset="70%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.8" />
          </linearGradient>

          {/* ECG heartbeat neon line gradient */}
          <linearGradient id="arogya-ecg-grad" x1="120" y1="260" x2="300" y2="260" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#e0f2fe" />
          </linearGradient>

          {/* Neon laser travel highlight */}
          <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <style>{`
          @keyframes ecg-flow {
            0% { stroke-dashoffset: 240; }
            100% { stroke-dashoffset: 0; }
          }
          @keyframes wave-pulse-1 {
            0%, 100% { opacity: 0.35; transform: scale(0.96); }
            50% { opacity: 1; transform: scale(1.02); }
          }
          @keyframes wave-pulse-2 {
            0%, 100% { opacity: 0.25; transform: scale(0.94); }
            50% { opacity: 0.95; transform: scale(1.04); }
          }
          @keyframes wave-pulse-3 {
            0%, 100% { opacity: 0.15; transform: scale(0.92); }
            50% { opacity: 0.9; transform: scale(1.06); }
          }
          @keyframes cross-breathe {
            0%, 100% { transform: scale(1); filter: drop-shadow(0 0 2px #38bdf8); }
            50% { transform: scale(1.08); filter: drop-shadow(0 0 8px #38bdf8); }
          }
          @keyframes swoosh-shimmer {
            0% { stroke-dashoffset: 400; }
            100% { stroke-dashoffset: 0; }
          }
          .motion-ecg {
            stroke-dasharray: 240;
            animation: ecg-flow 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          }
          .motion-wave-1 {
            animation: wave-pulse-1 1.8s ease-in-out infinite;
            transform-origin: 290px 185px;
          }
          .motion-wave-2 {
            animation: wave-pulse-2 1.8s ease-in-out infinite 0.25s;
            transform-origin: 290px 185px;
          }
          .motion-wave-3 {
            animation: wave-pulse-3 1.8s ease-in-out infinite 0.5s;
            transform-origin: 290px 185px;
          }
          .motion-cross {
            animation: cross-breathe 2.4s ease-in-out infinite;
            transform-origin: 285px 125px;
          }
          .motion-swoosh {
            stroke-dasharray: 500;
            animation: swoosh-shimmer 3.5s linear infinite;
          }
        `}</style>

        {/* 1. Letter 'A' Left Leg */}
        <path
          d="M 215 88 L 115 345 C 111 355 102 360 90 360 L 68 360 C 56 360 49 348 55 338 L 180 82 C 188 64 206 52 226 52 C 238 52 248 58 254 68 L 268 96 L 215 88 Z"
          fill="url(#arogya-left-leg)"
        />

        {/* 2. Letter 'A' Right Leg */}
        <path
          d="M 226 52 C 242 52 256 62 263 76 L 368 338 C 373 349 365 360 353 360 L 328 360 C 316 360 306 353 301 342 L 235 180 L 195 275 L 215 88 L 226 52 Z"
          fill="url(#arogya-right-leg)"
        />

        {/* 3. Center Crossbar Structure */}
        <path
          d="M 148 260 L 285 260"
          stroke="#0369a1"
          strokeWidth="28"
          strokeLinecap="round"
        />

        {/* 4. Active ECG Heartbeat Line running through the center bar */}
        <path
          d="M 125 260 L 175 260 L 186 242 L 198 288 L 212 220 L 225 296 L 236 248 L 246 260 L 298 260"
          stroke="url(#arogya-ecg-grad)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={animated ? "motion-ecg" : ""}
          filter={glow ? "url(#neon-glow)" : undefined}
        />

        {/* 5. Medical Cross '+' floating at the top right of the apex */}
        <g className={animated ? "motion-cross" : ""}>
          {/* Vertical Bar */}
          <rect
            x="276"
            y="98"
            width="18"
            height="54"
            rx="9"
            fill="#0ea5e9"
            filter={glow ? "url(#neon-glow)" : undefined}
          />
          {/* Horizontal Bar */}
          <rect
            x="258"
            y="116"
            width="54"
            height="18"
            rx="9"
            fill="#0ea5e9"
            filter={glow ? "url(#neon-glow)" : undefined}
          />
          {/* Subtle white center highlight */}
          <circle cx="285" cy="125" r="5" fill="#f0f9ff" />
        </g>

        {/* 6. Voice AI Sound Waves (3 acoustic radar concentric arcs) */}
        {/* Wave 1 - Inner */}
        <path
          d="M 326 150 A 42 42 0 0 1 326 215"
          stroke="#38bdf8"
          strokeWidth="8"
          strokeLinecap="round"
          className={animated ? "motion-wave-1" : ""}
        />
        {/* Wave 2 - Middle */}
        <path
          d="M 344 136 A 65 65 0 0 1 344 228"
          stroke="#0ea5e9"
          strokeWidth="8"
          strokeLinecap="round"
          className={animated ? "motion-wave-2" : ""}
        />
        {/* Wave 3 - Outer */}
        <path
          d="M 364 122 A 90 90 0 0 1 364 242"
          stroke="#0284c7"
          strokeWidth="8"
          strokeLinecap="round"
          className={animated ? "motion-wave-3" : ""}
        />

        {/* 7. Orbital Swoosh Ribbon wrapping from bottom-left around to the right */}
        <path
          d="M 45 285 C 42 335 105 358 190 325 C 275 292 342 225 365 198"
          stroke="url(#arogya-swoosh-grad)"
          strokeWidth="15"
          strokeLinecap="round"
          fill="none"
          className={animated ? "motion-swoosh" : ""}
          filter={glow ? "url(#neon-glow)" : undefined}
        />
        {/* Swoosh Inner Bright Highlight Edge */}
        <path
          d="M 52 284 C 55 330 115 348 190 318 C 265 288 335 228 355 204"
          stroke="#e0f2fe"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
          opacity="0.9"
        />
      </svg>
    </div>
  );
}
