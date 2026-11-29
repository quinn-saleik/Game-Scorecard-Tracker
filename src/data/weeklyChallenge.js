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

// `week`: completed games finished that week. `before`: everything finished
// before the week started. Each progress() returns a count toward `goal`.
export const CHALLENGES = [
  { id: "variety", emoji: "🎲", title: "Variety Pack", desc: "Play 5 different games.", goal: 5, unit: "games",
    progress: ({ week }) => sizeOf(week, gameGroupLabel) },
  { id: "busy", emoji: "🔥", title: "Busy Week", desc: "Play 10 games as a family.", goal: 10, unit: "games",
    progress: ({ week }) => week.length },
  { id: "spread", emoji: "🤝", title: "Spread the Wealth", desc: "Get 4 different people to win a game.", goal: 4, unit: "winners",
    progress: ({ week }) => new Set(week.flatMap(winners)).size },
  { id: "bigtable", emoji: "🪑", title: "Big Table", desc: "Play a game with 5 or more players.", goal: 1, unit: "big games",
    progress: ({ week }) => (week.some((s) => (s.players || []).length >= 5) ? 1 : 0) },
  { id: "regulars", emoji: "📅", title: "Regulars", desc: "Play on 4 different days.", goal: 4, unit: "days",
    progress: ({ week }) => sizeOf(week, (s) => dayKey(when(s))) },
  { id: "fresh", emoji: "🌱", title: "Fresh Wins", desc: "Have 2 people each win a game they've never won before.", goal: 2, unit: "people",
    progress: ({ week, before }) => {
      const won = new Map(); // playerId -> games they've won so far
      const mark = (s, record) => {
        const g = gameGroupLabel(s);
        const firsts = [];
        for (const id of winners(s)) {
          if (!won.has(id)) won.set(id, new Set());
          if (!won.get(id).has(g)) firsts.push(id);
          won.get(id).add(g);
        }
        if (record) firsts.forEach((id) => record.add(id));
      };
      before.forEach((s) => mark(s, null));
      const fresh = new Set();
      [...week].sort((a, b) => when(a) - when(b)).forEach((s) => mark(s, fresh));
      return fresh.size;
    } },
  { id: "marathon", emoji: "🏃", title: "Marathon Night", desc: "Play 4 games in a single day.", goal: 4, unit: "games",
    progress: ({ week }) => maxPerKey(week, (s) => dayKey(when(s))) },
  { id: "dustoff", emoji: "🧹", title: "Dust Off", desc: `Play a game nobody has played in ${DORMANT_DAYS}+ days.`, goal: 1, unit: "games",
    progress: ({ week, before }) => {
      const last = new Map();
      for (const s of before) {
        const g = gameGroupLabel(s);
        if (!last.has(g) || when(s) > last.get(g)) last.set(g, when(s));
      }
      let hits = 0;
      for (const s of [...week].sort((a, b) => when(a) - when(b))) {
        const g = gameGroupLabel(s);
        const prev = last.get(g);
        if (prev && (when(s) - prev) / DAY_MS >= DORMANT_DAYS) hits += 1;
        last.set(g, when(s));
      }
      return hits;
    } },
  { id: "fullhouse", emoji: "🏠", title: "Full House", desc: "Get 6 different people to play a game.", goal: 6, unit: "people",
    progress: ({ week }) => new Set(week.flatMap((s) => (s.players || []).map((p) => p.id))).size },
  { id: "rematch", emoji: "🔁", title: "Rematch Week", desc: "Play the same game 3 times.", goal: 3, unit: "plays",
    progress: ({ week }) => maxPerKey(week, gameGroupLabel) },
  { id: "duel", emoji: "⚔️", title: "Duel Week", desc: "Play 3 two-player games.", goal: 3, unit: "duels",
    progress: ({ week }) => week.filter((s) => (s.players || []).length === 2).length },
  { id: "underdog", emoji: "🐕", title: "Underdog Story", desc: "Win a game after being last at the halfway point.", goal: 1, unit: "comebacks",
    progress: ({ week }) => week.filter((s) => winners(s).some((id) => wasLastAtHalf(s, id))).length },
];

export function challengeForWeek(weekStart) {
  const weeks = Math.round((weekStart - FIRST_WEEK) / (7 * DAY_MS));
  if (weeks < 0) return null;
  return CHALLENGES[weeks % CHALLENGES.length];
}

function evaluate(weekStart, completed) {
  const challenge = challengeForWeek(weekStart);
  if (!challenge) return null;
  const end = addDays(weekStart, 7);
  const done = completed.filter((s) => when(s));
  const week = done.filter((s) => when(s) >= weekStart && when(s) < end);
  const before = done.filter((s) => when(s) < weekStart);
  const progress = Math.min(challenge.goal, challenge.progress({ week, before }));
  return { weekStart, challenge, progress, goal: challenge.goal, done: progress >= challenge.goal };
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
