import { describe, it, expect } from "vitest";
import { isWinterSeason, winterActive } from "./seasonal";

describe("isWinterSeason", () => {
  it("covers Christmas Eve through New Year's Day only", () => {
    expect(isWinterSeason(new Date(2026, 10, 30))).toBe(false);
    expect(isWinterSeason(new Date(2026, 11, 1))).toBe(false);
    expect(isWinterSeason(new Date(2026, 11, 23))).toBe(false);
    expect(isWinterSeason(new Date(2026, 11, 24))).toBe(true);
    expect(isWinterSeason(new Date(2026, 11, 25))).toBe(true);
    expect(isWinterSeason(new Date(2026, 11, 31))).toBe(true);
    expect(isWinterSeason(new Date(2027, 0, 1))).toBe(true);
    expect(isWinterSeason(new Date(2027, 0, 2))).toBe(false);
    expect(isWinterSeason(new Date(2026, 6, 4))).toBe(false);
  });
});

describe("winterActive", () => {
  const xmas = new Date(2026, 11, 25);
  it("is on in season unless turned off", () => {
    expect(winterActive({}, xmas)).toBe(true);
    expect(winterActive({ winter: true }, xmas)).toBe(true);
    expect(winterActive({ winter: false }, xmas)).toBe(false);
  });
  it("is never on out of season", () => {
    expect(winterActive({ winter: true }, new Date(2026, 5, 1))).toBe(false);
  });
});
