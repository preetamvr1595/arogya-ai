import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes, useLocation, Link, useNavigate } from "react-router-dom";
import Home from "./pages/Home";
import Talk from "./pages/Talk";
import Visit from "./pages/Visit";
import Doctor from "./pages/Doctor";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";
import Brief from "./pages/Brief";
import BottomNav from "./components/BottomNav";
import ArogyaSplash from "./components/ArogyaSplash";
import { applyPrefs } from "./services/prefs";
import { api } from "./services/api";

type Cfg = { gemini: boolean; sarvam: boolean; demo_mode: boolean; notes: { voice: string; llm: string } };

function Shell({ cfg, down }: { cfg: Cfg | null; down: boolean }) {
  const { pathname } = useLocation();
  const wide = pathname.startsWith("/admin");
  const showNav = !pathname.startsWith("/talk") && !wide;
  return (
    <div className={`phone ${wide ? "wide" : ""}`}>
      {down && (
        <p role="alert" className="bg-red-600 p-2 text-center text-sm text-white">
          Can't reach the ArogyaAI server. Start the API (see README) and refresh.
        </p>
      )}
      {cfg?.demo_mode && (
        <p className="bg-warn-bg p-1 text-center text-xs font-semibold text-warn">
          Demo mode - sample providers are fictional test records
        </p>
      )}
      <Routes>
        <Route path="/" element={<Home notes={cfg?.notes} />} />
        <Route path="/talk" element={<Talk cfg={cfg ?? { sarvam: false, gemini: false }} />} />
        <Route path="/visit/:id" element={<Visit />} />
        <Route path="/doctor" element={<Doctor />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/me" element={<Profile />} />
        <Route path="/brief" element={<Brief />} />
        <Route
          path="*"
          element={
            <p className="p-6">
              Page not found.{" "}
              <Link className="font-semibold text-primary underline" to="/">
                Go home
              </Link>
            </p>
          }
        />
      </Routes>
      {showNav && <BottomNav />}
    </div>
  );
}

function MainApp() {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [down, setDown] = useState(false);
  const [splash, setSplash] = useState(() => {
    try {
      return !sessionStorage.getItem("arogya_splash_seen");
    } catch {
      return false;
    }
  });
  const navigate = useNavigate();

  useEffect(() => {
    applyPrefs();
    api.config().then(setCfg).catch(() => setDown(true));
  }, []);

  const handleSplashEnter = (target: "/" | "/talk" = "/talk") => {
    try {
      sessionStorage.setItem("arogya_splash_seen", "1");
    } catch {
      /* ignore */
    }
    setSplash(false);
    navigate(target);
  };

  return (
    <>
      {splash && <ArogyaSplash onEnter={handleSplashEnter} />}
      <Shell cfg={cfg} down={down} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MainApp />
    </BrowserRouter>
  );
}
