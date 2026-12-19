// "Me" replaces the old Players nav tab: your own stats front and center,
// plus the identity bits that used to live on a shared roster page (name,
// color, avatar, photo, and favorite players). A lightweight "manage
// everyone" admin view is still reachable from here for the rare edit of
// someone else — see the link at the bottom.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  addPlayer,
  setPlayerColor,
  setPlayerAvatar,
  setPlayerPhoto,
  updatePlayerName,
  subscribeToPlayers,
  setPlayerFavorites,
} from "../data/players";
import FavoritesPopup from "../components/FavoritesPopup";
import AchievementsGrid from "../components/AchievementsGrid";
import { subscribeToCompletedSessions } from "../data/gameSessions";
import { subscribeToCustomGames } from "../data/customGames";
import { computePlayerDetail, computeAchievements, MIN_GAMES_FOR_RATING } from "../data/stats";
import { useWhoamiId, setWhoamiId } from "../data/whoami";
import { trophiesHelped } from "../data/weeklyChallenge";
import { PLAYER_COLORS } from "../data/playerColors";
import { PLAYER_AVATARS } from "../data/playerAvatars";
import PhotoCropper from "../components/PhotoCropper";
import { fileToPlayerPhoto } from "../data/photo";
import PlayerDot from "../components/PlayerDot";
import WeightedWinBadge from "../components/WeightedWinBadge";
import { formatLastPlayed } from "../data/format";
import { shortName } from "../data/playerNames";
import { wrappedYears } from "../data/wrappedGate";
import { isOwnerPlayer, readOwnerFlag } from "../data/ownerLogic";
import SkeletonPage from "../components/Skeleton";
import { HatIcon } from "../components/ItemArt";
import { dropLive, previewOn, setPreview } from "../data/seasonal";
import { useLook } from "../data/looks";

// The Look tile shows the hat being worn, else a hat outline to invite a first pick.
function LookTileFace({ playerId }) {
  const look = useLook(playerId);
  return <HatIcon id={look?.hat || "crown"} size={34} style={look?.hat ? undefined : { opacity: 0.45 }} />;
}

// One of the three big Identity tiles: tap the circle to set/change it,
// "Remove" appears underneath once it's set. The photo tile is a <label>
// for the hidden file input instead of a button.
function IdTile({ label, active, onClick, htmlFor, onRemove, removeLabel = "Remove", busy, filled, children }) {
  const circleProps = {
    className: `id-circle ${filled ? "filled" : ""} ${active ? "active" : ""}`,
    "aria-label": label === "Favorites" ? "Edit favorites" : `${filled ? "Change" : "Set"} ${label.toLowerCase()}`,
  };
  return (
    <div className="id-tile">
      {htmlFor ? (
        <label htmlFor={htmlFor} {...circleProps} style={{ cursor: busy ? "default" : "pointer" }}>{children}</label>
      ) : (
        <button type="button" onClick={onClick} disabled={busy} {...circleProps}>{children}</button>
      )}
      <span className="id-label">{label}</span>
      {onRemove ? (
        <button type="button" className="id-remove" onClick={onRemove} disabled={busy}>{removeLabel}</button>
      ) : (
        <span className="id-remove placeholder" aria-hidden="true">&nbsp;</span>
      )}
    </div>
  );
}

