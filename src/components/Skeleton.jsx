// Quiet placeholders shown while data loads: a few soft grey bars that fade
// gently (and sit still with Animations off). No text, nothing to read.
export function SkeletonLines({ widths = ["62%", "88%", "46%"] }) {
  return (
    <>
      {widths.map((w, i) => (
        <div key={i} className="skel-line" style={{ width: w }} />
      ))}
    </>
  );
}

// A page-sized placeholder: a title bar and two short cards.
export default function SkeletonPage() {
  return (
    <div className="skel" role="status" aria-label="Loading">
      <div className="skel-title" />
      <div className="card-surface">
        <SkeletonLines />
      </div>
      <div className="card-surface">
        <SkeletonLines widths={["54%", "92%", "76%", "40%"]} />
      </div>
    </div>
  );
}

// The Home games grid while the first data arrives.
export function SkeletonTiles({ count = 6 }) {
  return (
    <div className="game-grid skel" role="status" aria-label="Loading games">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skel-tile" />
      ))}
    </div>
  );
}
