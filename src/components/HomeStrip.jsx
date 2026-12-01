import { Link } from "react-router-dom";
import { currentChallenge } from "../data/weeklyChallenge";
import { CHANGELOG, hasUnseenChangelog } from "../data/changelog";

// Home keeps the games up front. This week's family challenge stays at the top
// while it is still in progress (ChallengeStrip); once it's done it drops to the
// bottom with What's new and feedback (HomeExtras).

export function ChallengeStrip({ sessions }) {
  const c = currentChallenge(sessions);
  if (!c || c.done) return null;
  return (
    <Link to="/hall-of-fame" className="card-surface home-strip hs-only">
      <span className="hs-main">
        <span aria-hidden="true">🎯</span>
        <span>
          <strong>{c.challenge.title}</strong> · {c.progress}/{c.goal} · {c.daysLeft} day{c.daysLeft === 1 ? "" : "s"} left
        </span>
      </span>
      <span aria-hidden="true" style={{ color: "var(--muted)" }}>›</span>
    </Link>
  );
}

// The group under the games: one backed panel with a row each for a finished
// challenge (only once it's done), What's new, and feedback.
export function HomeExtras({ sessions, onFeedback }) {
  const c = currentChallenge(sessions);
  const unseen = hasUnseenChangelog();
  return (
    <div className="card-surface home-extras">
      {c?.done && (
        <Link to="/hall-of-fame" className="hx-row">
          <span className="hx-icon" aria-hidden="true">🏆</span>
          <span className="hx-text"><strong>Challenge done: {c.challenge.title}!</strong></span>
          <span className="hx-go" aria-hidden="true">›</span>
        </Link>
      )}
      <Link to="/whats-new" className="hx-row">
        <span className="hx-icon" aria-hidden="true">✨</span>
        <span className="hx-text"><strong>What's new:</strong> {CHANGELOG[0].summary}</span>
        {unseen && <span className="hs-badge">NEW</span>}
        <span className="hx-go" aria-hidden="true">›</span>
      </Link>
      <button type="button" className="hx-row" onClick={onFeedback}>
        <span className="hx-icon" aria-hidden="true">💬</span>
        <span className="hx-text"><strong>Tell me what you think!</strong></span>
        <span className="hx-go" aria-hidden="true">›</span>
      </button>
    </div>
  );
}
