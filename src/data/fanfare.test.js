import { describe, it, expect } from "vitest";
import { fanfareIndex, FANFARES } from "./fanfare";

describe("fanfareIndex", () => {
  it("is stable for a player and always a valid tune", () => {
    expect(fanfareIndex("amy")).toBe(fanfareIndex("amy"));
    for (const id of ["amy", "brad", "kristy", "joel", "", null]) {
      const i = fanfareIndex(id);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThan(FANFARES.length);
    }
  });
  it("spreads a family across more than one tune", () => {
    const used = new Set(["amy", "brad", "kristy", "joel", "quinn", "doug", "marsha", "riley"].map(fanfareIndex));
    expect(used.size).toBeGreaterThan(2);
  });
});
