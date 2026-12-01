import { describe, it, expect } from "vitest";
import { EFFECTS } from "./reactionEffects";
import { REACTIONS } from "./reactionsLogic";

describe("reaction effects", () => {
  it("every reaction has its own effect", () => {
    for (const r of REACTIONS) expect(EFFECTS[r.type], r.type).toBeTruthy();
  });
  it("emoji effects use the reaction's own emoji", () => {
    for (const r of REACTIONS) {
      const fx = EFFECTS[r.type];
      if (fx.emoji) expect(fx.emoji).toBe(r.emoji);
    }
  });
  it("each reaction looks different from the others", () => {
    const sigs = REACTIONS.map((r) => JSON.stringify(EFFECTS[r.type]));
    expect(new Set(sigs).size).toBe(REACTIONS.length);
  });
});
