import { describe, it, expect } from "vitest";
import { CHALLENGES, FIRST_WEEK, challengeForWeek, currentChallenge, challengeHistory, trophyCount, weekStartOf, contributorsOf } from "./weeklyChallenge";

const at = (y, m, d, h = 12) => ({ toDate: () => new Date(y, m, d, h) });
let n = 0;
const game = (gameType, ids, winner, when, extra = {}) => ({
  id: `g${n++}`,
  gameType,
  status: "completed",
  players: ids.map((id) => ({ id })),
  winnerIds: [winner],
  rounds: [],
  config: {},
  completedAt: when,
  ...extra,
});
// FIRST_WEEK is Mon Nov 30 2026 -> "variety" (index 0).
const NOW = new Date(2026, 11, 2, 18); // Wed Dec 2

describe("weeks", () => {
  it("starts weeks on Monday", () => {
    expect(weekStartOf(new Date(2026, 11, 6)).getDate()).toBe(30); // Sun Dec 6 -> Mon Nov 30
    expect(weekStartOf(new Date(2026, 11, 7)).getDate()).toBe(7);
  });
  it("rotates through the pool and nothing before the first week", () => {
    expect(challengeForWeek(FIRST_WEEK).id).toBe("variety");
    expect(challengeForWeek(new Date(2026, 11, 7)).id).toBe(CHALLENGES[1].id);
    expect(challengeForWeek(new Date(2026, 10, 23))).toBeNull();
    expect(currentChallenge([], new Date(2026, 10, 29))).toBeNull();
  });
});

describe("progress", () => {
  it("variety counts different games this week only", () => {
    const sessions = [
      game("flip7", ["a", "b"], "a", at(2026, 11, 1)),
      game("flip7", ["a", "b"], "b", at(2026, 11, 1)),
      game("oh-heck", ["a", "b"], "a", at(2026, 11, 2)),
      game("golf", ["a", "b"], "a", at(2026, 10, 25)), // last week
    ];
    const c = currentChallenge(sessions, NOW);
    expect(c.challenge.id).toBe("variety");
    expect(c.progress).toBe(2);
    expect(c.goal).toBe(5);
    expect(c.done).toBe(false);
    expect(c.daysLeft).toBe(5);
  });
  it("completes and counts a trophy", () => {
    const games = ["flip7", "oh-heck", "golf", "euchre-3p", "hearts"].map((g, i) => game(g, ["a", "b"], "a", at(2026, 11, 1, 10 + i)));
    expect(currentChallenge(games, NOW).done).toBe(true);
    expect(trophyCount(games, NOW)).toBe(1);
    expect(trophyCount([], NOW)).toBe(0);
  });
  it("history lists each week up to this one", () => {
    expect(challengeHistory([], new Date(2026, 11, 15))).toHaveLength(3);
  });
});

