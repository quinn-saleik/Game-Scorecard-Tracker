import { describe, it, expect, beforeEach } from "vitest";
import { takeWrappedAutoOpen } from "./wrappedAuto";

const store = {};
beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  globalThis.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  };
});

const open = new Date(2026, 10, 26, 9);

describe("takeWrappedAutoOpen", () => {
  it("opens once on Home, then never again that year", () => {
    expect(takeWrappedAutoOpen("/", open, true)).toBe(true);
    expect(takeWrappedAutoOpen("/", open, true)).toBe(false);
    expect(takeWrappedAutoOpen("/", new Date(2026, 11, 3), true)).toBe(false);
  });
  it("does nothing before Wrapped is available", () => {
    expect(takeWrappedAutoOpen("/", new Date(2026, 10, 25), true)).toBe(false);
    expect(store["scorecard:wrapped-auto:2026"]).toBeUndefined();
  });
  it("doesn't hijack a deep link or a game in progress, and doesn't burn the one-time open", () => {
    expect(takeWrappedAutoOpen("/flip7/play/abc", open, true)).toBe(false);
    expect(takeWrappedAutoOpen("/", open, true)).toBe(true);
  });
  it("opens again the next year", () => {
    expect(takeWrappedAutoOpen("/", open, true)).toBe(true);
    expect(takeWrappedAutoOpen("/", new Date(2027, 11, 5), true)).toBe(true);
  });
  it("waits for a brand-new device to pick who they are, without using up the open", () => {
    expect(takeWrappedAutoOpen("/", open, false)).toBe(false);
    expect(store["scorecard:wrapped-auto:2026"]).toBeUndefined();
    expect(takeWrappedAutoOpen("/", open, true)).toBe(true);
  });
});
