// Live reactions: tap one on someone else's game and the players in it get a
// little banner with your avatar (and confetti for the party popper).
// Stored in `scorecard_reactions`; each doc is a one-off message, read by the
// devices currently open. Receivers only look at the last couple of minutes.
import { collection, addDoc, query, where, serverTimestamp, Timestamp } from "firebase/firestore";
import { db, authReady } from "../firebase";

import { REACTION_TYPES } from "./reactionsLogic";
import { onSnapshotAuthed } from "./authedSnapshot";
import { isOffline } from "./writeSettle";
export * from "./reactionsLogic";

export async function sendReaction(session, type, fromId, fromName) {
  // A cheer is only worth sending now: queued offline it would pop up late.
  if (!REACTION_TYPES.includes(type) || !fromId || isOffline()) return;
  await authReady;
  await addDoc(collection(db, "scorecard_reactions"), {
    sessionId: session.id,
    type,
    fromId,
    fromName: String(fromName || "").slice(0, 60),
    toIds: (session.players || []).map((p) => p.id).slice(0, 20),
    createdAt: serverTimestamp(),
  });
}

// A reaction to one person who is on the app but not in a game (no session).
export async function sendReactionToPlayer(toId, type, fromId, fromName) {
  if (!REACTION_TYPES.includes(type) || !fromId || !toId || isOffline()) return;
  await authReady;
  await addDoc(collection(db, "scorecard_reactions"), {
    sessionId: "",
    type,
    fromId,
    fromName: String(fromName || "").slice(0, 60),
    toIds: [toId],
    createdAt: serverTimestamp(),
  });
}

// Calls back with each NEW reaction as it arrives (and any from the last
// couple of minutes when the listener first attaches; shouldShowReaction
// drops the old ones).
export function subscribeToNewReactions(callback) {
  const since = Timestamp.fromMillis(Date.now() - 2 * 60 * 1000);
  const q = query(collection(db, "scorecard_reactions"), where("createdAt", ">", since));
  return onSnapshotAuthed(
    q,
    (snap) => {
      snap.docChanges().forEach((c) => {
        if (c.type === "added") callback({ id: c.doc.id, ...c.doc.data() });
      });
    },
    (err) => console.error("subscribeToNewReactions failed:", err)
  );
}
