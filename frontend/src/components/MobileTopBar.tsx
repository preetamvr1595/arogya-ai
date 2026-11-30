import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Wifi, Battery } from "lucide-react";

export default function MobileTopBar({ dark = false }: { dark?: boolean }) {
  const [time, setTime] = useState("22:34");
  const { pathname } = useLocation();
  const isBlueHeader = pathname === "/" || pathname === "/me";

  useEffect(() => {
    const update = () => {
      const d = new Date();
      setTime(
        `${d.getHours().toString().padStart(2, "0")}:${d
          .getMinutes()
          .toString()
          .padStart(2, "0")}`
      );
    };
    update();
    const t = setInterval(update, 30000);
    return () => clearInterval(t);
  }, []);

  const isDarkBar = dark || isBlueHeader;

  return (
    <div
      className={`sticky top-0 z-40 flex h-10 w-full items-center justify-between px-6 pt-1 text-xs select-none backdrop-blur-sm transition-colors ${
        isBlueHeader
          ? "bg-[#005fb8] text-white"
          : isDarkBar
          ? "bg-slate-950/80 text-white"
          : "bg-[#eaf2fb]/90 text-slate-800"
      }`}
    >
      {/* Time */}
      <span className="font-bold tracking-tight text-[11px]">{time}</span>

      {/* Dynamic Island / Speaker Pill */}
      <div className="flex h-4 w-20 items-center justify-center rounded-full bg-slate-900 shadow-sm">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-800 mr-2" />
        <span className="h-1.5 w-6 rounded-full bg-slate-800" />
      </div>

      {/* Status Icons: 5G, Wifi, Battery */}
      <div className="flex items-center gap-1.5 text-[10px] font-bold">
        <span>5G</span>
        <Wifi size={12} strokeWidth={2.5} />
        <div className="flex items-center gap-0.5">
          <Battery size={14} strokeWidth={2.5} className="rotate-90" />
        </div>
      </div>
    </div>
  );
}
