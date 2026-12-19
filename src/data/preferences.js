// Local device display preferences (theme + text size) — deliberately NOT
// synced through Firestore. Different family members' phones can want
// different settings, and there's no per-device user account to hang a
// synced preference off of, so localStorage is the right tool here (unlike
// game data, this never needs to be shared or backed up).
import { winterActive, dropLive } from "./seasonal";

const STORAGE_KEY = "scorecard-preferences";

const TEXT_SIZES = ["normal", "large", "xlarge"];

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getPreferences() {
  const stored = readStored();
  return {
    theme: stored.theme === "dark" ? "dark" : "light",
    textSize: TEXT_SIZES.includes(stored.textSize) ? stored.textSize : "normal",
    // Feel: small animations. On unless someone turned them off.
    motion: stored.motion !== false,
    // Seasonal winter look (only ever applies in December, see data/seasonal.js).
    winter: stored.winter !== false,
  };
}

export function savePreferences(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage unavailable (private browsing, quota, etc.) — preferences
    // just won't persist across reloads; not worth surfacing an error for.
  }
}

// Applies the given preferences to the document immediately. Call on
// startup (before first paint, to avoid a flash of the wrong theme) and
// again whenever the user changes a setting.
export function applyPreferences(prefs) {
  const html = document.documentElement;
  html.classList.toggle("dark", prefs.theme === "dark");
  html.classList.toggle("no-motion", prefs.motion === false);
  html.classList.toggle("winter", winterActive(prefs));
  // Christmas Eve 2026 drop: the gold leader row on scoreboards (index.css "drop-live").
  html.classList.toggle("drop-live", dropLive());
  html.classList.remove("text-lg", "text-xl");
  if (prefs.textSize === "large") html.classList.add("text-lg");
  if (prefs.textSize === "xlarge") html.classList.add("text-xl");
}

// Is the app allowed to animate (the setting, and the phone's own reduce-motion)?
// For JS-driven effects like confetti; CSS animations check the same two things.
export function motionEnabled() {
  try {
    if (getPreferences().motion === false) return false;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  } catch {
    // fall through: animate
  }
  return true;
}
