import { useEffect, useMemo, useState } from "react";
import { subscribeToInProgressSessions } from "../data/gameSessions";
import { subscribeToPlayers } from "../data/players";
import { GAME_LABELS } from "../data/stats";
import { activeSessions, namesLine, peopleCount } from "../data/playingNow";
import { REACTIONS, sendReaction } from "../data/reactions";
import { shortName } from "../data/playerNames";
import { useWhoamiId } from "../data/whoami";
import PlayerDot from "./PlayerDot";
import { useBannerSlot, BANNER_PRIORITY } from "../data/bannerSlot";

const MAX_ROWS = 2;

function gameName(session) {
  if (session.gameType === "other") return session.config?.customName || "a game";
  return GAME_LABELS[session.gameType] || session.gameLabel || session.gameType;
}

// "Amy & Brad are playing Oh Heck · 🎉" — shown to signed-in players for any
// game with action in the last 5 minutes that they're not in. One tap cheers
// them on; "⋯" opens the other reactions. See data/playingNow.js.
function PlayingNow({ variant }) {
  const whoamiId = useWhoamiId();
  // On a game screen it shrinks to a small chip so scoring keeps the room.
  const onPlayScreen = variant === "chip";
  const [sessions, setSessions] = useState([]);
  const [players, setPlayers] = useState([]);
  const [tick, setTick] = useState(0);
  const [openId, setOpenId] = useState(null);
  const [sent, setSent] = useState({}); // sessionId -> emoji just sent
  const [dismissed, setDismissed] = useState(() => new Set());

  useEffect(() => subscribeToInProgressSessions(setSessions), []);
  useEffect(() => subscribeToPlayers(setPlayers), []);
  // Games go quiet after 5 minutes, so re-check on a timer.
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const me = players.find((p) => p.id === whoamiId) || null;
  const allRows = useMemo(
    () => (whoamiId ? activeSessions(sessions, whoamiId) : []),
    [sessions, whoamiId, tick] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const rows = useMemo(() => allRows.filter((s) => !dismissed.has(s.id)), [allRows, dismissed]);
  const [chipOpen, setChipOpen] = useState(false);
  const wanted = !!whoamiId && (onPlayScreen ? allRows.length > 0 : rows.length > 0);
  const mayShow = useBannerSlot("playing", BANNER_PRIORITY.playing, wanted);
  if (!wanted || !mayShow) return null;

  // On a game screen this is just a small "2 playing" chip; tapping it opens a
  // popup with every reaction. It never takes over the scoreboard.
  if (onPlayScreen) {
    const shown = allRows.slice(0, 3);
    const people = peopleCount(allRows);
    return (
      <div className="pn-chip-row">
        <button
          type="button"
          className="pn-icon"
          aria-expanded={chipOpen}
          aria-label={`${people} ${people === 1 ? "person" : "people"} playing. Cheer them on`}
          onClick={() => setChipOpen((o) => !o)}
        >
          <span aria-hidden="true">👥</span>
          <span className="pn-badge" aria-hidden="true">{people}</span>
        </button>
        {chipOpen && (
          <>
            <div className="pn-catcher" onClick={() => setChipOpen(false)} />
            <div className="card-surface pn-pop" role="dialog" aria-label="Playing now">
              <strong className="pn-pop-title">Playing now</strong>
              {shown.map((s) => (
                <div key={s.id} className="pn-pop-game">
                  <div className="pn-pop-who">
                    <span className="pn-faces" aria-hidden="true">
                      {(s.players || []).slice(0, 3).map((p) => (
                        <PlayerDot key={p.id} color={p.color} avatar={p.avatar} photo={p.photo} size={26} />
                      ))}
                    </span>
                    <span>
                      <strong>{namesLine((s.players || []).map((p) => shortName(p)))}</strong> · {gameName(s)}
                    </span>
                  </div>
                  {sent[s.id] ? (
                    <p className="pn-sent pn-pop-sent">{sent[s.id]} Sent!</p>
                  ) : (
                    <div className="pn-pop-tray">
                      {REACTIONS.map((r) => (
                        <button key={r.type} type="button" onClick={() => { react(s, r); setTimeout(() => setChipOpen(false), 1200); }}>
                          <span aria-hidden="true">{r.emoji}</span>
                          {r.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {allRows.length > shown.length && <p className="pn-more-games">+{allRows.length - shown.length} more games going</p>}
            </div>
          </>
        )}
      </div>
    );
  }

  async function react(session, reaction) {
    setOpenId(null);
    setSent((s) => ({ ...s, [session.id]: reaction.emoji }));
    setTimeout(() => setSent((s) => ({ ...s, [session.id]: null })), 2500);
    try {
      await sendReaction(session, reaction.type, whoamiId, me ? shortName(me) : "Someone");
    } catch (e) {
      console.error("sending reaction failed:", e);
    }
  }

  return (
    <div className="playing-now" role="status">
      {rows.slice(0, MAX_ROWS).map((s) => {
        const names = namesLine((s.players || []).map((p) => shortName(p)));
        const open = openId === s.id;
        return (
          <div key={s.id} className="card-surface pn-row">
            <span className="pn-faces" aria-hidden="true">
              {(s.players || []).slice(0, 3).map((p) => (
                <PlayerDot key={p.id} color={p.color} avatar={p.avatar} photo={p.photo} size={26} />
              ))}
            </span>
            <span className="pn-text">
              <strong>{names}</strong> {(s.players || []).length > 1 ? "are" : "is"} playing {gameName(s)}
            </span>
            {sent[s.id] ? (
              <span className="pn-sent">{sent[s.id]} Sent!</span>
            ) : (
              <>
                <button type="button" className="pn-cheer" onClick={() => react(s, REACTIONS[0])} aria-label="Celebrate them">
                  🎉 Cheer
                </button>
                <button
                  type="button"
                  className="pn-more"
                  onClick={() => setOpenId(open ? null : s.id)}
                  aria-label="More reactions"
                  aria-expanded={open}
                >
                  More
                </button>
              </>
            )}
            <button
              type="button"
              className="pn-x"
              onClick={() => setDismissed((d) => new Set(d).add(s.id))}
              aria-label="Hide this banner"
            >
              Hide
            </button>
            {open && (
              <div className="pn-tray">
                {REACTIONS.map((r) => (
                  <button key={r.type} type="button" onClick={() => react(s, r)} aria-label={r.label} title={r.label}>
                    {r.emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {rows.length > MAX_ROWS && <p className="pn-more-games">+{rows.length - MAX_ROWS} more games going</p>}
    </div>
  );
}

// The full-width banner for every screen except a game screen.
export default function PlayingNowBanner() {
  return <PlayingNow variant="banner" />;
}

// The round "people playing" icon in the top bar, shown on game screens only.
export function PlayingNowChip() {
  return <PlayingNow variant="chip" />;
}
