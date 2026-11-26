// When "Scorecard Wrapped" is visible. It opens on Nov 26 and covers that
// calendar year; it stays open through January for people who missed it
// (still showing the year just ended). Any other time it's hidden — except
// via the unlinked /wrapped/preview route used to test it early.
export const WRAPPED_START_MONTH = 10; // November (0-indexed)
export const WRAPPED_START_DAY = 26;

// The year to wrap right now, or null when it isn't time yet.
export function wrappedYear(now = new Date()) {
  if (now.getMonth() === 0) return now.getFullYear() - 1;
  if (now >= new Date(now.getFullYear(), WRAPPED_START_MONTH, WRAPPED_START_DAY)) return now.getFullYear();
  return null;
}

// First year Wrapped ever runs. From each year's start date onward that year's
// Wrapped stays reachable (newest first) so it can be revisited after the
// January window closes — the Me tab lists them.
export const FIRST_WRAPPED_YEAR = 2026;
export function wrappedYears(now = new Date()) {
  const out = [];
  for (let y = now.getFullYear(); y >= FIRST_WRAPPED_YEAR; y--) {
    if (now >= new Date(y, WRAPPED_START_MONTH, WRAPPED_START_DAY)) out.push(y);
  }
  return out;
}
