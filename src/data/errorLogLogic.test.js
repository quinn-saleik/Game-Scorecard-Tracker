import { describe, it, expect } from "vitest";
import { isNoise, fingerprint, buildEvent, createLimiter, summarizeErrors, MAX_PER_SESSION } from "./errorLogLogic";

describe("isNoise", () => {
  it("drops empty and known harmless messages", () => {
    expect(isNoise("")).toBe(true);
    expect(isNoise("Script error.")).toBe(true);
    expect(isNoise("ResizeObserver loop completed with undelivered notifications.")).toBe(true);
    expect(isNoise("Load failed")).toBe(true);
    expect(isNoise("Failed to fetch")).toBe(true);
  });
  it("drops errors thrown by browser extensions", () => {
    expect(isNoise("x is not a function", "at foo (chrome-extension://abc/content.js:1:1)")).toBe(true);
  });
  it("keeps real app errors", () => {
    expect(isNoise("Cannot read properties of undefined (reading 'name')")).toBe(false);
  });
});

describe("fingerprint", () => {
  const stackA = "TypeError: boom\n    at render (https://x.github.io/app/assets/index-AAA.js:10:20)";
  const stackB = "TypeError: boom\n    at render (https://x.github.io/app/assets/index-BBB.js:99:5)";
  it("matches the same crash across builds and line numbers", () => {
    expect(fingerprint("boom 12", stackA)).toBe(fingerprint("boom 34", stackB));
  });
  it("differs for different messages", () => {
    expect(fingerprint("boom", stackA)).not.toBe(fingerprint("bang", stackA));
  });
});

describe("buildEvent", () => {
  it("caps field lengths and tolerates non-Error values", () => {
    const e = buildEvent({ error: { message: "m".repeat(999), stack: "s".repeat(9999) }, source: "react", page: "/stats", build: "abcdef0123456789", playerId: "q", deviceId: "d" });
    expect(e.message.length).toBe(300);
    expect(e.stack.length).toBe(1500);
    expect(e.build.length).toBe(12);
    expect(e.source).toBe("react");
    expect(buildEvent({ error: "plain text", source: "weird" })).toMatchObject({ message: "plain text", source: "error", playerId: null });
  });
});

describe("createLimiter", () => {
  it("reports each distinct crash once", () => {
    const ok = createLimiter();
    expect(ok("a")).toBe(true);
    expect(ok("a")).toBe(false);
    expect(ok("b")).toBe(true);
  });
  it("stops after the per-session cap", () => {
    const ok = createLimiter();
    for (let i = 0; i < MAX_PER_SESSION; i++) expect(ok("fp" + i)).toBe(true);
    expect(ok("another")).toBe(false);
  });
});

describe("summarizeErrors", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const at = (d) => new Date(now.getTime() - d * 86400000);
  const events = [
    { fp: "a", message: "boom", page: "/stats", build: "b1", playerId: "q", deviceId: "d1", at: at(1) },
    { fp: "a", message: "boom", page: "/me", build: "b2", playerId: "m", deviceId: "d2", at: at(0.5) },
    { fp: "a", message: "boom", page: "/me", build: "b2", playerId: "q", deviceId: "d1", at: at(20) },
    { fp: "b", message: "bang", page: "/", build: "b1", playerId: null, deviceId: "d3", at: at(3) },
  ];
  const rows = summarizeErrors(events, [{ id: "q", name: "Quinn" }, { id: "m", name: "Mom" }], now);
  it("groups by crash, newest first", () => {
    expect(rows.map((r) => r.fp)).toEqual(["a", "b"]);
    expect(rows[0]).toMatchObject({ count: 3, count7: 2, devices: 2 });
  });
  it("uses the latest page and build, and names people", () => {
    expect(rows[0].page).toBe("/me");
    expect(rows[0].build).toBe("b2");
    expect(rows[0].people.sort()).toEqual(["Mom", "Quinn"]);
  });
});
