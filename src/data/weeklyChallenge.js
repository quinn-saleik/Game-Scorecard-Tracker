// Weekly family challenge: one shared goal per week (Monday to Sunday, device
// local time), picked from a fixed pool in a fixed order, so every phone shows
// the same one with nothing stored. Progress is derived from completed games,
// like badges. A finished week counts as a family trophy.
import { gameGroupLabel, wasLastAtHalf } from "./stats";

const DAY_MS = 86400000;
// The first challenge week starts this Monday (local time).
export const FIRST_WEEK = new Date(2026, 10, 30);
const DORMANT_DAYS = 60;

const when = (s) => s.completedAt?.toDate?.() || null;
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const winners = (s) => s.winnerIds || [];
const sizeOf = (arr, f) => new Set(arr.map(f)).size;
const maxPerKey = (arr, keyOf) => {
  const m = new Map();
  for (const x of arr) m.set(keyOf(x), (m.get(keyOf(x)) || 0) + 1);
  return Math.max(0, ...m.values());
};

// Monday 00:00 (local) of the week containing `date`.
export function weekStartOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayName = (s) => DAY_NAMES[when(s).getDay()];
const idsOf = (s) => (s.players || []).map((p) => p.id);
const byTime = (a, b) => a.at - b.at;
// One line of "what counted" for a game: what it was, when, and who sat in.
const gameEntry = (s, detail) => ({
  label: gameGroupLabel(s),
  detail: detail || `${dayName(s)} · ${(s.players || []).length} players`,
  playerIds: idsOf(s),
  at: when(s),
});

// Each challenge lists `entries`: the things that count toward the goal, each
// with who was part of it. Progress is simply how many there are. `week` is the
// completed games finished that week, `before` everything finished earlier.
const def = (c) => ({ ...c, progress: (ctx) => c.entries(ctx).length });

export const CHALLENGES = [
  def({ id: "variety", emoji: "🎲", title: "Variety Pack", desc: "Play 5 different games.", goal: 5, unit: "games",
    entries: ({ week }) => {
      const games = new Map();
      for (const s of [...week].sort((a, b) => when(a) - when(b))) {
        const g = gameGroupLabel(s);
        if (!games.has(g)) games.set(g, { label: g, plays: 0, ids: new Set(), at: when(s) });
        const e = games.get(g);
        e.plays += 1;
        idsOf(s).forEach((id) => e.ids.add(id));
      }
      return [...games.values()].map((e) => ({
        label: e.label,
        detail: e.plays > 1 ? `played ${e.plays}×` : "played once",
        playerIds: [...e.ids],
        at: e.at,
      }));
    } }),
  def({ id: "busy", emoji: "🔥", title: "Busy Week", desc: "Play 10 games as a family.", goal: 10, unit: "games",
    entries: ({ week }) => week.map((s) => gameEntry(s)).sort(byTime) }),
  def({ id: "spread", emoji: "🤝", title: "Spread the Wealth", desc: "Get 4 different people to win a game.", goal: 4, unit: "winners",
    entries: ({ week }) => {
      const out = new Map();
      for (const s of [...week].sort((a, b) => when(a) - when(b))) {
        for (const id of winners(s)) {
          if (!out.has(id)) out.set(id, { label: `Won ${gameGroupLabel(s)}`, detail: dayName(s), playerIds: [id], at: when(s) });
        }
      }
      return [...out.values()];
    } }),
  def({ id: "bigtable", emoji: "🪑", title: "Big Table", desc: "Play a game with 5 or more players.", goal: 1, unit: "big games",
    entries: ({ week }) => week.filter((s) => (s.players || []).length >= 5).map((s) => gameEntry(s)).sort(byTime) }),
  def({ id: "regulars", emoji: "📅", title: "Regulars", desc: "Play on 4 different days.", goal: 4, unit: "days",
    entries: ({ week }) => {
      const days = new Map();
      for (const s of [...week].sort((a, b) => when(a) - when(b))) {
        const k = dayKey(when(s));
        if (!days.has(k)) days.set(k, { label: dayName(s), games: [], ids: new Set(), at: when(s) });
        const d = days.get(k);
        d.games.push(gameGroupLabel(s));
        idsOf(s).forEach((id) => d.ids.add(id));
      }
      return [...days.values()].map((d) => ({
        label: d.label,
        detail: [...new Set(d.games)].join(", "),
        playerIds: [...d.ids],
        at: d.at,
      }));
    } }),
  def({ id: "fresh", emoji: "🌱", title: "Fresh Wins", desc: "Have 2 people each win a game they've never won before.", goal: 2, unit: "people",
    entries: ({ week, before }) => {
      const won = new Map(); // playerId -> games they've won so far
      const mark = (s, out) => {
        const g = gameGroupLabel(s);
        for (const id of winners(s)) {
          if (!won.has(id)) won.set(id, new Set());
          if (!won.get(id).has(g) && out && !out.has(id)) out.set(id, { label: `First ${g} win`, detail: dayName(s), playerIds: [id], at: when(s) });
          won.get(id).add(g);
        }
      };
      before.forEach((s) => mark(s, null));
      const out = new Map();
      [...week].sort((a, b) => when(a) - when(b)).forEach((s) => mark(s, out));
      return [...out.values()];
    } }),
  def({ id: "marathon", emoji: "🏃", title: "Marathon Night", desc: "Play 4 games in a single day.", goal: 4, unit: "games",
    entries: ({ week }) => {
      const days = new Map();
      for (const s of week) {
        const k = dayKey(when(s));
        if (!days.has(k)) days.set(k, []);
        days.get(k).push(s);
      }
      let best = [];
      for (const list of days.values()) if (list.length > best.length) best = list;
      return best.map((s) => gameEntry(s)).sort(byTime);
    } }),
  def({ id: "dustoff", emoji: "🧹", title: "Dust Off", desc: `Play a game nobody has played in ${DORMANT_DAYS}+ days.`, goal: 1, unit: "games",
    entries: ({ week, before }) => {
      const last = new Map();
      for (const s of before) {
        const g = gameGroupLabel(s);
        if (!last.has(g) || when(s) > last.get(g)) last.set(g, when(s));
      }
      const out = [];
      for (const s of [...week].sort((a, b) => when(a) - when(b))) {
        const g = gameGroupLabel(s);
        const prev = last.get(g);
        if (prev) {
          const days = Math.round((when(s) - prev) / DAY_MS);
          if (days >= DORMANT_DAYS) out.push(gameEntry(s, `${dayName(s)} · first time in ${days} days`));
        }
        last.set(g, when(s));
      }
      return out;
    } }),
  def({ id: "fullhouse", emoji: "🏠", title: "Full House", desc: "Get 6 different people to play a game.", goal: 6, unit: "people",
    entries: ({ week }) => {
      const games = new Map(); // playerId -> games played this week
      for (const s of [...week].sort((a, b) => when(a) - when(b))) {
        for (const id of idsOf(s)) {
          if (!games.has(id)) games.set(id, { n: 0, at: when(s) });
          games.get(id).n += 1;
        }
      }
      return [...games.entries()].map(([id, g]) => ({ label: "Played", detail: g.n === 1 ? "1 game" : `${g.n} games`, playerIds: [id], at: g.at }));
    } }),
  def({ id: "rematch", emoji: "🔁", title: "Rematch Week", desc: "Play the same game 3 times.", goal: 3, unit: "plays",
    entries: ({ week }) => {
      const by = new Map();
      for (const s of week) {
        const g = gameGroupLabel(s);
        if (!by.has(g)) by.set(g, []);
        by.get(g).push(s);
      }
      let best = [];
      for (const list of by.values()) if (list.length > best.length) best = list;
      return best.map((s) => gameEntry(s)).sort(byTime);
    } }),
  def({ id: "duel", emoji: "⚔️", title: "Duel Week", desc: "Play 3 two-player games.", goal: 3, unit: "duels",
    entries: ({ week }) => week.filter((s) => (s.players || []).length === 2).map((s) => gameEntry(s, `${dayName(s)} · ${winners(s).length ? "decided" : "played"}`)).sort(byTime) }),
  def({ id: "underdog", emoji: "🐕", title: "Underdog Story", desc: "Win a game after being last at the halfway point.", goal: 1, unit: "comebacks",
    entries: ({ week }) =>
      week
        .filter((s) => winners(s).some((id) => wasLastAtHalf(s, id)))
        .map((s) => ({
          label: gameGroupLabel(s),
          detail: `${dayName(s)} · comeback win`,
          playerIds: winners(s).filter((id) => wasLastAtHalf(s, id)),
          at: when(s),
        }))
        .sort(byTime) }),
];

