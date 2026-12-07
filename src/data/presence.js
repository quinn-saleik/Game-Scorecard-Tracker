// Presence: one tiny doc per player in `scorecard_presence/{playerId}`, stamped
// every couple of minutes (BEAT_MS) while the app is open and visible on a device
// that has picked who it is. Nothing is written while the app is in the
// background, so closing the app (or locking the phone) fades the person out
// within PRESENCE_MS. Reads are for the people icon (components/WhosOnIcon.jsx)
// and the "Amy's here!" greeting (components/JoinToast.jsx).
//
// Firestore bills a read per changed doc per listener, so every device keeps ONE
// shared listener (usePresenceDocs) no matter how many components want the data.
import { useEffect, useRef, useState } from "react";
import { doc, setDoc, collection, serverTimestamp } from "firebase/firestore";
import { db, authReady } from "../firebase";
import { onSnapshotAuthed } from "./authedSnapshot";
import { BEAT_MS, areaFromPath } from "./presenceLogic";
import { isOffline } from "./writeSettle";

let docs = null; // null until the first snapshot
let stopListening = null;
const listeners = new Set();

function attach() {
  stopListening = onSnapshotAuthed(
    collection(db, "scorecard_presence"),
    (snap) => {
      docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      listeners.forEach((l) => l(docs));
    },
    (err) => console.error("presence listener failed:", err)
  );
}

// The shared presence docs (null until loaded). The first user starts the one
// Firestore listener; the last one to leave stops it.
export function usePresenceDocs() {
  const [value, setValue] = useState(docs);
  useEffect(() => {
    listeners.add(setValue);
    if (!stopListening) attach();
    else setValue(docs);
    return () => {
      listeners.delete(setValue);
      if (listeners.size === 0 && stopListening) {
        stopListening();
        stopListening = null;
        docs = null;
      }
    };
  }, []);
  return value;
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

const MIN_GAP_MS = 60 * 1000; // never write more often than this

// Mount once (Layout). Beats on open, every BEAT_MS, and when the app comes
// back to the foreground or moves to a different part of the app, but never
// closer together than MIN_GAP_MS.
export function usePresenceHeartbeat(playerId, pathname) {
  const last = useRef(0);
  const path = useRef(pathname);
  const lastArea = useRef(areaFromPath(pathname));
  path.current = pathname;

  function send(minGap) {
    if (!playerId || isOffline() || (typeof document !== "undefined" && document.hidden)) return;
    const now = Date.now();
    if (now - last.current < minGap) return;
    last.current = now;
    beat(playerId, path.current);
  }

  useEffect(() => {
    if (!playerId) return undefined;
    send(0);
    const t = setInterval(() => send(BEAT_MS - 5000), BEAT_MS);
    const onVis = () => send(MIN_GAP_MS);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [playerId]); // eslint-disable-line react-hooks/exhaustive-deps

  // A different part of the app ("Stats" instead of "Home") is worth telling
  // people about, but not on every tap within the same area.
  useEffect(() => {
    const area = areaFromPath(pathname);
    if (area !== lastArea.current) {
      lastArea.current = area;
      send(MIN_GAP_MS);
    }
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
}
