// Pure reaction helpers (no Firebase), so they can be unit tested. See reactions.js.
export const REACTIONS = [
  { type: "celebrate", emoji: "🎉", label: "Celebrate" },
  { type: "clap", emoji: "👏", label: "Clap" },
  { type: "fire", emoji: "🔥", label: "On fire" },
  { type: "wow", emoji: "😱", label: "No way" },
  { type: "ouch", emoji: "💀", label: "Ouch" },
];

export const REACTION_TYPES = REACTIONS.map((r) => r.type);
export const SHOW_FOR_MS = 30 * 1000; // ignore reactions older than this when they arrive

export function reactionEmoji(type) {
  return REACTIONS.find((r) => r.type === type)?.emoji || "🎉";
}

// What the receiver reads: "Amy is showing you some love".
export function reactionText(type, name) {
  switch (type) {
    case "celebrate":
      return `${name} is showing you some love!`;
    case "clap":
      return `${name} is clapping for you`;
    case "fire":
      return `${name} says you're on fire`;
    case "wow":
      return `${name} can't believe what they're seeing`;
    case "ouch":
      return `${name} felt that one`;
    default:
      return `${name} sent you a reaction`;
  }
}

// Should this device show a reaction? Yes if the signed-in player is in the
// game it's for, or if this device is looking at that game's screen (the
// phone scoring the game may be signed in as someone else).
export function shouldShowReaction(r, myId, pathname, nowMs = Date.now()) {
  if (!r || r.fromId === myId) return false;
  const at = r.createdAt?.toMillis ? r.createdAt.toMillis() : null;
  if (at == null || nowMs - at > SHOW_FOR_MS) return false;
  const inGame = !!myId && Array.isArray(r.toIds) && r.toIds.includes(myId);
  const watching = !!r.sessionId && (pathname || "").includes(r.sessionId);
  return inGame || watching;
}
