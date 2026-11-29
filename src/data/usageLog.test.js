import { describe, it, expect } from "vitest";
import { normalizePath } from "./usageLog";

describe("normalizePath", () => {
  it("keeps plain pages as they are", () => {
    expect(normalizePath("/")).toBe("/");
    expect(normalizePath("/stats")).toBe("/stats");
    expect(normalizePath("/wrapped/2026")).toBe("/wrapped/2026");
  });
  it("collapses player and session ids", () => {
    expect(normalizePath("/players/riley-smith")).toBe("/players/:id");
    expect(normalizePath("/flip7/play/AbC123xyzSessionId9")).toBe("/flip7/play/:id");
    expect(normalizePath("/euchre/2p/play/abc")).toBe("/euchre/2p/play/:id");
  });
  it("drops query strings", () => {
    expect(normalizePath("/stats?x=1")).toBe("/stats");
  });
});