describe("individual challenges", () => {
  const byId = (id) => CHALLENGES.find((c) => c.id === id);
  const run = (id, week, before = []) => byId(id).progress({ week, before });
  it("big table needs 5+ players", () => {
    expect(run("bigtable", [game("flip7", ["a", "b", "c", "d"], "a", at(2026, 11, 1))])).toBe(0);
    expect(run("bigtable", [game("flip7", ["a", "b", "c", "d", "e"], "a", at(2026, 11, 1))])).toBe(1);
  });
  it("marathon is the most games in one day, regulars the number of days", () => {
    const w = [at(2026, 11, 1, 9), at(2026, 11, 1, 12), at(2026, 11, 3, 9)].map((t) => game("flip7", ["a", "b"], "a", t));
    expect(run("marathon", w)).toBe(2);
    expect(run("regulars", w)).toBe(2);
  });
  it("fresh wins counts people winning a game for the first time", () => {
    const before = [game("flip7", ["a", "b"], "a", at(2026, 10, 1))];
    const week = [
      game("flip7", ["a", "b"], "a", at(2026, 11, 1)), // a already won flip7
      game("flip7", ["a", "b"], "b", at(2026, 11, 2)), // b's first flip7 win
      game("golf", ["a", "b"], "a", at(2026, 11, 3)), // a's first golf win
    ];
    expect(run("fresh", week, before)).toBe(2);
  });
  it("dust off needs a game dormant for 60+ days", () => {
    const before = [game("golf", ["a", "b"], "a", at(2026, 8, 1)), game("flip7", ["a", "b"], "a", at(2026, 10, 20))];
    expect(run("dustoff", [game("golf", ["a", "b"], "a", at(2026, 11, 1))], before)).toBe(1);
    expect(run("dustoff", [game("flip7", ["a", "b"], "a", at(2026, 11, 1))], before)).toBe(0);
  });
  it("spread, full house, rematch and duel", () => {
    const week = [
      game("flip7", ["a", "b"], "a", at(2026, 11, 1)),
      game("flip7", ["a", "c"], "c", at(2026, 11, 2)),
      game("flip7", ["b", "c"], "b", at(2026, 11, 3)),
    ];
    expect(run("spread", week)).toBe(3);
    expect(run("fullhouse", week)).toBe(3);
    expect(run("rematch", week)).toBe(3);
    expect(run("duel", week)).toBe(3);
  });
});

describe("who contributed", () => {
  const week = [
    game("flip7", ["a", "b", "c"], "a", at(2026, 11, 1)),
    game("flip7", ["a", "b"], "b", at(2026, 11, 2)),
    game("golf", ["a", "c"], "c", at(2026, 11, 3)),
  ];
  it("variety lists each game once with everyone who played it", () => {
    const c = currentChallenge(week, NOW);
    expect(c.entries.map((e) => e.label).sort()).toHaveLength(2);
    expect(c.entries).toHaveLength(2);
    const flip = c.entries[0];
    expect(flip.detail).toBe("played 2×");
    expect([...flip.playerIds].sort()).toEqual(["a", "b", "c"]);
  });
  it("counts how many counted items each player was part of", () => {
    const c = currentChallenge(week, NOW);
    expect(c.contributors).toEqual([
      { playerId: "a", count: 2 },
      { playerId: "c", count: 2 },
      { playerId: "b", count: 1 },
    ]);
  });
  it("entry count always matches progress", () => {
    for (const ch of CHALLENGES) {
      expect(ch.progress({ week, before: [] })).toBe(ch.entries({ week, before: [] }).length);
    }
  });
  it("contributorsOf counts a player once per entry", () => {
    expect(contributorsOf([{ playerIds: ["a", "a", "b"] }, { playerIds: ["a"] }])).toEqual([
      { playerId: "a", count: 2 },
      { playerId: "b", count: 1 },
    ]);
  });
});

describe("trophiesHelped", () => {
  it("credits only players who were in the games that counted", async () => {
    const { trophiesHelped } = await import("./weeklyChallenge");
    const mk = (i, ids) => ({
      id: `g${i}`, gameType: "flip7", status: "completed", winnerIds: [ids[0]],
      players: ids.map((id) => ({ id })),
      completedAt: { toDate: () => new Date(2026, 11, 1, 10 + i) },
    });
    // Busy Week isn't first; Variety Pack (5 different games) is. Build 5 different games for week 1.
    const types = ["flip7", "golf", "nertz", "skip-bo", "phase-10"];
    const games = types.map((t, i) => ({ ...mk(i, i < 4 ? ["a", "b"] : ["a", "c"]), gameType: t }));
    const now = new Date(2026, 11, 3);
    expect(trophiesHelped(games, "a", now)).toBe(1);
    expect(trophiesHelped(games, "c", now)).toBe(1);
    expect(trophiesHelped(games, "zed", now)).toBe(0);
    expect(trophiesHelped(games, null, now)).toBe(0);
  });
});
