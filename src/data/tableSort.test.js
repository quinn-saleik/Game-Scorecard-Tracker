import { describe, it, expect } from "vitest";
import { sortRows, defaultDir } from "./tableSort";

const rows = [
  { n: "Cy", v: 5 },
  { n: "Al", v: null },
  { n: "Bo", v: 9 },
  { n: "Di", v: 5 },
];
const acc = { name: (r) => r.n, val: (r) => r.v };

describe("sortRows", () => {
  it("sorts numbers both ways, keeping ties in original order", () => {
    expect(sortRows(rows, "val", "desc", acc).map((r) => r.n)).toEqual(["Bo", "Cy", "Di", "Al"]);
    expect(sortRows(rows, "val", "asc", acc).map((r) => r.n)).toEqual(["Cy", "Di", "Bo", "Al"]);
  });
  it("sorts text and keeps empty values last either way", () => {
    expect(sortRows(rows, "name", "asc", acc).map((r) => r.n)).toEqual(["Al", "Bo", "Cy", "Di"]);
    expect(sortRows(rows, "name", "desc", acc).map((r) => r.n)).toEqual(["Di", "Cy", "Bo", "Al"]);
  });
  it("leaves the order alone with no key and does not mutate", () => {
    expect(sortRows(rows, null, "asc", acc)).toBe(rows);
    sortRows(rows, "val", "asc", acc);
    expect(rows[0].n).toBe("Cy");
  });
  it("defaults names to A-Z and numbers to high-first", () => {
    expect(defaultDir("name")).toBe("asc");
    expect(defaultDir("winPct")).toBe("desc");
  });
});
