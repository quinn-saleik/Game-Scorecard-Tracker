import { useEffect, useMemo, useState } from "react";
import { subscribeToInProgressSessions } from "../data/gameSessions";
import { subscribeToPlayers } from "../data/players";
import { subscribeToPresence } from "../data/presence";
import { whoIsOn, areaText } from "../data/presenceLogic";
import { namesLine } from "../data/playingNow";
import { GAME_LABELS } from "../data/stats";
import { REACTIONS, sendReaction, sendReactionToPlayer } from "../data/reactions";
import { shortName } from "../data/playerNames";
import { useWhoamiId } from "../data/whoami";
import PlayerDot from "./PlayerDot";

const MAX_GAMES = 3;
const MAX_ALSO = 6;

function gameName(session) {
  if (session.gameType === "other") return session.config?.customName || "a game";
  return GAME_LABELS[session.gameType] || session.gameLabel || session.gameType;
}

// The round "who's on" icon in the top bar (every screen, signed-in devices
// only, and only while someone else is around). The badge counts people: those
// in a game that has seen scoring in the last 5 minutes plus anyone who has had
// the app open in the last couple of minutes (data/presenceLogic.js).
// Tapping it lists them: games first (labelled reactions to everyone in the
// game), then people who are just on the app (a screen description and
// one-tap reactions).
export default function WhosOnIcon() {
  const whoamiId = useWhoamiId();
  const [sessions, setSessions] = useState([]);
  const [players, setPlayers] = useState([]);
  const [presence, setPresence] = useState([]);
  const [tick, setTick] = useState(0);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState({}); // row key -> emoji just sent

  useEffect(() => subscribeToInProgressSessions(setSessions), []);
  useEffect(() => subscribeToPlayers(setPlayers), []);
  useEffect(() => subscribeToPresence(setPresence), []);
  // People drift off after a couple of minutes, so re-check on a timer.
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const me = players.find((p) => p.id === whoamiId) || null;
  const { games, also, people } = useMemo(
    () => (whoamiId ? whoIsOn({ sessions, presence, meId: whoamiId }) : { games: [], also: [], people: 0 }),
    [sessions, presence, whoamiId, tick] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const alsoPeople = also
    .map((a) => ({ ...a, player: players.find((p) => p.id === a.id) }))
    .filter((a) => a.player)
    .sort((a, b) => shortName(a.player).localeCompare(shortName(b.player)));

  if (!whoamiId || people === 0) return null;

  async function react(key, reaction, send) {
    setSent((s) => ({ ...s, [key]: reaction.emoji }));
    setTimeout(() => setSent((s) => ({ ...s, [key]: null })), 2500);
    try {
      await send(reaction.type, whoamiId, me ? shortName(me) : "Someone");
    } catch (e) {
      console.error("sending reaction failed:", e);
    }
  }

  const shownGames = games.slice(0, MAX_GAMES);
  const shownAlso = alsoPeople.slice(0, MAX_ALSO);

  return (
    <div className="pn-chip-row">
      <button
        type="button"
        className="pn-icon"
        aria-expanded={open}
        aria-label={`${people} ${people === 1 ? "person is" : "people are"} on the app. See who`}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">👥</span>
        <span className="pn-badge" aria-hidden="true">{people}</span>
      </button>
      {open && (
        <>
          <div className="pn-catcher" onClick={() => setOpen(false)} />
          <div className="card-surface pn-pop" role="dialog" aria-label="Who's on the app">
            {shownGames.length > 0 && <strong className="pn-pop-title">Playing now</strong>}
            {shownGames.map((s) => (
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
                      <button
                        key={r.type}
                        type="button"
                        onClick={() => {
                          react(s.id, r, (type, fromId, fromName) => sendReaction(s, type, fromId, fromName));
                          setTimeout(() => setOpen(false), 1200);
                        }}
                      >
                        <span aria-hidden="true">{r.emoji}</span>
                        {r.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {games.length > shownGames.length && <p className="pn-more-games">+{games.length - shownGames.length} more games going</p>}

            {shownAlso.length > 0 && <strong className="pn-pop-title">Also on the app</strong>}
            {shownAlso.map((a) => (
              <div key={a.id} className="pn-pop-game">
                <div className="pn-pop-who">
                  <PlayerDot color={a.player.color} avatar={a.player.avatar} photo={a.player.photo} size={26} />
                  <span>
                    <strong>{shortName(a.player)}</strong> · {areaText(a.area)}
                  </span>
                </div>
                {sent[a.id] ? (
                  <p className="pn-sent pn-pop-sent">{sent[a.id]} Sent!</p>
                ) : (
                  <div className="pn-pop-tray pn-pop-mini">
                    {REACTIONS.map((r) => (
                      <button
                        key={r.type}
                        type="button"
                        aria-label={`${r.label} to ${shortName(a.player)}`}
                        title={r.label}
                        onClick={() => {
                          react(a.id, r, (type, fromId, fromName) => sendReactionToPlayer(a.id, type, fromId, fromName));
                          setTimeout(() => setOpen(false), 1200);
                        }}
                      >
                        <span aria-hidden="true">{r.emoji}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {alsoPeople.length > shownAlso.length && <p className="pn-more-games">+{alsoPeople.length - shownAlso.length} more on the app</p>}
          </div>
        </>
      )}
    </div>
  );
}
