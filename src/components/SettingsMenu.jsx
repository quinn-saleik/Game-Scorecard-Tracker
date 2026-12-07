import { useState } from "react";
import { getPreferences, savePreferences, applyPreferences } from "../data/preferences";
import { isWinterSeason } from "../data/seasonal";

const TEXT_SIZE_LABELS = { normal: "Normal", large: "Large", xlarge: "Extra large" };

export default function SettingsMenu({ onShowTour }) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(getPreferences);

  function update(partial) {
    const next = { ...prefs, ...partial };
    setPrefs(next);
    savePreferences(next);
    applyPreferences(next);
  }

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        className="icon-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label="Settings"
      >
        ⚙️
      </button>
      {open && (
        <>
          {/* Full-screen click-catcher to close the panel on outside tap. */}
          <div
            onClick={() => setOpen(false)}
            style={{ position: "fixed", inset: 0, zIndex: 20 }}
          />
          <div
            className="card-surface"
            style={{
              position: "absolute",
              right: 0,
              top: "calc(100% + 8px)",
              width: 240,
              zIndex: 21,
              margin: 0,
            }}
          >
            <h2 style={{ fontSize: 16 }}>Settings</h2>
            <p style={{ fontSize: 13, color: "var(--muted)", marginTop: -6 }}>Theme</p>
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {["light", "dark"].map((t) => (
                <span
                  key={t}
                  className={`player-chip ${prefs.theme === t ? "selected" : ""}`}
                  onClick={() => update({ theme: t })}
                  style={{ padding: "6px 12px", fontSize: 13 }}
                >
                  {t === "light" ? "☀️ Light" : "🌙 Dark"}
                </span>
              ))}
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 0 }}>Text size</p>
            <div className="chip-row">
              {Object.entries(TEXT_SIZE_LABELS).map(([size, label]) => (
                <span
                  key={size}
                  className={`player-chip ${prefs.textSize === size ? "selected" : ""}`}
                  onClick={() => update({ textSize: size })}
                  style={{ padding: "6px 12px", fontSize: 13 }}
                >
                  {label}
                </span>
              ))}
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: "12px 0 6px" }}>Feel</p>
            <div className="chip-row">
              <span
                className={`player-chip ${prefs.motion ? "selected" : ""}`}
                onClick={() => update({ motion: !prefs.motion })}
                style={{ padding: "6px 12px", fontSize: 13 }}
                role="switch"
                aria-checked={prefs.motion}
              >
                ✨ Animations {prefs.motion ? "on" : "off"}
              </span>
            </div>
            {isWinterSeason() && (
              <>
                <p style={{ fontSize: 13, color: "var(--muted)", margin: "12px 0 6px" }}>Season</p>
                <div className="chip-row">
                  <span
                    className={`player-chip ${prefs.winter ? "selected" : ""}`}
                    onClick={() => update({ winter: !prefs.winter })}
                    style={{ padding: "6px 12px", fontSize: 13 }}
                    role="switch"
                    aria-checked={prefs.winter}
                  >
                    ❄️ Winter theme {prefs.winter ? "on" : "off"}
                  </span>
                </div>
              </>
            )}
            {onShowTour && (
              <button
                type="button"
                className="btn ghost small"
                style={{ marginTop: 14, width: "100%" }}
                onClick={() => {
                  setOpen(false);
                  onShowTour();
                }}
              >
                ❓ Show the guided tour
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
