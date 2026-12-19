import { describe, it, expect } from "vitest";
import { periodStart, filterByPeriod } from "./hofPeriod";

const at = (iso) => ({ completedAt: { toDate: () => new Date(iso) } });

describe("periodStart", () => {
  it("is null for all time", () => {
    expect(periodStart("all", new Date(2026, 11, 19))).toBeNull();
  });
  it("goes back 3 calendar months to local midnight", () => {
    const d = periodStart("3mo", new Date(2026, 11, 19, 15, 30));
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 8, 19, 0]);
  });
  it("clamps month ends", () => {
    const d = periodStart("3mo", new Date(2026, 4, 31));
    expect([d.getMonth(), d.getDate()]).toEqual([1, 28]);
  });
  it("crosses the year", () => {
    const d = periodStart("3mo", new Date(2027, 0, 10));
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 9, 10]);
  });
});

describe("filterByPeriod", () => {
  const now = new Date(2026, 11, 19, 12);
  const recent = at("2026-12-01T12:00:00");
  const edge = at(new Date(2026, 8, 19, 0, 0).toISOString());
  const old = at("2026-09-18T12:00:00");
  const unsynced = { completedAt: null };
  const all = [recent, edge, old, unsynced];

  it("keeps everything for all time", () => {
    expect(filterByPeriod(all, "all", now)).toBe(all);
  });
  it("keeps only the last 3 months, start day included", () => {
    expect(filterByPeriod(all, "3mo", now)).toEqual([recent, edge]);
  });
});
