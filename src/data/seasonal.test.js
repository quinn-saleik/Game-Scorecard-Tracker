import { describe, it, expect } from "vitest";
import { dropLive, seasonNow, isWinterSeason, winterActive, holidayGreetingText, greetingKey, greetingToShow } from "./seasonal";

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

describe("holiday greeting", () => {
  it("has a line for Dec 24 and 25 only", () => {
    expect(holidayGreetingText(new Date(2026, 11, 24))).toBe("Merry Christmas Eve");
    expect(holidayGreetingText(new Date(2026, 11, 25))).toBe("Merry Christmas");
    expect(holidayGreetingText(new Date(2026, 11, 26))).toBe(null);
    expect(holidayGreetingText(new Date(2026, 11, 31))).toBe(null);
    expect(holidayGreetingText(new Date(2027, 0, 1))).toBe(null);
  });
  it("shows once per day per device", () => {
    const eve = new Date(2026, 11, 24);
    const first = greetingToShow({}, eve, []);
    expect(first).toEqual({ text: "Merry Christmas Eve", key: greetingKey(eve) });
    expect(greetingToShow({}, eve, [first.key])).toBe(null);
    expect(greetingToShow({}, new Date(2026, 11, 25), [first.key])).toMatchObject({ text: "Merry Christmas" });
  });
  it("respects the Settings switch and the season", () => {
    expect(greetingToShow({ winter: false }, new Date(2026, 11, 24), [])).toBe(null);
    expect(greetingToShow({}, new Date(2026, 6, 24), [])).toBe(null);
  });
});

describe("drop vs winter theme", () => {
  it("the drop is live from Dec 21 2026", () => {
    expect(dropLive(new Date(2026, 11, 20, 23, 59))).toBe(false);
    expect(dropLive(new Date(2026, 11, 21))).toBe(true);
  });
  it("the winter theme still waits for Christmas Eve, except in preview", () => {
    const dec21 = new Date(2026, 11, 21, 10);
    expect(isWinterSeason(seasonNow(dec21, false))).toBe(false);
    expect(isWinterSeason(seasonNow(dec21, true))).toBe(true);
    expect(seasonNow(new Date(2026, 11, 26), true).getDate()).toBe(26);
  });
});
