import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { subscribeToSession, updateSession } from "../data/gameSessions";
import { recomputeTotals } from "../data/rounds";
import { diffRounds } from "../data/undoRedo";
import { useBannerSlot, BANNER_PRIORITY } from "../data/bannerSlot";

const SHOW_MS = 60 * 1000;

// Every game's "Undo last round" removes the newest round from the saved game.
// This watches the game on screen, and when a round disappears from the end it
// offers "Redo" for a minute (the same round, put back, totals recomputed), so
// an accidental undo is one tap to reverse. It sees undos from any device.
export default function RedoWatcher() {
  const { pathname } = useLocation();
  const sessionId = (pathname.match(/\/play\/([^/?#]+)/) || [])[1] || null;
  const [session, setSession] = useState(null);
  const [redo, setRedo] = useState(null);
  const [busy, setBusy] = useState(false);
  const prev = useRef(null);

  useEffect(() => {
    prev.current = null;
    setRedo(null);
    setSession(null);
    if (!sessionId) return undefined;
    return subscribeToSession(sessionId, setSession);
  }, [sessionId]);

  useEffect(() => {
    const rounds = session?.rounds;
    if (!rounds) return;
    const before = prev.current;
    prev.current = rounds;
    if (!before) return;
    const d = diffRounds(before, rounds);
    if (d.type === "undo") setRedo(d.round); // the newest round was removed
    else if (d.type === "changed") setRedo(null); // a round was added or edited: the old undo is moot
  }, [session]);

  useEffect(() => {
    if (!redo) return undefined;
    const t = setTimeout(() => setRedo(null), SHOW_MS);
    return () => clearTimeout(t);
  }, [redo]);

  const mayShow = useBannerSlot("redo", BANNER_PRIORITY.redo, !!redo && !!session && session.status !== "completed");
  if (!redo || !session || session.status === "completed" || !mayShow) return null;

  async function doRedo() {
    setBusy(true);
    try {
      const rounds = [...(session.rounds || []), redo];
      await updateSession(sessionId, { rounds, totals: recomputeTotals(session.gameType, session, rounds) });
      setRedo(null);
    } catch (e) {
      console.error("redo failed:", e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="redo-pill" role="status">
      <span>↶ Round undone</span>
      <button type="button" className="btn primary small" onClick={doRedo} disabled={busy}>
        Redo ↷
      </button>
      <button type="button" className="rp-x" onClick={() => setRedo(null)} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
