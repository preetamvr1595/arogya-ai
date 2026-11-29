import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Home, Stethoscope, Mic, FileText, User } from "lucide-react";

export default function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 select-none"
    >
      <div className="relative w-full">
        {/* Scooped Center Curve SVG Background */}
        <div className="absolute inset-0 top-0 h-[72px] pointer-events-none drop-shadow-[0_-6px_16px_rgba(15,23,42,0.08)]">
          <svg
            className="w-full h-full fill-white"
            viewBox="0 0 375 72"
            preserveAspectRatio="none"
          >
            {/* Scooped notch in the middle for Center FAB */}
            <path d="M 0 16 C 0 7.16 7.16 0 16 0 L 128 0 C 142 0 150 12 156 22 C 164 36 174 44 187.5 44 C 201 44 211 36 219 22 C 225 12 233 0 247 0 L 359 0 C 367.84 0 375 7.16 375 16 L 375 72 L 0 72 Z" />
          </svg>
        </div>

        {/* Floating Center Mic FAB (Action Focused • Bold • Creative) */}
        <div className="absolute left-1/2 -top-6 -translate-x-1/2 z-50">
          <NavLink
            to="/talk"
            aria-label="Start Voice AI Consultation"
            className="group relative flex flex-col items-center justify-center outline-none"
          >
            {/* Outer animated halo ring */}
            <span className="absolute -inset-1 rounded-full bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 opacity-60 blur-md group-hover:opacity-100 transition duration-300 animate-pulse" />

            {/* Center elevated button (Replaced + icon with Mic icon as requested) */}
            <div
              className={`relative grid h-14 w-14 place-items-center rounded-full shadow-[0_8px_20px_rgba(79,70,229,0.45)] transition-all duration-300 group-hover:scale-105 active:scale-95 ${
                pathname === "/talk"
                  ? "bg-gradient-to-tr from-cyan-500 to-blue-600 text-white ring-4 ring-cyan-400/40"
                  : "bg-gradient-to-tr from-indigo-600 via-blue-600 to-indigo-700 text-white"
              }`}
            >
              <Mic size={26} className="transition-transform group-hover:scale-110" />
            </div>
          </NavLink>
        </div>

        {/* 4 Bottom Tab Items with Icons & Labels */}
        <div className="relative z-10 flex h-[72px] items-center justify-between px-6 pt-1 text-[11px] font-semibold text-slate-400">
          {/* 1. Home */}
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 transition-all ${
                isActive ? "text-indigo-600 font-bold scale-105" : "hover:text-slate-600"
              }`
            }
          >
            <Home size={22} strokeWidth={pathname === "/" ? 2.5 : 2} />
            <span>Home</span>
          </NavLink>

          {/* 2. Doctors / Explore */}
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
                isActive && pathname !== "/talk" ? "text-indigo-600 font-bold scale-105" : "hover:text-slate-600"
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
                isActive ? "text-indigo-600 font-bold scale-105" : "hover:text-slate-600"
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
                isActive ? "text-indigo-600 font-bold scale-105" : "hover:text-slate-600"
              }`
            }
          >
            <User size={22} strokeWidth={pathname === "/me" ? 2.5 : 2} />
            <span>Profile</span>
          </NavLink>
        </div>
      </div>
    </nav>
  );
}
