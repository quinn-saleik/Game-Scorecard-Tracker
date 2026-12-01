// Starts a Firestore listener only after the silent anonymous sign-in has
// landed. On a brand-new device (a freshly added home-screen icon, cleared
// storage) there is no saved sign-in yet; a listener that starts before it
// lands is refused by the security rules, and Firestore never retries a
// listener that has errored. The page then stays empty until a full reload
// (no players in the header, "no games" in Wrapped).
//
// Pure (the Firestore function and the auth promise are passed in) so it can
// be unit tested. If sign-in is slow or fails we start anyway after
// `timeoutMs`, so the screen still settles on its error / empty state.
export function makeAuthedSnapshot(onSnapshotFn, authReady, timeoutMs = 8000) {
  return function onSnapshotAuthed(target, onNext, onError) {
    let cancelled = false;
    let unsubscribe = null;
    let timer;
    const timeout = new Promise((resolve) => {
      timer = setTimeout(resolve, timeoutMs);
    });
    Promise.race([authReady, timeout]).then(() => {
      clearTimeout(timer);
      if (!cancelled) unsubscribe = onSnapshotFn(target, onNext, onError);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (unsubscribe) unsubscribe();
    };
  };
}
