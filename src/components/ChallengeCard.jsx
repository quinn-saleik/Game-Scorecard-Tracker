import { Link } from "react-router-dom";
import { currentChallenge, challengeHistory } from "../data/weeklyChallenge";
import PlayerDot from "./PlayerDot";
import { shortName } from "../data/playerNames";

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
export default function ChallengeCard({ sessions, players = [] }) {
  const c = currentChallenge(sessions);
  if (!c) return null;
  const byId = new Map(players.map((p) => [p.id, p]));
  const names = (ids) => ids.map((id) => byId.get(id)).filter(Boolean).map((p) => shortName(p)).join(", ");
  const past = challengeHistory(sessions).slice(0, -1).slice(-12);
  const trophies = challengeHistory(sessions).filter((w) => w.done).length;
  const pct = Math.round((c.progress / c.goal) * 100);
  return (
    <div className="card-surface challenge-hero">
      <span className="ch-ribbon">Weekly family challenge</span>
      <h2 className="ch-title">
        <span aria-hidden="true">{c.challenge.emoji}</span> {c.challenge.title}
      </h2>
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
      {c.entries.length > 0 && (
        <details className="challenge-detail" open>
          <summary>What counted ({c.entries.length})</summary>
          <ul className="challenge-entries">
            {c.entries.map((e, i) => (
              <li key={i}>
                <span className="ce-main">
                  <strong>{e.label}</strong>
                  {e.detail && <span className="ce-detail"> · {e.detail}</span>}
                </span>
                <span className="ce-who">{names(e.playerIds)}</span>
              </li>
            ))}
          </ul>
          {c.contributors.length > 0 && (
            <p className="challenge-contrib">
              <span style={{ color: "var(--muted)" }}>Who was in:</span>
              {c.contributors.map((x) => {
                const p = byId.get(x.playerId);
                if (!p) return null;
                return (
                  <span key={x.playerId} className="cc-chip">
                    <PlayerDot color={p.color} avatar={p.avatar} photo={p.photo} pid={p.id} size={24} />
                    {shortName(p)} <strong>{x.count}</strong>
                  </span>
                );
              })}
            </p>
          )}
        </details>
      )}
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
