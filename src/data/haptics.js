// Light vibration feedback, off with Settings > Feel > Vibration. Uses the
// Vibration API, which Android browsers support. iPhones (Safari and installed
// web apps) don't expose it, so there this quietly does nothing.
import { getPreferences } from "./preferences";

const PATTERNS = {
  tap: 8,
  success: [18, 40, 18, 40, 60],
};

export function haptic(kind = "tap") {
  try {
    if (!getPreferences().haptics) return;
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(PATTERNS[kind] || PATTERNS.tap);
  } catch {
    // no vibration available
  }
}
