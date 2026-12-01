// Who counts as "the owner" (Quinn): the only person who sees the Usage and
// Feedback tools on the Me tab. This only hides the buttons and the pages; it is
// not a security boundary (the Firestore rules still let any signed-in device
// read those collections), which is fine for a small family app.
//
// A player is the owner when their first name is Quinn, or when this device was
// flagged with localStorage "scorecard:owner" = "1" (a fallback if the name
// ever changes).
export const OWNER_FIRST_NAME = "quinn";
export const OWNER_FLAG_KEY = "scorecard:owner";

export function isOwnerPlayer(player, flag = false) {
  if (flag) return true;
  if (!player) return false;
  const first = String(player.firstName || player.name || "").trim().split(/\s+/)[0].toLowerCase();
  return first === OWNER_FIRST_NAME;
}

export function readOwnerFlag() {
  try {
    return localStorage.getItem(OWNER_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}
