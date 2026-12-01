import { describe, it, expect } from "vitest";
import { isOwnerPlayer } from "./ownerLogic";

describe("isOwnerPlayer", () => {
  it("matches the first name Quinn, any case", () => {
    expect(isOwnerPlayer({ firstName: "Quinn", lastName: "Saleik" })).toBe(true);
    expect(isOwnerPlayer({ name: "quinn saleik" })).toBe(true);
  });
  it("rejects other players and nobody", () => {
    expect(isOwnerPlayer({ firstName: "Amy" })).toBe(false);
    expect(isOwnerPlayer({ name: "Quincy Jones" })).toBe(false);
    expect(isOwnerPlayer(null)).toBe(false);
  });
  it("honours the device flag", () => {
    expect(isOwnerPlayer(null, true)).toBe(true);
    expect(isOwnerPlayer({ firstName: "Amy" }, true)).toBe(true);
  });
});
