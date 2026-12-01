import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import confetti from "canvas-confetti";
import { subscribeToNewReactions, shouldShowReaction, reactionText, reactionEmoji } from "../data/reactions";
import { subscribeToPlayers } from "../data/players";
import { useWhoamiId } from "../data/whoami";
import { shortName } from "../data/playerNames";
import { motionEnabled } from "../data/preferences";
import { useBannerSlot, BANNER_PRIORITY } from "../data/bannerSlot";

const SHOW_MS = 6500;
const MAX_VISIBLE = 1; // one banner at a time: the newest cheer replaces the last

// The sender's face: photo, else emoji on their color, else initial.
function Face({ person, name }) {
  if (person?.photo) {
    return <img className="rt-face" src={person.photo} alt="" aria-hidden="true" style={{ borderColor: person.color || undefined }} />;
  }
  return (
    <span className="rt-face rt-face-fallback" aria-hidden="true" style={{ background: person?.color || "#2b4aa8" }}>
      {person?.avatar || (name || "?").trim().charAt(0).toUpperCase()}
    </span>
  );
}

// Banners for reactions other people send to the game you're in (or the game
// on screen). One at a time, and it steps aside for the winner reveal.
// Confetti for the party popper. Auto-dismiss, tap to close.
export default function ReactionToasts() {
  const whoamiId = useWhoamiId();
  const { pathname } = useLocation();
  const [players, setPlayers] = useState([]);
  const [toasts, setToasts] = useState([]);
  const seen = useRef(new Set());
  // The listener is attached once; it reads the latest identity/route from here.
  const live = useRef({ whoamiId, pathname });
  live.current = { whoamiId, pathname };

  useEffect(() => subscribeToPlayers(setPlayers), []);
  const mayShow = useBannerSlot("reaction", BANNER_PRIORITY.reaction, toasts.length > 0);

  useEffect(
    () =>
      subscribeToNewReactions((r) => {
        if (seen.current.has(r.id)) return;
        seen.current.add(r.id);
        const { whoamiId: me, pathname: path } = live.current;
        if (!shouldShowReaction(r, me, path)) return;
        setToasts((list) => [...list.slice(-(MAX_VISIBLE - 1)), r]);
        if (r.type === "celebrate" && motionEnabled()) {
          confetti({ particleCount: 110, spread: 85, origin: { y: 0.25 }, colors: ["#ffd23f", "#2b4aa8", "#ff4d6d", "#f3f6ff"] });
        }
        setTimeout(() => setToasts((list) => list.filter((t) => t.id !== r.id)), SHOW_MS);
      }),
    []
  );

  if (toasts.length === 0 || !mayShow) return null;
  return (
    <div className="reaction-toasts" aria-live="polite">
      {toasts.map((t) => {
        const sender = players.find((p) => p.id === t.fromId);
        const name = sender ? shortName(sender) : t.fromName || "Someone";
        return (
          <button
            key={t.id}
            type="button"
            className="reaction-toast"
            onClick={() => setToasts((list) => list.filter((x) => x.id !== t.id))}
          >
            <Face person={sender} name={name} />
            <span className="rt-text">{reactionText(t.type, name)}</span>
            <span className="rt-emoji" aria-hidden="true">{reactionEmoji(t.type)}</span>
          </button>
        );
      })}
    </div>
  );
}
