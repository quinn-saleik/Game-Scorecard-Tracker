import { describe, it, expect } from "vitest";
import {
  computePlayerStats,
  computePlayerDetail,
  computeGameStats,
  computeAchievements,
  computeHallOfFame,
} from "./stats";

// Firestore Timestamps expose .toDate() — every consumer in stats.js reads
// completedAt that way, so fixtures need to match that shape rather than a
// plain Date.
function ts(iso) {
  return { toDate: () => new Date(iso) };
}

const players = [
  { id: "p1", name: "Marsha" },
  { id: "p2", name: "Doug" },
  { id: "p3", name: "Riley" },
];

function makeSession({ id, gameType, config, playerIds, winnerIds, totals, rounds, completedAt }) {
  return {
    id,
    gameType,
    config: config || {},
    players: playerIds.map((pid) => ({ id: pid, name: pid })),
    winnerIds: winnerIds || [],
    totals: totals || {},
    rounds: rounds || [],
    completedAt: ts(completedAt),
  };
}

describe("computePlayerStats", () => {
  it("tallies games played, wins, and win % per player", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], totals: { p1: 200, p2: 150 }, completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p2"], totals: { p1: 100, p2: 210 }, completedAt: "2026-01-02" }),
    ];
    const stats = computePlayerStats(players, sessions);
    const p1 = stats.find((s) => s.playerId === "p1");
    expect(p1.gamesPlayed).toBe(2);
    expect(p1.wins).toBe(1);
    expect(p1.winPct).toBe(50);

    const p3 = stats.find((s) => s.playerId === "p3");
    expect(p3.gamesPlayed).toBe(0);
    expect(p3.winPct).toBe(0); // no divide-by-zero
    expect(p3.favoriteGame).toBe("—");
  });

  it("groups 'Other' sessions by their custom name instead of lumping them together", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "other", config: { customName: "Poker" }, playerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "other", config: { customName: "Poker" }, playerIds: ["p1"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "other", config: { customName: "Yahtzee" }, playerIds: ["p1"], completedAt: "2026-01-03" }),
    ];
    const [p1] = computePlayerStats([players[0]], sessions);
    expect(p1.gamesPlayed).toBe(3);
    expect(p1.favoriteGame).toBe("Poker"); // 2 Poker vs 1 Yahtzee
  });

  it("skips a player who no longer exists on the roster without crashing", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["ghost-id"], winnerIds: ["ghost-id"], totals: { "ghost-id": 50 }, completedAt: "2026-01-01" }),
    ];
    expect(() => computePlayerStats(players, sessions)).not.toThrow();
  });

  it("tracks the most recent lastPlayedAt across sessions", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1"], completedAt: "2026-03-15" }),
      makeSession({ id: "s3", gameType: "flip7", playerIds: ["p1"], completedAt: "2026-02-01" }),
    ];
    const [p1] = computePlayerStats([players[0]], sessions);
    expect(p1.lastPlayedAt.toISOString().slice(0, 10)).toBe("2026-03-15");
  });
});

describe("computePlayerDetail", () => {
  it("returns null for an unknown player instead of throwing", () => {
    expect(computePlayerDetail("nobody", players, [])).toBeNull();
  });

  it("orders history newest-first and computes current + longest win streaks", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "flip7", playerIds: ["p1"], winnerIds: [], completedAt: "2026-01-03" }), // lost, breaks streak
      makeSession({ id: "s4", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-04" }),
    ];
    const detail = computePlayerDetail("p1", players, sessions);
    expect(detail.history.map((h) => h.sessionId)).toEqual(["s4", "s3", "s2", "s1"]);
    expect(detail.longestStreak).toBe(2); // s1 -> s2
    expect(detail.currentStreak).toBe(1); // only s4, since s3 (more recent than s1/s2) was a loss
    expect(detail.lastWin.gameLabel).toBe("Flip7");
  });

  it("reports zero streaks and no lastWin for a player who's never won", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], winnerIds: [], completedAt: "2026-01-01" }),
    ];
    const detail = computePlayerDetail("p1", players, sessions);
    expect(detail.currentStreak).toBe(0);
    expect(detail.longestStreak).toBe(0);
    expect(detail.lastWin).toBeNull();
  });
});

