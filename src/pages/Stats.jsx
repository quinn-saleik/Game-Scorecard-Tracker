import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { subscribeToPlayers } from "../data/players";
import {
  subscribeToCompletedSessions,
  subscribeToTrashedSessions,
  softDeleteSession,
  restoreSession,
  deleteSession,
} from "../data/gameSessions";
import { computePlayerStats, computeGameStats, gameGroupLabel, MIN_GAMES_FOR_RATING } from "../data/stats";
import { subscribeToCustomGames } from "../data/customGames";
import { useVisiblePlayers, useInScope, useSessionFilter } from "../data/favoriteVisibility";
import ScopeToggle from "../components/ScopeToggle";
import WeightedWinBadge from "../components/WeightedWinBadge";
import FormDots from "../components/FormDots";
import { recentForm } from "../data/form";
import { sortRows, defaultDir } from "../data/tableSort";
import RivalryCard from "../components/RivalryCard";
import { useWhoamiId } from "../data/whoami";
import PlayerDot from "../components/PlayerDot";
import { formatLastPlayed } from "../data/format";
import { shortName } from "../data/playerNames";
import SkeletonPage from "../components/Skeleton";

export default function Stats() {
  const [players, setPlayers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [trashed, setTrashed] = useState([]);
  const [customGames, setCustomGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [sort, setSort] = useState({ key: null, dir: "desc" });
  // Keep the first look simple: four columns, the latest games, no delete buttons.
  const [moreCols, setMoreCols] = useState(false);
  const [showAllGames, setShowAllGames] = useState(false);
  const [editGames, setEditGames] = useState(false);
  const RECENT_LIMIT = 8;

  useEffect(() => {
    let playersLoaded = false;
    let sessionsLoaded = false;
    const check = () => {
      if (playersLoaded && sessionsLoaded) setLoading(false);
    };
    const unsub1 = subscribeToPlayers((list) => {
      setPlayers(list);
      playersLoaded = true;
      check();
    });
    const unsub2 = subscribeToCompletedSessions((list) => {
      setSessions(list);
      sessionsLoaded = true;
      check();
    });
    const unsub3 = subscribeToTrashedSessions(setTrashed);
    const unsub4 = subscribeToCustomGames(setCustomGames);
    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
    };
  }, []);

  const whoamiId = useWhoamiId();
  const visiblePlayersList = useVisiblePlayers(players);
  const playerInScope = useInScope(players);
  const sessionInScope = useSessionFilter(players);
  // Favorites filtering is UI convenience, not a lock (see
  // data/favoriteVisibility.js) — it only narrows what's shown when you've
  // picked who you are AND have favorites, and the Favorites/Everyone switch
  // turns it off. Applies to games and their derived stats, same scope.
  const scopedSessions = sessions.filter(sessionInScope);

  const playerStats = computePlayerStats(players, scopedSessions);
  // Every custom game gets a row too, even at 0 plays — same reasoning as
  // visiblePlayerStats below: a game someone just added to the home screen
  // shouldn't be invisible in Stats until after its first completed game.
  const playedStats = computeGameStats(scopedSessions);
  const playedKeys = new Set(playedStats.map((g) => g.groupKey));
  const unplayedCustomGames = customGames
    .filter((g) => !playedKeys.has(`other:${g.id}`))
    .map((g) => ({ groupKey: `other:${g.id}`, gameType: "other", label: g.name, count: 0 }));
  const gameStats = [...playedStats, ...unplayedCustomGames];
  // Show every in-scope active player, not just ones with a completed
  // game — a brand-new player with no history yet should show up with "—"
  // placeholders, not disappear from the table entirely. A removed
  // (inactive) player still shows up if they have real history to keep,
  // but drops off once they have none.
  const visibleIds = new Set(visiblePlayersList.map((p) => p.id));
  const visiblePlayerStats = playerStats.filter(
    (p) => playerInScope(p.playerId) && (p.gamesPlayed > 0 || visibleIds.has(p.playerId))
  );
  // Your own row floats to the top — everything else keeps its existing order.
  visiblePlayerStats.sort((a, b) => {
    if (a.playerId === whoamiId) return -1;
    if (b.playerId === whoamiId) return 1;
    return 0;
  });

  // Click a column header to sort by it (again to flip); the default order is wins.
  const COLUMN_VALUE = {
    name: (p) => shortName(p),
    played: (p) => p.gamesPlayed,
    winPct: (p) => (p.gamesPlayed ? p.winPct : null),
    weighted: (p) => (p.gamesPlayed >= MIN_GAMES_FOR_RATING ? p.weightedWinPct : null),
    most: (p) => (p.gamesPlayed ? p.favoriteGame : null),
  };
  // Whoever has the most wins (ties share it) wears the winter Santa hat.
  const topWins = Math.max(0, ...visiblePlayerStats.map((p) => p.wins || 0));
  const tableRows = sortRows(visiblePlayerStats, sort.key, sort.dir, COLUMN_VALUE);
  const toggleSort = (key) =>
    setSort((cur) => (cur.key === key ? { key, dir: cur.dir === "asc" ? "desc" : "asc" } : { key, dir: defaultDir(key) }));
  const SortTh = ({ k, children }) => (
    <th aria-sort={sort.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="th-sort" onClick={() => toggleSort(k)}>
        {children}
        <span className="th-arrow" aria-hidden="true">{sort.key === k ? (sort.dir === "asc" ? "▲" : "▼") : ""}</span>
      </button>
    </th>
  );

  async function handleDelete(session) {
    const label = gameGroupLabel(session);
    if (!window.confirm(`Move this completed ${label} game to trash? It'll drop out of everyone's stats right away, but you can restore it later from the Trash below.`)) {
      return;
    }
    setBusyId(session.id);
    try {
      await softDeleteSession(session.id);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRestore(session) {
    setBusyId(session.id);
    try {
      await restoreSession(session.id);
    } finally {
      setBusyId(null);
    }
  }

  async function handlePurge(session) {
    const label = gameGroupLabel(session);
    if (!window.confirm(`Permanently delete this ${label} game? This can't be undone.`)) {
      return;
    }
    setBusyId(session.id);
    try {
      await deleteSession(session.id);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="page-title">
        <span className="suit red">♦</span> Stats
      </h1>
      <ScopeToggle players={players} />
      <details className="card-surface par-explainer">
        <summary>
          <span aria-hidden="true">⚖️</span>
          <span>What is “weighted %”?</span>
        </summary>
        <div className="par-explainer-body">
          <p>
            <strong>Win %</strong> is how often you win. But it isn’t fair across games: luck alone wins you about half
            of 2-player games, and only 1 in 10 in a 10-player game.
          </p>
          <p>
            <strong>Weighted %</strong> fixes that by counting table size, so a win against a big table counts for
            more.
          </p>
          <ul>
            <li><strong>50%</strong> means you win exactly as often as luck predicts.</li>
            <li><strong>75%</strong> means you win one and a half times as often as luck.</li>
            <li><strong>100%</strong> means twice as often as luck, or more (the scale stops there).</li>
            <li><strong>25%</strong> means you win half as often as luck, so there’s room to grow.</li>
          </ul>
          <p>
            A green <span className="par-good">▲</span> means you’re beating luck. It shows once you’ve played 5 games.
          </p>
          <h3>Example</h3>
          <p>
            Winning 2 of 5 games is 40% either way. In a 10-player game of Oh Heck that’s far better than luck (weighted
            100%). In Euchre it’s a little under luck (weighted 40%).
          </p>
        </div>
      </details>

      {loading ? (
        <SkeletonPage />
      ) : (
        <>
          {trashed.length > 0 && (
            <div className="card-surface">
              <h2>Trash ({trashed.length})</h2>
              <p className="card-note">
                Deleted games land here first. Restore one to bring it back into everyone's
                stats, or delete it forever to actually remove it.
              </p>
              <table className="score-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Game</th>
                    <th>Winner</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {trashed.map((s) => {
                    const winners = (s.players || []).filter((p) => (s.winnerIds || []).includes(p.id));
                    return (
                      <tr key={s.id}>
                        <td>{formatLastPlayed(s.completedAt?.toDate?.() || null)}</td>
                        <td>{gameGroupLabel(s)}</td>
                        <td>{winners.map((p) => shortName(p)).join(" & ") || "—"}</td>
                        <td>
                          <span className="btn-row">
                            <button
                              type="button"
                              className="btn ghost small"
                              onClick={() => handleRestore(s)}
                              disabled={busyId === s.id}
                            >
                              {busyId === s.id ? "Restoring…" : "↺ Restore"}
                            </button>
                            <button
                              type="button"
                              className="btn danger small"
                              onClick={() => handlePurge(s)}
                              disabled={busyId === s.id}
                            >
                              Delete forever
                            </button>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="card-surface">
            <h2>By player</h2>
            {visiblePlayerStats.length === 0 ? (
              <p className="empty-state">No active players yet — add some from the Me tab.</p>
            ) : (
              <table className="score-table tight">
                <thead>
                  <tr>
                    <SortTh k="name">Player</SortTh>
                    <SortTh k="played">Played</SortTh>
                    <SortTh k="winPct">Win %</SortTh>
                    <SortTh k="weighted">Weighted %</SortTh>
                    {moreCols && <SortTh k="most">Most played</SortTh>}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((p) => (
                    <tr key={p.playerId}>
                      <td>
                        <Link to={`/players/${p.playerId}`} style={{ color: "var(--text-on-surface)", fontWeight: 600 }}>
                          <PlayerDot color={p.color} avatar={p.avatar} photo={p.photo} pid={p.id} size={28} hat={topWins > 0 && p.wins === topWins} />{shortName(p)}
                        </Link>
                        <FormDots results={recentForm(p.playerId, scopedSessions)} />
                      </td>
                      <td>
                        {p.gamesPlayed}
                        {p.lastPlayedAt && <span className="cell-sub">{formatLastPlayed(p.lastPlayedAt)}</span>}
                      </td>
                      <td>
                        {p.gamesPlayed ? `${p.winPct}%` : "—"}
                      </td>
                      <td>
                        <WeightedWinBadge player={p} />
                      </td>
                      {moreCols && <td>{p.favoriteGame}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {visiblePlayerStats.length > 0 && (
              <>
                <p className="card-note">
                  Dots under a name are the last 5 games (gold = win). Weighted %: 50 is what luck predicts.
                </p>
                <button type="button" className="btn ghost small" onClick={() => setMoreCols((v) => !v)}>
                  {moreCols ? "Fewer columns" : "More columns"}
                </button>
              </>
            )}
          </div>

          <RivalryCard players={players} sessions={sessions} defaultA={whoamiId} />

          <div className="card-surface">
            <h2>Recent games</h2>
            {scopedSessions.length === 0 ? (
              <p className="empty-state">No completed games yet — finish a game and it'll show up here.</p>
            ) : (
              <>
                <p className="card-note">Tap a game to see its full scorepad.</p>
                {editGames && (
                  <p className="card-note">
                    Delete a game if it was test data. It drops out of everyone's stats right away, but lands in the
                    Trash above so it's not gone for good.
                  </p>
                )}
                <table className="score-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Game</th>
                      <th>Winner</th>
                      {editGames && <th></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {(showAllGames ? scopedSessions : scopedSessions.slice(0, RECENT_LIMIT)).map((s) => {
                      const winners = (s.players || []).filter((p) => (s.winnerIds || []).includes(p.id));
                      return (
                        <tr key={s.id}>
                          <td>
                            <Link to={`/history/${s.id}`} style={{ color: "var(--text-on-surface)" }}>
                              {formatLastPlayed(s.completedAt?.toDate?.() || null)}
                            </Link>
                          </td>
                          <td>
                            <Link to={`/history/${s.id}`} style={{ color: "var(--text-on-surface)", fontWeight: 600 }}>
                              {gameGroupLabel(s)}
                            </Link>
                          </td>
                          <td>{winners.map((p) => shortName(p)).join(" & ") || "—"}</td>
                          {editGames && (
                            <td>
                              <button
                                className="btn danger small"
                                onClick={() => handleDelete(s)}
                                disabled={busyId === s.id}
                              >
                                {busyId === s.id ? "Moving…" : "🗑️ Delete"}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="btn-row" style={{ marginTop: 10 }}>
                  {scopedSessions.length > RECENT_LIMIT && (
                    <button type="button" className="btn ghost small" onClick={() => setShowAllGames((v) => !v)}>
                      {showAllGames ? "Show fewer" : `Show all ${scopedSessions.length}`}
                    </button>
                  )}
                  <button type="button" className="btn ghost small" onClick={() => setEditGames((v) => !v)}>
                    {editGames ? "Done editing" : "✎ Edit list"}
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="card-surface">
            <h2>Games played</h2>
            {gameStats.length === 0 ? (
              <p className="empty-state">No completed games yet.</p>
            ) : (
              <table className="score-table">
                <thead>
                  <tr>
                    <th>Game</th>
                    <th>Times played</th>
                  </tr>
                </thead>
                <tbody>
                  {gameStats.map((g) => (
                    <tr key={g.groupKey}>
                      <td>{g.label}</td>
                      <td>{g.count || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
