// Keeps the app simple for newer and older users as it grows. If one of these
// fails, fix the new UI (or talk it over) instead of loosening the rule.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC = join(__dirname, "..");
const MIN_FONT_PX = 13;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.jsx$/.test(name)) out.push(p);
  }
  return out;
}

describe("text size floor", () => {
  it("CSS never sets a pixel font size under 13px", () => {
    const css = readFileSync(join(SRC, "index.css"), "utf8");
    const bad = [...css.matchAll(/font-size:\s*([0-9.]+)px/g)].filter((m) => parseFloat(m[1]) < MIN_FONT_PX).map((m) => m[0]);
    expect(bad).toEqual([]);
  });

  it("inline fontSize in components is never under 13", () => {
    const bad = [];
    for (const f of walk(SRC)) {
      const t = readFileSync(f, "utf8");
      for (const m of t.matchAll(/fontSize:\s*([0-9.]+)\b(?!\s*["'])/g)) {
        if (parseFloat(m[1]) < MIN_FONT_PX) bad.push(`${f.replace(SRC, "src")}: ${m[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe("tap targets", () => {
  const css = readFileSync(join(SRC, "index.css"), "utf8");
  const block = css.slice(css.indexOf("Simplicity pass"));
  it.each([".icon-btn", ".btn.small", ".player-chip", ".tile-star", ".th-sort", ".scope-toggle button", ".pn-cheer"])(
    "%s is at least 44px",
    (sel) => {
      const rule = block.split("\n").find((l) => l.startsWith(sel) || l.includes(`${sel},`) || l.includes(`${sel} {`));
      expect(rule, `${sel} rule in the Simplicity pass`).toBeTruthy();
      expect(rule).toMatch(/(min-)?(height|width):\s*44px/);
    }
  );
});