export default function Me() {
  const navigate = useNavigate();
  const [cropFile, setCropFile] = useState(null);
  const whoamiId = useWhoamiId();
  const [players, setPlayers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [customGames, setCustomGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [nameEditing, setNameEditing] = useState(false);
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [pickerOpen, setPickerOpen] = useState(null); // "color" | "avatar" | null
  const [favOpen, setFavOpen] = useState(false);

  useEffect(() => {
    let playersLoaded = false;
    let sessionsLoaded = false;
    const check = () => { if (playersLoaded && sessionsLoaded) setLoading(false); };
    const unsub1 = subscribeToPlayers((list) => { setPlayers(list); playersLoaded = true; check(); });
    const unsub2 = subscribeToCompletedSessions((list) => { setSessions(list); sessionsLoaded = true; check(); });
    const unsub3 = subscribeToCustomGames(setCustomGames);
    return () => { unsub1(); unsub2(); unsub3(); };
  }, []);

  if (loading) return <SkeletonPage />;

  const active = players.filter((p) => p.active);
  const me = players.find((p) => p.id === whoamiId) || null;

  async function handleCreateMe(e) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    setBusy(true);
    try {
      const id = await addPlayer(firstName, lastName);
      setWhoamiId(id);
      setFirstName("");
      setLastName("");
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveEditName() {
    setBusy(true);
    try {
      await updatePlayerName(me.id, editFirstName, editLastName);
      setNameEditing(false);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function pickColor(hex) {
    setBusy(true);
    try {
      await setPlayerColor(me.id, hex);
    } finally {
      setBusy(false);
      setPickerOpen(null);
    }
  }

  async function pickAvatar(emoji) {
    setBusy(true);
    try {
      await setPlayerAvatar(me.id, emoji);
    } finally {
      setBusy(false);
      setPickerOpen(null);
    }
  }

  // Picking a photo opens the crop pop-up first; saving happens from there.
  function pickPhoto(file) {
    if (dropLive()) setCropFile(file);
    else fileToPlayerPhoto(file).then(savePhoto, (err) => alert(err.message));
  }
  async function savePhoto(dataUrl) {
    setCropFile(null);
    setBusy(true);
    try {
      await setPlayerPhoto(me.id, dataUrl);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  // ---- No one picked yet: choose from the roster, or add yourself ----
  if (!me) {
    return (
      <div>
        <h1 className="page-title">
          <span className="suit black">♠</span> Me
        </h1>
        <div className="card-surface">
          <h2>Who are you?</h2>
          {active.length === 0 ? (
            <p className="empty-state">No players yet — add yourself below.</p>
          ) : (
            <div className="chip-row">
              {active.map((p) => (
                <span key={p.id} className="player-chip" onClick={() => setWhoamiId(p.id)}>
                  <PlayerDot color={p.color} avatar={p.avatar} photo={p.photo} pid={p.id} />
                  {shortName(p)}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="card-surface">
          <h2>Not on the list? Add yourself</h2>
          <form onSubmit={handleCreateMe} className="btn-row">
            <input
              className="input"
              style={{ flex: 1, minWidth: 120 }}
              placeholder="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              disabled={busy}
            />
            <input
              className="input"
              style={{ flex: 1, minWidth: 120 }}
              placeholder="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={busy}
            />
            <button className="btn primary" type="submit" disabled={busy}>
              Add me
            </button>
          </form>
        </div>
      </div>
    );
  }

  const detail = computePlayerDetail(me.id, players, sessions, customGames);
  const badges = computeAchievements(me.id, players, sessions);
  const earnedCount = badges.filter((b) => b.earned).length;
  const activeIds = new Set(players.filter((p) => p.active && p.id !== me.id).map((p) => p.id));
  const favCount = (me.favoriteIds || []).filter((id) => activeIds.has(id)).length;

  return (
    <div className="me-page">
      <h1 className="page-title">
        <PlayerDot color={me.color} avatar={me.avatar} photo={me.photo} pid={me.id} />
        {me.name}
      </h1>

      {cropFile && <PhotoCropper file={cropFile} onDone={savePhoto} onCancel={() => setCropFile(null)} />}
      {favOpen && <FavoritesPopup player={me} players={players} onClose={() => setFavOpen(false)} />}

      {wrappedYears().length > 0 && (
        <div className="card-surface">
          <h2>🎁 Scorecard Wrapped</h2>
          <p className="card-note">Your year of games, in review.</p>
          <div className="btn-row">
            {wrappedYears().map((y) => (
              <Link key={y} className="btn primary" to={`/wrapped/${y}`}>{y} Wrapped →</Link>
            ))}
          </div>
        </div>
      )}

      <div className="card-surface">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <h2 style={{ margin: 0 }}>Identity</h2>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => {
              setNameEditing((v) => !v);
              setEditFirstName(me.firstName || me.name?.split(" ")[0] || "");
              setEditLastName(me.lastName || me.name?.split(" ").slice(1).join(" ") || "");
            }}
          >
            ✎ Name
          </button>
        </div>

        <div className="id-tiles">
          <IdTile
            label="Color"
            active={pickerOpen === "color"}
            onClick={() => setPickerOpen(pickerOpen === "color" ? null : "color")}
            onRemove={me.color ? () => pickColor(null) : null}
            busy={busy}
            filled={!!me.color}
          >
            {me.color ? <span className="id-fill" style={{ background: me.color }} /> : <span className="id-empty">🎨</span>}
          </IdTile>
          <IdTile
            label="Avatar"
            active={pickerOpen === "avatar"}
            onClick={() => setPickerOpen(pickerOpen === "avatar" ? null : "avatar")}
            onRemove={me.avatar ? () => pickAvatar(null) : null}
            busy={busy}
            filled={!!me.avatar}
          >
            {me.avatar ? <span className="id-emoji">{me.avatar}</span> : <span className="id-empty">🙂</span>}
          </IdTile>
          <IdTile
            label="Photo"
            htmlFor="me-photo-input"
            onRemove={me.photo ? () => setPlayerPhoto(me.id, null) : null}
            busy={busy}
            filled={!!me.photo}
          >
            {me.photo ? <img src={me.photo} alt="" className="id-photo" /> : <span className="id-empty">📷</span>}
          </IdTile>
          <IdTile
            label="Favorites"
            active={favOpen}
            onClick={() => setFavOpen(true)}
            onRemove={favCount > 0 ? () => setPlayerFavorites(me.id, []) : null}
            removeLabel="Clear"
            busy={busy}
            filled={favCount > 0}
          >
            <span className="id-emoji">⭐</span>
            {favCount > 0 && <span className="id-count">{favCount}</span>}
          </IdTile>
          {dropLive() && (
            <IdTile label="Look" onClick={() => navigate("/look")} busy={busy} filled>
              <LookTileFace playerId={me.id} />
            </IdTile>
          )}
          <input
            id="me-photo-input"
            type="file"
            accept="image/*"
            disabled={busy}
            style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) pickPhoto(file);
            }}
          />
        </div>

        {pickerOpen === "color" && (
          <div className="chip-row" style={{ padding: "10px 4px" }}>
            {PLAYER_COLORS.map((c) => {
              const takenBy = active.find((other) => other.id !== me.id && other.color === c.hex);
              return (
                <button
                  type="button"
                  key={c.hex}
                  onClick={() => pickColor(c.hex)}
                  disabled={busy}
                  title={takenBy ? `${c.name} — used by ${takenBy.name}` : c.name}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                    background: "none",
                    border: me.color === c.hex ? "2px solid var(--ghost-border)" : "2px solid transparent",
                    borderRadius: 10,
                    padding: 6,
                    cursor: "pointer",
                  }}
                >
                  <span style={{ width: 22, height: 22, borderRadius: "50%", background: c.hex, border: "1px solid rgba(0,0,0,0.15)" }} />
                  <span style={{ fontSize: 13, color: "var(--muted)" }}>{takenBy ? `${c.name} (${shortName(takenBy)})` : c.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {pickerOpen === "avatar" && (
          <div className="chip-row" style={{ padding: "10px 4px" }}>
            {PLAYER_AVATARS.map((emoji) => (
              <button
                type="button"
                key={emoji}
                onClick={() => pickAvatar(emoji)}
                disabled={busy}
                style={{ background: "none", border: me.avatar === emoji ? "2px solid var(--ghost-border)" : "2px solid transparent", borderRadius: 10, padding: 6, fontSize: 20, cursor: "pointer" }}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {nameEditing && (
          <div className="btn-row" style={{ padding: "10px 4px" }}>
            <input className="input" style={{ flex: 1, minWidth: 120 }} placeholder="First name" value={editFirstName} onChange={(e) => setEditFirstName(e.target.value)} disabled={busy} />
            <input className="input" style={{ flex: 1, minWidth: 120 }} placeholder="Last name" value={editLastName} onChange={(e) => setEditLastName(e.target.value)} disabled={busy} />
            <button type="button" className="btn primary small" onClick={saveEditName} disabled={busy}>Save</button>
            <button type="button" className="btn ghost small" onClick={() => setNameEditing(false)} disabled={busy}>Cancel</button>
          </div>
        )}
      </div>

      <div className="card-surface">
        <h2>Overview</h2>
        <table className="score-table">
          <tbody>
            <tr><td>Games played</td><td>{detail.gamesPlayed}</td></tr>
            <tr>
              <td>Win %</td>
              <td>{detail.gamesPlayed ? `${detail.winPct}%` : "—"}</td>
            </tr>
            <tr>
              <td>Weighted % <span style={{ color: "var(--muted)", fontSize: 13 }}>(50% = luck)</span></td>
              <td>{detail.gamesPlayed >= MIN_GAMES_FOR_RATING ? <WeightedWinBadge player={detail} /> : `needs ${MIN_GAMES_FOR_RATING}+ games`}</td>
            </tr>
            <tr>
              <td>Current win streak</td>
              <td>{detail.currentStreak > 0 ? `🔥 ${detail.currentStreak} game${detail.currentStreak > 1 ? "s" : ""}` : "—"}</td>
            </tr>
            <tr>
              <td>Longest win streak</td>
              <td>{detail.longestStreak > 0 ? `${detail.longestStreak} game${detail.longestStreak > 1 ? "s" : ""}` : "—"}</td>
            </tr>
            {trophiesHelped(sessions, me.id) > 0 && <tr><td>Family challenges helped win</td><td>🏆 {trophiesHelped(sessions, me.id)}</td></tr>}
            <tr><td>Most played</td><td>{detail.favoriteGame}</td></tr>
            <tr><td>Last played</td><td>{formatLastPlayed(detail.lastPlayedAt)}</td></tr>
          </tbody>
        </table>
      </div>

      <div className="card-surface">
        <h2>Achievements <span style={{ color: "var(--muted)", fontSize: 14, fontWeight: 600 }}>{earnedCount} of {badges.length}</span></h2>
        <AchievementsGrid badges={badges} />
      </div>

      <div className="card-surface">
        <h2>By game</h2>
        {detail.gamesByType.length === 0 ? (
          <p className="empty-state">No completed games yet.</p>
        ) : (
          <table className="score-table">
            <thead>
              <tr><th>Game</th><th>Played</th><th>Win %</th><th>Avg score</th><th>Best score</th></tr>
            </thead>
            <tbody>
              {detail.gamesByType.map((g) => (
                <tr key={g.label}>
                  <td style={{ fontWeight: 600 }}>{g.label}</td>
                  <td>{g.gamesPlayed}</td>
                  <td>{g.winPct}%</td>
                  <td>{g.avgScore ?? "—"}</td>
                  <td title={g.bestScoreLabel}>{g.bestScore ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isOwnerPlayer(me, readOwnerFlag()) && (
        <div className="card-surface">
          <h2>Owner tools</h2>
          <div className="btn-row">
            <Link className="btn ghost" to="/usage">📈 Usage</Link>
            <Link className="btn ghost" to="/feedback">💬 Feedback</Link>
            <Link className="btn ghost" to="/errors">🛠️ Errors</Link>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                const on = !previewOn();
                setPreview(on);
                if (on) {
                  // Let the greeting and the "new" pop-up show again for this preview.
                  try {
                    localStorage.removeItem("scorecard:holiday-greeting");
                    localStorage.removeItem("scorecard:look-intro");
                  } catch {
                    /* no storage */
                  }
                }
                window.location.hash = "#/";
                window.location.reload();
              }}
            >
              {previewOn() ? "🎁 End preview" : "🎁 Preview drop"}
            </button>
          </div>
        </div>
      )}

      <div className="btn-row" style={{ marginTop: 4 }}>
        <button
          type="button"
          className="btn ghost"
          onClick={() => setWhoamiId(null)}
        >
          Not {shortName(me)}? Switch
        </button>
        <Link className="btn ghost" to="/players">
          Manage all players →
        </Link>
      </div>
    </div>
  );
}
