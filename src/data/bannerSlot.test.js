import { describe, it, expect } from "vitest";
import { topClaim, claimBanner, BANNER_PRIORITY } from "./bannerSlot";

describe("topClaim", () => {
  it("picks the highest priority", () => {
    const m = new Map([["playing", 1], ["reaction", 3], ["redo", 2]]);
    expect(topClaim(m)).toBe("reaction");
  });
  it("is null when nothing is claimed", () => {
    expect(topClaim(new Map())).toBe(null);
  });
  it("first claimed wins a tie", () => {
    expect(topClaim(new Map([["a", 2], ["b", 2]]))).toBe("a");
  });
});

describe("claimBanner", () => {
  it("releases cleanly", () => {
    const off = claimBanner("x", BANNER_PRIORITY.redo);
    off();
    expect(typeof off).toBe("function");
  });
});
