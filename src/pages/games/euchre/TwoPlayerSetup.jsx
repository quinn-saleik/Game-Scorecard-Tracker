import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { subscribeToPlayers } from "../../../data/players";
import { useVisiblePlayers } from "../../../data/favoriteVisibility";
import ScopeToggle from "../../../components/ScopeToggle";
import { useWhoamiId } from "../../../data/whoami";
import { createSession } from "../../../data/gameSessions";
import OngoingGames from "../../../components/OngoingGames";
import PlayerDot from "../../../components/PlayerDot";
import { shortName } from "../../../data/playerNames";
import GameInstructions from "../../../components/GameInstructions";
import PlayHeader from "../../../components/PlayHeader";

export default function TwoPlayerSetup() {
  const [players, setPlayers] = useState([]);
  const [selected, setSelected] = useState([]); // order = who deals first
  const whoamiId = useWhoamiId();
  const [threshold, setThreshold] = useState(50);
  const [starting, setStarting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => subscribeToPlayers((list) => setPlayers(list)), []);

  const active = useVisiblePlayers(players);

  // Default to yourself when starting a new game — still fully
  // adjustable, just saves the common case of re-tapping your own
  // chip every time (see data/whoami.js).
  useEffect(() => {
    if (selected.length === 0 && whoamiId && active.some((p) => p.id === whoamiId)) {
      setSelected([whoamiId]);
    }
  }, [active, whoamiId]);

  function toggle(id) {
    setSelected((s) => {
      if (s.includes(id)) return s.filter((x) => x !== id);
      if (s.length >= 2) return s; // exactly 2 players for this variant
      return [...s, id];
    });
  }

  const seated = selected.map((id) => active.find((p) => p.id === id)).filter(Boolean);

  async function handleStart() {
    if (seated.length !== 2) return;
    setStarting(true);
    try {
      const sessionPlayers = seated.map((p) => ({ id: p.id, name: p.name, color: p.color || null, avatar: p.avatar || null, photo: p.photo || null }));
      const id = await createSession({
        gameType: "euchre-2p",
        gameLabel: "Euchre (2-player)",
        players: sessionPlayers,
        config: { winThreshold: Number(threshold) || 50 },
      });
      navigate(`/euchre/2p/play/${id}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <div>
      <PlayHeader suit="black" icon="🌽" title="Euchre (2-player)" subtitle="Who's playing?" />
      <OngoingGames gameType="euchre-2p" />

      <GameInstructions players="Exactly 2 players">
        <p style={{ margin: "0 0 10px" }}>
          <strong>Objective:</strong> Standard euchre trump-calling and trick-play, head-to-head.
        </p>
        <p style={{ margin: "0 0 10px" }}>
          <strong>How to play:</strong> Deal from a 24-card euchre deck (9 through Ace in each
          suit). Turn up a card to propose trump — each player can order it up (accept it) or
          pass; if both pass, a second round lets either player name a different suit. The jack
          of the trump suit ("right bower") is the top card, and the same-color jack ("left
          bower") is the second-highest trump. Play out the tricks with whichever two-handed
          variant you use at your table (many deal a smaller hand or add a dummy hand).
        </p>
        <p style={{ margin: 0 }}>
          <strong>Scoring:</strong> Every hand splits 12 points between the two of you. Say who
          called trump (ordered it up or named it) — only they're at risk. If they took at least 7
          of the 12 they bank that many points; if they came up short, it's a flat -7 instead.
          Either way, the other player banks whatever's left of the 12 — so if the caller takes 6
          and misses, the caller scores -7 and the other player scores 6; if the caller takes 7,
          it's 7 and 5; if the caller takes 11, it's 11 and 1. First to the target score wins.
        </p>
      </GameInstructions>

      <div className="card-surface">
        <h2>Select 2 players ({seated.length}/2)</h2>
        <ScopeToggle players={players} />
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: -6 }}>
          Tap in order — the first player picked deals first.
        </p>
        {active.length === 0 ? (
          <p className="empty-state">No active players. Add some from the Me tab first.</p>
        ) : (
          <div className="chip-row">
            {active.map((p) => {
              const seatNum = selected.indexOf(p.id);
              return (
                <span
                  key={p.id}
                  className={`player-chip ${seatNum > -1 ? "selected" : ""}`}
                  onClick={() => toggle(p.id)}
                >
                  {seatNum > -1 ? `${seatNum + 1}. ` : ""}
                  <PlayerDot color={p.color} avatar={p.avatar} photo={p.photo} pid={p.id} />
                  {shortName(p)}
                </span>
              );
            })}
          </div>
        )}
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

      <button className="btn primary" disabled={seated.length !== 2 || starting} onClick={handleStart}>
        {starting ? "Starting…" : "Start game"}
      </button>
      {seated.length !== 2 && <p className="empty-state">Pick exactly 2 players to start.</p>}
    </div>
  );
}
