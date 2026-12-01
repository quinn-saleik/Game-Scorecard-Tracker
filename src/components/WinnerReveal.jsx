import { useEffect } from "react";
import Avatar from "./Avatar";
import { shortName } from "../data/playerNames";
import { joinNames } from "../data/playingNow";
import { useBannerSlot, BANNER_PRIORITY } from "../data/bannerSlot";

const AUTO_CLOSE_MS = 6000;

// Full-screen "and the winner is…" moment shown once when a game finishes,
// before the recap underneath. Tap anywhere, press Esc, or wait to continue.
export default function WinnerReveal({ winners, gameLabel, score, onClose }) {
  // Highest priority: while this is up, cheers and other prompts wait.
  useBannerSlot("reveal", BANNER_PRIORITY.reveal, true);
  useEffect(() => {
    const t = setTimeout(onClose, AUTO_CLOSE_MS);
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!winners.length) return null;
  const shown = winners.slice(0, 4);
  const size = shown.length === 1 ? 132 : shown.length === 2 ? 104 : 80;
  const names = joinNames(winners.map((p) => shortName(p)));

  return (
    <div className="winner-reveal" role="dialog" aria-label="Winner" onClick={onClose}>
      <div className="wv-glow" aria-hidden="true" />
      <p className="wv-kicker">{gameLabel}</p>
      <div className="wv-avatars">
        {shown.map((p, i) => (
          <div key={p.id} className="wv-avatar" style={{ animationDelay: `${i * 120}ms` }}>
            <span className="wv-crown" aria-hidden="true">👑</span>
            <Avatar player={p} size={size} />
          </div>
        ))}
      </div>
      <h1 className="wv-name">
        {names} {winners.length > 1 ? "win" : "wins"}!
      </h1>
      {score != null && <p className="wv-score">Final score · {score}</p>}
      <button type="button" className="btn primary wv-go" onClick={onClose}>
        See the recap ›
      </button>
    </div>
  );
}
