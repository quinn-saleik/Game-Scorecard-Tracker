import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { subscribeToPlayers } from "../data/players";
import { shortName } from "../data/playerNames";
import { useWhoamiId } from "../data/whoami";
import { useBannerSlot, BANNER_PRIORITY } from "../data/bannerSlot";
import { getPreferences } from "../data/preferences";
import { greetingToShow } from "../data/seasonal";
import { snowBurst } from "../data/winterEffects";

const SEEN_KEY = "scorecard:holiday-greeting";
const AUTO_CLOSE_MS = 8000;
const NAME_WAIT_MS = 2500;

function readSeen() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
  } catch {
    return [];
  }
}
function markSeen(key) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...readSeen(), key].slice(-6)));
  } catch {
    /* no storage: it may show again next open */
  }
}

// "Merry Christmas, Quinn!" splash: the first open on Dec 24 and again on Dec 25
// (once per device per day, winter theme on). Waits out a game in progress, and
// claims the top banner slot so nothing stacks on it. Tap anywhere to close.
export default function HolidayGreeting() {
  const { pathname } = useLocation();
  const whoamiId = useWhoamiId();
  const [players, setPlayers] = useState([]);
  const [info] = useState(() => greetingToShow(getPreferences(), new Date(), readSeen()));
  const [closed, setClosed] = useState(false);
  const [waited, setWaited] = useState(false);

  useEffect(() => (info ? subscribeToPlayers(setPlayers) : undefined), [info]);
  useEffect(() => {
    if (!info) return undefined;
    const t = setTimeout(() => setWaited(true), NAME_WAIT_MS);
    return () => clearTimeout(t);
  }, [info]);

  const me = players.find((p) => p.id === whoamiId);
  const nameReady = !whoamiId || !!me || waited;
  const wanted = !!info && !closed && nameReady && !pathname.includes("/play/");
  const show = useBannerSlot("greeting", BANNER_PRIORITY.greeting, wanted);

  useEffect(() => {
    if (!show) return undefined;
    markSeen(info.key);
    snowBurst(3000);
    const t = setTimeout(() => setClosed(true), AUTO_CLOSE_MS);
    return () => clearTimeout(t);
  }, [show, info]);

  if (!show) return null;
  const close = () => setClosed(true);
  return (
    <div className="holiday-greeting" role="dialog" aria-modal="true" aria-label={info.text} onClick={close}>
      <div className="hg-card">
        <div className="hg-tree" aria-hidden="true">🎄</div>
        <h2>
          {info.text}
          {me ? `, ${shortName(me)}` : ""}!
        </h2>
        <p>Wishing you a great game night.</p>
        <button type="button" className="btn primary" onClick={close}>
          Let's play
        </button>
      </div>
    </div>
  );
}
