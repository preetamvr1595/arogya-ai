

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
import MobileTopBar from "./components/MobileTopBar";
import ArogyaSplash from "./components/ArogyaSplash";
import { applyPrefs } from "./services/prefs";
import { api } from "./services/api";
import { auth } from "./services/auth";

type Cfg = { gemini: boolean; sarvam: boolean; demo_mode: boolean; notes: { voice: string; llm: string } };

function Shell({
  cfg,
  down,
  splash,
  onSplashEnter,
}: {
  cfg: Cfg | null;
  down: boolean;
  splash: boolean;
  onSplashEnter: (target?: "/" | "/talk") => void;
}) {
  const { pathname } = useLocation();
  const wide = pathname.startsWith("/admin");
  const showNav = !pathname.startsWith("/talk") && !wide && !splash;
  return (
    <div id="arogya-phone" className={`phone ${wide ? "wide" : ""}`}>
      {!wide && !splash && <MobileTopBar dark={false} />}
      {down && (
        <p role="alert" className="bg-red-600 p-2 text-center text-sm text-white">
          Can't reach the Arogya Connect server. Start the API (see README) and refresh.
        </p>
      )}
      <div className="flex-1 w-full overflow-y-auto overflow-x-hidden relative flex flex-col z-0">
        {splash ? (
          <ArogyaSplash onEnter={onSplashEnter} />
        ) : (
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
        )}
      </div>
      {showNav && <BottomNav />}
    </div>
  );
}

function MainApp() {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [down, setDown] = useState(false);
  const [splash, setSplash] = useState(() => !auth.isLoggedIn());
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    applyPrefs();
    api.config().then(setCfg).catch(() => setDown(true));

    // Requirement 4: If user is logged in, reloading the browser or returning navigates directly to Voice AI page (/talk)
    if (auth.isLoggedIn()) {
      setSplash(false);
      if (location.pathname === "/") {
        navigate("/talk", { replace: true });
      }
    } else {
      setSplash(true);
    }
  }, []);

  const handleSplashEnter = (target: "/" | "/talk" = "/talk") => {
    setSplash(false);
    navigate(target);
  };

  return <Shell cfg={cfg} down={down} splash={splash} onSplashEnter={handleSplashEnter} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <MainApp />
    </BrowserRouter>
  );
}
