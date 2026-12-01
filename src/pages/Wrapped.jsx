import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { subscribeToPlayers } from "../data/players";
import { subscribeToCompletedSessions } from "../data/gameSessions";
import { useWhoamiId } from "../data/whoami";
import { computeWrapped } from "../data/wrapped";
import { wrappedYears } from "../data/wrappedGate";
import { shortName } from "../data/playerNames";

// Scorecard Wrapped — full-screen, tap-through story slides: your year, then
// the family's. Reachable only from Nov 26 (see data/wrappedGate.js), except
// the unlinked /wrapped/preview route for testing early. Colors are
// hardcoded on purpose, like TV mode: it's always-dark, whatever the theme.

function Avatar({ p }) {
  if (!p) return null;
  if (p.photo) return <img className="wr-avatar" src={p.photo} alt="" style={{ borderColor: p.color || "#fff" }} />;
  if (p.avatar || p.color) return <span className="wr-avatar" style={{ background: p.color || "#445" }}>{p.avatar}</span>;
  return null;
}

const names = (list) => list.map((p) => shortName(p)).join(" & ");
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// One-day greeting: the opening slide on Thanksgiving 2026 (Nov 26).
function isThanksgivingToday(now = new Date()) {
  return now.getFullYear() === 2026 && now.getMonth() === 10 && now.getDate() === 26;
}

