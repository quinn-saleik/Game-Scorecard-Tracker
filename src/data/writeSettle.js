// With Firestore's offline cache on, a write is saved on this phone straight
// away and sent to the server when there is a connection. The promise Firestore
// returns only finishes once the SERVER has it, which could be a long time on a
// bad connection, so screens that wait on it (the "Saving..." state on Save
// round, starting a game) would hang. settleWrite lets the screen carry on when
// the phone is offline, or the server is slow (3 s), while the write finishes in
// the background. A write the server rejects quickly still throws, as before.
export function isOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export async function settleWrite(promise, ms = 3000, offline = isOffline) {
  const logLate = (e) => console.error("write failed after the screen moved on:", e);
  if (offline()) {
    promise.catch(logLate);
    return;
  }
  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(() => {
      promise.catch(logLate);
      resolve();
    }, ms);
  });
  try {
    await Promise.race([promise, slow]);
  } finally {
    clearTimeout(timer);
  }
}
