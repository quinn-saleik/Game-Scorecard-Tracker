// Error log: when the app crashes or throws on someone's phone, one small
// Firestore doc is written (scorecard_errors) and shown on the owner-only
// /errors page. Fire-and-forget like the usage log: a failure here is swallowed
// and never gets in the way of the app. Capped at a few reports per session and
// one per distinct crash (see errorLogLogic.js).
import { getWhoamiId } from "./whoami";
import { deviceId, loggingOff, normalizePath } from "./usageLog";
import { buildEvent, createLimiter, isNoise } from "./errorLogLogic";

const allow = createLimiter();
let installed = false;

function build() {
  return typeof __BUILD_ID__ === "undefined" ? "dev" : __BUILD_ID__;
}

export function logError(error, source = "error") {
  try {
    if (typeof window === "undefined" || loggingOff()) return;
    if (import.meta.env.DEV) return; // local dev: the console is enough
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    const event = buildEvent({
      error,
      source,
      page: normalizePath(window.location.hash.replace(/^#/, "")),
      build: build(),
      playerId: getWhoamiId(),
      deviceId: deviceId(),
    });
    if (isNoise(event.message, event.stack) || !allow(event.fp)) return;
    Promise.all([import("../firebase"), import("firebase/firestore")])
      .then(([{ db, authReady }, { collection, addDoc, serverTimestamp }]) =>
        authReady.then(() => addDoc(collection(db, "scorecard_errors"), { ...event, createdAt: serverTimestamp() }))
      )
      .catch(() => {});
  } catch {
    /* never let the reporter itself throw */
  }
}

// Call once at startup.
export function installErrorLog() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", (e) => logError(e.error || e.message, "error"));
  window.addEventListener("unhandledrejection", (e) => logError(e.reason, "promise"));
}
