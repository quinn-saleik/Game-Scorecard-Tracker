import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { subscribeToPlayers } from "../data/players";
import { subscribeToCompletedSessions } from "../data/gameSessions";
import { computeHallOfFame, HOF_MIN_GAMES, HOF_MIN_GAMES_RECENT } from "../data/stats";
import { useInScope, useSessionFilter } from "../data/favoriteVisibility";
import ScopeToggle from "../components/ScopeToggle";
import PeriodToggle from "../components/PeriodToggle";
import { filterByPeriod, useHofPeriod } from "../data/hofPeriod";
import ChallengeCard from "../components/ChallengeCard";
import PlayerDot from "../components/PlayerDot";
import { formatLastPlayed } from "../data/format";
import { shortName } from "../data/playerNames";
import SkeletonPage from "../components/Skeleton";

// Each record card gets its own accent color (tone) so the page reads as a
// wall of trophies rather than a stack of identical cards.
function Trophy({ icon, title, tone, empty, children }) {
  return (
    <div className="card-surface hof-card" style={{ "--tone": tone }}>
      <h2 className="hof-head">
        <span className="hof-icon" aria-hidden="true">{icon}</span>
        <span>{title}</span>
      </h2>
      {empty ? <p className="empty-state">Not enough games played yet.</p> : children}
    </div>
  );
}

// One line of the Winner overview: a small label, then who holds it and the number.
function OverviewLine({ label, record, unit, minGames }) {
  return (
    <div className="hof-line">
      <span className="hof-label">{label}</span>
      {record ? (
        <p style={{ margin: 0, fontSize: 15 }}>
          <PlayerList players={record.players} /> — <strong>{record.value}</strong>
          {unit === "%" ? "%" : ` ${unit}`}
          {tiedEach(record.players)}
        </p>
      ) : (
        <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>
          {minGames ? `Needs a player with ${minGames}+ games.` : "No games yet."}
        </p>
      )}
    </div>
  );
}

// One player, linked to their page.
// Suffix for a shared record: " each" when more than one player holds it.
const tiedEach = (players) => (players.length > 1 ? " each" : "");

function PlayerLink({ player }) {
  return (
    <Link to={`/players/${player.id}`} style={{ color: "var(--text-on-surface)", fontWeight: 600 }}>
      <PlayerDot color={player.color} avatar={player.avatar} photo={player.photo} pid={player.id} size={26} />
      {shortName(player)}
    </Link>
  );
}

// "A", "A & B", or "A, B & C" — every player tied for a record is shown.
function PlayerList({ players }) {
  return players.map((p, i) => (
    <span key={p.id}>
      {i > 0 && (i === players.length - 1 ? " & " : ", ")}
      <PlayerLink player={p} />
    </span>
  ));
}

