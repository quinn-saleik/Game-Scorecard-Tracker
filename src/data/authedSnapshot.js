import { onSnapshot } from "firebase/firestore";
import { authReady } from "../firebase";
import { makeAuthedSnapshot } from "./authedSnapshotLogic";

// Drop-in replacement for onSnapshot that waits for the anonymous sign-in.
export const onSnapshotAuthed = makeAuthedSnapshot(onSnapshot, authReady);
