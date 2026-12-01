// A player's recent results for the little dots on the Stats table: oldest to
// newest, last `n` games they played. `won` is true if they were a winner.
export function recentForm(playerId, sessions, n = 8) {
  return (sessions || [])
    .filter((s) => s.completedAt?.toDate && (s.players || []).some((p) => p.id === playerId))
    .sort((a, b) => a.completedAt.toDate() - b.completedAt.toDate())
    .slice(-n)
    .map((s) => ({ id: s.id, won: (s.winnerIds || []).includes(playerId) }));
}
