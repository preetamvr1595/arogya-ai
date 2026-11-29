import { useState, useRef } from "react";
import {
  ChevronUp,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  HeartPulse,
} from "lucide-react";
import ArogyaMotionLogo from "./ArogyaMotionLogo";
import SpeakingOrbComponent from "./SpeakingOrbComponent";
import { auth, type AuthUser } from "../services/auth";

type Step = "splash" | "intro" | "auth" | "awakening";

interface ArogyaOnboardingProps {
  onComplete: (target: "/talk" | "/") => void;
}

export default function ArogyaOnboarding({ onComplete }: ArogyaOnboardingProps) {
  const [step, setStep] = useState<Step>("splash");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("Rohit Kumar");
  const [email, setEmail] = useState("rohit.kumar@arogya.health");
  const [password, setPassword] = useState("••••••••");
  const [confirmPassword, setConfirmPassword] = useState("••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [startY, setStartY] = useState<number | null>(null);

  // Swipe gesture detection
  const handleTouchStart = (e: React.TouchEvent) => {
    setStartY(e.touches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (startY === null) return;
    const endY = e.changedTouches[0].clientY;
    const diff = startY - endY;
    if (diff > 40) {
      if (step === "splash") setStep("intro");
      else if (step === "intro") setStep("auth");
    }
    setStartY(null);
  };

  const triggerAuthSuccess = (user: AuthUser) => {
    auth.setUser(user);
    setStep("awakening");
    setTimeout(() => {
      onComplete("/talk");
    }, 1400);
  };

  const handleGoogleAuth = () => {
    triggerAuthSuccess({
      name: "Rohit Kumar",
      email: "rohit.kumar@gmail.com",
      provider: "google",
    });
  };

  const handleManualAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please fill in all required fields.");
      return;
    }
    if (authMode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError("");
    triggerAuthSuccess({
      name: authMode === "signup" ? name.trim() || "Patient" : "Rohit Kumar",
      email: email.trim(),
      provider: "email",
    });
  };

  const handleGuest = () => {
    triggerAuthSuccess({
      name: "Patient",
      email: "guest@arogya.health",
      provider: "guest",
    });
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-white text-slate-800 select-none"
    >
      {/* ─────────────────────────────────────────────────────────────
          STAGE 1: FIRST LAUNCH SCREEN (SPLASH)
          Clean white background, brand blue accents, central motion logo,
          "A new era of Healthcare is here", "SWIPE UP TO ENTER"
         ───────────────────────────────────────────────────────────── */}
      {step === "splash" && (
        <div
          className="relative flex-1 flex flex-col justify-between items-center px-6 py-10 transition-all duration-700 ease-out animate-fadeIn"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 32%, rgba(224, 242, 254, 0.75) 0%, rgba(240, 249, 255, 0.4) 45%, #ffffff 80%)",
          }}
        >
          {/* Subtle top brand pill */}
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50/80 border border-blue-100 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#0284c7] animate-ping" />
            <span className="text-[11px] font-extrabold tracking-wider text-[#0369a1] uppercase">
              Arogya AI · Clinical Voice
            </span>
          </div>

          {/* Center: Headline + Motion Logo Visual with soft blue breathing glow */}
          <div className="flex flex-col items-center justify-center my-auto text-center max-w-sm">
            {/* Center-upper Headline */}
            <div className="mb-8 space-y-1">
              <h1 className="text-3xl font-black tracking-tight text-slate-900 leading-tight">
                A new era of <br />
                <span className="bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#38bdf8] bg-clip-text text-transparent">
                  Healthcare is here
                </span>
              </h1>
              <p className="text-xs font-semibold text-slate-500 max-w-xs mx-auto">
                Next-generation voice AI for intelligent, calm & compassionate care.
              </p>
            </div>

            {/* Central Animated Logo with soft floating aura */}
            <div
              onClick={() => setStep("intro")}
              className="relative p-7 rounded-full bg-gradient-to-b from-white/90 to-blue-50/60 border border-blue-100 shadow-[0_12px_40px_rgba(14,165,233,0.18)] cursor-pointer group hover:scale-105 active:scale-95 transition-all duration-300"
            >
              <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-2xl animate-pulse pointer-events-none" />
              <ArogyaMotionLogo size={118} animated glow />
            </div>

            <div className="mt-7 flex items-center gap-1.5 text-xs font-bold text-[#0284c7]">
              <Sparkles size={14} className="text-[#0ea5e9] animate-spin" />
              <span>Voice-first clinical assistance</span>
            </div>
          </div>

          {/* Bottom: SWIPE UP TO ENTER */}
          <div
            onClick={() => setStep("intro")}
            className="flex flex-col items-center gap-2 cursor-pointer group text-slate-500 hover:text-[#0284c7] transition-all"
            aria-label="Swipe up to enter"
          >
            <div className="flex flex-col items-center -space-y-1.5 animate-bounce">
              <ChevronUp size={22} className="text-[#0284c7]" />
              <ChevronUp size={16} className="text-[#38bdf8]/70" />
            </div>
            <span className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-400 group-hover:text-[#0284c7] transition-colors">
              Swipe Up to Enter
            </span>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STAGE 2: INTRO / WELCOME SCREEN
          "A new era of Healthcare is here"
          Miniature preview of the Voice AI interface (particle animation)
          "Meet Arogya - Your personalized healthcare assistant"
         ───────────────────────────────────────────────────────────── */}
      {step === "intro" && (
        <div
          className="relative flex-1 flex flex-col justify-between items-center px-6 py-8 transition-all duration-700 ease-out animate-fadeIn"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 25%, rgba(224, 242, 254, 0.8) 0%, rgba(240, 249, 255, 0.4) 50%, #ffffff 85%)",
          }}
        >
          {/* Headline */}
          <div className="text-center pt-2 max-w-sm">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/80 px-3 py-1 text-[11px] font-bold text-[#0369a1] mb-2 shadow-sm">
              <Sparkles size={13} className="text-[#0ea5e9]" />
              <span>Intelligent Voice Companion</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 leading-snug">
              A new era of <br />
              <span className="bg-gradient-to-r from-[#0284c7] to-[#0ea5e9] bg-clip-text text-transparent">
                Healthcare is here
              </span>
            </h2>
          </div>

          {/* Miniature Voice AI Preview with 12,000 Particle WebGL Orb */}
          <div className="flex flex-col items-center justify-center my-auto py-2">
            <div
              onClick={() => setStep("auth")}
              className="relative group cursor-pointer"
            >
              {/* Soft ambient backlight halo */}
              <div className="absolute inset-0 rounded-full bg-cyan-400/30 blur-2xl animate-pulse" />
              <div className="relative p-2 rounded-full border border-cyan-500/40 bg-[#070e1e] backdrop-blur-xl shadow-2xl transition-transform group-hover:scale-105 active:scale-95">
                <SpeakingOrbComponent
                  state="listening"
                  mini
                  onClick={() => setStep("auth")}
                />
              </div>
              <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded-full bg-[#0284c7] text-white px-3 py-0.5 text-[10px] font-extrabold tracking-wide shadow-md whitespace-nowrap">
                Voice AI Engine Active
              </span>
            </div>

            {/* Meet Arogya */}
            <div className="mt-8 text-center space-y-1.5 max-w-xs">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                Meet <span className="bg-gradient-to-r from-[#0284c7] to-[#0ea5e9] bg-clip-text text-transparent">Arogya</span>
              </h3>
              <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                Your personalized healthcare assistant. Voice-first symptom assessment, certified doctors & instant care.
              </p>
            </div>
          </div>

          {/* Action to proceed to Auth */}
          <div className="w-full max-w-sm flex flex-col items-center gap-3 pb-2">
            <button
              onClick={() => setStep("auth")}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#0284c7] text-white py-3.5 px-5 font-bold text-sm shadow-[0_8px_20px_rgba(2,132,199,0.3)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer"
            >
              <span>Continue to Get Started</span>
              <ArrowRight size={16} />
            </button>

            <button
              onClick={() => setStep("auth")}
              className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 hover:text-[#0284c7] transition flex items-center gap-1 cursor-pointer"
            >
              <span>Swipe up to Proceed</span>
              <ChevronUp size={14} className="animate-bounce text-[#0284c7]" />
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STAGE 3: AUTHENTICATION SCREEN
          Continue with Google + Standard Sign In / Sign Up Form
         ───────────────────────────────────────────────────────────── */}
      {step === "auth" && (
        <div
          className="relative flex-1 flex flex-col justify-between px-6 py-6 overflow-y-auto animate-fadeIn"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 15%, rgba(224, 242, 254, 0.7) 0%, transparent 60%), #ffffff",
          }}
        >
          {/* Header */}
          <div className="text-center pt-1 mb-4">
            <div className="flex items-center justify-center gap-2 mb-2">
              <ArogyaMotionLogo size={36} animated={false} glow={false} />
              <span className="text-xl font-black tracking-tight text-slate-900">
                Arogya<span className="text-[#0284c7]">AI</span>
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900">
              {authMode === "signin" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {authMode === "signin"
                ? "Sign in to access your healthcare consultations"
                : "Join thousands receiving intelligent voice healthcare"}
            </p>
          </div>

          <div className="w-full max-w-sm mx-auto space-y-4 my-auto">
            {/* Primary Social: Continue with Google */}
            <button
              onClick={handleGoogleAuth}
              type="button"
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white border border-slate-300 py-3 px-4 font-bold text-xs text-slate-700 shadow-sm hover:bg-slate-50 active:scale-[0.98] transition cursor-pointer"
            >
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

            {/* Divider */}
            <div className="relative flex items-center justify-center my-2">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                or standard account
              </span>
            </div>

            {/* Toggle: Sign In / Sign Up */}
            <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin");
                  setError("");
                }}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  authMode === "signin"
                    ? "bg-white text-[#0284c7] shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signup");
                  setError("");
                }}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  authMode === "signup"
                    ? "bg-white text-[#0284c7] shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleManualAuth} className="space-y-3">
              {authMode === "signup" && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Full Name</label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
                    <User size={15} className="text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rohit Kumar"
                      className="w-full bg-transparent outline-none font-semibold text-slate-800"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Email Address</label>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
                  <Mail size={15} className="text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-transparent outline-none font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Password</label>
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
                  <Lock size={15} className="text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-transparent outline-none font-semibold text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {authMode === "signup" && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Confirm Password</label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
                    <Lock size={15} className="text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full bg-transparent outline-none font-semibold text-slate-800"
                    />
                  </div>
                </div>
              )}

              {/* Remember me & Forgot */}
              <div className="flex items-center justify-between text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded text-[#0284c7] focus:ring-0"
                  />
                  <span>Keep me signed in</span>
                </label>
                {authMode === "signin" && (
                  <button
                    type="button"
                    onClick={() => alert("Password reset link sent to registered email.")}
                    className="font-bold text-[#0284c7] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              {error && (
                <p className="text-[11px] font-bold text-red-600 text-center py-1 bg-red-50 rounded-lg">
                  {error}
                </p>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0ea5e9] py-3 text-center text-xs font-bold text-white shadow-md hover:brightness-105 active:scale-[0.98] transition cursor-pointer"
              >
                {authMode === "signin" ? "Sign In to Arogya" : "Create Free Account"}
              </button>
            </form>

            {/* Quick Guest Explorer */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleGuest}
                className="text-xs font-bold text-slate-500 hover:text-[#0284c7] transition"
              >
                Explore directly with Voice AI as Guest →
              </button>
            </div>
          </div>

          {/* Footer Security */}
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 pt-3">
            <ShieldCheck size={13} className="text-[#0284c7]" />
            <span>ABDM Standard Certified · End-to-End Encrypted</span>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STAGE 4: AI INITIALIZATION & AWAKENING TRANSITION
          Side-by-side glide, upward expansion, particle animation scales up
         ───────────────────────────────────────────────────────────── */}
      {step === "awakening" && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center animate-fadeIn bg-[#070e1e] text-white"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 35%, rgba(14, 165, 233, 0.28) 0%, rgba(99, 102, 241, 0.18) 55%, #070e1e 100%)",
          }}
        >
          {/* Awakening Voice AI Particle Orb focal visual */}
          <div className="relative group animate-scaleUp">
            <div className="absolute inset-0 rounded-full bg-cyan-400/40 blur-3xl animate-pulse" />
            <div className="relative p-3 rounded-full border border-cyan-500/40 bg-slate-900/90 shadow-2xl">
              <SpeakingOrbComponent state="listening" mini={false} />
            </div>
          </div>

          <div className="mt-7 space-y-2 max-w-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-cyan-400/30 px-4 py-1 text-xs font-bold text-cyan-300 shadow-sm animate-pulse">
              <HeartPulse size={15} className="text-cyan-400" />
              <span>Awakening Arogya Voice AI Engine...</span>
            </div>
            <h3 className="text-xl font-black text-white tracking-tight">
              Initializing Clinical Intelligence
            </h3>
            <p className="text-xs font-medium text-slate-300">
              Kannada, Hindi & English speech synthesis online
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
