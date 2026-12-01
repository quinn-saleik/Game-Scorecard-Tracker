import { describe, it, expect } from "vitest";
import { activeSessions, joinNames, namesLine, ACTIVE_MS } from "./playingNow";

const now = 1_000_000_000_000;
const ts = (ms) => ({ toMillis: () => ms });
const sess = (id, ids, updatedMsAgo, extra = {}) => ({
  id,
  status: "in_progress",
  players: ids.map((i) => ({ id: i })),
  updatedAt: ts(now - updatedMsAgo),
  ...extra,
});

describe("activeSessions", () => {
  it("keeps games with action inside 5 minutes, drops stale ones", () => {
    const out = activeSessions([sess("a", ["x"], 60_000), sess("b", ["y"], ACTIVE_MS + 1)], "me", now);
    expect(out.map((s) => s.id)).toEqual(["a"]);
  });
  it("hides games I'm in", () => {
    const out = activeSessions([sess("a", ["me", "x"], 1000), sess("b", ["x"], 1000)], "me", now);
    expect(out.map((s) => s.id)).toEqual(["b"]);
  });
  it("treats a pending server timestamp as just now", () => {
    expect(activeSessions([sess("a", ["x"], 0, { updatedAt: null })], "me", now)).toHaveLength(1);
  });
  it("falls back to startedAt for older sessions and skips completed games", () => {
    const old = { id: "o", status: "in_progress", players: [{ id: "x" }], startedAt: ts(now - 10 * 60_000) };
    const done = sess("d", ["x"], 0, { status: "completed" });
    expect(activeSessions([old, done], "me", now)).toEqual([]);
  });
  it("lists the most recent first", () => {
    const out = activeSessions([sess("a", ["x"], 200_000), sess("b", ["y"], 10_000)], "me", now);
    expect(out.map((s) => s.id)).toEqual(["b", "a"]);
  });
});

describe("names", () => {
  it("joins names naturally", () => {
    expect(joinNames(["Amy"])).toBe("Amy");
    expect(joinNames(["Amy", "Brad"])).toBe("Amy & Brad");
    expect(joinNames(["Amy", "Brad", "Joel"])).toBe("Amy, Brad & Joel");
  });
  it("collapses big tables", () => {
    expect(namesLine(["A", "B", "C", "D", "E"])).toBe("A, B & 3 others");
  });
});

import { peopleCount } from "./playingNow";
describe("peopleCount", () => {
  it("counts each person once across games", () => {
    expect(peopleCount([{ players: [{ id: "a" }, { id: "b" }] }, { players: [{ id: "b" }, { id: "c" }] }])).toBe(3);
    expect(peopleCount([])).toBe(0);
  });
});
