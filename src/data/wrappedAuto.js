// Scorecard Wrapped opens by itself the first time a device opens the app once
// Wrapped is available (per year), front and center — after that it's just the
// Home banner (and the Me tab) to get back to it. Only when the app opens on
// Home: a resumed game or a shared deep link is never hijacked.
import { wrappedYear } from "./wrappedGate";
import { getWhoamiId } from "./whoami";

const keyFor = (year) => `scorecard:wrapped-auto:${year}`;

// True when Wrapped should auto-open now. Marks it shown, so it can't repeat.
// Not on a device where nobody has picked who they are yet: a brand-new phone
// should get to set up first, and Wrapped opens on a later visit instead (it
// isn't marked as shown, and the Me tab always has it).
export function takeWrappedAutoOpen(pathname, now = new Date(), signedIn = !!getWhoamiId()) {
  const year = wrappedYear(now);
  if (!year || pathname !== "/" || !signedIn) return false;
  try {
    if (localStorage.getItem(keyFor(year))) return false;
    localStorage.setItem(keyFor(year), "1");
    return true;
  } catch {
    // Storage blocked: skip rather than pop it open on every single load.
    return false;
  }
}
