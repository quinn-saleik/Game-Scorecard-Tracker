import { Link } from "react-router-dom";
import { currentChallenge, challengeHistory } from "../data/weeklyChallenge";

// Home: a single slim line pointing at this week's family challenge.
export function ChallengeLine({ sessions }) {
  const c = currentChallenge(sessions);
  if (!c) return null;
  return (
    <Link to="/hall-of-fame" className="card-surface challenge-line">
      <span aria-hidden="true">{c.done ? "🏆" : "🎯"}</span>
      <span className="cl-text">
        {c.done ? (
          <strong>Family challenge done: {c.challenge.title}!</strong>
        ) : (
          <>
            <strong>{c.challenge.title}</strong> · {c.progress}/{c.goal} {c.challenge.unit} · {c.daysLeft} day{c.daysLeft === 1 ? "" : "s"} left
          </>
        )}
      </span>
      <span aria-hidden="true" style={{ color: "var(--muted)" }}>›</span>
    </Link>
  );
}

// Hall of Fame: the full card, with the trophy count and past weeks.
export default function ChallengeCard({ sessions }) {
  const c = currentChallenge(sessions);
  if (!c) return null;
  const past = challengeHistory(sessions).slice(0, -1).slice(-12);
  const trophies = challengeHistory(sessions).filter((w) => w.done).length;
  const pct = Math.round((c.progress / c.goal) * 100);
  return (
    <div className="card-surface">
      <h2>
        {c.challenge.emoji} This week's family challenge
      </h2>
      <p style={{ margin: "0 0 2px", fontWeight: 700 }}>{c.challenge.title}</p>
      <p style={{ margin: "0 0 10px", color: "var(--muted)", fontSize: 14 }}>{c.challenge.desc}</p>
      <div className="challenge-bar" role="progressbar" aria-valuemin={0} aria-valuemax={c.goal} aria-valuenow={c.progress}>
        <div className="challenge-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <p style={{ margin: "6px 0 0", fontSize: 14 }}>
        {c.done ? (
          <strong>🏆 Done! The family earned a trophy.</strong>
        ) : (
          <>
            <strong>{c.progress}</strong> of {c.goal} {c.challenge.unit} · {c.daysLeft} day{c.daysLeft === 1 ? "" : "s"} left
          </>
        )}
      </p>
      <p style={{ margin: "10px 0 0", fontSize: 13, color: "var(--muted)" }}>
        Family trophies: <strong>{trophies}</strong>
        {past.length > 0 && (
          <span className="challenge-weeks" aria-hidden="true">
            {past.map((w) => (
              <span key={+w.weekStart} title={`${w.challenge.title}${w.done ? " (done)" : ""}`}>
                {w.done ? "🏆" : "○"}
              </span>
            ))}
          </span>
        )}
      </p>
    </div>
  );
}
