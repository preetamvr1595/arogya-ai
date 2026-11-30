import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Home, Stethoscope, Mic, FileText, User } from "lucide-react";

export default function BottomNav() {
  const { pathname } = useLocation();

  return (
    <div className="relative w-full z-40 shrink-0 select-none bg-transparent overflow-visible">
      {/* Container with exact height of bottom bar */}
      <div className="relative w-full h-[76px] overflow-visible">
        {/* Solid White Background with Scooped Notch SVG */}
        <div className="absolute inset-0 top-0 w-full h-[76px] pointer-events-none">
          <svg
            className="w-full h-full drop-shadow-[0_-6px_16px_rgba(15,23,42,0.08)]"
            viewBox="0 0 400 76"
            preserveAspectRatio="none"
          >
            {/* Smooth scooped notch in the center for the elevated Mic FAB */}
            <path
              d="M 0 16 Q 0 0 16 0 L 152 0 C 168 0, 170 38, 200 38 C 230 38, 232 0, 248 0 L 384 0 Q 400 0 400 16 L 400 76 L 0 76 Z"
              fill="#ffffff"
            />
          </svg>
        </div>

        {/* Elevated Floating Center Mic FAB (Matching Image 3) */}
        <div className="absolute left-1/2 -top-5 -translate-x-1/2 z-50">
          <NavLink
            to="/talk"
            aria-label="Start Voice AI Consultation"
            className="group relative flex flex-col items-center justify-center outline-none"
          >
            {/* Outer glowing pulsing halo */}
            <span className="absolute -inset-1 rounded-full bg-gradient-to-tr from-[#0284c7] via-[#38bdf8] to-blue-600 opacity-60 blur-md group-hover:opacity-90 transition duration-300 animate-pulse" />

            {/* Elevated circular Mic button with crisp white ring */}
            <div
              className={`relative grid h-14 w-14 place-items-center rounded-full ring-4 ring-white shadow-[0_6px_20px_rgba(2,132,199,0.45)] transition-all duration-300 group-hover:scale-105 active:scale-95 ${
                pathname === "/talk"
                  ? "bg-gradient-to-tr from-[#0284c7] to-[#0ea5e9] text-white"
                  : "bg-gradient-to-tr from-[#0284c7] via-[#0369a1] to-[#0284c7] text-white"
              }`}
            >
              <Mic size={26} className="transition-transform group-hover:scale-110" />
            </div>
          </NavLink>
        </div>

        {/* 4 Bottom Tab Items with Icons & Labels */}
        <div className="relative z-10 flex h-[76px] items-center justify-between px-6 pt-1 text-[11px] font-semibold text-slate-400">
          {/* 1. Home */}
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 transition-all ${
                isActive ? "text-[#0284c7] font-bold scale-105" : "hover:text-slate-600"
              }`
            }
          >
            <Home size={22} strokeWidth={pathname === "/" ? 2.5 : 2} />
            <span>Home</span>
          </NavLink>

          {/* 2. Doctors */}
          <NavLink
            to="/#doctors"
            onClick={(e) => {
              if (pathname === "/") {
                e.preventDefault();
                document.getElementById("top-doctors")?.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 transition-all mr-6 ${
                isActive && pathname !== "/talk" ? "text-[#0284c7] font-bold scale-105" : "hover:text-slate-600"
              }`
            }
          >
            <Stethoscope size={22} strokeWidth={2} />
            <span>Doctors</span>
          </NavLink>

          {/* (Empty gap for center scooped FAB) */}
          <div className="w-10 pointer-events-none" />

          {/* 3. Records / Brief */}
          <NavLink
            to="/brief"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 transition-all ml-6 ${
                isActive ? "text-[#0284c7] font-bold scale-105" : "hover:text-slate-600"
              }`
            }
          >
            <FileText size={22} strokeWidth={pathname === "/brief" ? 2.5 : 2} />
            <span>Records</span>
          </NavLink>

          {/* 4. Profile */}
          <NavLink
            to="/me"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 transition-all ${
                isActive ? "text-[#0284c7] font-bold scale-105" : "hover:text-slate-600"
              }`
            }
          >
            <User size={22} strokeWidth={pathname === "/me" ? 2.5 : 2} />
            <span>Profile</span>
          </NavLink>
        </div>
      </div>
    </div>
  );
}
