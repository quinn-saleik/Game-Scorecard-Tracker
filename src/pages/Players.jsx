import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  addPlayer,
  deletePlayer,
  deleteDefaultPlayers,
  setPlayerActive,
  setPlayerColor,
  setPlayerAvatar,
  setPlayerPhoto,
  updatePlayerName,
  subscribeToPlayers,
} from "../data/players";
import FavoritesPicker from "../components/FavoritesPicker";
import { PLAYER_COLORS } from "../data/playerColors";
import { PLAYER_AVATARS } from "../data/playerAvatars";
import PhotoCropper from "../components/PhotoCropper";
import { fileToPlayerPhoto } from "../data/photo";
import { dropLive } from "../data/seasonal";
import PlayerDot from "../components/PlayerDot";
import { formatLastPlayed } from "../data/format";
import { shortName } from "../data/playerNames";
import SkeletonPage from "../components/Skeleton";

export default function Players() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [crop, setCrop] = useState(null); // { playerId, file } while the crop pop-up is open
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");
  const [busy, setBusy] = useState(false);
  const [colorPickerFor, setColorPickerFor] = useState(null);
  const [avatarPickerFor, setAvatarPickerFor] = useState(null);
  const [favPickerFor, setFavPickerFor] = useState(null);
  const [nameEditFor, setNameEditFor] = useState(null);
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [clearingDefaults, setClearingDefaults] = useState(false);

  useEffect(() => {
    const unsubPlayers = subscribeToPlayers((list) => {
      setPlayers(list);
      setLoading(false);
    });
    return () => {
      unsubPlayers();
    };
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!newFirstName.trim() || !newLastName.trim()) return;
    setBusy(true);
    try {
      await addPlayer(newFirstName, newLastName);
      setNewFirstName("");
      setNewLastName("");
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(player) {
    if (!window.confirm(`Delete ${player.name} entirely? This can't be undone — past games they played in keep their name, but they'll no longer have a roster entry or stats page.`)) return;
    setBusy(true);
    try {
      await deletePlayer(player.id);
    } finally {
      setBusy(false);
    }
  }

  async function handleClearDefaults() {
    if (!window.confirm("Remove all of the sample default players?")) return;
    setClearingDefaults(true);
    try {
      await deleteDefaultPlayers();
    } finally {
      setClearingDefaults(false);
    }
  }

  function startEditName(player) {
    setNameEditFor(player.id);
    setEditFirstName(player.firstName || player.name?.split(" ")[0] || "");
    setEditLastName(player.lastName || player.name?.split(" ").slice(1).join(" ") || "");
  }

  async function saveEditName(playerId) {
    setBusy(true);
    try {
      await updatePlayerName(playerId, editFirstName, editLastName);
      setNameEditFor(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(player) {
    setBusy(true);
    try {
      await setPlayerActive(player.id, !player.active);
    } finally {
      setBusy(false);
    }
  }

  async function pickColor(playerId, hex) {
    setBusy(true);
    try {
      await setPlayerColor(playerId, hex);
    } finally {
      setBusy(false);
      setColorPickerFor(null);
    }
  }

  async function pickAvatar(playerId, emoji) {
    setBusy(true);
    try {
      await setPlayerAvatar(playerId, emoji);
    } finally {
      setBusy(false);
      setAvatarPickerFor(null);
    }
  }

  // Picking a photo opens the crop pop-up first; saving happens from there.
  function pickPhoto(playerId, file) {
    if (dropLive()) setCrop({ playerId, file });
    else fileToPlayerPhoto(file).then((url) => savePhoto(playerId, url), (err) => alert(err.message));
  }
  async function savePhoto(playerId, dataUrl) {
    setCrop(null);
    setBusy(true);
    try {
      await setPlayerPhoto(playerId, dataUrl);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function clearPhoto(playerId) {
    setBusy(true);
    try {
      await setPlayerPhoto(playerId, null);
    } finally {
      setBusy(false);
    }
  }

  const activeIdSet = new Set(players.filter((q) => q.active).map((q) => q.id));
  const favCount = (p) => (p.favoriteIds || []).filter((id) => id !== p.id && activeIdSet.has(id)).length;

  const active = players.filter((p) => p.active);
  const inactive = players.filter((p) => !p.active);
  const hasDefaults = players.some((p) => p.isDefault);

  return (
    <div>
      {crop && <PhotoCropper file={crop.file} onDone={(url) => savePhoto(crop.playerId, url)} onCancel={() => setCrop(null)} />}
      <h1 className="page-title">
        <span className="suit black">♣</span> Manage players
      </h1>
      <p style={{ color: "var(--muted)", fontSize: 13, marginTop: -10 }}>
        The admin view — most editing (your own name, color, avatar, photo, and favorites) now
        lives on your <Link to="/me">Me</Link> page. Use this one for everyone else — including presetting their ⭐ favorites.
      </p>

      {hasDefaults && (
        <div className="card-surface">
          <p style={{ margin: 0 }}>Sample default players are still on the roster.</p>
          <button
            className="btn ghost small"
            style={{ marginTop: 8 }}
            onClick={handleClearDefaults}
            disabled={clearingDefaults}
          >
            {clearingDefaults ? "Removing…" : "Remove all default players"}
          </button>
        </div>
      )}

      <div className="card-surface">
        <h2>Add a player</h2>
        <form onSubmit={handleAdd} className="btn-row">
          <input
            className="input"
            style={{ flex: 1, minWidth: 120 }}
            placeholder="First name"
            value={newFirstName}
            onChange={(e) => setNewFirstName(e.target.value)}
            disabled={busy}
          />
          <input
            className="input"
            style={{ flex: 1, minWidth: 120 }}
            placeholder="Last name"
            value={newLastName}
            onChange={(e) => setNewLastName(e.target.value)}
            disabled={busy}
          />
          <button className="btn primary" type="submit" disabled={busy}>
            Add
          </button>
        </form>
      </div>

      <div className="card-surface">
        <h2>Roster ({active.length})</h2>
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: -6 }}>
          Tap a player's dot to set their color, their avatar to pick an emoji, or the camera to
          add a photo — a photo takes over from the emoji wherever they show up in the app.
        </p>
        {loading ? (
          <SkeletonPage />
        ) : active.length === 0 ? (
          <p className="empty-state">No active players yet.</p>
        ) : (
          <table className="score-table">
            <thead>
              <tr>
                <th></th>
                <th></th>
                <th></th>
                <th>Player</th>
                <th></th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {active.map((p) => {
                const pickerOpen = colorPickerFor === p.id;
                const avatarOpen = avatarPickerFor === p.id;
                const favsOpen = favPickerFor === p.id;
                const nameEditOpen = nameEditFor === p.id;
                return (
                  <Fragment key={p.id}>
                    <tr>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            setColorPickerFor(pickerOpen ? null : p.id);
                            setAvatarPickerFor(null);
                            setNameEditFor(null);
                          }}
                          title="Set color"
                          style={{
                            background: "none",
                            border: "none",
                            padding: 4,
                            cursor: "pointer",
                          }}
                        >
                          <PlayerDot color={p.color} />
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarPickerFor(avatarOpen ? null : p.id);
                            setColorPickerFor(null);
                            setNameEditFor(null);
                          }}
                          title="Set avatar"
                          style={{
                            background: "none",
                            border: "none",
                            padding: 4,
                            cursor: "pointer",
                            fontSize: 16,
                          }}
                        >
                          {p.avatar || "＋"}
                        </button>
                      </td>
                      <td>
                        <label
                          htmlFor={`photo-input-${p.id}`}
                          title={p.photo ? "Change photo" : "Add a photo"}
                          style={{ display: "inline-flex", cursor: busy ? "default" : "pointer" }}
                        >
                          {p.photo ? (
                            <img
                              src={p.photo}
                              alt=""
                              style={{ width: 22, height: 22, borderRadius: "50%", objectFit: "cover" }}
                            />
                          ) : (
                            <span style={{ fontSize: 16 }}>📷</span>
                          )}
                        </label>
                        <input
                          id={`photo-input-${p.id}`}
                          type="file"
                          accept="image/*"
                          disabled={busy}
                          style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) pickPhoto(p.id, file);
                          }}
                        />
                        {p.photo && (
                          <button
                            type="button"
                            onClick={() => clearPhoto(p.id)}
                            disabled={busy}
                            title="Remove photo"
                            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--muted)", display: "block", padding: 0 }}
                          >
                            ✕
                          </button>
                        )}
                      </td>
                      <td>
                        <Link to={`/players/${p.id}`} style={{ color: "var(--text-on-surface)", fontWeight: 600 }}>
                          {p.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            if (nameEditFor === p.id) setNameEditFor(null);
                            else startEditName(p);
                            setColorPickerFor(null);
                            setAvatarPickerFor(null);
                          }}
                          title="Fix spelling / rename"
                          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--muted)", marginLeft: 6 }}
                        >
                          ✎
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            setFavPickerFor(favsOpen ? null : p.id);
                            setColorPickerFor(null);
                            setAvatarPickerFor(null);
                            setNameEditFor(null);
                          }}
                          title="Set favorites"
                          style={{ background: "none", border: "none", padding: 4, cursor: "pointer", fontSize: 13, color: "var(--muted)" }}
                        >
                          ⭐{favCount(p) > 0 ? ` ${favCount(p)}` : ""}
                        </button>
                      </td>
                      <td>
                        <span
                          className="player-chip"
                          style={{ padding: "4px 10px", fontSize: 13 }}
                          onClick={() => toggleActive(p)}
                          title="Remove from active roster"
                        >
                          ✕
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          disabled={busy}
                          title="Delete permanently"
                          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "var(--muted)" }}
                        >
                          🗑
                        </button>
                      </td>
                    </tr>
                    {favsOpen && (
                      <tr>
                        <td colSpan={7} style={{ background: "var(--card-white)" }}>
                          <div style={{ padding: "10px 4px" }}>
                            <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 8px" }}>
                              Who {shortName(p)} usually plays with. Their pickers and stats show just these people.
                            </p>
                            <FavoritesPicker player={p} players={players} />
                          </div>
                        </td>
                      </tr>
                    )}
                    {pickerOpen && (
                      <tr>
                        <td colSpan={7} style={{ background: "var(--card-white)" }}>
                          <div className="chip-row" style={{ padding: "10px 4px" }}>
                            {PLAYER_COLORS.map((c) => {
                              const takenBy = active.find(
                                (other) => other.id !== p.id && other.color === c.hex
                              );
                              return (
                                <button
                                  type="button"
                                  key={c.hex}
                                  onClick={() => pickColor(p.id, c.hex)}
                                  disabled={busy}
                                  title={takenBy ? `${c.name} — used by ${takenBy.name}` : c.name}
                                  style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    gap: 4,
                                    background: "none",
                                    border: p.color === c.hex ? "2px solid var(--ghost-border)" : "2px solid transparent",
                                    borderRadius: 10,
                                    padding: 6,
                                    cursor: "pointer",
                                  }}
                                >
                                  <span
                                    style={{
                                      width: 22,
                                      height: 22,
                                      borderRadius: "50%",
                                      background: c.hex,
                                      border: "1px solid rgba(0,0,0,0.15)",
                                    }}
                                  />
                                  <span style={{ fontSize: 13, color: "var(--muted)" }}>
                                    {takenBy ? `${c.name} (${shortName(takenBy)})` : c.name}
                                  </span>
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              className="btn ghost small"
                              style={{ alignSelf: "center" }}
                              onClick={() => pickColor(p.id, null)}
                              disabled={busy}
                            >
                              No color
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                    {avatarOpen && (
                      <tr>
                        <td colSpan={7} style={{ background: "var(--card-white)" }}>
                          <div className="chip-row" style={{ padding: "10px 4px" }}>
                            {PLAYER_AVATARS.map((emoji) => (
                              <button
                                type="button"
                                key={emoji}
                                onClick={() => pickAvatar(p.id, emoji)}
                                disabled={busy}
                                style={{
                                  background: "none",
                                  border: p.avatar === emoji ? "2px solid var(--ghost-border)" : "2px solid transparent",
                                  borderRadius: 10,
                                  padding: 6,
                                  fontSize: 20,
                                  cursor: "pointer",
                                }}
                              >
                                {emoji}
                              </button>
                            ))}
                            <button
                              type="button"
                              className="btn ghost small"
                              style={{ alignSelf: "center" }}
                              onClick={() => pickAvatar(p.id, null)}
                              disabled={busy}
                            >
                              No avatar
                            </button>
                          </div>
                          <div style={{ padding: "0 4px 10px", display: "flex", alignItems: "center", gap: 8 }}>
                            <input
                              type="text"
                              className="input"
                              style={{ maxWidth: 90 }}
                              placeholder="Any emoji…"
                              maxLength={8}
                              disabled={busy}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && e.currentTarget.value.trim()) {
                                  pickAvatar(p.id, e.currentTarget.value.trim());
                                  e.currentTarget.value = "";
                                }
                              }}
                              onBlur={(e) => {
                                if (e.currentTarget.value.trim()) {
                                  pickAvatar(p.id, e.currentTarget.value.trim());
                                  e.currentTarget.value = "";
                                }
                              }}
                            />
                            <span style={{ fontSize: 13, color: "var(--muted)" }}>
                              Tap in, then use your keyboard's emoji button (🌐 / 😀) for any emoji — not just the picks above.
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                    {nameEditOpen && (
                      <tr>
                        <td colSpan={7} style={{ background: "var(--card-white)" }}>
                          <div className="btn-row" style={{ padding: "10px 4px" }}>
                            <input
                              className="input"
                              style={{ flex: 1, minWidth: 120 }}
                              placeholder="First name"
                              value={editFirstName}
                              onChange={(e) => setEditFirstName(e.target.value)}
                              disabled={busy}
                            />
                            <input
                              className="input"
                              style={{ flex: 1, minWidth: 120 }}
                              placeholder="Last name"
                              value={editLastName}
                              onChange={(e) => setEditLastName(e.target.value)}
                              disabled={busy}
                            />
                            <button
                              type="button"
                              className="btn primary small"
                              onClick={() => saveEditName(p.id)}
                              disabled={busy}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn ghost small"
                              onClick={() => setNameEditFor(null)}
                              disabled={busy}
                            >
                              Cancel
                            </button>
                          </div>
                          <p style={{ color: "var(--muted)", fontSize: 13, margin: "0 4px 6px" }}>
                            Past games keep the name they were played under — this only changes
                            how {p.name} shows up going forward.
                          </p>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {inactive.length > 0 && (
        <div className="card-surface">
          <h2>Removed players ({inactive.length})</h2>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: -6 }}>
            They stick around here until you clean them up — tap ↺ to restore, or 🗑 to delete
            for good.
          </p>
          <div className="chip-row">
            {inactive.map((p) => {
              const removedAt = p.deactivatedAt?.toDate?.() || null;
              return (
                <span key={p.id} className="player-chip inactive" style={{ opacity: 1, display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span onClick={() => toggleActive(p)} title={`Tap to restore ${p.name}`} style={{ cursor: "pointer" }}>
                    {shortName(p)} ↺
                    {removedAt && (
                      <span style={{ fontSize: 13, color: "var(--muted)" }}> ({formatLastPlayed(removedAt)})</span>
                    )}
                  </span>
                  <span onClick={() => handleDelete(p)} title="Delete permanently" style={{ cursor: "pointer" }}>
                    🗑
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
