// Click-to-sort for the Stats table. `accessors` maps a column key to a function
// returning the value to sort by (number, string, or null/undefined for "no
// value", which always sinks to the bottom whichever way you sort).
export function sortRows(rows, key, dir, accessors) {
  const get = accessors[key];
  if (!key || !get) return rows;
  const sign = dir === "asc" ? 1 : -1;
  return rows
    .map((row, i) => ({ row, i, v: get(row) }))
    .sort((a, b) => {
      const an = a.v == null || (typeof a.v === "number" && Number.isNaN(a.v));
      const bn = b.v == null || (typeof b.v === "number" && Number.isNaN(b.v));
      if (an || bn) return an === bn ? a.i - b.i : an ? 1 : -1;
      const c = typeof a.v === "string" ? a.v.localeCompare(b.v) : a.v - b.v;
      return c !== 0 ? c * sign : a.i - b.i;
    })
    .map((x) => x.row);
}

// What a first tap on a column means: names and text A-Z, numbers high-to-low.
export function defaultDir(key) {
  return key === "name" || key === "most" ? "asc" : "desc";
}
