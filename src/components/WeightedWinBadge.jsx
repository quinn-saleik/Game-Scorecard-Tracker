// Weighted %, e.g. ▲ 75% (green) when at or above 50%, which is exactly what luck
// predicts. Below that it's just the plain number: no red, no down arrow, since
// the app shouldn't make anyone feel bad. Blank until MIN_GAMES_FOR_RATING games.
import { MIN_GAMES_FOR_RATING } from "../data/stats";

export default function WeightedWinBadge({ player }) {
  if (player.gamesPlayed < MIN_GAMES_FOR_RATING || player.weightedWinPct == null) return "—";
  if (player.weightedWinPct >= 50) return <span className="par-good">▲ {player.weightedWinPct}%</span>;
  return <span>{player.weightedWinPct}%</span>;
}