describe("computeGameStats", () => {
  it("counts sessions per game, splitting 'Other' by custom name", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "other", config: { customName: "Poker" }, playerIds: ["p1"], completedAt: "2026-01-03" }),
    ];
    const counts = computeGameStats(sessions);
    expect(counts.find((c) => c.label === "Flip7").count).toBe(2);
    expect(counts.find((c) => c.label === "Poker").count).toBe(1);
  });

  it("gives two different custom 'Other' games distinct groupKeys, not just the shared gameType", () => {
    // Regression test: every custom game shares gameType "other", so a UI
    // list keyed by gameType (e.g. React's `key` prop) would collide two
    // different custom games into a single row. groupKey is what actually
    // distinguishes them.
    const sessions = [
      makeSession({ id: "s1", gameType: "other", config: { customName: "Poker" }, playerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "other", config: { customName: "Yahtzee" }, playerIds: ["p1"], completedAt: "2026-01-02" }),
    ];
    const counts = computeGameStats(sessions);
    expect(counts).toHaveLength(2);
    const groupKeys = counts.map((c) => c.groupKey);
    expect(new Set(groupKeys).size).toBe(2);
    expect(counts.find((c) => c.label === "Poker").count).toBe(1);
    expect(counts.find((c) => c.label === "Yahtzee").count).toBe(1);
  });
});

