import { describe, it, expect, vi } from "vitest";
import { makeAuthedSnapshot } from "./authedSnapshotLogic";

describe("onSnapshotAuthed", () => {
  it("does not start the listener until sign-in lands", async () => {
    let signIn;
    const authReady = new Promise((r) => { signIn = r; });
    const fake = vi.fn(() => vi.fn());
    const listen = makeAuthedSnapshot(fake, authReady, 1000);
    listen("q", () => {}, () => {});
    await Promise.resolve();
    expect(fake).not.toHaveBeenCalled();
    signIn({ uid: "a" });
    await authReady;
    await Promise.resolve();
    expect(fake).toHaveBeenCalledTimes(1);
  });

  it("unsubscribing before sign-in means it never starts", async () => {
    let signIn;
    const authReady = new Promise((r) => { signIn = r; });
    const fake = vi.fn(() => vi.fn());
    const off = makeAuthedSnapshot(fake, authReady, 1000)("q", () => {}, () => {});
    off();
    signIn({});
    await authReady;
    await Promise.resolve();
    expect(fake).not.toHaveBeenCalled();
  });

  it("passes the real unsubscribe through once started", async () => {
    const stop = vi.fn();
    const fake = vi.fn(() => stop);
    const off = makeAuthedSnapshot(fake, Promise.resolve({}), 1000)("q", () => {}, () => {});
    await new Promise((r) => setTimeout(r, 0));
    off();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("starts anyway if sign-in never arrives", async () => {
    const fake = vi.fn(() => vi.fn());
    makeAuthedSnapshot(fake, new Promise(() => {}), 20)("q", () => {}, () => {});
    await new Promise((r) => setTimeout(r, 60));
    expect(fake).toHaveBeenCalledTimes(1);
  });
});
