import { Link } from "react-router-dom";
import { currentChallenge } from "../data/weeklyChallenge";
import { CHANGELOG, hasUnseenChangelog } from "../data/changelog";

// The one strip under the page title: this week's family challenge first, with
// What's new folded in as a small ✨ (and a one-line teaser only while there's
// something you haven't seen). Before the first challenge week it is just the
// What's new row.
export default function HomeStrip({ sessions }) {
  const c = currentChallenge(sessions);
  const unseen = hasUnseenChangelog();

  if (!c) {
    return (
      <Link to="/whats-new" className="card-surface home-strip hs-only">
        <span aria-hidden="true">✨</span>
        <span className="hs-main">
          <strong>What's new:</strong> {CHANGELOG[0].summary}
        </span>
        {unseen && <span className="hs-badge">NEW</span>}
      </Link>
    );
  }

  return (
    <div className="card-surface home-strip">
      <div className="hs-row">
        <Link to="/hall-of-fame" className="hs-main">
          <span aria-hidden="true">{c.done ? "🏆" : "🎯"}</span>
          {c.done ? (
            <span><strong>Challenge done: {c.challenge.title}!</strong></span>
          ) : (
            <span>
              <strong>{c.challenge.title}</strong> · {c.progress}/{c.goal} · {c.daysLeft} day{c.daysLeft === 1 ? "" : "s"} left
            </span>
          )}
        </Link>
        <Link to="/whats-new" className="hs-new" aria-label={unseen ? "What's new (something new)" : "What's new"} title="What's new">
          <span aria-hidden="true">✨</span> What's new{unseen && <span className="hs-dot" aria-hidden="true" />}
        </Link>
      </div>
      {unseen && (
        <Link to="/whats-new" className="hs-sub">
          <strong>New:</strong> {CHANGELOG[0].summary}
        </Link>
      )}
    </div>
  );
}