function buildSlides(w, december) {
  const { family: f, me } = w;
  const slides = [];
  const add = (s) => slides.push({ bg: slides.length % 6, ...s });

  // Opening slide — always first, signed in or not.
  if (isThanksgivingToday()) {
    add({
      kicker: `Scorecard Wrapped · ${w.year}`,
      big: "Happy Thanksgiving!",
      bigText: true,
      avatar: me ? me.player : null,
      label: "I don't know about you, but I'm thankful for all the games we've played this year. Wishing I was there today!",
      small: `Let's take a look at ${me ? "your" : "the"} last few months wrapped! Tap to continue →`,
    });
  } else add({
    kicker: `Scorecard Wrapped · ${w.year}`,
    big: december ? "It's December!" : `Your ${w.year}`,
    bigText: true,
    avatar: me ? me.player : null,
    label: me ? "Let's take a look at your year in games." : "Let's take a look at the family's year in games.",
    small: "Tap to continue →",
  });

  // Second slide for anyone not signed in: the nudge to pick who they are.
  if (!me) {
    add({
      kicker: `Scorecard Wrapped · ${w.year}`,
      big: "You're not signed in",
      bigText: true,
      small: "Pick who you are to unlock your own year. For now, here's the whole family's.",
      action: { label: "Pick who you are", to: "/me" },
    });
  }

  if (me) {
    add({
      kicker: "You showed up",
      big: me.games,
      label: me.games === 1 ? "game played" : "games played",
      small: `across ${plural(me.differentGames, "different game", "different games")}`,
    });
    if (me.favoriteGame) {
      add({
        kicker: "Your most played game",
        big: me.favoriteGame.label,
        bigText: true,
        small: `You played it ${plural(me.favoriteGame.count, "time", "times")}.`,
      });
    }
    if (me.wins > 0)
    add({
      kicker: "Your wins",
      big: me.wins,
      label: me.wins === 1 ? "win" : "wins",
      small:
        `${me.winPct}% win rate` +
        (me.bestGame && me.bestGame.wins >= 2 ? ` · best at ${me.bestGame.label} (${me.bestGame.wins} wins)` : ""),
    });
    // Only brag-worthy standings: top half of the family, never "#11 of 11".
    if (me.rankOf > 1 && me.winRank <= Math.ceil(me.rankOf / 2)) {
      add({
        kicker: "Family standings",
        big: `#${me.winRank}`,
        label: `in wins out of ${me.rankOf} players`,
        small: me.winRank === 1 ? "👑 Family champion" : undefined,
      });
    }
    // Only when you beat luck (50% or better) — a below-luck year isn't one to celebrate.
    if (me.weightedWinPct != null && me.weightedWinPct >= 50) {
      add({
        kicker: "Weighted %",
        big: `${me.weightedWinPct}%`,
        label: "better than luck",
        small: `Table size counted, 50% is exactly luck. You won ${me.winPct}% of your games.`,
      });
    }
    if (me.streak >= 2) {
      add({ kicker: "Hot hand", big: `${me.streak} 🔥`, label: "wins in a row", small: "Your longest streak this year." });
    }
    if (me.companion) {
      const c = me.companion;
      add({
        kicker: "Your table buddy",
        big: shortName(c.player),
        bigText: true,
        avatar: c.player,
        small:
          `${plural(c.games, "game", "games")} together · you ${c.myWins}, ${shortName(c.player)} ${c.theirWins}` +
          (c.both ? ` · won together ${c.both}` : ""),
      });
    }
    if (me.busiestMonth) {
      add({
        kicker: "Your busiest month",
        big: me.busiestMonth.name,
        bigText: true,
        small: `${plural(me.busiestMonth.count, "game", "games")}.`,
      });
    }
    if (me.newBadges.length) {
      const many = me.newBadges.length > 5;
      add({
        kicker: "Unlocked this year",
        // A long list gets a compact two-column grid instead of a tall stack.
        big: many ? undefined : "🏅",
        label: many ? `${me.newBadges.length} new achievements` : undefined,
        list: me.newBadges.map((b) => `${b.emoji} ${b.label}`),
        compact: many,
        small: many ? undefined : "New achievements.",
      });
    }
  }

  add({
    kicker: me ? "Now, the whole family" : `Scorecard Wrapped · ${w.year}`,
    big: f.games,
    label: f.games === 1 ? "game played together" : "games played together",
    small: `${plural(f.players, "player", "players")} · ${plural(f.differentGames, "different game", "different games")}`,
  });
  if (f.topGames.length) {
    add({
      kicker: "Most played",
      big: f.topGames[0].label,
      bigText: true,
      list: f.topGames.slice(1).map((g, i) => `${i + 2}. ${g.label} · ${g.count}`),
      small: `${plural(f.topGames[0].count, "game", "games")}.`,
    });
  }
  if (f.champions) {
    add({
      kicker: f.champions.players.length > 1 ? "Family champions" : "Family champion",
      big: names(f.champions.players),
      bigText: true,
      avatar: f.champions.players.length === 1 ? f.champions.players[0] : null,
      small: `${plural(f.champions.value, "win", "wins")} 👑`,
    });
  }
  if (f.mostGames) {
    add({
      kicker: "Never missed a night",
      big: names(f.mostGames.players),
      bigText: true,
      small: `${plural(f.mostGames.value, "game", "games")} played.`,
    });
  }
  if (f.streak && f.streak.value >= 2) {
    add({ kicker: "Longest win streak", big: names(f.streak.players), bigText: true, small: `${f.streak.value} in a row 🔥` });
  }
  if (f.topPair) {
    const p = f.topPair;
    add({
      kicker: "Table twins",
      big: `${shortName(p.a)} & ${shortName(p.b)}`,
      bigText: true,
      small: `${plural(p.games, "game", "games")} together · ${shortName(p.a)} ${p.aWins}, ${shortName(p.b)} ${p.bWins}`,
    });
  }
  if (f.busiestDay && f.busiestDay.count >= 2) {
    add({
      kicker: "Biggest game night",
      big: f.busiestDay.date.toLocaleDateString(undefined, { month: "long", day: "numeric" }),
      bigText: true,
      small: `${plural(f.busiestDay.count, "game", "games")} in one day.`,
    });
  }
  // With a player picked, only their own part counts; the family version is for
  // devices where nobody has picked who they are.
  if (me) {
    if (me.challengesHelped > 0) {
      add({
        kicker: "Family challenges",
        big: me.challengesHelped,
        label: me.challengesHelped === 1 ? "weekly challenge you helped win" : "weekly challenges you helped win",
        small: f.challengesWon > me.challengesHelped ? `🏆 The family won ${f.challengesWon} in all.` : "🏆 Teamwork.",
      });
    }
  } else if (f.challengesWon > 0) {
    add({
      kicker: "Family challenges",
      big: f.challengesWon,
      label: f.challengesWon === 1 ? "weekly challenge won together" : "weekly challenges won together",
      small: "🏆 Teamwork.",
    });
  }
  slides.push({ bg: slides.length % 6, finale: true, kicker: "That's a wrap", big: `See you in ${w.year + 1} 🎲`, bigText: true });
  return slides;
}

