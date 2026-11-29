// Turns raw usage events (data/usageLog.js) into the numbers on the /usage page.
// `events`: [{ type, detail, playerId, deviceId, at: Date }]; `players`: roster.
const DAY_MS = 86400000;

export function summarizeUsage(events, players = [], now = new Date()) {
  const names = new Map(players.map((p) => [p.id, p.name || p.firstName || p.id]));
  const by = new Map(); // playerId|null -> row
  const pages = new Map();
  const devices = new Set();
  const perDay = new Map();
  const weekAgo = now.getTime() - 7 * DAY_MS;
  let opens = 0;
  let opens7 = 0;

  for (const e of events) {
    if (e.deviceId) devices.add(e.deviceId);
    const key = e.playerId || null;
    if (!by.has(key)) {
      by.set(key, {
        playerId: key,
        name: key ? names.get(key) || key : "Not signed in",
        opens: 0,
        views: 0,
        last: null,
        pages: new Map(),
      });
    }
    const row = by.get(key);
    if (e.at && (!row.last || e.at > row.last)) row.last = e.at;
    if (e.type === "app_open") {
      row.opens += 1;
      opens += 1;
      if (e.at && e.at.getTime() >= weekAgo) opens7 += 1;
      if (e.at) {
        const d = `${e.at.getFullYear()}-${String(e.at.getMonth() + 1).padStart(2, "0")}-${String(e.at.getDate()).padStart(2, "0")}`;
        perDay.set(d, (perDay.get(d) || 0) + 1);
      }
    } else if (e.type === "page_view" && e.detail) {
      row.views += 1;
      pages.set(e.detail, (pages.get(e.detail) || 0) + 1);
      row.pages.set(e.detail, (row.pages.get(e.detail) || 0) + 1);
    }
  }

  const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const people = [...by.values()]
    .map((r) => ({ ...r, topPage: top(r.pages)[0]?.[0] || null }))
    .sort((a, b) => (b.last?.getTime() || 0) - (a.last?.getTime() || 0));
  return {
    totalEvents: events.length,
    opens,
    opens7,
    devices: devices.size,
    people,
    pages: top(pages).map(([path, count]) => ({ path, count })),
    days: [...perDay.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14).map(([day, count]) => ({ day, count })),
  };
}
