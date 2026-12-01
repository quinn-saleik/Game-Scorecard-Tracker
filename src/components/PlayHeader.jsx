import { useLocation } from "react-router-dom";
import { PlayingNowChip } from "./PlayingNowBanner";

// The title block on every game screen: the game's name on its own line (so a
// long name just wraps), then a short subtitle ("Round 3", "Hole 4 of 9"), with
// the "N playing" chip and TV mode side by side on the right of that line.
export default function PlayHeader({ suit = "black", icon, title, subtitle, tv }) {
  const onPlay = useLocation().pathname.includes("/play/");
  const showActions = tv || onPlay;
  return (
    <div className="play-head">
      <h1 className="page-title">
        <span className={`suit ${suit}`}>{icon}</span> {title}
      </h1>
      {(subtitle || showActions) && (
        <div className="play-head-row">
          {subtitle ? <p className="play-sub">{subtitle}</p> : <span />}
          {showActions && (
            <div className="play-head-actions">
              {onPlay && <PlayingNowChip />}
              {tv}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
