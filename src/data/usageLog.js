// Private usage log: one small Firestore doc per event (app opened, page viewed,
// signed in as someone). Write-only from the app. firestore.rules lets any
// signed-in device CREATE an event but nobody read, change or delete one, so the
// log can only be read in the Firebase console (Firestore > scorecard_usage).
// It is fire-and-forget: a failure is swallowed and never blocks the UI.
import { getWhoamiId } from "./whoami";
// Firebase is loaded on demand (inside logEvent) so that importing this file —
// whoami.js does, to log sign-ins — never initializes Firebase on its own.

const DEVICE_KEY = "scorecard:device-id";
// Set this in your own browser (localStorage.setItem("scorecard:no-usage-log","1"))
// to keep your testing out of the log.
const OFF_KEY = "scorecard:no-usage-log";
const OPEN_KEY = "scorecard:usage-open-logged";

// Collapse ids out of a route so "/players/riley-smith" and "/players/doug-j"
// count as the same page ("/players/:id"), and so do play-screen session ids.
export function normalizePath(path) {
  const p = (path || "/").split("?")[0].split("#")[0] || "/";
  const parts = p.split("/").filter(Boolean);
  const out = parts.map((seg, i) => {
    if (parts[i - 1] === "players") return ":id";
    if (parts[i - 1] === "play" || parts[i - 1] === "history" || parts[i - 1] === "recap") return ":id";
    if (parts[i - 1] === "wrapped") return seg; // /wrapped/2026 stays as is
    return seg.length >= 18 ? ":id" : seg;
  });
  return "/" + out.join("/");
}

function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

function loggingOff() {
  try {
    return localStorage.getItem(OFF_KEY) === "1";
  } catch {
    return false;
  }
}

export function logEvent(type, detail = null) {
  if (typeof window === "undefined" || loggingOff()) return;
  const event = {
    type,
    detail: detail == null ? null : String(detail).slice(0, 200),
    playerId: getWhoamiId(),
    deviceId: deviceId(),
  };
  Promise.all([import("../firebase"), import("firebase/firestore")])
    .then(([{ db, authReady }, { collection, addDoc, serverTimestamp }]) =>
      authReady.then(() => addDoc(collection(db, "scorecard_usage"), { ...event, createdAt: serverTimestamp() }))
    )
    .catch(() => {});
}

// Once per browser session (a tab / app launch).
export function logAppOpen() {
  try {
    if (sessionStorage.getItem(OPEN_KEY)) return;
    sessionStorage.setItem(OPEN_KEY, "1");
  } catch {
    /* no sessionStorage: log it anyway */
  }
  logEvent("app_open");
}

export function logPageView(pathname) {
  logEvent("page_view", normalizePath(pathname));
}
