// "24 to go": how far a player is from the target, shown in the score table
// once they are close. Big-number games (Flip7, Nertz, Dutch Blitz) show it
// within the last 75 points, but never more than the top half of the target, so
// it does not appear from the first hand of a small game. Small-target games
// (Catchphrase to 7, Skip-Bo to 3) only show it for the very last point or win.
export const TO_GO_POINTS = 75;
export const SMALL_TARGET = 10;

export function toGoWindow(target) {
  if (!(target > 0)) return 0;
  if (target <= SMALL_TARGET) return 1;
  return Math.min(TO_GO_POINTS, Math.floor(target / 2));
}

// How many are left, or null when the player is not close yet (or has finished).
export function pointsToGo(total, target) {
  const left = target - (total || 0);
  if (!(left > 0) || left > toGoWindow(target)) return null;
  return left;
}

// "24 to go", "1 point to go", "1 win to go".
export function toGoText(left, unit) {
  if (left == null) return "";
  if (!unit) return `${left} to go`;
  return `${left} ${unit}${left === 1 ? "" : "s"} to go`;
}
