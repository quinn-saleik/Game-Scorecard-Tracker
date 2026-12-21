import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// Small ⓘ next to the "Weighted %" column header on Stats. Tapping it opens
// the weighted % explainer as a popup, so it takes no space on the page.
// The popup is portaled to <body> so it doesn't inherit the header's
// uppercase, bold, nowrap styling.
export default function WeightedInfo() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" className="th-info" aria-label="What is weighted %?" onClick={() => setOpen(true)}>
        ⓘ
      </button>
      {open &&
        createPortal(
        <div role="dialog" aria-modal="true" aria-label="What is weighted %?" className="info-popup" onClick={() => setOpen(false)}>
          <div className="card-surface par-explainer-body info-popup-card" onClick={(e) => e.stopPropagation()}>
            <h2>What is weighted %?</h2>
            <p>
              <strong>Win %</strong> is how often you win. But it isn’t fair across games: luck alone wins you about half
              of 2-player games, and only 1 in 10 in a 10-player game.
            </p>
            <p>
              <strong>Weighted %</strong> fixes that by counting table size, so a win against a big table counts for
              more.
            </p>
            <ul>
              <li><strong>50%</strong> means you win exactly as often as luck predicts.</li>
              <li><strong>75%</strong> means you win one and a half times as often as luck.</li>
              <li><strong>100%</strong> means twice as often as luck, or more (the scale stops there).</li>
              <li><strong>25%</strong> means you win half as often as luck, so there’s room to grow.</li>
            </ul>
            <p>
              A green <span className="par-good">▲</span> means you’re beating luck. It shows once you’ve played 5 games.
            </p>
            <h3>Example</h3>
            <p>
              Winning 2 of 5 games is 40% either way. In a 10-player game of Oh Heck that’s far better than luck (weighted
              100%). In Euchre it’s a little under luck (weighted 40%).
            </p>
            <div className="btn-row" style={{ justifyContent: "center" }}>
              <button type="button" className="btn primary" onClick={() => setOpen(false)} autoFocus>
                Got it
              </button>
            </div>
          </div>
        </div>,
          document.body,
        )}
    </>
  );
}