describe("computeAchievements", () => {
  it("returns an empty list for an unknown player", () => {
    expect(computeAchievements("nobody", players, [])).toEqual([]);
  });

  it("marks the aggregate badges earned/unearned based on career thresholds", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "oh-heck", playerIds: ["p1"], winnerIds: [], completedAt: "2026-01-02" }),
    ];
    const badges = computeAchievements("p1", players, sessions);
    const byId = Object.fromEntries(badges.map((b) => [b.id, b.earned]));
    expect(byId["first-win"]).toBe(true); // wins >= 1
    expect(byId["hot-streak"]).toBe(false); // longestStreak < 3
    expect(byId["regular"]).toBe(false); // gamesPlayed < 10
    expect(byId["well-rounded"]).toBe(false); // only 2 distinct games, needs 5
  });

  it("awards Perfect Game only when every round hit the bid, and Zero Hero only when every round took zero tricks", () => {
    const perfect = [
      makeSession({
        id: "s1",
        gameType: "oh-heck",
        playerIds: ["p1", "p2"],
        rounds: [
          { results: { p1: { hitBid: true, tricksWon: 2, score: 12 } } },
          { results: { p1: { hitBid: true, tricksWon: 0, score: 10 } } },
        ],
        completedAt: "2026-01-01",
      }),
    ];
    const perfectBadges = computeAchievements("p1", players, perfect);
    expect(perfectBadges.find((b) => b.id === "perfect-game").earned).toBe(true);
    // Hit bid on a zero-trick round too, so this ISN'T a Zero Hero game
    // (it had a round with 2 tricks won).
    expect(perfectBadges.find((b) => b.id === "zero-hero").earned).toBe(false);

    const zeroTricksAllGame = [
      makeSession({
        id: "s2",
        gameType: "oh-heck",
        playerIds: ["p1", "p2"],
        rounds: [
          { results: { p1: { hitBid: false, tricksWon: 0, score: 0 } } },
          { results: { p1: { hitBid: true, tricksWon: 0, score: 10 } } },
        ],
        completedAt: "2026-01-02",
      }),
    ];
    expect(computeAchievements("p1", players, zeroTricksAllGame).find((b) => b.id === "zero-hero").earned).toBe(true);
  });

  it("awards Survivor for finishing 3-player Euchre with 25+ points", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "euchre-3p", playerIds: ["p1", "p2", "p3"], totals: { p1: 25 }, completedAt: "2026-01-01" }),
    ];
    expect(computeAchievements("p1", players, sessions).find((b) => b.id === "survivor").earned).toBe(true);

    const under = [
      makeSession({ id: "s1", gameType: "euchre-3p", playerIds: ["p1", "p2", "p3"], totals: { p1: 20 }, completedAt: "2026-01-01" }),
    ];
    expect(computeAchievements("p1", players, under).find((b) => b.id === "survivor").earned).toBe(false);
  });

  it("awards Double Trouble only when both other players got set on the SAME round, not just the same game", () => {
    const sameRound = [
      makeSession({
        id: "s1",
        gameType: "euchre-3p",
        playerIds: ["p1", "p2", "p3"],
        rounds: [{ results: { p1: { type: "points", value: 2 }, p2: { type: "set", value: 5 }, p3: { type: "set", value: 5 } } }],
        completedAt: "2026-01-01",
      }),
    ];
    expect(computeAchievements("p1", players, sameRound).find((b) => b.id === "double-trouble").earned).toBe(true);

    const differentRounds = [
      makeSession({
        id: "s2",
        gameType: "euchre-3p",
        playerIds: ["p1", "p2", "p3"],
        rounds: [
          { results: { p1: { type: "points", value: 2 }, p2: { type: "set", value: 5 }, p3: { type: "points", value: 1 } } },
          { results: { p1: { type: "points", value: 2 }, p2: { type: "points", value: 1 }, p3: { type: "set", value: 5 } } },
        ],
        completedAt: "2026-01-02",
      }),
    ];
    expect(computeAchievements("p1", players, differentRounds).find((b) => b.id === "double-trouble").earned).toBe(false);
  });

  it("awards Shutout for winning Traditional Euchre while the other team never scored", () => {
    const shutout = [
      makeSession({
        id: "s1",
        gameType: "euchre-traditional",
        config: { teamA: ["p1", "p2"], teamB: ["p3"] },
        playerIds: ["p1", "p2", "p3"],
        winnerIds: ["p1", "p2"],
        totals: { p1: 10, p2: 10, p3: 0 },
        completedAt: "2026-01-01",
      }),
    ];
    expect(computeAchievements("p1", players, shutout).find((b) => b.id === "shutout").earned).toBe(true);

    const notAShutout = [
      makeSession({
        id: "s2",
        gameType: "euchre-traditional",
        config: { teamA: ["p1", "p2"], teamB: ["p3"] },
        playerIds: ["p1", "p2", "p3"],
        winnerIds: ["p1", "p2"],
        totals: { p1: 10, p2: 10, p3: 3 },
        completedAt: "2026-01-02",
      }),
    ];
    expect(computeAchievements("p1", players, notAShutout).find((b) => b.id === "shutout").earned).toBe(false);
  });

  it("awards Skunked for a 12-0 raw split in a single 2-player Euchre hand, either direction", () => {
    const callerSkunkedThem = [
      makeSession({
        id: "s1",
        gameType: "euchre-2p",
        playerIds: ["p1", "p2"],
        rounds: [{ callerId: "p1", callerPoints: 12, made: true, scores: { p1: 12, p2: 0 } }],
        completedAt: "2026-01-01",
      }),
    ];
    expect(computeAchievements("p1", players, callerSkunkedThem).find((b) => b.id === "skunked").earned).toBe(true);
    expect(computeAchievements("p2", players, callerSkunkedThem).find((b) => b.id === "skunked").earned).toBe(false);

    const nonCallerSkunkedCaller = [
      makeSession({
        id: "s2",
        gameType: "euchre-2p",
        playerIds: ["p1", "p2"],
        rounds: [{ callerId: "p1", callerPoints: 0, made: false, scores: { p1: -7, p2: 12 } }],
        completedAt: "2026-01-02",
      }),
    ];
    expect(computeAchievements("p2", players, nonCallerSkunkedCaller).find((b) => b.id === "skunked").earned).toBe(true);
    expect(computeAchievements("p1", players, nonCallerSkunkedCaller).find((b) => b.id === "skunked").earned).toBe(false);
  });

  it("awards Big Flip for a 75+ point Flip7 round, regardless of the game's final total", () => {
    const sessions = [
      makeSession({
        id: "s1",
        gameType: "flip7",
        playerIds: ["p1", "p2"],
        rounds: [{ scores: { p1: 80, p2: 10 } }],
        completedAt: "2026-01-01",
      }),
    ];
    expect(computeAchievements("p1", players, sessions).find((b) => b.id === "big-flip").earned).toBe(true);
    expect(computeAchievements("p2", players, sessions).find((b) => b.id === "big-flip").earned).toBe(false);
  });

  it("awards Iron Man for 3+ different games completed on the same calendar day", () => {
    const sameDay = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], completedAt: "2026-01-01T10:00:00Z" }),
      makeSession({ id: "s2", gameType: "oh-heck", playerIds: ["p1"], completedAt: "2026-01-01T14:00:00Z" }),
      makeSession({ id: "s3", gameType: "golf", playerIds: ["p1"], completedAt: "2026-01-01T20:00:00Z" }),
    ];
    expect(computeAchievements("p1", players, sameDay).find((b) => b.id === "iron-man").earned).toBe(true);

    const spreadOut = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], completedAt: "2026-01-01T10:00:00Z" }),
      makeSession({ id: "s2", gameType: "oh-heck", playerIds: ["p1"], completedAt: "2026-01-02T14:00:00Z" }),
      makeSession({ id: "s3", gameType: "golf", playerIds: ["p1"], completedAt: "2026-01-03T20:00:00Z" }),
    ];
    expect(computeAchievements("p1", players, spreadOut).find((b) => b.id === "iron-man").earned).toBe(false);
  });

  it("groups 'same calendar day' achievements by Central time, not UTC", () => {
    // All three of these land on the same Central-time evening (Jan 1,
    // CST = UTC-6) but straddle the UTC Jan 1 -> Jan 2 boundary — a plain
    // UTC day-key would split them into 2 separate days (1 game, then 2)
    // and Iron Man would never fire. This guards against regressing back
    // to that UTC grouping.
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], completedAt: "2026-01-01T23:30:00Z" }), // 5:30pm CST Jan 1
      makeSession({ id: "s2", gameType: "oh-heck", playerIds: ["p1"], completedAt: "2026-01-02T02:00:00Z" }), // 8pm CST Jan 1
      makeSession({ id: "s3", gameType: "golf", playerIds: ["p1"], completedAt: "2026-01-02T05:00:00Z" }), // 11pm CST Jan 1
    ];
    expect(computeAchievements("p1", players, sessions).find((b) => b.id === "iron-man").earned).toBe(true);
  });

  it("awards Clean Sweep for winning every game played on a single calendar day (2+ games)", () => {
    const sweptDay = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-01T10:00:00Z" }),
      makeSession({ id: "s2", gameType: "oh-heck", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-01T14:00:00Z" }),
    ];
    expect(computeAchievements("p1", players, sweptDay).find((b) => b.id === "clean-sweep").earned).toBe(true);

    const oneLossThatDay = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-01T10:00:00Z" }),
      makeSession({ id: "s2", gameType: "oh-heck", playerIds: ["p1"], winnerIds: [], completedAt: "2026-01-01T14:00:00Z" }),
    ];
    expect(computeAchievements("p1", players, oneLossThatDay).find((b) => b.id === "clean-sweep").earned).toBe(false);

    // A single win that day doesn't count — needs 2+ games.
    const justOneWin = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-01T10:00:00Z" }),
    ];
    expect(computeAchievements("p1", players, justOneWin).find((b) => b.id === "clean-sweep").earned).toBe(false);
  });

  it("awards Camera Ready when a color and a face (emoji or photo) are set", () => {
    const fullyDressed = [{ id: "p1", name: "Marsha", color: "#a12e2e", avatar: "🦄", photo: "data:image/png;base64,xyz" }];
    expect(computeAchievements("p1", fullyDressed, []).find((b) => b.id === "camera-ready").earned).toBe(true);

    const emojiFace = [{ id: "p1", name: "Marsha", color: "#a12e2e", avatar: "🦄" }];
    expect(computeAchievements("p1", emojiFace, []).find((b) => b.id === "camera-ready").earned).toBe(true);

    const photoFace = [{ id: "p1", name: "Marsha", color: "#a12e2e", photo: "data:image/png;base64,xyz" }];
    expect(computeAchievements("p1", photoFace, []).find((b) => b.id === "camera-ready").earned).toBe(true);

    const noColor = [{ id: "p1", name: "Marsha", avatar: "🦄" }];
    expect(computeAchievements("p1", noColor, []).find((b) => b.id === "camera-ready").earned).toBe(false);
  });
});

