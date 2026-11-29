import { useState, useRef } from "react";
import { Sparkles, ChevronUp, ArrowRight, ShieldCheck, HeartPulse } from "lucide-react";
import SpeakingOrbComponent from "./SpeakingOrbComponent";
import Logo from "./Logo";

interface ArogyaSplashProps {
  onEnter: (target?: "/" | "/talk") => void;
}

export default function ArogyaSplash({ onEnter }: ArogyaSplashProps) {
  const [transitioning, setTransitioning] = useState(false);
  const [targetPath, setTargetPath] = useState<"/" | "/talk">("/talk");
  const [startY, setStartY] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const triggerEnter = (path: "/" | "/talk" = "/talk") => {
    if (transitioning) return;
    setTargetPath(path);
    setTransitioning(true);
    setTimeout(() => {
      onEnter(path);
    }, 800);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartY(e.touches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (startY === null) return;
    const endY = e.changedTouches[0].clientY;
    const diff = startY - endY;
    if (diff > 45) {
      // Swiped up -> Enter Voice AI
      triggerEnter("/talk");
    }
    setStartY(null);
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#070e1e] text-white px-5 py-6 transition-all duration-700 ease-out select-none ${
        transitioning
          ? "-translate-y-full opacity-0 scale-95 pointer-events-none"
          : "translate-y-0 opacity-100 scale-100"
      }`}
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 18%, rgba(14, 165, 233, 0.22) 0%, transparent 55%), radial-gradient(circle at 80% 80%, rgba(99, 102, 241, 0.18) 0%, transparent 60%)",
      }}
    >
      {/* Top Section: Brand & Note */}
      <header className="flex flex-col items-center gap-3 pt-3 text-center">
        <div className="flex items-center gap-2.5">
          <Logo size={42} />
          <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent">
            Arogya<span className="text-cyan-400">Connect</span>
          </span>
        </div>

        {/* Note: "A new era of Healthcare is here" */}
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-cyan-300 border border-cyan-400/30 backdrop-blur-md shadow-[0_0_15px_rgba(6,182,212,0.25)] animate-pulse">
          <Sparkles size={14} className="text-cyan-400 shrink-0" />
          <span>A new era of Healthcare is here</span>
        </div>
      </header>

      {/* Center Section: Miniature Voice AI + Introduction */}
      <main className="flex flex-col items-center justify-center text-center my-auto py-2">
        {/* Miniature voice AI design with glow halo */}
        <div className="relative group cursor-pointer" onClick={() => triggerEnter("/talk")}>
          <div className="absolute inset-0 rounded-full bg-cyan-500/20 blur-2xl animate-pulse" />
          <div className="relative p-1 rounded-full border border-cyan-500/30 bg-slate-900/60 backdrop-blur-xl shadow-2xl">
            <SpeakingOrbComponent state="listening" mini onClick={() => triggerEnter("/talk")} />
          </div>
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-cyan-500/30 border border-cyan-400/50 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200 tracking-wide backdrop-blur-sm whitespace-nowrap">
            Voice AI Ready
          </span>
        </div>

        {/* Meet Arogya Text */}
        <div className="mt-7 space-y-1.5 max-w-xs">
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-center gap-1.5">
            Meet <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">Arogya</span>
          </h1>
          <p className="text-xs font-medium text-slate-300 leading-relaxed">
            Your personalized healthcare assistant. Voice-first symptom assessment, certified doctors & instant care.
          </p>
        </div>

        {/* Swipe up to enter indicator */}
        <button
          onClick={() => triggerEnter("/talk")}
          className="mt-6 flex flex-col items-center gap-1 text-slate-400 hover:text-cyan-300 transition-colors group cursor-pointer"
          aria-label="Swipe up to enter"
        >
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyan-400/90 group-hover:tracking-wider transition-all">
            Swipe Up to Enter
          </span>
          <div className="flex flex-col items-center -space-y-1 animate-bounce">
            <ChevronUp size={18} className="text-cyan-400" />
            <ChevronUp size={14} className="text-cyan-500/70" />
          </div>
        </button>
      </main>

      {/* Bottom Section: Google Sign In & Manual Auth */}
      <footer className="w-full max-w-sm mx-auto flex flex-col gap-2.5 pb-2">
        {/* Continue with Google */}
        <button
          onClick={() => triggerEnter("/")}
          className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white text-slate-900 py-3 px-4 font-bold text-xs shadow-lg hover:bg-slate-50 active:scale-[0.98] transition cursor-pointer"
        >
          {/* Official Google G Logo */}
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        {/* Enter Dashboard & Start Voice AI */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => triggerEnter("/")}
            className="flex-1 rounded-2xl bg-slate-800/90 border border-slate-700 py-3 text-center text-xs font-bold text-slate-200 hover:bg-slate-700 active:scale-[0.98] transition cursor-pointer"
          >
            Dashboard
          </button>
          <button
            onClick={() => triggerEnter("/talk")}
            className="flex-1 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 py-3 text-center text-xs font-bold text-white shadow-md hover:from-cyan-500 hover:to-blue-500 active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>Voice AI</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <p className="text-[10px] text-slate-400 text-center mt-1">
          If you are new, sign up manually or explore instantly with voice.
        </p>

        {/* Security assurance */}
        <div className="flex items-center justify-center gap-1.5 text-[9px] text-cyan-400/80 pt-1">
          <ShieldCheck size={12} />
          <span>ABDM Compliant · 100% Clinical Safety First</span>
        </div>
      </footer>

      {/* Transition loading overlay */}
      {transitioning && (
        <div className="fixed inset-0 z-50 bg-[#070e1e]/90 backdrop-blur-md flex flex-col items-center justify-center gap-4 text-center animate-fadeIn">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-cyan-500/20 border-t-cyan-400 animate-spin" />
            <HeartPulse className="absolute inset-0 m-auto text-cyan-400 animate-pulse" size={24} />
          </div>
          <div>
            <p className="text-sm font-extrabold text-white">Starting Voice AI Assistant...</p>
            <p className="text-xs text-cyan-300/80 mt-0.5">Kannada, Hindi & English ready</p>
          </div>
        </div>
      )}
    </div>
  );
}
