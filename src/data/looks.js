// Who is wearing what, for every avatar in the app. One shared players
// listener per device (started by the first avatar that asks), so the 100+
// avatars on a busy screen don't each open their own.
//
// Nothing shows before the drop goes live (data/seasonal.js dropLive). In the
// owner's preview, their own look is kept on this device only.
import { useEffect, useState, useSyncExternalStore } from "react";
import { subscribeToPlayers } from "./players";
import { dropLive, previewOn } from "./seasonal";
import { wearable, liveItems, earnedItemIds } from "./unlockables";
import { subscribeToCompletedSessions } from "./gameSessions";
import { getWhoamiId } from "./whoami";

const PREVIEW_LOOK_KEY = "scorecard:preview-look";
const EMPTY = new Map();
let snapshot = EMPTY;
let players = [];
let started = false;
const listeners = new Set();

export function readPreviewLook() {
  try {
    return JSON.parse(localStorage.getItem(PREVIEW_LOOK_KEY) || "null") || {};
  } catch {
    return {};
  }
}

function build() {
  if (!dropLive()) return EMPTY;
  const map = new Map();
  const me = getWhoamiId();
  const preview = previewOn() ? readPreviewLook() : null;
  for (const p of players) {
    const src = preview && p.id === me ? preview : p;
    const hat = wearable(src.hat, "hat");
    const frame = wearable(src.frame, "frame");
    if (hat || frame) map.set(p.id, { hat, frame, initial: (p.firstName || p.name || "?").trim().charAt(0).toUpperCase() });
  }
  return map;
}

function emit() {
  snapshot = build();
  listeners.forEach((l) => l());
}

function subscribe(cb) {
  listeners.add(cb);
  if (!started) {
    started = true;
    subscribeToPlayers((ps) => {
      players = ps || [];
      emit();
    });
  }
  return () => listeners.delete(cb);
}

// Preview only: change the owner's look on this device.
export function setPreviewLook(look) {
  try {
    localStorage.setItem(PREVIEW_LOOK_KEY, JSON.stringify(look));
  } catch {
    /* no storage */
  }
  emit();
}

// { hat, frame, initial } for a player wearing something, else null.
export function useLook(playerId) {
  const map = useSyncExternalStore(subscribe, () => snapshot, () => EMPTY);
  return (playerId && map.get(playerId)) || null;
}

// How many items this player has unlocked (preview: all of them). null until known.
// Only subscribes while `enabled`, since it reads every finished game.
export function useUnlockCount(playerId, enabled) {
  const [count, setCount] = useState(null);
  useEffect(() => {
    if (!enabled || !playerId) return undefined;
    if (previewOn()) {
      setCount(liveItems().length);
      return undefined;
    }
    return subscribeToCompletedSessions((sessions) => setCount(earnedItemIds(playerId, sessions).length));
  }, [playerId, enabled]);
  return count;
}

// The one-time "New: earn hats and frames" note, per device.
export const LOOK_INTRO_KEY = "scorecard:look-intro";
export function lookIntroSeen() {
  try {
    return localStorage.getItem(LOOK_INTRO_KEY) === "1";
  } catch {
    return true;
  }
}
export function markLookIntroSeen() {
  try {
    localStorage.setItem(LOOK_INTRO_KEY, "1");
  } catch {
    /* no storage */
  }
}
