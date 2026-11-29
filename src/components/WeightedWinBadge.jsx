// Weighted win %, e.g. ▲ 75% (green) or ▼ 40% (red). 50% is exactly what luck
// predicts, so 50 and up is green. The arrow carries the same meaning as the
// color so it still reads for color-blind players. Blank until
// MIN_GAMES_FOR_RATING games.
import { MIN_GAMES_FOR_RATING } from "../data/stats";

export default function WeightedWinBadge({ player }) {
  if (player.gamesPlayed < MIN_GAMES_FOR_RATING || player.weightedWinPct == null) return "—";
  const good = player.weightedWinPct >= 50;
  return (
    <span className={good ? "par-good" : "par-bad"}>
      {good ? "▲" : "▼"} {player.weightedWinPct}%
    </span>
  );
}
