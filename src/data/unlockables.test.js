import { describe, it, expect } from "vitest";
import { centralParts, thanksgivingDay, earnedItemIds, computeNewUnlocks, wearable, liveItems, ITEMS } from "./unlockables";

// Central is UTC-6 in winter: 18:00Z is noon in Chicago.
const at = (iso) => ({ toDate: () => new Date(iso) });
let n = 0;
function game({ ids = ["a", "b"], winners = [], when = "2026-12-10T18:00:00Z", gameType = "flip7", config = {} } = {}) {
  n += 1;
  return { id: `s${n}`, gameType, config, players: ids.map((id) => ({ id })), winnerIds: winners, completedAt: at(when), rounds: [] };
}
const NOW = new Date("2026-12-26T12:00:00Z");

describe("centralParts / thanksgivingDay", () => {
  it("reads the Central date and hour", () => {
    expect(centralParts(new Date("2026-12-25T05:30:00Z"))).toEqual({ y: 2026, m: 12, d: 24, h: 23 });
    expect(centralParts(new Date("2026-12-25T06:30:00Z"))).toEqual({ y: 2026, m: 12, d: 25, h: 0 });
  });
  it("finds the fourth Thursday of November", () => {
    expect(thanksgivingDay(2026)).toBe(26);
    expect(thanksgivingDay(2027)).toBe(25);
  });
});

describe("earnedItemIds", () => {
  it("gives nothing to a new player", () => {
    expect(earnedItemIds("a", [game()], NOW)).toEqual([]);
  });

  it("Santa hat for a game finished on Christmas Day (Central)", () => {
    expect(earnedItemIds("a", [game({ when: "2026-12-25T18:00:00Z" })], NOW)).toContain("santa");
    // 11:30 PM Christmas Eve in Chicago is already the 25th in UTC: no hat, but a nightcap
    const eve = earnedItemIds("a", [game({ when: "2026-12-25T05:30:00Z" })], NOW);
    expect(eve).not.toContain("santa");
    expect(eve).toContain("nightcap");
  });

  it("Nightcap from 11 PM to 4 AM only", () => {
    expect(earnedItemIds("a", [game({ when: "2026-12-11T04:59:00Z" })], NOW)).not.toContain("nightcap"); // 10:59 PM
    expect(earnedItemIds("a", [game({ when: "2026-12-11T05:00:00Z" })], NOW)).toContain("nightcap"); // 11 PM
    expect(earnedItemIds("a", [game({ when: "2026-12-11T09:59:00Z" })], NOW)).toContain("nightcap"); // 3:59 AM
    expect(earnedItemIds("a", [game({ when: "2026-12-11T10:00:00Z" })], NOW)).not.toContain("nightcap"); // 4 AM
  });

  it("Party hat on Dec 31 or Jan 1", () => {
    expect(earnedItemIds("a", [game({ when: "2026-12-31T18:00:00Z" })], NOW)).toContain("party");
    expect(earnedItemIds("a", [game({ when: "2027-01-01T18:00:00Z" })], NOW)).toContain("party");
    expect(earnedItemIds("a", [game({ when: "2026-12-30T18:00:00Z" })], NOW)).not.toContain("party");
  });

  it("Winter beanie for 3 games in one Dec 24 - Jan 1 stretch", () => {
    const two = [game({ when: "2026-12-24T18:00:00Z" }), game({ when: "2027-01-01T18:00:00Z" })];
    expect(earnedItemIds("a", two, NOW)).not.toContain("beanie");
    expect(earnedItemIds("a", [...two, game({ when: "2026-12-28T18:00:00Z" })], NOW)).toContain("beanie");
    // two different years don't add up
    const split = [game({ when: "2025-12-26T18:00:00Z" }), game({ when: "2025-12-27T18:00:00Z" }), game({ when: "2026-12-26T18:00:00Z" })];
    expect(earnedItemIds("a", split, NOW)).not.toContain("beanie");
  });

  it("win and game milestones", () => {
    const wins = (k) => Array.from({ length: k }, () => game({ winners: ["a"] }));
    expect(earnedItemIds("a", wins(9), NOW)).toEqual([]);
    expect(earnedItemIds("a", wins(10), NOW)).toEqual(["bronze"]);
    expect(earnedItemIds("a", wins(25), NOW)).toEqual(["bronze", "silver"]);
    expect(earnedItemIds("a", wins(50), NOW)).toEqual(["crown", "bronze", "silver"]);
    const played = Array.from({ length: 100 }, () => game({ winners: ["b"] }));
    expect(earnedItemIds("a", played, NOW)).toEqual(["tiara"]);
    expect(earnedItemIds("b", played, NOW)).toEqual(["crown", "tiara", "bronze", "silver", "gold"]);
  });

  it("Rainbow needs wins in 5 different games (custom games count separately)", () => {
    const four = ["flip7", "oh-heck", "golf", "nertz"].map((gameType) => game({ gameType, winners: ["a"] }));
    expect(earnedItemIds("a", four, NOW)).not.toContain("rainbow");
    expect(earnedItemIds("a", [...four, game({ gameType: "flip7", winners: ["a"] })], NOW)).not.toContain("rainbow");
    expect(earnedItemIds("a", [...four, game({ gameType: "other", config: { customName: "Poker" }, winners: ["a"] })], NOW)).toContain("rainbow");
  });

  it("only offers items from the live drop", () => {
    const thanksgiving = [game({ when: "2026-11-26T18:00:00Z" })];
    expect(earnedItemIds("a", thanksgiving, NOW)).not.toContain("pilgrim");
    expect(earnedItemIds("a", thanksgiving, NOW, 2)).toContain("pilgrim");
    expect(liveItems().every((i) => i.drop === 1)).toBe(true);
  });
});

describe("computeNewUnlocks", () => {
  it("names what this game unlocked, and waits for the feed", () => {
    const old = Array.from({ length: 9 }, () => game({ winners: ["a"] }));
    const last = game({ winners: ["a"], when: "2026-12-25T18:00:00Z" });
    expect(computeNewUnlocks(last, [], old, NOW)).toBeNull();
    const got = computeNewUnlocks(last, [{ id: "a", firstName: "Amy" }], [...old, last], NOW);
    expect(got.map((x) => [x.player.id, x.item.id])).toEqual([["a", "santa"], ["a", "bronze"], ["b", "santa"]]);
  });
});

describe("wearable", () => {
  it("accepts only a live item of the right kind", () => {
    expect(wearable("santa", "hat")).toBe("santa");
    expect(wearable("santa", "frame")).toBeNull();
    expect(wearable("pilgrim", "hat")).toBeNull();
    expect(wearable(undefined, "hat")).toBeNull();
  });
  it("every item has a unique id, a kind and a hint", () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      expect(["hat", "frame"]).toContain(i.kind);
      expect(i.how.length).toBeGreaterThan(5);
    }
  });
});
