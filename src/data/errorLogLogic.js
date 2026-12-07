// Pure helpers for the error log (see errorLog.js for the browser side).
const DAY_MS = 86400000;

export const MAX_PER_SESSION = 5;
export const SOURCES = ["error", "promise", "react"];

// Noise that says nothing about the app: cross-origin script errors with no
// detail, a harmless browser layout notice, a page cancelling its own request,
// and failures that are really just "the phone has no signal".
const NOISE = [
  /^script error\.?$/i,
  /ResizeObserver loop/i,
  /AbortError/i,
  /^(load failed|failed to fetch|networkerror when attempting to fetch)/i,
  /network request failed/i,
];

export function isNoise(message, stack = "") {
  const m = String(message || "").trim();
  if (!m) return true;
  if (NOISE.some((re) => re.test(m))) return true;
  return /(chrome|moz|safari)-extension:\/\//.test(String(stack));
}

// Same crash => same fingerprint, whichever device or build it came from: the
// message plus the first stack line with file names and numbers stripped.
export function fingerprint(message, stack = "") {
  const firstFrame = String(stack).split("\n").find((l) => /\bat\b|@/.test(l)) || "";
  const text = String(message).replace(/\d+/g, "#") + "|" + firstFrame.replace(/https?:\/\/\S+/g, "").replace(/\d+/g, "#").trim();
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

// The shape written to Firestore (every field is length-capped to match the rules).
export function buildEvent({ error, source, page, build, playerId, deviceId }) {
  const message = String(error?.message ?? error ?? "").slice(0, 300);
  const stack = String(error?.stack || "").slice(0, 1500);
  return {
    message,
    stack,
    source: SOURCES.includes(source) ? source : "error",
    page: String(page || "").slice(0, 100),
    build: String(build || "").slice(0, 12),
    playerId: playerId || null,
    deviceId: deviceId || null,
    fp: fingerprint(message, stack),
  };
}

// At most `max` reports per app session, and each distinct crash only once, so a
// render loop can never flood Firestore (the free tier counts every write).
export function createLimiter(max = MAX_PER_SESSION) {
  const seen = new Set();
  return (fp) => {
    if (seen.size >= max || seen.has(fp)) return false;
    seen.add(fp);
    return true;
  };
}

// Groups raw events (newest first or any order) into one row per distinct crash.
// `events`: [{ fp, message, stack, page, build, playerId, deviceId, at: Date }]
export function summarizeErrors(events, players = [], now = new Date()) {
  const names = new Map(players.map((p) => [p.id, p.name || p.firstName || p.id]));
  const weekAgo = now.getTime() - 7 * DAY_MS;
  const groups = new Map();
  for (const e of events) {
    const key = e.fp || e.message;
    if (!groups.has(key)) {
      groups.set(key, {
        fp: key,
        message: e.message,
        stack: e.stack || "",
        page: e.page || "",
        build: e.build || "",
        count: 0,
        count7: 0,
        devices: new Set(),
        people: new Set(),
        last: null,
        first: null,
      });
    }
    const g = groups.get(key);
    g.count += 1;
    if (e.at && e.at.getTime() >= weekAgo) g.count7 += 1;
    if (e.deviceId) g.devices.add(e.deviceId);
    if (e.playerId) g.people.add(names.get(e.playerId) || e.playerId);
    if (e.at && (!g.last || e.at > g.last)) {
      g.last = e.at;
      g.page = e.page || g.page;
      g.build = e.build || g.build;
      g.stack = e.stack || g.stack;
    }
    if (e.at && (!g.first || e.at < g.first)) g.first = e.at;
  }
  return [...groups.values()]
    .map((g) => ({ ...g, devices: g.devices.size, people: [...g.people] }))
    .sort((a, b) => (b.last?.getTime() || 0) - (a.last?.getTime() || 0));
}
