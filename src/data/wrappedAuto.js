// Scorecard Wrapped opens by itself the first time a device opens the app once
// Wrapped is available (per year), front and center — after that it's just the
// Home banner (and the Me tab) to get back to it. Only when the app opens on
// Home: a resumed game or a shared deep link is never hijacked.
import { wrappedYear } from "./wrappedGate";

const keyFor = (year) => `scorecard:wrapped-auto:${year}`;

// True when Wrapped should auto-open now. Marks it shown, so it can't repeat.
export function takeWrappedAutoOpen(pathname, now = new Date()) {
  const year = wrappedYear(now);
  if (!year || pathname !== "/") return false;
  try {
    if (localStorage.getItem(keyFor(year))) return false;
    localStorage.setItem(keyFor(year), "1");
    return true;
  } catch {
    // Storage blocked: skip rather than pop it open on every single load.
    return false;
  }
}
