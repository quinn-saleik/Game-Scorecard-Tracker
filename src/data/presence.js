// Presence: one tiny doc per player in `scorecard_presence/{playerId}`, stamped
// about once a minute while the app is open and visible on a device that has
// picked who it is. Nothing is written while the app is in the background, so
// closing the app (or locking the phone) fades the person out within ~2.5 min.
// Reads are for the people icon in the top bar (components/WhosOnIcon.jsx).
import { useEffect, useRef } from "react";
import { doc, setDoc, collection, serverTimestamp } from "firebase/firestore";
import { db, authReady } from "../firebase";
import { onSnapshotAuthed } from "./authedSnapshot";
import { BEAT_MS, areaFromPath } from "./presenceLogic";

export function subscribeToPresence(callback) {
  return onSnapshotAuthed(
    collection(db, "scorecard_presence"),
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => console.error("subscribeToPresence failed:", err)
  );
}

async function beat(playerId, pathname) {
  try {
    await authReady;
    await setDoc(doc(db, "scorecard_presence", playerId), {
      playerId,
      area: areaFromPath(pathname),
      seenAt: serverTimestamp(),
    });
  } catch {
    // Presence is a nicety; never bother the UI.
  }
}

// Mount once (Layout). Beats on open, on every screen change (at most every
// 15 s), when the app comes back to the foreground, and once a minute.
export function usePresenceHeartbeat(playerId, pathname) {
  const last = useRef(0);
  const path = useRef(pathname);
  path.current = pathname;

  function send(force) {
    if (!playerId || (typeof document !== "undefined" && document.hidden)) return;
    const now = Date.now();
    if (!force && now - last.current < 15000) return;
    last.current = now;
    beat(playerId, path.current);
  }

  useEffect(() => {
    if (!playerId) return undefined;
    send(true);
    const t = setInterval(() => send(true), BEAT_MS);
    const onVis = () => send(true);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [playerId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    send(false);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
}
