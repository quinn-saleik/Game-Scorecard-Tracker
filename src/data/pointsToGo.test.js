import { describe, it, expect } from "vitest";
import { toGoWindow, pointsToGo, toGoText } from "./pointsToGo";

describe("toGoWindow", () => {
  it("is the last 75 points for big targets, capped at half the target", () => {
    expect(toGoWindow(200)).toBe(75);
    expect(toGoWindow(100)).toBe(50);
    expect(toGoWindow(75)).toBe(37);
  });
  it("is just the last point or win for small targets", () => {
    expect(toGoWindow(7)).toBe(1);
    expect(toGoWindow(3)).toBe(1);
  });
});

describe("pointsToGo", () => {
  it("shows what is left once inside the window", () => {
    expect(pointsToGo(176, 200)).toBe(24);
    expect(pointsToGo(125, 200)).toBe(75);
    expect(pointsToGo(124, 200)).toBeNull();
    expect(pointsToGo(0, 200)).toBeNull();
  });
  it("hides once the target is reached", () => {
    expect(pointsToGo(200, 200)).toBeNull();
    expect(pointsToGo(230, 200)).toBeNull();
  });
  it("small targets: only the last one", () => {
    expect(pointsToGo(6, 7)).toBe(1);
    expect(pointsToGo(5, 7)).toBeNull();
    expect(pointsToGo(2, 3)).toBe(1);
    expect(pointsToGo(1, 3)).toBeNull();
  });
  it("handles missing totals and targets", () => {
    expect(pointsToGo(undefined, 200)).toBeNull();
    expect(pointsToGo(5, 0)).toBeNull();
  });
});

describe("toGoText", () => {
  it("words it", () => {
    expect(toGoText(24)).toBe("24 to go");
    expect(toGoText(1, "point")).toBe("1 point to go");
    expect(toGoText(1, "win")).toBe("1 win to go");
    expect(toGoText(null)).toBe("");
  });
});
