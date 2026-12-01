import { Suspense, useEffect, useRef, useState } from "react";
import { NavLink, Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import SettingsMenu from "./SettingsMenu";
import WhoAmI from "./WhoAmI";
import AppIcon from "./AppIcon";
import FirstRunTour from "./FirstRunTour";
import TvFinishWatcher from "./TvFinishWatcher";
import PlayingNowBanner from "./PlayingNowBanner";
import ReactionToasts from "./ReactionToasts";
import { hasSeenTour } from "../data/tourState";
import { takeWrappedAutoOpen } from "../data/wrappedAuto";
import { wrappedYear } from "../data/wrappedGate";
import { logAppOpen, logPageView } from "../data/usageLog";
import { installMicroMotion } from "../data/microMotion";
import { installPlayAssist } from "../data/playAssist";
import RedoWatcher from "./RedoWatcher";

export default function Layout() {
  // Lazy initializer (not an effect) so it auto-opens once per device on
  // whatever page someone first lands on (usually Home, but a shared deep
  // link could land anywhere) without an extra render. Layout wraps every
  // route, so this only needs to live here once.
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Wrapped goes first: on the first open of the year it takes over the screen
  // before anything else, and a brand-new device's tour waits until it closes.
  const [autoWrapped] = useState(() => takeWrappedAutoOpen(pathname));
  const [tourOpen, setTourOpen] = useState(() => !hasSeenTour() && !autoWrapped);
  const tourWaiting = useRef(autoWrapped && !hasSeenTour());
  const sawWrapped = useRef(false);

  useEffect(() => {
    if (autoWrapped) navigate("/wrapped", { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Private usage log (data/usageLog.js): one app_open per launch, one page_view per screen.
  useEffect(() => {
    logAppOpen();
    const offMotion = installMicroMotion();
    const offAssist = installPlayAssist();
    return () => {
      offMotion();
      offAssist();
    };
  }, []);
  useEffect(() => {
    logPageView(pathname);
  }, [pathname]);

  useEffect(() => {
    if (pathname.startsWith("/wrapped")) sawWrapped.current = true;
    else if (sawWrapped.current && tourWaiting.current) {
      tourWaiting.current = false;
      setTourOpen(true);
    }
  }, [pathname]);

  const wrapped = wrappedYear();

  return (
    <>
      <div className={`top-bar${wrapped ? " has-wrapped" : ""}`}>
        <Link to="/" className="brand">
          <AppIcon size={34} />
          <span>Scorecard</span>
        </Link>
        <div className="top-actions">
          <WhoAmI />
          {wrapped && (
            <Link
              to="/wrapped"
              className="icon-btn invite"
              aria-label={`Your ${wrapped} Scorecard Wrapped`}
              title={`Your ${wrapped} Wrapped`}
            >
              🌟
            </Link>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={() => setTourOpen(true)}
            aria-label="Show the guided tour"
            title="Show the guided tour"
          >
            ❓
          </button>
          <SettingsMenu />
        </div>
      </div>
      {tourOpen && <FirstRunTour onClose={() => setTourOpen(false)} />}
      <TvFinishWatcher />
      <ReactionToasts />
      <RedoWatcher />
      <main className="app-main" data-screen={pathname.includes("/play/") ? "play" : undefined}>
        <PlayingNowBanner />
        {/* Every route except Home is code-split (see App.jsx) — this
            fallback covers the brief gap while a game's chunk downloads.
            Top bar and nav stay put so it doesn't feel like a full reload. */}
        <Suspense fallback={<p className="empty-state">Loading…</p>}>
          <div key={pathname} className="page-fade">
            <Outlet />
          </div>
        </Suspense>
      </main>
      <nav className="nav-bar">
        <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
          <span className="nav-icon">🎲</span>
          Games
        </NavLink>
        <NavLink
          to="/me"
          className={({ isActive }) => (isActive ? "active" : "")}
        >
          <span className="nav-icon nav-star">⭐</span>
          Me
        </NavLink>
        <NavLink to="/stats" className={({ isActive }) => (isActive ? "active" : "")}>
          <span className="nav-icon">📊</span>
          Stats
        </NavLink>
        <NavLink to="/hall-of-fame" className={({ isActive }) => (isActive ? "active" : "")}>
          <span className="nav-icon">🏆</span>
          Hall of Fame
        </NavLink>
      </nav>
    </>
  );
}
