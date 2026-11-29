import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface WavyHeaderProps {
  title?: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
  right?: ReactNode;
  children?: ReactNode;
  badge?: ReactNode;
  className?: string;
}

export default function WavyHeader({
  title,
  subtitle,
  back = true,
  onBack,
  right,
  children,
  badge,
  className = "",
}: WavyHeaderProps) {
  const nav = useNavigate();

  const handleBack = () => {
    if (onBack) onBack();
    else nav(-1);
  };

  return (
    <div className={`relative overflow-hidden bg-gradient-to-b from-[#1e5fa8] via-[#2f6fb5] to-[#4085d3] text-white ${className}`}>
      {/* Background organic light glows */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -left-10 top-1/2 h-36 w-36 -translate-y-1/2 rounded-full bg-cyan-300/15 blur-xl" />

      {/* Header Content */}
      <div className="relative z-10 px-5 pt-4 pb-10">
        <div className="flex items-center gap-3">
          {back && (
            <button
              onClick={handleBack}
              aria-label="Back"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/20 text-white backdrop-blur-md transition-all hover:bg-white/30 active:scale-95"
            >
              <ArrowLeft size={20} />
            </button>
          )}

          <div className="min-w-0 flex-1">
            {badge && <div className="mb-1">{badge}</div>}
            {title && <h1 className="truncate text-xl font-extrabold tracking-tight drop-shadow-sm">{title}</h1>}
            {subtitle && <p className="truncate text-xs font-medium text-white/90 drop-shadow-sm">{subtitle}</p>}
          </div>

          {right && <div className="shrink-0">{right}</div>}
        </div>

        {children && <div className="mt-4">{children}</div>}
      </div>

      {/* Organic Cloud Wave Shape (matching user specification) */}
      <div className="absolute -bottom-1 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none z-10">
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="relative block h-10 w-full text-[#f1f6fd]"
          fill="currentColor"
        >
          {/* Layer 1: Translucent background curve */}
          <path
            d="M0,0 C150,90 350,-40 500,45 C650,130 900,-30 1200,30 L1200,120 L0,120 Z"
            fill="rgba(241, 246, 253, 0.35)"
          />
          {/* Layer 2: Main organic wave curve matching cloud dips */}
          <path
            d="M0,25 C180,85 320,10 480,55 C640,100 820,15 980,65 C1080,95 1150,40 1200,50 L1200,120 L0,120 Z"
            fill="#f1f6fd"
          />
        </svg>
      </div>
    </div>
  );
}
