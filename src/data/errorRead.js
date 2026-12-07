// Read side of the error log (see data/errorLog.js for the write side).
import { collection, limit, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import { onSnapshotAuthed } from "./authedSnapshot";

// Newest first, capped so the page stays quick even after a bad release.
export function subscribeToErrors(callback, max = 500) {
  const q = query(collection(db, "scorecard_errors"), orderBy("createdAt", "desc"), limit(max));
  return onSnapshotAuthed(
    q,
    (snap) =>
      callback(
        snap.docs.map((d) => {
          const x = d.data();
          return { id: d.id, ...x, at: x.createdAt?.toDate?.() || null };
        })
      ),
    (err) => {
      console.error("subscribeToErrors failed:", err);
      callback(null);
    }
  );
}