describe("computePlayerDetail — per-game breakdown", () => {
  it("computes avg/best score per game, respecting each game's LOWER_IS_BETTER direction", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], totals: { p1: 100 }, completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1"], totals: { p1: 200 }, completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "euchre-3p", playerIds: ["p1"], totals: { p1: 10 }, completedAt: "2026-01-03" }),
      makeSession({ id: "s4", gameType: "euchre-3p", playerIds: ["p1"], totals: { p1: 0 }, completedAt: "2026-01-04" }),
    ];
    const detail = computePlayerDetail("p1", players, sessions);
    const flip7 = detail.gamesByType.find((g) => g.label === "Flip7");
    expect(flip7.gamesPlayed).toBe(2);
    expect(flip7.avgScore).toBe(150);
    expect(flip7.bestScore).toBe(200); // higher is better

    const euchre3p = detail.gamesByType.find((g) => g.label === "Euchre (3-player)");
    expect(euchre3p.bestScore).toBe(0); // lower is better — 0 beats 10
  });

  it("looks up a custom 'Other' game's CURRENT direction from customGames, not each session's own frozen config", () => {
    // Both sessions were played while Sky-Jo's frozen per-session config
    // still said "up" (as OtherPlay.jsx would have read it live) — but
    // the customGames doc has since been edited to "down". Regression
    // guard: bestScore must follow the live customGames doc so a later
    // direction change is reflected across every past game under that
    // name too, with no need to touch old session documents.
    const sessions = [
      makeSession({
        id: "s1", gameType: "other", playerIds: ["p1"], totals: { p1: 15 },
        config: { customName: "Sky-Jo", scoreDirection: "up" }, completedAt: "2026-01-01",
      }),
      makeSession({
        id: "s2", gameType: "other", playerIds: ["p1"], totals: { p1: 40 },
        config: { customName: "Sky-Jo", scoreDirection: "up" }, completedAt: "2026-01-02",
      }),
    ];
    const customGames = [{ id: "sky-jo", name: "Sky-Jo", config: { scoreDirection: "down" } }];

    const detail = computePlayerDetail("p1", players, sessions, customGames);
    const skyJo = detail.gamesByType.find((g) => g.label === "Sky-Jo");
    expect(skyJo.bestScore).toBe(15); // low score wins per the CURRENT customGames setting
    expect(skyJo.bestScoreLabel).toBe("Best (lowest)");

    // No customGames passed (or the game isn't found there) — falls back
    // to "higher is better" rather than guessing, same as before this fix.
    const detailNoLookup = computePlayerDetail("p1", players, sessions);
    expect(detailNoLookup.gamesByType.find((g) => g.label === "Sky-Jo").bestScore).toBe(40);
  });
});

