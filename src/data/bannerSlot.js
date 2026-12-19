// One banner at a time. Anything that wants to pop up over the app (the winner
// reveal, a cheer from another player, the "Redo" prompt, a "Amy's here!" greeting) claims a slot with a priority; only the highest-priority claim is
// allowed to show, and the others wait their turn instead of stacking.
import { useEffect, useSyncExternalStore } from "react";

export const BANNER_PRIORITY = { greeting: 5, lookIntro: 4.5, reveal: 4, reaction: 3, redo: 2, join: 1 };

const claims = new Map(); // id -> priority
const listeners = new Set();
let top = null;

// The id with the highest priority (first claimed wins a tie).
export function topClaim(map) {
  let best = null;
  let bestP = -Infinity;
  for (const [id, p] of map) {
    if (p > bestP) {
      best = id;
      bestP = p;
    }
  }
  return best;
}

function refresh() {
  const next = topClaim(claims);
  if (next === top) return;
  top = next;
  listeners.forEach((l) => l());
}

export function claimBanner(id, priority) {
  claims.set(id, priority);
  refresh();
  return () => {
    claims.delete(id);
    refresh();
  };
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getTop = () => top;

// `wanted`: this banner has something to show right now. Returns true when it
// is the one that should actually render.
export function useBannerSlot(id, priority, wanted) {
  useEffect(() => (wanted ? claimBanner(id, priority) : undefined), [id, priority, wanted]);
  const current = useSyncExternalStore(subscribe, getTop, getTop);
  return wanted && current === id;
}
