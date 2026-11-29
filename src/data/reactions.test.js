import { describe, it, expect } from "vitest";
import { shouldShowReaction, reactionText, reactionEmoji, SHOW_FOR_MS } from "./reactionsLogic";

const now = 1_000_000_000_000;
const r = (extra = {}) => ({
  sessionId: "sess1",
  type: "celebrate",
  fromId: "amy",
  toIds: ["kristy", "joel"],
  createdAt: { toMillis: () => now - 1000 },
  ...extra,
});

describe("shouldShowReaction", () => {
  it("shows to a player in the game", () => {
    expect(shouldShowReaction(r(), "kristy", "/", now)).toBe(true);
  });
  it("shows on the screen of that game even if signed in as someone else", () => {
    expect(shouldShowReaction(r(), "zed", "/flip7/play/sess1", now)).toBe(true);
  });
  it("hides from outsiders, from the sender, and when stale or still pending", () => {
    expect(shouldShowReaction(r(), "zed", "/", now)).toBe(false);
    expect(shouldShowReaction(r({ toIds: ["amy"] }), "amy", "/", now)).toBe(false);
    expect(shouldShowReaction(r({ createdAt: { toMillis: () => now - SHOW_FOR_MS - 1 } }), "kristy", "/", now)).toBe(false);
    expect(shouldShowReaction(r({ createdAt: null }), "kristy", "/", now)).toBe(false);
  });
});

describe("copy", () => {
  it("has a line and emoji for every reaction", () => {
    expect(reactionText("celebrate", "Amy")).toContain("Amy");
    expect(reactionText("ouch", "Amy")).toContain("Amy");
    expect(reactionEmoji("fire")).toBe("🔥");
  });
});
