import { useEffect, useState } from "react";

// A thin bar under the top bar while the phone is offline: scores keep saving on
// the phone and sync when it is back (Firestore offline cache, src/firebase.js).
// When the connection returns it says so for a few seconds.
export default function OfflinePill() {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine !== false));
  const [justBack, setJustBack] = useState(false);

  useEffect(() => {
    let timer;
    const goOnline = () => {
      setOnline(true);
      setJustBack(true);
      clearTimeout(timer);
      timer = setTimeout(() => setJustBack(false), 3500);
    };
    const goOffline = () => {
      clearTimeout(timer);
      setJustBack(false);
      setOnline(false);
    };
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (online && !justBack) return null;
  return (
    <div className={`offline-pill ${online ? "back" : ""}`} role="status">
      {online ? "✅ Back online. Everything is synced." : "📴 Offline. Scores save on this phone and sync later."}
    </div>
  );
}
