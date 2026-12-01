// Who is playing right now, for the banner that lets you cheer them on.
// A game counts as active if anyone scored in it within the last 5 minutes
// (sessions carry `updatedAt`, set on creation and on every save).
export const ACTIVE_MS = 5 * 60 * 1000;

function millis(ts) {
  return ts?.toMillis ? ts.toMillis() : null;
}

// In-progress sessions with recent action, excluding games `myId` is in.
export function activeSessions(sessions, myId, now = Date.now()) {
  return sessions
    .filter((s) => s.status !== "completed")
    .filter((s) => !(s.players || []).some((p) => p.id === myId))
    .filter((s) => {
      // A just-written server timestamp reads as null for a moment: that is "just now".
      const at = s.updatedAt === null ? now : millis(s.updatedAt) ?? millis(s.startedAt);
      return at != null && now - at <= ACTIVE_MS;
    })
    .sort((a, b) => (millis(b.updatedAt) ?? now) - (millis(a.updatedAt) ?? now));
}

// ["Amy"] -> "Amy"; ["Amy","Brad"] -> "Amy & Brad"; three+ -> "Amy, Brad & Joel".
export function joinNames(names) {
  if (names.length <= 1) return names[0] || "";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

// Past this many players the banner says "Amy, Brad & 2 others".
export function namesLine(names, max = 3) {
  if (names.length <= max) return joinNames(names);
  const rest = names.length - (max - 1);
  return `${names.slice(0, max - 1).join(", ")} & ${rest} others`;
}

// How many different people are in these games ("3" for Amy, Brad and Jess).
export function peopleCount(sessions) {
  const ids = new Set();
  for (const s of sessions) for (const p of s.players || []) ids.add(p.id);
  return ids.size;
}
