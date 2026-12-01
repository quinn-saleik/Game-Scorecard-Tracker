// Who is on the app right now, for the people icon in the top bar. Pure
// helpers (no Firebase) so they can be unit tested; see presence.js for the
// heartbeat that writes it. A device that is open and visible stamps its
// player's presence doc every couple of minutes (BEAT_MS); anyone seen within
// PRESENCE_MS counts as "on the app". Games with recent scoring (playingNow.js)
// count too, since the phone scoring a game may be signed in as someone else.
import { activeSessions } from "./playingNow";

// Firestore bills a read for every heartbeat delivered to every open device, so
// beats are sparse: one every 2.5 min, and someone counts as online for a bit
// over two beats (so one missed beat does not drop them).
export const BEAT_MS = 150 * 1000;
export const PRESENCE_MS = 330 * 1000;

// A coarse "where are they" from the route. Never the exact page.
export function areaFromPath(path) {
  const p = (path || "/").split("?")[0].split("#")[0];
  if (p.includes("/play/")) return "game";
  if (p.includes("/setup")) return "setup";
  if (p.includes("/recap") || p.includes("/history")) return "recap";
  if (p.startsWith("/wrapped")) return "wrapped";
  if (p.startsWith("/stats")) return "stats";
  if (p.startsWith("/hall")) return "fame";
  if (p.startsWith("/me") || p.startsWith("/players")) return "me";
  if (p === "/" || p === "") return "home";
  return "other";
}

export const AREAS = ["home", "stats", "fame", "me", "game", "recap", "wrapped", "setup", "other"];

const AREA_TEXT = {
  home: "Picking a game",
  stats: "Checking the stats",
  fame: "In the Hall of Fame",
  me: "On their Me tab",
  game: "Scoring a game",
  recap: "Looking at a recap",
  wrapped: "Watching Wrapped",
  setup: "Setting up a game",
  other: "On the app",
};

export function areaText(area) {
  return AREA_TEXT[area] || AREA_TEXT.other;
}

function millis(ts) {
  return ts?.toMillis ? ts.toMillis() : null;
}

// Presence docs seen within PRESENCE_MS, excluding me. A just-written server
// timestamp reads as null for a moment, so only other people's docs matter here.
export function onlineDocs(docs, meId, now = Date.now()) {
  return (docs || []).filter((d) => {
    if (!d || d.id === meId) return false;
    const at = millis(d.seenAt);
    return at != null && now - at <= PRESENCE_MS;
  });
}

// games: recently-scored games I'm not in. also: people on the app who are not
// in one of those games. people: everyone else who is around, counted once.
export function whoIsOn({ sessions, presence, meId, now = Date.now() }) {
  const games = activeSessions(sessions || [], meId, now);
  const inGames = new Set();
  for (const s of games) for (const p of s.players || []) inGames.add(p.id);
  const online = onlineDocs(presence, meId, now);
  const also = online
    .filter((d) => !inGames.has(d.id))
    .map((d) => ({ id: d.id, area: d.area || "other" }));
  const everyone = new Set(inGames);
  for (const d of online) everyone.add(d.id);
  everyone.delete(meId);
  return { games, also, people: everyone.size };
}

// Someone who left and came back within this long is not announced again, so a
// phone that sleeps and wakes does not spam "Amy's here!".
export const REJOIN_QUIET_MS = 10 * 60 * 1000;

// Who just showed up. prevIds is who was online at the last check (null on the
// very first check, when people already here are not announced). lastAnnounced
// maps id -> when they were last announced.
export function newArrivals(prevIds, currentIds, lastAnnounced, now = Date.now()) {
  if (!prevIds) return [];
  return [...currentIds].filter((id) => !prevIds.has(id) && now - (lastAnnounced.get(id) || 0) > REJOIN_QUIET_MS);
}

// "Amy's here!" / "Amy & Brad are here!" / "Amy, Brad & Jess are here!"
export function arrivalText(names) {
  if (names.length === 0) return "";
  if (names.length === 1) return `${names[0]}'s here!`;
  const head = names.slice(0, -1).join(", ");
  return `${head} & ${names[names.length - 1]} are here!`;
}
