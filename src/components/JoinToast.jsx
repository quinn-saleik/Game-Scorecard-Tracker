import { useEffect, useMemo, useRef, useState } from "react";
import { subscribeToPlayers } from "../data/players";
import { subscribeToPresence } from "../data/presence";
import { onlineDocs, newArrivals, arrivalText } from "../data/presenceLogic";
import { shortName } from "../data/playerNames";
import { useWhoamiId } from "../data/whoami";
import { useBannerSlot, BANNER_PRIORITY } from "../data/bannerSlot";
import { Face } from "./ReactionToasts";

const SHOW_MS = 4500;

// "Amy's here!" — a small banner when someone opens the app, so nobody has to
// notice a number change on the people icon. People already on when you open
// the app are not announced, and neither is someone who just dozed off and woke
// up (data/presenceLogic.js REJOIN_QUIET_MS). One banner at a time (bannerSlot).
export default function JoinToast() {
  const whoamiId = useWhoamiId();
  const [players, setPlayers] = useState([]);
  const [presence, setPresence] = useState(null); // null until the first snapshot
  const [tick, setTick] = useState(0);
  const [pending, setPending] = useState([]); // player ids to greet
  const prev = useRef(null);
  const announced = useRef(new Map());

  useEffect(() => subscribeToPlayers(setPlayers), []);
  useEffect(() => subscribeToPresence(setPresence), []);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const onlineKey = useMemo(() => {
    if (!whoamiId || presence === null) return null;
    return onlineDocs(presence, whoamiId)
      .map((d) => d.id)
      .sort()
      .join(",");
  }, [presence, whoamiId, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (onlineKey === null) return;
    const current = new Set(onlineKey ? onlineKey.split(",") : []);
    const now = Date.now();
    const fresh = newArrivals(prev.current, current, announced.current, now);
    prev.current = current;
    if (fresh.length === 0) return;
    fresh.forEach((id) => announced.current.set(id, now));
    setPending((list) => [...new Set([...list, ...fresh])]);
  }, [onlineKey]);

  const mayShow = useBannerSlot("join", BANNER_PRIORITY.join, pending.length > 0);
  const showing = mayShow;
  useEffect(() => {
    if (!showing) return undefined;
    const t = setTimeout(() => setPending([]), SHOW_MS);
    return () => clearTimeout(t);
  }, [showing, pending]);

  // Forget a greeting if you signed out.
  useEffect(() => {
    if (!whoamiId) {
      prev.current = null;
      setPending([]);
    }
  }, [whoamiId]);

  if (!showing) return null;
  const people = pending.map((id) => players.find((p) => p.id === id)).filter(Boolean);
  if (people.length === 0) return null;
  const names = people.map((p) => shortName(p));
  return (
    <div className="reaction-toasts" aria-live="polite">
      <button type="button" className="reaction-toast" onClick={() => setPending([])}>
        <Face person={people[0]} name={names[0]} />
        <span className="rt-text">{arrivalText(names)}</span>
        <span className="rt-emoji" aria-hidden="true">👋</span>
      </button>
    </div>
  );
}