export function challengeForWeek(weekStart) {
  const weeks = Math.round((weekStart - FIRST_WEEK) / (7 * DAY_MS));
  if (weeks < 0) return null;
  return CHALLENGES[weeks % CHALLENGES.length];
}

// Who was part of the things that counted, with how many each: most first.
export function contributorsOf(entries) {
  const n = new Map();
  for (const e of entries) for (const id of new Set(e.playerIds)) n.set(id, (n.get(id) || 0) + 1);
  return [...n.entries()].map(([playerId, count]) => ({ playerId, count })).sort((a, b) => b.count - a.count || a.playerId.localeCompare(b.playerId));
}

function evaluate(weekStart, completed) {
  const challenge = challengeForWeek(weekStart);
  if (!challenge) return null;
  const end = addDays(weekStart, 7);
  const done = completed.filter((s) => when(s));
  const week = done.filter((s) => when(s) >= weekStart && when(s) < end);
  const before = done.filter((s) => when(s) < weekStart);
  const entries = challenge.entries({ week, before });
  const progress = Math.min(challenge.goal, entries.length);
  return { weekStart, challenge, progress, goal: challenge.goal, done: progress >= challenge.goal, entries, contributors: contributorsOf(entries) };
}

// This week's challenge, or null before the first week.
export function currentChallenge(completed, now = new Date()) {
  const start = weekStartOf(now);
  const cur = evaluate(start, completed);
  if (!cur) return null;
  const end = addDays(start, 7);
  return { ...cur, daysLeft: Math.max(1, Math.ceil((end - now) / DAY_MS)) };
}

// Every week from the first one through this week, oldest first.
export function challengeHistory(completed, now = new Date()) {
  const out = [];
  for (let w = FIRST_WEEK; w <= weekStartOf(now); w = addDays(w, 7)) out.push(evaluate(w, completed));
  return out;
}

export function trophyCount(completed, now = new Date()) {
  return challengeHistory(completed, now).filter((w) => w.done).length;
}

// Completed weeks this player helped with: they were in at least one of the
// games that counted toward the goal. A trophy is family-wide, but only the
// people who contributed get credit for it (Me tab, Wrapped).
export function trophiesHelped(completed, playerId, now = new Date()) {
  if (!playerId) return 0;
  return challengeHistory(completed, now).filter((w) => w.done && w.contributors.some((c) => c.playerId === playerId)).length;
}
