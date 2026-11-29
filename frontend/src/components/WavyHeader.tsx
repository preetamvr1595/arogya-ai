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
    <div className={`relative w-full overflow-hidden bg-gradient-to-b from-[#1b5596] via-[#256bb8] to-[#3b85db] text-white ${className}`}>
      {/* Background organic light glows */}
      <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10 blur-xl" />
      <div className="pointer-events-none absolute -left-10 bottom-6 h-32 w-32 rounded-full bg-sky-200/15 blur-lg" />

      {/* Header Content */}
      <div className="relative z-10 px-4 pt-3.5 pb-9">
        <div className="flex items-center gap-2.5">
          {back && (
            <button
              onClick={handleBack}
              aria-label="Back"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20 text-white backdrop-blur-md active:scale-95 transition"
            >
              <ArrowLeft size={18} />
            </button>
          )}

          <div className="min-w-0 flex-1">
            {badge && <div className="mb-0.5">{badge}</div>}
            {title && <h1 className="truncate text-lg font-black tracking-tight drop-shadow-sm">{title}</h1>}
            {subtitle && <p className="truncate text-xs font-medium text-white/90 drop-shadow-sm">{subtitle}</p>}
          </div>

          {right && <div className="shrink-0">{right}</div>}
        </div>

        {children && <div className="mt-3">{children}</div>}
      </div>

      {/* Organic Cloud Wave Shape (matching user specification) */}
      <div className="absolute -bottom-0.5 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none z-10">
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="relative block h-7 w-full text-[#f4f8fe]"
          fill="currentColor"
        >
          {/* Layer 1: Translucent background curve */}
          <path
            d="M0,0 C150,90 350,-40 500,45 C650,130 900,-30 1200,30 L1200,120 L0,120 Z"
            fill="rgba(244, 248, 254, 0.4)"
          />
          {/* Layer 2: Main organic wave curve matching cloud dips */}
          <path
            d="M0,25 C180,85 320,10 480,55 C640,100 820,15 980,65 C1080,95 1150,40 1200,50 L1200,120 L0,120 Z"
            fill="#f4f8fe"
          />
        </svg>
      </div>
    </div>
  );
}