export default function HallOfFame() {
  const [players, setPlayers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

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
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  const sessionInScope = useSessionFilter(players);
  const playerInScope = useInScope(players);
  const [period] = useHofPeriod();

  if (loading) {
    return <SkeletonPage />;
  }

  // Records cover the chosen window (last 3 months or all time).
  const periodSessions = filterByPeriod(sessions, period);
  const scopedSessions = periodSessions.filter(sessionInScope);
  const minGames = period === "all" ? HOF_MIN_GAMES : HOF_MIN_GAMES_RECENT;
  // Records only name people in your circle (or everyone, with the switch).
  const scopedPlayers = players.filter((p) => playerInScope(p.id));
  const { mostGamesPlayed, mostWins, highestWinPct, weightedChampion, mostVersatile, longestStreakEver, euchreRoyalty, flip7HighScore, tableRegular, rivalry, biggestAchiever } =
    computeHallOfFame(scopedPlayers, scopedSessions, { minGames });

  return (
    <div>
      <h1 className="page-title">🏆 Hall of Fame</h1>
      {/* Family-wide on purpose: the challenge counts everyone's games, so it sits above the switches. */}
      <ChallengeCard sessions={sessions} players={players} />
      <div className="hof-toggles">
        <PeriodToggle />
        <ScopeToggle players={players} />
      </div>
      {scopedSessions.length > 0 && (
        <div className="card-surface hof-card hof-overview" style={{ "--tone": "var(--gold)" }}>
          <h2 className="hof-head">
            <span className="hof-icon" aria-hidden="true">🥇</span>
            <span>Winner overview</span>
          </h2>
          <OverviewLine label="Most wins" record={mostWins} unit="wins" />
          <OverviewLine label="Highest win %" record={highestWinPct} unit="%" minGames={minGames} />
          <OverviewLine label="Weighted champion" record={weightedChampion} unit="weighted %" minGames={minGames} />
        </div>
      )}

      {scopedSessions.length === 0 ? (
        <div className="card-surface">
          <p className="empty-state">
            {sessions.length === 0
              ? "No games logged yet — finish a game to start filling this in."
              : periodSessions.length === 0
                ? "No games in the last 3 months — finish one, or switch to All time."
                : "No games yet among your favorites — finish one to start filling this in."}
          </p>
        </div>
      ) : (
        <>
          <Trophy icon="🃏" tone="var(--fam-spade)" title="Most games played" empty={!mostGamesPlayed}>
            {mostGamesPlayed && (
              <p style={{ fontSize: 15 }}>
                <PlayerList players={mostGamesPlayed.players} /> — <strong>{mostGamesPlayed.value}</strong> games
                {tiedEach(mostGamesPlayed.players)}
              </p>
            )}
          </Trophy>

          <Trophy icon="🧩" tone="var(--fam-custom)" title="Most versatile" empty={!mostVersatile}>
            {mostVersatile && (
              <p style={{ fontSize: 15 }}>
                <PlayerList players={mostVersatile.players} /> — won <strong>{mostVersatile.value}</strong> different games
                {tiedEach(mostVersatile.players)}
              </p>
            )}
          </Trophy>

          <Trophy icon="🔥" tone="var(--fam-party)" title={period === "all" ? "Longest win streak ever" : "Longest win streak"} empty={!longestStreakEver}>
            {longestStreakEver && (
              <p style={{ fontSize: 15 }}>
                <PlayerList players={longestStreakEver.players} /> — <strong>{longestStreakEver.value}</strong> games in a row
                {tiedEach(longestStreakEver.players)}
              </p>
            )}
          </Trophy>

          <Trophy icon="♦️" tone="var(--fam-heart)" title="Euchre Royalty" empty={!euchreRoyalty}>
            {euchreRoyalty && (
              <p style={{ fontSize: 15 }}>
                <PlayerList players={euchreRoyalty.players} /> — <strong>{euchreRoyalty.value}</strong> wins across every Euchre variant combined
                {tiedEach(euchreRoyalty.players)}
              </p>
            )}
          </Trophy>

          <Trophy icon="💥" tone="var(--fam-diamond)" title="Flip7 High Score" empty={!flip7HighScore}>
            {flip7HighScore && (
              <>
                <p style={{ fontSize: 15, margin: "0 0 6px" }}>
                  <strong>{flip7HighScore.value}</strong> in a single round
                  {flip7HighScore.entries.length > 1 ? " — tied:" : ""}
                </p>
                {flip7HighScore.entries.map((e) => (
                  <p key={e.player.id} style={{ fontSize: 15, margin: "4px 0" }}>
                    <PlayerLink player={e.player} />
                    {e.completedAt ? ` (${formatLastPlayed(e.completedAt)})` : ""}
                  </p>
                ))}
              </>
            )}
          </Trophy>

          <Trophy icon="🍻" tone="var(--fam-club)" title="Table Regular" empty={!tableRegular}>
            {tableRegular && (
              <p style={{ fontSize: 15 }}>
                <PlayerList players={tableRegular.players} /> — played with <strong>{tableRegular.value}</strong> different people
                {tiedEach(tableRegular.players)}
              </p>
            )}
          </Trophy>

          <Trophy icon="⚔️" tone="var(--fam-deduce)" title="Rivalry" empty={!rivalry}>
            {rivalry &&
              rivalry.pairs.map((r) => (
                <p key={`${r.playerA.id}|${r.playerB.id}`} style={{ fontSize: 15, margin: "4px 0 8px" }}>
                  <PlayerLink player={r.playerA} /> vs <PlayerLink player={r.playerB} /> — <strong>{r.gamesTogether}</strong> games together,{" "}
                  {r.winsA} wins to {r.winsB}
                </p>
              ))}
          </Trophy>

          <Trophy icon="🏆" tone="var(--wood)" title="Biggest Achiever" empty={!biggestAchiever}>
            {biggestAchiever && (
              <p style={{ fontSize: 15 }}>
                <PlayerList players={biggestAchiever.players} /> — <strong>{biggestAchiever.value}</strong> badges unlocked
                {tiedEach(biggestAchiever.players)}
              </p>
            )}
          </Trophy>
        </>
      )}
    </div>
  );
}
