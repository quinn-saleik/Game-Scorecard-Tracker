import { useEffect, useState } from "react";
import { subscribeToPlayers } from "./players";
import { useWhoamiId } from "./whoami";
import { isOwnerPlayer, readOwnerFlag } from "./ownerLogic";

// true / false once known; undefined while the roster is still loading.
export function useIsOwner() {
  const whoamiId = useWhoamiId();
  const [players, setPlayers] = useState(null);
  useEffect(() => subscribeToPlayers(setPlayers), []);
  if (readOwnerFlag()) return true;
  if (!whoamiId) return false;
  if (players === null) return undefined;
  return isOwnerPlayer(players.find((p) => p.id === whoamiId));
}
