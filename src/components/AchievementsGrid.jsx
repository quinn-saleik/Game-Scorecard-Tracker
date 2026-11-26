// Achievement tiles for Me and player pages. Earned badges show as compact
// tiles (icon, name, a few-word summary); the locked ones fold into a
// "Locked (N)" dropdown so the card stays short. The full description is the
// tile's tooltip and is shown on the badge audit page.
function Tile({ b }) {
  return (
    <div className={`ach-tile ${b.earned ? "earned" : "locked"}`} title={b.description}>
      <span className="ach-emoji">{b.emoji}</span>
      <span className="ach-label">{b.label}</span>
      <span className="ach-short">{b.short || b.description}</span>
    </div>
  );
}

export default function AchievementsGrid({ badges }) {
  const earned = badges.filter((b) => b.earned);
  const locked = badges.filter((b) => !b.earned);
  return (
    <>
      {earned.length > 0 ? (
        <div className="ach-grid">{earned.map((b) => <Tile key={b.id} b={b} />)}</div>
      ) : (
        <p style={{ color: "var(--muted)", margin: "0 0 8px" }}>None yet — play some games!</p>
      )}
      {locked.length > 0 && (
        <details className="ach-locked">
          <summary>Locked ({locked.length})</summary>
          <div className="ach-grid">{locked.map((b) => <Tile key={b.id} b={b} />)}</div>
        </details>
      )}
    </>
  );
}
