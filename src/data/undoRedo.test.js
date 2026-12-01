import { describe, it, expect } from "vitest";
import { diffRounds } from "./undoRedo";

const r = (n) => ({ roundNumber: n, scores: { a: n } });

describe("diffRounds", () => {
  it("spots the newest round being removed", () => {
    expect(diffRounds([r(1), r(2), r(3)], [r(1), r(2)])).toEqual({ type: "undo", round: r(3) });
    expect(diffRounds([r(1)], [])).toEqual({ type: "undo", round: r(1) });
  });
  it("does not treat deleting an earlier round, adding or editing as an undo", () => {
    expect(diffRounds([r(1), r(2), r(3)], [r(1), r(3)]).type).toBe("changed");
    expect(diffRounds([r(1)], [r(1), r(2)]).type).toBe("changed");
    expect(diffRounds([r(1)], [{ ...r(1), scores: { a: 9 } }]).type).toBe("changed");
  });
  it("reports no change for identical rounds", () => {
    expect(diffRounds([r(1)], [r(1)]).type).toBe("same");
  });
});
