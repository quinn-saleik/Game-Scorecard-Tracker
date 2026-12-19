// Hall of Fame time window: "Last 3 months" (default, so records rotate as
// new people get hot) or "All time". Per-device choice, like the
// Favorites/Everyone switch in viewScope.js.
import { useState, useEffect } from "react";

export const HOF_PERIODS = ["3mo", "all"];
export const DEFAULT_HOF_PERIOD = "3mo";
const KEY = "scorecard:hof-period";
const CHANGE_EVENT = "scorecard:hof-period-changed";

// Start of the window: same day-of-month 3 months back (local time).
export function periodStart(period, now = new Date()) {
  if (period !== "3mo") return null;
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() - 3);
  // Clamp (e.g. May 31 -> Feb 28/29) instead of rolling into the next month.
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}

// Sessions finished inside the window. Games without completedAt (finished
// offline, not synced yet) only count for All time.
export function filterByPeriod(sessions, period, now = new Date()) {
  const start = periodStart(period, now);
  if (!start) return sessions;
  const startMs = start.getTime();
  return sessions.filter((s) => {
    const date = s.completedAt?.toDate?.();
    return !!date && date.getTime() >= startMs;
  });
}

export function getHofPeriod() {
  try {
    const v = localStorage.getItem(KEY);
    return HOF_PERIODS.includes(v) ? v : DEFAULT_HOF_PERIOD;
  } catch {
    return DEFAULT_HOF_PERIOD;
  }
}

export function setHofPeriod(period) {
  try {
    localStorage.setItem(KEY, period);
  } catch {
    // Storage blocked: still applies for this page load via the event.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useHofPeriod() {
  const [period, setPeriod] = useState(getHofPeriod);
  useEffect(() => {
    const sync = () => setPeriod(getHofPeriod());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [period, setHofPeriod];
}
