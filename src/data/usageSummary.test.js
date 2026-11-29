import { describe, it, expect } from "vitest";
import { summarizeUsage } from "./usageSummary";

const at = (iso) => new Date(iso);
const ev = (type, playerId, detail, iso, deviceId = "d1") => ({ type, playerId, detail, deviceId, at: at(iso) });
const players = [{ id: "quinn", name: "Quinn S" }];

describe("summarizeUsage", () => {
  const events = [
    ev("app_open", "quinn", null, "2026-11-28T10:00:00"),
    ev("page_view", "quinn", "/stats", "2026-11-28T10:01:00"),
    ev("page_view", "quinn", "/stats", "2026-11-28T10:02:00"),
    ev("page_view", null, "/", "2026-11-20T09:00:00", "d2"),
    ev("app_open", null, null, "2026-11-20T09:00:00", "d2"),
  ];
  const s = summarizeUsage(events, players, at("2026-11-29T12:00:00"));

  it("counts opens, devices and the last 7 days", () => {
    expect(s.opens).toBe(2);
    expect(s.opens7).toBe(1);
    expect(s.devices).toBe(2);
    expect(s.totalEvents).toBe(5);
  });
  it("groups by player, newest activity first, with a name for signed-out", () => {
    expect(s.people.map((p) => p.name)).toEqual(["Quinn S", "Not signed in"]);
    expect(s.people[0]).toMatchObject({ opens: 1, views: 2, topPage: "/stats" });
  });
  it("ranks pages and lists opens per day", () => {
    expect(s.pages[0]).toEqual({ path: "/stats", count: 2 });
    expect(s.days[0]).toEqual({ day: "2026-11-28", count: 1 });
  });
  it("handles an empty log", () => {
    const e = summarizeUsage([], players);
    expect(e.totalEvents).toBe(0);
    expect(e.people).toEqual([]);
  });
});