function shareText(w) {
  const { me, family: f } = w;
  if (me) {
    return `My ${w.year} Scorecard Wrapped: ${me.games} games, ${me.wins} wins${me.favoriteGame ? `, most played ${me.favoriteGame.label}` : ""}. 🎲`;
  }
  return `Our ${w.year} Scorecard Wrapped: ${f.games} games together${f.topGames[0] ? `, most played ${f.topGames[0].label}` : ""}. 🎲`;
}

export default function Wrapped({ preview = false }) {
  const navigate = useNavigate();
  const { year: yearParam } = useParams();
  const whoamiId = useWhoamiId();
  const [players, setPlayers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [ready, setReady] = useState({ p: false, s: false });
  const [i, setI] = useState(0);
  const [note, setNote] = useState("");
  const touchX = useRef(null);

  useEffect(() => {
    const u1 = subscribeToPlayers((l) => {
      setPlayers(l);
      setReady((r) => ({ ...r, p: true }));
    });
    const u2 = subscribeToCompletedSessions((l) => {
      setSessions(l);
      setReady((r) => ({ ...r, s: true }));
    });
    return () => {
      u1();
      u2();
    };
  }, []);

  const available = wrappedYears(new Date());
  const year = preview
    ? new Date().getFullYear()
    : available.includes(Number(yearParam))
      ? Number(yearParam)
      : available[0] ?? null;
  const wrapped = useMemo(
    () => (year && ready.p && ready.s ? computeWrapped(year, players, sessions, whoamiId) : null),
    [year, ready, players, sessions, whoamiId]
  );
  const slides = useMemo(() => (wrapped && wrapped.hasData ? buildSlides(wrapped, preview || new Date().getMonth() === 11) : []), [wrapped, preview]);

  const last = slides.length - 1;
  const go = (d) => setI((n) => Math.max(0, Math.min(last, n + d)));

  useEffect(() => {
    document.body.style.overflow = "hidden";
    function onKey(e) {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") navigate("/");
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [last]); // eslint-disable-line react-hooks/exhaustive-deps

  // Not time yet (and not the preview route): nothing to see here.
  if (!year) return <Navigate to="/" replace />;

  const shell = (children) => (
    <div className="wr-overlay">
      <button type="button" className="wr-close" onClick={() => navigate("/")} aria-label="Close">✕</button>
      {children}
    </div>
  );

  if (!wrapped) return shell(<p className="wr-center">Loading…</p>);
  if (!wrapped.hasData) {
    return shell(
      <div className="wr-center">
        <p>No finished games in {year} yet — nothing to wrap.</p>
      </div>
    );
  }

  const s = slides[i];

  async function share() {
    const text = shareText(wrapped);
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setNote("Copied — paste it anywhere.");
    } catch {
      /* cancelled share is fine */
    }
  }

  return shell(
    <div
      className={`wr-slide wr-bg-${s.bg}`}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="wr-progress" aria-hidden="true">
        {slides.map((_, k) => (
          <span key={k} className={k <= i ? "on" : ""} />
        ))}
      </div>
      {preview && <div className="wr-preview-tag">PREVIEW</div>}

      {!s.finale && (
        <>
          <button type="button" className="wr-tap wr-tap-back" onClick={() => go(-1)} aria-label="Previous" />
          <button type="button" className="wr-tap wr-tap-next" onClick={() => go(1)} aria-label="Next" />
        </>
      )}

      <div className="wr-content" key={i}>
        <div className="wr-kicker">{s.kicker}</div>
        {s.avatar && <Avatar p={s.avatar} />}
        {s.big != null && <div className={`wr-big ${s.bigText ? "text" : ""}`}>{s.big}</div>}
        {s.label && <div className="wr-label">{s.label}</div>}
        {s.list && (
          <ul className={`wr-list ${s.compact ? "compact" : ""}`}>
            {s.list.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {s.small && <div className="wr-small">{s.small}</div>}
        {s.action && (
          <button type="button" className="wr-btn" onClick={() => navigate(s.action.to)}>{s.action.label}</button>
        )}
        {s.finale && (
          <div className="wr-finale">
            <button type="button" className="wr-btn" onClick={share}>📤 Share my year</button>
            <button type="button" className="wr-btn ghost" onClick={() => setI(0)}>↺ Replay</button>
            <button type="button" className="wr-btn ghost" onClick={() => navigate("/")}>Done</button>
            {note && <div className="wr-small">{note}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
