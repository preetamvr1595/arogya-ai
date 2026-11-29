import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes, useLocation, Link } from "react-router-dom";
import Home from "./pages/Home";
import Talk from "./pages/Talk";
import Visit from "./pages/Visit";
import Doctor from "./pages/Doctor";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";
import Brief from "./pages/Brief";
import BottomNav from "./components/BottomNav";
import Logo from "./components/Logo";
import { applyPrefs } from "./services/prefs";
import { api } from "./services/api";

type Cfg = { gemini: boolean; sarvam: boolean; demo_mode: boolean; notes: { voice: string; llm: string } };

function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 1800); return () => clearTimeout(t); }, [onDone]);
  return (
    <button onClick={onDone} aria-label="Continue" className="fixed inset-0 z-50 grid place-items-center bg-primary text-white">
      <span className="flex flex-col items-center gap-4"><Logo size={150} /><span className="text-3xl font-extrabold tracking-tight">ArogyaAI</span><span className="text-white/90">Healthcare, one conversation away</span></span>
    </button>
  );
}

function Shell({ cfg, down }: { cfg: Cfg | null; down: boolean }) {
  const { pathname } = useLocation();
  const wide = pathname.startsWith("/admin");
  const showNav = !pathname.startsWith("/talk") && !wide;
  return (
    <div className={`phone ${wide ? "wide" : ""}`}>
      {down && <p role="alert" className="bg-red-600 p-2 text-center text-sm text-white">Can't reach the ArogyaAI server. Start the API (see README) and refresh.</p>}
      {cfg?.demo_mode && <p className="bg-warn-bg p-1 text-center text-xs font-semibold text-warn">Demo mode - sample providers are fictional test records</p>}
      <Routes>
        <Route path="/" element={<Home notes={cfg?.notes} />} />
        <Route path="/talk" element={<Talk cfg={cfg ?? { sarvam: false, gemini: false }} />} />
        <Route path="/visit/:id" element={<Visit />} />
        <Route path="/doctor" element={<Doctor />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/me" element={<Profile />} />
        <Route path="/brief" element={<Brief />} />
        <Route path="*" element={<p className="p-6">Page not found. <Link className="font-semibold text-primary underline" to="/">Go home</Link></p>} />
      </Routes>
      {showNav && <BottomNav />}
    </div>
  );
}

export default function App() {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [down, setDown] = useState(false);
  const [splash, setSplash] = useState(() => { try { return window.location.pathname === "/" && !sessionStorage.getItem("arogya_splash"); } catch { return false; } });
  useEffect(() => { applyPrefs(); api.config().then(setCfg).catch(() => setDown(true)); }, []);
  const done = () => { try { sessionStorage.setItem("arogya_splash", "1"); } catch { /* ignore */ } setSplash(false); };
  return (
    <BrowserRouter>
      {splash && <Splash onDone={done} />}
      <Shell cfg={cfg} down={down} />
    </BrowserRouter>
  );
}
