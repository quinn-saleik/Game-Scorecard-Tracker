// Hats and frames people earn by playing (the Christmas Eve 2026 drop).
// Like achievements, nothing about earning is stored: it is all worked out
// from finished games, so past games count and undos/edits stay correct.
// The only thing saved is what each person chose to wear (players/{id}
// fields `hat` and `frame`, see data/looks.js).
//
// Dates and times use Central time (the couch the game was played on), the
// same as the day-based achievements in stats.js.
//
// `drop`: 1 = live from Christmas Eve 2026; 2 = the New Year drop (defined
// so the rules are written down, not offered yet). Flip LIVE_DROP to 2 to
// switch the second batch on.
import { gameGroupKey } from "./stats";
import { trophiesHelped } from "./weeklyChallenge";

export const LIVE_DROP = 1;

const CENTRAL = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  hourCycle: "h23",
});

// { y, m (1-12), d, h (0-23) } in Central time.
export function centralParts(date) {
  const out = {};
  for (const part of CENTRAL.formatToParts(date)) {
    if (part.type === "year") out.y = Number(part.value);
    if (part.type === "month") out.m = Number(part.value);
    if (part.type === "day") out.d = Number(part.value);
    if (part.type === "hour") out.h = Number(part.value) % 24;
  }
  return out;
}

const whenOf = (s) => s.completedAt?.toDate?.() || (s.completedAt instanceof Date ? s.completedAt : null);
const didWin = (s, id) => (s.winnerIds || []).includes(id);

// Thanksgiving: the fourth Thursday of November.
export function thanksgivingDay(year) {
  const first = new Date(year, 10, 1).getDay(); // 0 = Sunday
  const firstThursday = 1 + ((4 - first + 7) % 7);
  return firstThursday + 21;
}

// Late night: 11 PM through 3:59 AM.
const isLate = (h) => h >= 23 || h < 4;

// Holiday-week season a game belongs to (Dec 24 through Jan 1), keyed by the December's year.
function holidaySeason({ y, m, d }) {
  if (m === 12 && d >= 24) return y;
  if (m === 1 && d === 1) return y - 1;
  return null;
}

// Everything the rules need about one player, worked out once.
export function playerFacts(playerId, completedSessions, now = new Date()) {
  const mine = (completedSessions || []).filter((s) => (s.players || []).some((p) => p.id === playerId));
  const facts = {
    games: mine.length,
    wins: 0,
    dates: [], // Central parts of each finished game
    winGroups: new Set(),
    trophiesHelped: trophiesHelped(completedSessions || [], playerId, now),
  };
  for (const s of mine) {
    const won = didWin(s, playerId);
    if (won) {
      facts.wins += 1;
      facts.winGroups.add(gameGroupKey(s));
    }
    const when = whenOf(s);
    if (when) facts.dates.push(centralParts(when));
  }
  return facts;
}

export const ITEMS = [
  // ---- Hats ----
  { id: "santa", kind: "hat", label: "Santa hat", how: "Finish a game on Christmas Day", drop: 1,
    earned: (f) => f.dates.some((p) => p.m === 12 && p.d === 25) },
  { id: "party", kind: "hat", label: "Party hat", how: "Finish a game on New Year's Eve or Day", drop: 1,
    earned: (f) => f.dates.some((p) => (p.m === 12 && p.d === 31) || (p.m === 1 && p.d === 1)) },
  { id: "beanie", kind: "hat", label: "Winter beanie", how: "Play 3 games between Dec 24 and Jan 1", drop: 1,
    earned: (f) => {
      const n = new Map();
      for (const p of f.dates) {
        const season = holidaySeason(p);
        if (season !== null) n.set(season, (n.get(season) || 0) + 1);
      }
      return [...n.values()].some((c) => c >= 3);
    } },
  { id: "crown", kind: "hat", label: "Crown", how: "Win 50 games", drop: 1, earned: (f) => f.wins >= 50 },
  { id: "visor", kind: "hat", label: "Card-shark visor", how: "Play 100 games", drop: 1, earned: (f) => f.games >= 100 },
  { id: "nightcap", kind: "hat", label: "Nightcap", how: "Finish a game after 11 PM", drop: 1,
    earned: (f) => f.dates.some((p) => isLate(p.h)) },
  { id: "pilgrim", kind: "hat", label: "Pilgrim hat", how: "Finish a game on Thanksgiving", drop: 2,
    earned: (f) => f.dates.some((p) => p.m === 11 && p.d === thanksgivingDay(p.y)) },

  // ---- Frames ----
  { id: "bronze", kind: "frame", label: "Bronze", how: "Win 10 games", drop: 1, earned: (f) => f.wins >= 10 },
  { id: "silver", kind: "frame", label: "Silver", how: "Win 25 games", drop: 1, earned: (f) => f.wins >= 25 },
  { id: "gold", kind: "frame", label: "Gold", how: "Win 100 games", drop: 1, earned: (f) => f.wins >= 100 },
  { id: "rainbow", kind: "frame", label: "Rainbow", how: "Win 5 different games", drop: 1, earned: (f) => f.winGroups.size >= 5 },
  { id: "holly", kind: "frame", label: "Holly", how: "Help win 5 family challenges", drop: 1, earned: (f) => f.trophiesHelped >= 5 },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export function liveItems(drop = LIVE_DROP) {
  return ITEMS.filter((i) => i.drop <= drop);
}

// Ids of the live items this player has earned.
export function earnedItemIds(playerId, completedSessions, now = new Date(), drop = LIVE_DROP) {
  if (!playerId) return [];
  const facts = playerFacts(playerId, completedSessions, now);
  return liveItems(drop).filter((i) => i.earned(facts)).map((i) => i.id);
}

// Items this finished game unlocked, per player in lineup order: earned with
// the game counted, not without it. null while the feed hasn't caught up.
export function computeNewUnlocks(session, players, completedSessions, now = new Date()) {
  if (!session || !(completedSessions || []).some((s) => s.id === session.id)) return null;
  const before = completedSessions.filter((s) => s.id !== session.id);
  const out = [];
  for (const sp of session.players || []) {
    const had = new Set(earnedItemIds(sp.id, before, now));
    const player = (players || []).find((p) => p.id === sp.id) || sp;
    for (const id of earnedItemIds(sp.id, completedSessions, now)) {
      if (!had.has(id)) out.push({ player, item: ITEM_BY_ID[id] });
    }
  }
  return out;
}

// A saved choice only shows if it is a live item of the right kind.
export function wearable(id, kind) {
  const item = ITEM_BY_ID[id];
  return item && item.kind === kind && item.drop <= LIVE_DROP ? id : null;
}
