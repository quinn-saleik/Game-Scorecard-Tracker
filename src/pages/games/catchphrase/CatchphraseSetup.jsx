import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { subscribeToPlayers } from "../../../data/players";
import { useVisiblePlayers } from "../../../data/favoriteVisibility";
import ScopeToggle from "../../../components/ScopeToggle";
import { createSession } from "../../../data/gameSessions";
import { shuffleArray } from "../../../data/shuffle";
import OngoingGames from "../../../components/OngoingGames";
import PlayerDot from "../../../components/PlayerDot";
import { shortName } from "../../../data/playerNames";
import GameInstructions from "../../../components/GameInstructions";
import PlayHeader from "../../../components/PlayHeader";

export default function CatchphraseSetup() {
  const [players, setPlayers] = useState([]);
  const [teamA, setTeamA] = useState([]);
  const [teamB, setTeamB] = useState([]);
  const [threshold, setThreshold] = useState(7);
  const [starting, setStarting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => subscribeToPlayers((list) => setPlayers(list)), []);

  const active = useVisiblePlayers(players);

  // Unlike Traditional Euchre, teams don't need to match in size — tap a
  // player to cycle unassigned -> Team 1 -> Team 2 -> unassigned.
  function cycle(id) {
    if (teamA.includes(id)) {
      setTeamA((s) => s.filter((x) => x !== id));
      setTeamB((s) => [...s, id]);
      return;
    }
    if (teamB.includes(id)) {
      setTeamB((s) => s.filter((x) => x !== id));
      return;
    }
    setTeamA((s) => [...s, id]);
  }

  // Shuffles whoever's already assigned into new random teams; if nobody's
  // been tapped yet, shuffles the whole active roster instead so one tap
  // sets up the whole game. Split as evenly as possible either way.
  function shuffleTeams() {
    const assigned = [...teamA, ...teamB];
    const pool = shuffleArray(assigned.length >= 2 ? assigned : active.map((p) => p.id));
    const mid = Math.ceil(pool.length / 2);
    setTeamA(pool.slice(0, mid));
    setTeamB(pool.slice(mid));
  }

  const teamAPlayers = teamA.map((id) => active.find((p) => p.id === id)).filter(Boolean);
  const teamBPlayers = teamB.map((id) => active.find((p) => p.id === id)).filter(Boolean);
  const ready = teamAPlayers.length >= 1 && teamBPlayers.length >= 1;

  async function handleStart() {
    if (!ready) return;
    setStarting(true);
    try {
      const aPlayers = teamAPlayers.map((p) => ({ id: p.id, name: p.name, color: p.color || null, avatar: p.avatar || null, photo: p.photo || null }));
      const bPlayers = teamBPlayers.map((p) => ({ id: p.id, name: p.name, color: p.color || null, avatar: p.avatar || null, photo: p.photo || null }));
      const id = await createSession({
        gameType: "catchphrase",
        gameLabel: "Catchphrase",
        players: [...aPlayers, ...bPlayers],
        config: {
          winThreshold: Number(threshold) || 7,
          teamA: aPlayers.map((p) => p.id),
          teamB: bPlayers.map((p) => p.id),
        },
      });
      navigate(`/catchphrase/play/${id}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <div>
      <PlayHeader suit="red" icon="🎤" title="Catchphrase" subtitle="Teams" />
      <OngoingGames gameType="catchphrase" />

      <GameInstructions players="2+ players (2 teams, any size)">
        <p style={{ margin: "0 0 10px" }}>
          <strong>Objective:</strong> Get your team to guess the word before the buzzer goes
          off.
        </p>
        <p style={{ margin: "0 0 10px" }}>
          <strong>How to play:</strong> Split into two teams and take turns giving clues for the
          word on the card without saying the word itself, a rhyme, or spelling it, while a
          timer or buzzer counts down. Correct guesses pass the card or device to the other
          team's clue-giver. Traditionally, whichever team is holding it when the buzzer sounds
          loses the point to the other team — adapt that however your group plays.
        </p>
        <p style={{ margin: 0 }}>
          <strong>Scoring:</strong> Tap the team that scores the point on the play screen after
          each round. First team to the target score wins.
        </p>
      </GameInstructions>

      <div className="card-surface">
        <div className="btn-row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <h2>Tap players to assign teams</h2>
          <ScopeToggle players={players} />
          <button type="button" className="btn small" onClick={shuffleTeams} disabled={active.length < 2}>
            🎲 Shuffle teams
          </button>
        </div>
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: -6 }}>
          Team sizes don't need to match. Tap a player to cycle Team 1 → Team 2 → unassigned, or let Shuffle split everyone up.
        </p>
        {active.length === 0 ? (
          <p className="empty-state">No active players. Add some from the Me tab first.</p>
        ) : (
          <div className="chip-row">
            {active.map((p) => {
              const onA = teamA.includes(p.id);
              const onB = teamB.includes(p.id);
              return (
                <span
                  key={p.id}
                  className={`player-chip ${onA || onB ? "selected" : ""}`}
                  onClick={() => cycle(p.id)}
                >
                  {onA ? "① " : onB ? "② " : ""}
                  <PlayerDot color={p.color} avatar={p.avatar} photo={p.photo} pid={p.id} />
                  {shortName(p)}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="card-surface">
        <h2>Team 1</h2>
        <p>
          {teamAPlayers.length
            ? teamAPlayers.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && " & "}
                  <PlayerDot color={p.color} avatar={p.avatar} photo={p.photo} pid={p.id} />{shortName(p)}
                </span>
              ))
            : "—"}
        </p>
        <h2>Team 2</h2>
        <p>
          {teamBPlayers.length
            ? teamBPlayers.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && " & "}
                  <PlayerDot color={p.color} avatar={p.avatar} photo={p.photo} pid={p.id} />{shortName(p)}
                </span>
              ))
            : "—"}
        </p>
      </div>

      <div className="card-surface">
        <h2>Winning score</h2>
        <div className="field">
          <label htmlFor="threshold">Points to win</label>
          <input
            id="threshold"
            className="input"
            type="number"
            min="1"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
          />
        </div>
      </div>

      <button className="btn primary" disabled={!ready || starting} onClick={handleStart}>
        {starting ? "Starting…" : "Start game"}
      </button>
      {!ready && <p className="empty-state">Put at least 1 player on each team to start.</p>}
    </div>
  );
}
