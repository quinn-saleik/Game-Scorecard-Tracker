// Read side of the usage log (see data/usageLog.js for the write side).
import { collection, limit, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import { onSnapshotAuthed } from "./authedSnapshot";

// Newest events first, capped so the page stays quick as the log grows.
export function subscribeToUsage(callback, max = 5000) {
  const q = query(collection(db, "scorecard_usage"), orderBy("createdAt", "desc"), limit(max));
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
      console.error("subscribeToUsage failed:", err);
      callback(null);
    }
  );
}
