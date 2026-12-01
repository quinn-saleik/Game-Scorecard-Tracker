import { describe, it, expect } from "vitest";
import { areaFromPath, areaText, onlineDocs, whoIsOn, PRESENCE_MS, newArrivals, arrivalText, REJOIN_QUIET_MS } from "./presenceLogic";

const ts = (ms) => ({ toMillis: () => ms });
const NOW = 1_000_000_000;
const doc = (id, agoMs, area = "home") => ({ id, area, seenAt: ts(NOW - agoMs) });
const session = (id, ids, agoMs) => ({
  id,
  status: "in_progress",
  players: ids.map((i) => ({ id: i })),
  updatedAt: ts(NOW - agoMs),
});

describe("areaFromPath", () => {
  it("buckets routes coarsely", () => {
    expect(areaFromPath("/")).toBe("home");
    expect(areaFromPath("/stats")).toBe("stats");
    expect(areaFromPath("/hall-of-fame")).toBe("fame");
    expect(areaFromPath("/me")).toBe("me");
    expect(areaFromPath("/flip7/play/abc")).toBe("game");
    expect(areaFromPath("/flip7/setup")).toBe("setup");
    expect(areaFromPath("/recap/abc")).toBe("recap");
    expect(areaFromPath("/wrapped/2026")).toBe("wrapped");
    expect(areaFromPath("/something-else")).toBe("other");
  });
  it("has a sentence for every area", () => {
    expect(areaText("stats")).toBe("Checking the stats");
    expect(areaText("nope")).toBe("On the app");
  });
});

describe("onlineDocs", () => {
  it("keeps recent others, drops me, stale and pending docs", () => {
    const docs = [doc("a", 10_000), doc("me", 1000), doc("old", PRESENCE_MS + 1), { id: "p", seenAt: null }];
    expect(onlineDocs(docs, "me", NOW).map((d) => d.id)).toEqual(["a"]);
  });
});

describe("whoIsOn", () => {
  it("counts game players and browsers once each", () => {
    const r = whoIsOn({
      sessions: [session("s1", ["a", "b"], 60_000)],
      presence: [doc("b", 5000), doc("c", 5000, "stats"), doc("me", 1000)],
      meId: "me",
      now: NOW,
    });
    expect(r.games).toHaveLength(1);
    expect(r.also).toEqual([{ id: "c", area: "stats" }]);
    expect(r.people).toBe(3); // a, b, c
  });
  it("is zero when nobody else is around", () => {
    const r = whoIsOn({ sessions: [], presence: [doc("me", 100)], meId: "me", now: NOW });
    expect(r.people).toBe(0);
    expect(r.also).toEqual([]);
  });
  it("ignores games with no recent scoring", () => {
    const r = whoIsOn({ sessions: [session("s1", ["a"], 10 * 60_000)], presence: [], meId: "me", now: NOW });
    expect(r.people).toBe(0);
  });
});

describe("arrivals", () => {
  it("announces only people who were not online at the last check", () => {
    expect(newArrivals(new Set(["a"]), new Set(["a", "b"]), new Map(), NOW)).toEqual(["b"]);
  });
  it("announces nobody on the first check", () => {
    expect(newArrivals(null, new Set(["a", "b"]), new Map(), NOW)).toEqual([]);
  });
  it("stays quiet for someone announced recently", () => {
    const last = new Map([["b", NOW - 60_000]]);
    expect(newArrivals(new Set(), new Set(["b"]), last, NOW)).toEqual([]);
    const old = new Map([["b", NOW - REJOIN_QUIET_MS - 1]]);
    expect(newArrivals(new Set(), new Set(["b"]), old, NOW)).toEqual(["b"]);
  });
  it("words the greeting", () => {
    expect(arrivalText(["Amy"])).toBe("Amy's here!");
    expect(arrivalText(["Amy", "Brad"])).toBe("Amy & Brad are here!");
    expect(arrivalText(["Amy", "Brad", "Jess"])).toBe("Amy, Brad & Jess are here!");
    expect(arrivalText([])).toBe("");
  });
});
