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

        {/* Elevated Floating Center Mic FAB (With Premium ChatGPT-Style Breathing & Micro-Interactions) */}
        <div className="absolute left-1/2 -top-5 -translate-x-1/2 z-50">
          <NavLink
            to="/talk"
            aria-label="Start Voice AI Consultation"
            className="group relative flex flex-col items-center justify-center outline-none touch-manipulation cursor-pointer"
          >
            {/* Outer Breathing Halo Glow */}
            <span
              className={`absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[#0284c7] via-[#38bdf8] to-blue-500 blur-md pointer-events-none nav-tab-transition ${
                pathname === "/talk"
                  ? "opacity-90 scale-110 animate-pulse"
                  : "opacity-50 animate-halo-glow group-hover:opacity-100 group-hover:scale-115"
              }`}
            />

            {/* Elevated Circular Mic Button with Organic Breathing & Haptic-Like Press Feedback */}
            <div
              className={`relative grid h-14 w-14 place-items-center rounded-full ring-4 ring-white animate-fab-breathe nav-tab-transition group-hover:-translate-y-1 group-hover:scale-108 group-active:scale-95 group-active:translate-y-0.5 ${
                pathname === "/talk"
                  ? "bg-gradient-to-tr from-[#0284c7] to-[#0ea5e9] text-white shadow-[0_8px_26px_rgba(2,132,199,0.55)]"
                  : "bg-gradient-to-tr from-[#0284c7] via-[#0369a1] to-[#0284c7] text-white shadow-[0_6px_22px_rgba(2,132,199,0.45)] group-hover:shadow-[0_10px_28px_rgba(2,132,199,0.6)]"
              }`}
            >
              <Mic
                size={26}
                className="transition-transform duration-250 ease-out group-hover:scale-110 group-active:scale-95"
              />
            </div>
          </NavLink>
        </div>

        {/* 4 Bottom Tab Items with Premium Micro-Interactions */}
        <div className="relative z-10 flex h-[76px] items-center justify-between px-6 pt-1 text-[11px] font-semibold text-slate-400">
          {/* 1. Home */}
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `group relative flex flex-col items-center gap-1 nav-tab-transition touch-manipulation py-1 ${
                isActive ? "text-[#0284c7] font-bold" : "text-slate-400 hover:text-slate-700"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`nav-tab-transition group-hover:-translate-y-1 group-hover:scale-110 group-active:scale-95 group-active:translate-y-0 ${
                    isActive
                      ? "scale-105 drop-shadow-[0_2px_8px_rgba(2,132,199,0.3)]"
                      : "group-hover:drop-shadow-[0_3px_6px_rgba(2,132,199,0.25)]"
                  }`}
                >
                  <Home size={22} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className="nav-tab-transition group-hover:tracking-tight group-hover:text-slate-800">
                  Home
                </span>
                {isActive && (
                  <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[#0284c7] animate-fadeIn" />
                )}
              </>
            )}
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
              `group relative flex flex-col items-center gap-1 mr-6 nav-tab-transition touch-manipulation py-1 ${
                isActive && pathname !== "/talk" ? "text-[#0284c7] font-bold" : "text-slate-400 hover:text-slate-700"
              }`
            }
          >
            {({ isActive }) => {
              const active = isActive && pathname !== "/talk";
              return (
                <>
                  <div
                    className={`nav-tab-transition group-hover:-translate-y-1 group-hover:scale-110 group-hover:rotate-[-6deg] group-active:scale-95 group-active:translate-y-0 group-active:rotate-0 ${
                      active
                        ? "scale-105 drop-shadow-[0_2px_8px_rgba(2,132,199,0.3)]"
                        : "group-hover:drop-shadow-[0_3px_6px_rgba(2,132,199,0.25)]"
                    }`}
                  >
                    <Stethoscope size={22} strokeWidth={active ? 2.5 : 2} />
                  </div>
                  <span className="nav-tab-transition group-hover:tracking-tight group-hover:text-slate-800">
                    Doctors
                  </span>
                  {active && (
                    <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[#0284c7] animate-fadeIn" />
                  )}
                </>
              );
            }}
          </NavLink>

          {/* (Empty gap for center scooped FAB) */}
          <div className="w-10 pointer-events-none" />

          {/* 3. Records / Brief */}
          <NavLink
            to="/brief"
            className={({ isActive }) =>
              `group relative flex flex-col items-center gap-1 ml-6 nav-tab-transition touch-manipulation py-1 ${
                isActive ? "text-[#0284c7] font-bold" : "text-slate-400 hover:text-slate-700"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`nav-tab-transition group-hover:-translate-y-1.5 group-hover:scale-110 group-hover:rotate-[3deg] group-active:scale-95 group-active:translate-y-0 group-active:rotate-0 ${
                    isActive
                      ? "scale-105 drop-shadow-[0_2px_8px_rgba(2,132,199,0.3)]"
                      : "group-hover:drop-shadow-[0_3px_6px_rgba(2,132,199,0.25)]"
                  }`}
                >
                  <FileText size={22} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className="nav-tab-transition group-hover:tracking-tight group-hover:text-slate-800">
                  Records
                </span>
                {isActive && (
                  <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[#0284c7] animate-fadeIn" />
                )}
              </>
            )}
          </NavLink>

          {/* 4. Profile */}
          <NavLink
            to="/me"
            className={({ isActive }) =>
              `group relative flex flex-col items-center gap-1 nav-tab-transition touch-manipulation py-1 ${
                isActive ? "text-[#0284c7] font-bold" : "text-slate-400 hover:text-slate-700"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`nav-tab-transition group-hover:-translate-y-1 group-hover:scale-110 group-active:scale-95 group-active:translate-y-0 ${
                    isActive
                      ? "scale-105 drop-shadow-[0_2px_8px_rgba(2,132,199,0.3)]"
                      : "group-hover:drop-shadow-[0_3px_6px_rgba(2,132,199,0.25)]"
                  }`}
                >
                  <User size={22} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className="nav-tab-transition group-hover:tracking-tight group-hover:text-slate-800">
                  Profile
                </span>
                {isActive && (
                  <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[#0284c7] animate-fadeIn" />
                )}
              </>
            )}
          </NavLink>
        </div>
      </div>
    </div>
  );
}
