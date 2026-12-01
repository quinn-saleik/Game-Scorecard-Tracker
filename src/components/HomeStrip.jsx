import { Link } from "react-router-dom";
import { currentChallenge } from "../data/weeklyChallenge";
import { CHANGELOG, hasUnseenChangelog } from "../data/changelog";

// Home keeps the games up front. This week's family challenge stays at the top
// while it is still in progress (ChallengeStrip); once it's done it drops to the
// bottom with What's new (WhatsNewStrip).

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

export function WhatsNewStrip({ sessions }) {
  const c = currentChallenge(sessions);
  const unseen = hasUnseenChangelog();
  return (
    <>
      {c?.done && (
        <Link to="/hall-of-fame" className="card-surface home-strip hs-only">
          <span className="hs-main">
            <span aria-hidden="true">🏆</span>
            <span><strong>Challenge done: {c.challenge.title}!</strong></span>
          </span>
          <span aria-hidden="true" style={{ color: "var(--muted)" }}>›</span>
        </Link>
      )}
      <Link to="/whats-new" className="card-surface home-strip hs-only">
        <span className="hs-main">
          <span aria-hidden="true">✨</span>
          <span>
            <strong>What's new:</strong> {CHANGELOG[0].summary}
          </span>
        </span>
        {unseen && <span className="hs-badge">NEW</span>}
      </Link>
    </>
  );
}