describe("computeHallOfFame", () => {
  it("finds most games played and most wins independently", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p2"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p2"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-03" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.mostGamesPlayed.players.map((p) => p.id)).toEqual(["p1"]); // 3 games vs p2's 2
    expect(hof.mostGamesPlayed.value).toBe(3);
    expect(hof.mostWins.players.map((p) => p.id)).toEqual(["p2"]); // 2 wins vs p1's 1
  });

  it("returns nulls for every record when there are no completed sessions", () => {
    const hof = computeHallOfFame(players, []);
    expect(hof.mostGamesPlayed).toBeNull();
    expect(hof.mostWins).toBeNull();
    expect(hof.longestStreakEver).toBeNull();
    expect(hof.euchreRoyalty).toBeNull();
    expect(hof.flip7HighScore).toBeNull();
    expect(hof.tableRegular).toBeNull();
    expect(hof.rivalry).toBeNull();
    expect(hof.biggestAchiever).toBeNull();
  });

  it("lets the caller lower the minimum games for win % records", () => {
    const sessions = [1, 2, 3, 4, 5].map((n) =>
      makeSession({ id: `m${n}`, gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: `2026-01-0${n}` })
    );
    expect(computeHallOfFame(players, sessions).highestWinPct).toBeNull();
    const hof = computeHallOfFame(players, sessions, { minGames: 5 });
    expect(hof.highestWinPct.players.map((p) => p.id)).toEqual(["p1"]);
  });

  it("finds the longest win streak across all players, not just the top scorer", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "flip7", playerIds: ["p1"], winnerIds: ["p1"], completedAt: "2026-01-03" }),
      makeSession({ id: "s4", gameType: "flip7", playerIds: ["p2"], winnerIds: ["p2"], completedAt: "2026-01-01" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.longestStreakEver.players.map((p) => p.id)).toEqual(["p1"]);
    expect(hof.longestStreakEver.value).toBe(3);
  });

  it("tallies Euchre Royalty across every euchre-* variant combined, not just one", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "euchre-2p", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "euchre-3p", playerIds: ["p1", "p2", "p3"], winnerIds: ["p1"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "euchre-partner", playerIds: ["p1", "p2", "p3"], winnerIds: ["p2"], completedAt: "2026-01-03" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.euchreRoyalty.players.map((p) => p.id)).toEqual(["p1"]); // 2 combined wins vs p2's 1
    expect(hof.euchreRoyalty.value).toBe(2);
  });

  it("finds the single highest Flip7 ROUND, not the highest final game total", () => {
    const sessions = [
      makeSession({
        id: "s1",
        gameType: "flip7",
        playerIds: ["p1", "p2"],
        totals: { p1: 210, p2: 90 },
        rounds: [{ scores: { p1: 60, p2: 30 } }, { scores: { p1: 150, p2: 60 } }],
        completedAt: "2026-01-01",
      }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.flip7HighScore.value).toBe(150);
    expect(hof.flip7HighScore.entries.map((e) => e.player.id)).toEqual(["p1"]);
  });

  it("finds Table Regular as the player with the most distinct opponents across all history", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1", "p2"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1", "p3"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "flip7", playerIds: ["p2", "p3"], completedAt: "2026-01-03" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    // Everyone has played with the other two, so all three tie at 2 opponents.
    expect(hof.tableRegular.value).toBe(2);
    expect(hof.tableRegular.players.map((p) => p.id).sort()).toEqual(["p1", "p2", "p3"]);
  });

  it("finds Rivalry as the pair who've shared the most sessions, with each one's win tally", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p2"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-01-03" }),
      makeSession({ id: "s4", gameType: "flip7", playerIds: ["p1", "p3"], winnerIds: ["p3"], completedAt: "2026-01-04" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.rivalry.value).toBe(3); // p1/p2 shared 3 games vs p1/p3's 1
    expect(hof.rivalry.pairs).toHaveLength(1);
    const [pair] = hof.rivalry.pairs;
    expect(pair.gamesTogether).toBe(3);
    const ids = [pair.playerA.id, pair.playerB.id].sort();
    expect(ids).toEqual(["p1", "p2"]);
    const winsById = { [pair.playerA.id]: pair.winsA, [pair.playerB.id]: pair.winsB };
    expect(winsById.p1).toBe(2);
    expect(winsById.p2).toBe(1);
  });

  it("finds Biggest Achiever as whoever has unlocked the most badges", () => {
    const sessions = [
      // p1: 3 career wins -> First Win + Hot Streak (3-in-a-row) unlocked.
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-01-02" }),
      makeSession({ id: "s3", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-01-03" }),
      // p2's only win -> just First Win. (Played BEFORE p1's streak, so it
      // doesn't also earn Streak Breaker.)
      makeSession({ id: "s4", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p2"], completedAt: "2025-12-31" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.biggestAchiever.players.map((p) => p.id)).toEqual(["p1"]);
    expect(hof.biggestAchiever.value).toBeGreaterThan(1);
  });
});

describe("computeHallOfFame — winner overview and versatility", () => {
  // p1 wins 6 of 10 two-player games; p2 wins 4.
  const ten = Array.from({ length: 10 }, (_, i) =>
    makeSession({ id: `w${i}`, gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: [i < 6 ? "p1" : "p2"], completedAt: `2026-02-${String(i + 1).padStart(2, "0")}` })
  );

  it("needs HOF_MIN_GAMES games before crowning a win % or weighted champion", () => {
    const few = computeHallOfFame(players, ten.slice(0, 9));
    expect(few.highestWinPct).toBeNull();
    expect(few.weightedChampion).toBeNull();
    const enough = computeHallOfFame(players, ten);
    expect(enough.highestWinPct.players.map((p) => p.id)).toEqual(["p1"]);
    expect(enough.highestWinPct.value).toBe(60);
    expect(enough.weightedChampion.players.map((p) => p.id)).toEqual(["p1"]);
    expect(enough.weightedChampion.value).toBe(60); // 6 wins vs 5 expected: 50 * 1.2
  });

  it("counts the number of different games a player has won", () => {
    const sessions = [
      makeSession({ id: "v1", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-03-01" }),
      makeSession({ id: "v2", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-03-02" }),
      makeSession({ id: "v3", gameType: "oh-heck", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-03-03" }),
      makeSession({ id: "v4", gameType: "golf", playerIds: ["p1", "p2"], winnerIds: ["p2"], completedAt: "2026-03-04" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.mostVersatile.players.map((p) => p.id)).toEqual(["p1"]);
    expect(hof.mostVersatile.value).toBe(2); // flip7 + oh-heck, repeat wins count once
  });

  it("is null for versatility when nobody has won", () => {
    expect(computeHallOfFame(players, []).mostVersatile).toBeNull();
  });
});

describe("computeHallOfFame — ties", () => {
  it("lists every player tied for most games and most wins, not just one", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p2"], completedAt: "2026-01-02" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.mostGamesPlayed.players.map((p) => p.id).sort()).toEqual(["p1", "p2"]);
    expect(hof.mostGamesPlayed.value).toBe(2);
    expect(hof.mostWins.players.map((p) => p.id).sort()).toEqual(["p1", "p2"]);
    expect(hof.longestStreakEver.players.map((p) => p.id).sort()).toEqual(["p1", "p2"]);
  });

  it("lists everyone who hit the top Flip7 round, each once, with their own date", () => {
    const sessions = [
      makeSession({
        id: "s1", gameType: "flip7", playerIds: ["p1", "p2"],
        rounds: [{ scores: { p1: 80, p2: 20 } }, { scores: { p1: 80, p2: 30 } }],
        completedAt: "2026-01-01",
      }),
      makeSession({
        id: "s2", gameType: "flip7", playerIds: ["p2", "p3"],
        rounds: [{ scores: { p2: 80, p3: 10 } }],
        completedAt: "2026-02-01",
      }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.flip7HighScore.value).toBe(80);
    const byId = Object.fromEntries(hof.flip7HighScore.entries.map((e) => [e.player.id, e.completedAt]));
    expect(Object.keys(byId).sort()).toEqual(["p1", "p2"]); // p1 hit it twice but is listed once
    expect(byId.p2.toISOString().slice(0, 10)).toBe("2026-02-01");
  });

  it("returns every pair tied for the most shared games as the rivalry", () => {
    const sessions = [
      makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: ["p1"], completedAt: "2026-01-01" }),
      makeSession({ id: "s2", gameType: "flip7", playerIds: ["p1", "p3"], winnerIds: ["p3"], completedAt: "2026-01-02" }),
    ];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.rivalry.value).toBe(1);
    expect(hof.rivalry.pairs).toHaveLength(2);
  });

  it("does not crown anyone for a zero (nobody has a streak or an Euchre win yet)", () => {
    const sessions = [makeSession({ id: "s1", gameType: "flip7", playerIds: ["p1", "p2"], winnerIds: [], completedAt: "2026-01-01" })];
    const hof = computeHallOfFame(players, sessions);
    expect(hof.mostWins).toBeNull();
    expect(hof.longestStreakEver).toBeNull();
    expect(hof.euchreRoyalty).toBeNull();
  });
});

describe("win % vs par (table-size adjusted)", () => {
  const roster = ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => ({ id, name: id.toUpperCase() }));
  const seat = (ids) => ids.map((id) => ({ id, name: id }));
  const game = (id, ids, winner) => ({
    id,
    gameType: "flip7",
    players: seat(ids),
    winnerIds: [winner],
    totals: {},
    completedAt: ts("2026-10-01T12:00:00Z"),
  });

  it("par is 50% for a 2-player-only player and 12.5% for an 8-player-only player", () => {
    const sessions = [
      game("s1", ["a", "b"], "a"),
      game("s2", ["a", "b"], "b"),
      game("s3", roster.map((p) => p.id), "c"),
      game("s4", roster.map((p) => p.id), "d"),
    ];
    const stats = Object.fromEntries(computePlayerStats(roster, sessions).map((r) => [r.playerId, r]));
    expect(stats.a.parPct).toBe(Math.round(((0.5 + 0.5 + 0.125 + 0.125) / 4) * 100)); // 31
    // c only ever sat at the 8-player table: par 12.5% -> rounds to 13
    expect(stats.c.parPct).toBe(13);
  });

  it("winIndex is wins / expected wins: 1.0 is par, 2.0 is twice luck", () => {
    // c plays two 8-player games and wins one: expected 0.25, actual 1 -> 4.0
    const sessions = [game("s1", roster.map((p) => p.id), "c"), game("s2", roster.map((p) => p.id), "d")];
    const stats = Object.fromEntries(computePlayerStats(roster, sessions).map((r) => [r.playerId, r]));
    expect(stats.c.winIndex).toBe(4);
    expect(stats.e.winIndex).toBe(0);
  });

  it("team games use winners/seats (2 of 4 = par 50%)", () => {
    const s = { ...game("team", ["a", "b", "c", "d"], "a"), winnerIds: ["a", "b"] };
    const a = computePlayerStats(roster, [s]).find((r) => r.playerId === "a");
    expect(a.parPct).toBe(50);
    expect(a.winIndex).toBe(2);
    expect(a.weightedWinPct).toBe(100);
  });

  it("weighted win % is 50 at luck: a 50% winner at 2-player and a 12.5% winner at 8-player both score 50", () => {
    const all = roster.map((p) => p.id);
    const twoP = Array.from({ length: 8 }, (_, i) => game(`t${i}`, ["a", "b"], i % 2 ? "a" : "b"));
    const eightP = Array.from({ length: 8 }, (_, i) => game(`e${i}`, all, all[i]));
    const two = computePlayerStats(roster, twoP).find((r) => r.playerId === "a");
    const eight = computePlayerStats(roster, eightP).find((r) => r.playerId === "a");
    expect(two.winPct).toBe(50);
    expect(eight.winPct).toBe(13);
    expect(two.weightedWinPct).toBe(50);
    expect(eight.weightedWinPct).toBe(50);
  });

  it("weighted win % scales linearly (0.5x luck -> 25, 1.5x -> 75) and caps at 100", () => {
    const all = roster.map((p) => p.id);
    // a plays 2-player games: expected 0.5/game. Win 3 of 4 -> 3 / 2 = 1.5x -> 75
    const g = (n, w) => Array.from({ length: n }, (_, i) => game(`x${w}${i}`, ["a", "b"], i < w ? "a" : "b"));
    expect(computePlayerStats(roster, g(4, 3)).find((r) => r.playerId === "a").weightedWinPct).toBe(75);
    expect(computePlayerStats(roster, g(4, 1)).find((r) => r.playerId === "a").weightedWinPct).toBe(25);
    // c wins 1 of 2 eight-player games: 4x luck -> capped at 100
    const e = [game("e1", all, "c"), game("e2", all, "d")];
    expect(computePlayerStats(roster, e).find((r) => r.playerId === "c").weightedWinPct).toBe(100);
  });

  it("leaves winIndex null when there are no games", () => {
    const none = computePlayerStats(roster, []);
    expect(none.every((r) => r.winIndex === null)).toBe(true);
    expect(none.every((r) => r.weightedWinPct === null)).toBe(true);
  });
});
