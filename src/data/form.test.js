import { describe, it, expect } from "vitest";
import { recentForm } from "./form";

const g = (id, day, ids, winner) => ({
  id,
  players: ids.map((i) => ({ id: i })),
  winnerIds: [winner],
  completedAt: { toDate: () => new Date(2026, 10, day) },
});

describe("recentForm", () => {
  const sessions = [g("c", 3, ["a", "b"], "a"), g("a", 1, ["a", "b"], "b"), g("b", 2, ["a", "b"], "a"), g("x", 4, ["b", "c"], "b")];
  it("returns the player's games oldest first with wins marked", () => {
    expect(recentForm("a", sessions).map((r) => [r.id, r.won])).toEqual([["a", false], ["b", true], ["c", true]]);
  });
  it("keeps only the last n and skips games they weren't in", () => {
    expect(recentForm("a", sessions, 2).map((r) => r.id)).toEqual(["b", "c"]);
    expect(recentForm("zed", sessions)).toEqual([]);
  });
});
