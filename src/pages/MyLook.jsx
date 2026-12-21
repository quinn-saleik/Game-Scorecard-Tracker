import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { subscribeToPlayers, setPlayerLook, setPlayerColor } from "../data/players";
import { PLAYER_COLORS } from "../data/playerColors";
import { subscribeToCompletedSessions } from "../data/gameSessions";
import { useWhoamiId } from "../data/whoami";
import { shortName } from "../data/playerNames";
import { dropLive, previewOn } from "../data/seasonal";
import { liveItems, earnedItemIds, wearable } from "../data/unlockables";
import { readPreviewLook, setPreviewLook } from "../data/looks";
import Avatar from "../components/Avatar";
import { HatIcon, FrameIcon } from "../components/ItemArt";
import SkeletonPage from "../components/Skeleton";

// "My look": your color, plus one hat and one frame from what you've earned.
// Locked ones show how to earn them. Saving is instant (tap a tile).
export default function MyLook() {
  const whoamiId = useWhoamiId();
  const [players, setPlayers] = useState(null);
  const [sessions, setSessions] = useState(null);
  const [tab, setTab] = useState("hat");
  const [colorDraft, setColorDraft] = useState(undefined); // shows a color pick right away
  const [draft, setDraft] = useState(null); // shows a pick right away, before the save comes back
  const preview = previewOn();

  useEffect(() => subscribeToPlayers(setPlayers), []);
  useEffect(() => subscribeToCompletedSessions(setSessions), []);

  const me = (players || []).find((p) => p.id === whoamiId) || null;
  const earned = useMemo(() => {
    if (!me || !sessions) return new Set();
    // The preview unlocks everything so every item can be tried on.
    return new Set(preview ? liveItems().map((i) => i.id) : earnedItemIds(me.id, sessions));
  }, [me, sessions, preview]);

  if (!dropLive()) return <Navigate to="/me" replace />;
  if (players === null || sessions === null) return <SkeletonPage />;
  if (!me) {
    return (
      <div>
        <h1 className="page-title">My look</h1>
        <div className="card-surface">
          <p>Pick who you are on the Me tab first.</p>
          <Link className="btn primary" to="/me">Go to Me</Link>
        </div>
      </div>
    );
  }

  const saved = preview ? readPreviewLook() : me;
  const current = draft || { hat: wearable(saved.hat, "hat"), frame: wearable(saved.frame, "frame") };
  const items = liveItems();
  const shown = items.filter((i) => i.kind === tab);
  const total = items.length;
  const have = items.filter((i) => earned.has(i.id)).length;

  function wear(kind, id) {
    const next = { ...current, [kind]: current[kind] === id ? null : id };
    setDraft(next);
    if (preview) setPreviewLook(next);
    else setPlayerLook(me.id, next).catch((e) => console.error("setPlayerLook failed:", e));
  }

  const color = colorDraft === undefined ? me.color || null : colorDraft;
  const shownPlayer = { ...me, color };
  function pickColor(hex) {
    const next = color === hex ? null : hex;
    setColorDraft(next);
    setPlayerColor(me.id, next).catch((e) => console.error("setPlayerColor failed:", e));
  }
  const active = players.filter((p) => p.active && p.id !== me.id);

  return (
    <div className="look-page">
      <h1 className="page-title">My look</h1>

      <div className="card-surface look-hero" style={{ paddingTop: 80 }}>
        <Avatar player={shownPlayer} size={112} look={current} />
        <p className="look-name">{shortName(me)}</p>
        <p className="look-count">
          {have} of {total} unlocked
        </p>
        <div className="look-meter" aria-hidden="true">
          <div style={{ width: `${Math.round((have / total) * 100)}%` }} />
        </div>
      </div>

      <div className="scope-toggle look-tabs" role="tablist" aria-label="Hats, frames or color">
        {[
          ["hat", "Hats"],
          ["frame", "Frames"],
          ["color", "Color"],
        ].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "color" ? (
        <div className="look-grid look-colors">
          {PLAYER_COLORS.map((c) => {
            const takenBy = active.find((o) => o.color === c.hex);
            const on = color === c.hex;
            return (
              <button
                key={c.hex}
                type="button"
                className={`look-tile ${on ? "on" : ""}`}
                aria-label={`${c.name}${on ? ", wearing" : ""}${takenBy ? `, also ${shortName(takenBy)}'s` : ""}`}
                onClick={() => pickColor(c.hex)}
              >
                <span className="look-art" aria-hidden="true">
                  <span className="look-swatch" style={{ background: c.hex }} />
                </span>
                <span className="look-label">{c.name}</span>
                {takenBy && <span className="look-state">{shortName(takenBy)}</span>}
                {on && <span className="look-wearing">Wearing</span>}
              </button>
            );
          })}
        </div>
      ) : (
      <div className="look-grid">
        <button type="button" className={`look-tile ${!current[tab] ? "on" : ""}`} onClick={() => current[tab] && wear(tab, current[tab])}>
          <span className="look-art look-none" aria-hidden="true">∅</span>
          <span className="look-label">None</span>
          {!current[tab] && <span className="look-wearing">Wearing</span>}
        </button>
        {shown.map((item) => {
          const open = earned.has(item.id);
          const on = current[tab] === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`look-tile ${on ? "on" : ""} ${open ? "" : "locked"}`}
              disabled={!open}
              aria-label={open ? `${item.label}${on ? ", wearing" : ""}: ${item.how}` : `${item.label}, locked: ${item.how}`}
              onClick={() => wear(tab, item.id)}
            >
              <span className="look-art" aria-hidden="true">
                {item.kind === "hat" ? <HatIcon id={item.id} size={48} /> : <FrameIcon id={item.id} size={48} />}
              </span>
              <span className="look-label">
                {!open && "🔒 "}
                {item.label}
              </span>
              {/* How it was earned stays visible after unlocking. */}
              <span className="look-state">{item.how}</span>
              {on && <span className="look-wearing">Wearing</span>}
            </button>
          );
        })}
      </div>
      )}
      <p className="card-note" style={{ textAlign: "center" }}>
        {tab === "color" ? "Your color rings your photo or fills behind your emoji. Tap again to clear it." : "Tap to wear it. It shows wherever your avatar does."}
      </p>
    </div>
  );
}
