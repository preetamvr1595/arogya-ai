import { useState } from "react";
import {
  ChevronUp,
  ArrowRight,
  ShieldCheck,
  Lock,
  Mail,
  User,
  UserPlus,
  Eye,
  EyeOff,
  Sparkles,
  HeartPulse,
} from "lucide-react";
import Logo from "./Logo";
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
    }, 1200);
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

  // Reusable background with fluid corner waves and subtle medical cross watermarks
  const DecorativeWaves = () => (
    <>
      {/* Top Left Organic Fluid Sky Wave */}
      <div className="absolute -top-12 -left-12 w-64 h-64 pointer-events-none z-0">
        <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
          <path
            d="M0,0 C90,20 150,75 170,165 C130,185 60,110 0,135 Z"
            fill="rgba(224, 242, 254, 0.75)"
          />
          <path
            d="M0,0 C65,15 115,55 135,125 C100,145 45,95 0,110 Z"
            fill="rgba(186, 230, 253, 0.45)"
          />
        </svg>
      </div>

      {/* Medical Cross Watermarks */}
      <div className="absolute top-6 right-8 text-sky-200/80 font-black text-3xl pointer-events-none select-none z-0">
        +
      </div>
      <div className="absolute top-40 left-3 text-sky-200/50 font-black text-2xl pointer-events-none select-none z-0">
        +
      </div>
      <div className="absolute bottom-20 right-10 text-sky-200/80 font-black text-3xl pointer-events-none select-none z-0">
        +
      </div>

      {/* Bottom Organic Fluid Sky Wave */}
      <div className="absolute -bottom-1 -left-2 -right-2 h-36 pointer-events-none z-0 overflow-hidden">
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="w-full h-full">
          <path
            d="M0,75 C90,25 180,85 270,45 C330,15 370,40 400,25 L400,120 L0,120 Z"
            fill="rgba(224, 242, 254, 0.85)"
          />
          <path
            d="M0,90 C110,50 200,105 290,65 C350,40 380,65 400,50 L400,120 L0,120 Z"
            fill="rgba(186, 230, 253, 0.6)"
          />
        </svg>
      </div>
    </>
  );

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-white text-slate-800 select-none"
    >
      {/* ─────────────────────────────────────────────────────────────
          STAGE 1: FIRST LAUNCH SCREEN (MATCHING REFERENCE DESIGN)
          White background, soft sky-blue corner waves, medical crosses,
          centered Arogya Connect motion logo, headline, SWIPE UP TO ENTER
         ───────────────────────────────────────────────────────────── */}
      {step === "splash" && (
        <div className="relative flex-1 flex flex-col justify-between items-center px-6 py-10 transition-all duration-700 ease-out animate-fadeIn">
          <DecorativeWaves />

          {/* Top brand pill */}
          <div className="relative z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50/90 border border-blue-100 shadow-sm mt-1">
            <span className="h-2 w-2 rounded-full bg-[#0284c7] animate-ping" />
            <span className="text-[11px] font-extrabold tracking-wider text-[#0369a1] uppercase">
              Arogya Connect · Voice AI
            </span>
          </div>

          {/* Center: Headline + Motion Logo */}
          <div className="relative z-10 flex flex-col items-center justify-center my-auto text-center max-w-sm">
            <div className="mb-7 space-y-1">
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

            {/* Central Animated Logo */}
            <div
              onClick={() => setStep("intro")}
              className="relative p-7 rounded-full bg-white/90 border border-blue-100 shadow-[0_12px_40px_rgba(14,165,233,0.18)] cursor-pointer group hover:scale-105 active:scale-95 transition-all duration-300"
            >
              <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-2xl animate-pulse pointer-events-none" />
              <ArogyaMotionLogo size={118} animated glow />
            </div>

            <div className="mt-7 flex items-center gap-1.5 text-xs font-bold text-[#0284c7]">
              <Sparkles size={14} className="text-[#0ea5e9] animate-spin" />
              <span>Voice-first clinical assistance</span>
            </div>
          </div>

          {/* Bottom: SWIPE UP TO ENTER & Footer */}
          <div className="relative z-10 flex flex-col items-center gap-4">
            <div
              onClick={() => setStep("intro")}
              className="flex flex-col items-center gap-1.5 cursor-pointer group text-slate-500 hover:text-[#0284c7] transition-all"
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

            {/* Bottom brand footer */}
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 pt-1">
              <ShieldCheck size={16} className="text-[#0284c7]" />
              <span>Your Health. Our Priority.</span>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STAGE 2: INTRO / WELCOME SCREEN
          Miniature voice AI preview with crisp dark particles on light background
         ───────────────────────────────────────────────────────────── */}
      {step === "intro" && (
        <div className="relative flex-1 flex flex-col justify-between items-center px-6 py-8 transition-all duration-700 ease-out animate-fadeIn">
          <DecorativeWaves />

          {/* Headline */}
          <div className="relative z-10 text-center pt-2 max-w-sm">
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

          {/* Miniature Voice AI Preview with dark particles on light background */}
          <div className="relative z-10 flex flex-col items-center justify-center my-auto py-2">
            <div
              onClick={() => setStep("auth")}
              className="relative group cursor-pointer"
            >
              {/* Soft ambient backlight halo */}
              <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-2xl animate-pulse" />
              <div className="relative p-2 rounded-full border border-blue-200/90 bg-white/95 backdrop-blur-xl shadow-2xl transition-transform group-hover:scale-105 active:scale-95">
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

            {/* Meet Arogya Connect */}
            <div className="mt-8 text-center space-y-1.5 max-w-xs">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                Meet <span className="bg-gradient-to-r from-[#0284c7] to-[#0ea5e9] bg-clip-text text-transparent">Arogya Connect</span>
              </h3>
              <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                Your personalized healthcare assistant. Voice-first symptom assessment, certified doctors & instant care.
              </p>
            </div>
          </div>

          {/* Action to proceed to Auth */}
          <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-3 pb-2">
            <button
              onClick={() => setStep("auth")}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#0284c7] text-white py-3.5 px-6 font-bold text-sm shadow-[0_8px_20px_rgba(2,132,199,0.3)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer"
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
          STAGE 3: AUTHENTICATION SCREEN (EXACT MATCH TO ATTACHED IMAGE 2)
          Top-left / bottom fluid waves, medical crosses, Arogya Connect logo,
          "Welcome back", Continue with Google, OR divider, Sign In / Sign Up toggle,
          Form with mail/lock icons, Keep me signed in / Forgot password,
          Sign In to Arogya Connect pill button, Guest entry, Your Health Our Priority
         ───────────────────────────────────────────────────────────── */}
      {step === "auth" && (
        <div className="relative flex-1 flex flex-col justify-between px-6 py-6 overflow-y-auto animate-fadeIn">
          <DecorativeWaves />

          {/* Top Brand & Headline */}
          <div className="relative z-10 text-center pt-2 mb-3">
            <div className="flex items-center justify-center gap-2.5 mb-2">
              <Logo size={36} />
              <span className="text-2xl font-black tracking-tight text-slate-900">
                Arogya<span className="text-[#0284c7]"> Connect</span>
              </span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">
              {authMode === "signin" ? "Welcome back" : "Create Account"}
            </h1>
            <p className="text-xs font-semibold text-slate-500 mt-1">
              {authMode === "signin"
                ? "Sign in to access your healthcare consultations"
                : "Join thousands receiving intelligent voice healthcare"}
            </p>
          </div>

          <div className="relative z-10 w-full max-w-sm mx-auto space-y-4 my-auto">
            {/* Primary Social: Continue with Google (Exact style as reference image) */}
            <button
              onClick={handleGoogleAuth}
              type="button"
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white border border-slate-200 py-3.5 px-4 font-bold text-sm text-slate-800 shadow-sm hover:bg-slate-50 active:scale-[0.98] transition cursor-pointer"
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

            {/* OR Divider (Exact style as reference image) */}
            <div className="relative flex items-center justify-center my-3">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                OR
              </span>
            </div>

            {/* Segmented Pill Toggle (Exact style as reference image) */}
            <div className="grid grid-cols-2 rounded-2xl border border-slate-200 p-1 bg-white">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin");
                  setError("");
                }}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                  authMode === "signin"
                    ? "bg-sky-50 text-[#0284c7] border border-sky-200 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <User size={15} />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signup");
                  setError("");
                }}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                  authMode === "signup"
                    ? "bg-sky-50 text-[#0284c7] border border-sky-200 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <UserPlus size={15} />
                <span>Sign Up</span>
              </button>
            </div>

            {/* Standard Form Inputs (Matching image icon labels) */}
            <form onSubmit={handleManualAuth} className="space-y-3.5">
              {authMode === "signup" && (
                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <User size={15} className="text-slate-800" />
                    <span>Full Name</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0284c7] transition"
                  />
                </div>
              )}

              {/* Email Address */}
              <div className="space-y-1">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Mail size={15} className="text-slate-800" />
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0284c7] transition"
                />
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Lock size={15} className="text-slate-800" />
                  <span>Password</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0284c7] transition pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3.5 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {authMode === "signup" && (
                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Lock size={15} className="text-slate-800" />
                    <span>Confirm Password</span>
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#0284c7] transition"
                  />
                </div>
              )}

              {/* Keep me signed in & Forgot password row */}
              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded text-[#0284c7] h-4 w-4"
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

              {/* Primary Action Button (Vibrant blue pill button) */}
              <button
                type="submit"
                className="w-full rounded-full bg-gradient-to-r from-[#0284c7] via-[#0284c7] to-[#0ea5e9] py-3.5 px-6 font-bold text-sm text-white shadow-[0_8px_20px_rgba(2,132,199,0.3)] hover:brightness-105 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {authMode === "signin" ? "Sign In to Arogya Connect" : "Create Account"}
                </span>
                <ArrowRight size={16} />
              </button>
            </form>

            {/* Quick Guest Entry */}
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={handleGuest}
                className="text-xs font-semibold text-slate-500 hover:text-[#0284c7] transition cursor-pointer"
              >
                Explore directly with Voice AI as Guest →
              </button>
            </div>
          </div>

          {/* Bottom Footer with Shield & Priority Text (Exact match to reference) */}
          <div className="relative z-10 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 pt-4 pb-2">
            <ShieldCheck size={16} className="text-[#0284c7]" />
            <span>Your Health. Our Priority.</span>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          STAGE 4: AI INITIALIZATION & AWAKENING TRANSITION
          Clean light background with dark glowing particles
         ───────────────────────────────────────────────────────────── */}
      {step === "awakening" && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center animate-fadeIn bg-white text-slate-800">
          <DecorativeWaves />

          {/* Awakening Voice AI Particle Orb */}
          <div className="relative group animate-scaleUp z-10">
            <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-3xl animate-pulse" />
            <div className="relative p-2 rounded-full border border-blue-200 bg-white/90 shadow-2xl">
              <SpeakingOrbComponent state="listening" mini={false} />
            </div>
          </div>

          <div className="relative z-10 mt-7 space-y-2 max-w-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-200 px-4 py-1 text-xs font-bold text-[#0284c7] shadow-sm animate-pulse">
              <HeartPulse size={15} className="text-[#0ea5e9]" />
              <span>Awakening Arogya Connect Engine...</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">
              Initializing Clinical Intelligence
            </h3>
            <p className="text-xs font-medium text-slate-600">
              Kannada, Hindi & English speech synthesis online
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
