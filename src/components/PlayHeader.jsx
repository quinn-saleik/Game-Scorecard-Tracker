// The title block on every game screen: the game's name on its own line (so a
// long name just wraps), then a short subtitle ("Round 3", "Hole 4 of 9") with
// TV mode on the right of that line. The "people playing" icon lives in the
// top bar (Layout), so nothing here competes for room.
export default function PlayHeader({ suit = "black", icon, title, subtitle, tv }) {
  return (
    <div className="play-head">
      <h1 className="page-title">
        <span className={`suit ${suit}`}>{icon}</span> {title}
      </h1>
      {(subtitle || tv) && (
        <div className="play-head-row">
          {subtitle ? <p className="play-sub">{subtitle}</p> : <span />}
          {tv && <div className="play-head-actions">{tv}</div>}
        </div>
      )}
    </div>
  );
}
