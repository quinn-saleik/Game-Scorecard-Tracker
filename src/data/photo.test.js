import { describe, it, expect } from "vitest";
import { clampCrop, MAX_ZOOM } from "./photo";

describe("clampCrop", () => {
  it("defaults to the centered square", () => {
    expect(clampCrop({ w: 400, h: 300 })).toMatchObject({ side: 300, sx: 50, sy: 0, zoom: 1 });
  });
  it("zooms in around the chosen center", () => {
    expect(clampCrop({ w: 400, h: 300, zoom: 2, cx: 100, cy: 100 })).toMatchObject({ side: 150, sx: 25, sy: 25 });
  });
  it("never leaves the picture", () => {
    expect(clampCrop({ w: 400, h: 300, zoom: 2, cx: 0, cy: 999 })).toMatchObject({ sx: 0, sy: 150 });
    expect(clampCrop({ w: 400, h: 300, zoom: 1, cx: 400, cy: 0 })).toMatchObject({ sx: 100, sy: 0 });
  });
  it("keeps zoom between 1 and the max", () => {
    expect(clampCrop({ w: 100, h: 100, zoom: 0.2 }).zoom).toBe(1);
    expect(clampCrop({ w: 100, h: 100, zoom: 99 }).zoom).toBe(MAX_ZOOM);
  });
});
