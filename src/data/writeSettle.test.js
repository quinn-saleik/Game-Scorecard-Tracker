import { describe, it, expect, vi, afterEach } from "vitest";
import { settleWrite } from "./writeSettle";

afterEach(() => vi.useRealTimers());

describe("settleWrite", () => {
  it("waits for a write that finishes in time", async () => {
    await expect(settleWrite(Promise.resolve("ok"), 3000, () => false)).resolves.toBeUndefined();
  });
  it("still throws when the server rejects quickly", async () => {
    await expect(settleWrite(Promise.reject(new Error("denied")), 3000, () => false)).rejects.toThrow("denied");
  });
  it("returns at once when offline, even if the write never finishes", async () => {
    const never = new Promise(() => {});
    await expect(settleWrite(never, 3000, () => true)).resolves.toBeUndefined();
  });
  it("does not hang on an unhandled rejection when offline", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await settleWrite(Promise.reject(new Error("late")), 3000, () => true);
    await Promise.resolve();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
  it("lets the screen carry on when the server is slow", async () => {
    vi.useFakeTimers();
    const never = new Promise(() => {});
    const p = settleWrite(never, 3000, () => false);
    await vi.advanceTimersByTimeAsync(3001);
    await expect(p).resolves.toBeUndefined();
  });
});
