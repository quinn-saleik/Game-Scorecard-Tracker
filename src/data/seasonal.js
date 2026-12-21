// Seasonal look. The winter theme runs Christmas Eve (December 24) through January 1 (device
// local time) and switches itself off after that; anyone can turn it off in
// Settings (preference `winter`, on by default). See src/winter.css.
// The drop (hats, frames, My look, photo crop, the gold leader bar): Quinn moved it up to
// Dec 21 2026, local time. The winter theme and greeting still wait for Christmas Eve.
export const DROP_START = new Date(2026, 11, 21);
export const WINTER_START = new Date(2026, 11, 24);

// Owner-only preview (Me > Owner tools): this device acts as if it were Christmas Eve, so the
// winter theme and greeting can be tried early. Nobody else is affected.
export const PREVIEW_KEY = "scorecard:preview-drop";
export function previewOn() {
  try {
    return localStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}
export function setPreview(on) {
  try {
    if (on) localStorage.setItem(PREVIEW_KEY, "1");
    else localStorage.removeItem(PREVIEW_KEY);
  } catch {
    /* no storage: preview can't be kept */
  }
}

// "Now" for seasonal features: in preview, Christmas Eve 2026 at the current time of day.
export function seasonNow(real = new Date(), preview = previewOn()) {
  if (!preview || real >= WINTER_START) return real;
  const d = new Date(real);
  d.setFullYear(2026, 11, 24);
  return d;
}

export function dropLive(now = seasonNow()) {
  return now >= DROP_START;
}

export function isWinterSeason(date = seasonNow()) {
  return (date.getMonth() === 11 && date.getDate() >= 24) || (date.getMonth() === 0 && date.getDate() === 1);
}

export function winterActive(prefs, date = seasonNow()) {
  return prefs?.winter !== false && isWinterSeason(date);
}

// Opening greeting: a short splash the first time the app is opened on Christmas
// Eve and again on Christmas Day (once per device per day). Only while the winter
// theme is active, so turning the theme off in Settings also turns this off.
export function holidayGreetingText(date = seasonNow()) {
  if (date.getMonth() !== 11) return null;
  if (date.getDate() === 24) return "Merry Christmas Eve";
  if (date.getDate() === 25) return "Merry Christmas";
  return null;
}

export function greetingKey(date = seasonNow()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

// `seenKey`: the key stored the last time the greeting was shown on this device.
// Returns { text, key } when it should show now, otherwise null.
export function greetingToShow(prefs, date = seasonNow(), seenKeys = []) {
  if (!winterActive(prefs, date)) return null;
  const text = holidayGreetingText(date);
  if (!text) return null;
  const key = greetingKey(date);
  return seenKeys.includes(key) ? null : { text, key };
}
