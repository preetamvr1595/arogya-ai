import { NavLink } from "react-router-dom";
import { FileText, Home, Mic, User } from "lucide-react";

const items = [{ to: "/", icon: Home, label: "Home" }, { to: "/talk", icon: Mic, label: "Talk" }, { to: "/brief", icon: FileText, label: "Brief" }, { to: "/me", icon: User, label: "Me" }];

export default function BottomNav() {
  return (
    <nav aria-label="Main" className="fixed bottom-3 left-1/2 z-30 w-[calc(100%-24px)] max-w-[436px] -translate-x-1/2 rounded-full bg-primary p-2 shadow-xl">
      <ul className="flex items-center justify-around">
        {items.map(({ to, icon: I, label }) => (
          <li key={to}>
            <NavLink to={to} end={to === "/"} aria-label={label} className={({ isActive }) => `grid h-12 min-w-14 place-items-center rounded-full px-4 transition ${isActive ? "bg-white text-primary" : "text-white"}`}>
              <I size={22} />
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
