import { Wear } from "./ItemArt";

// A big round avatar: photo, else emoji on the player's color, else their
// initial. For spots where the small PlayerDot is too small to matter (the win
// reveal, banners). `ring` draws the gold outline used across the app.
// `look`: { hat, frame } to dress it (My look). A frame replaces the gold outline.
export default function Avatar({ player, size = 96, ring = true, className = "", look }) {
  const face = <AvatarFace player={player} size={size} ring={ring && !look?.frame} className={className} />;
  if (!look || (!look.hat && !look.frame)) return face;
  return (
    <Wear hat={look.hat} frame={look.frame} ring={9}>
      {face}
    </Wear>
  );
}

function AvatarFace({ player, size, ring, className }) {
  const { photo, avatar, color, name, firstName } = player || {};
  const initial = (firstName || name || "?").trim().charAt(0).toUpperCase();
  const base = {
    width: size,
    height: size,
    borderRadius: "50%",
    flex: "none",
    overflow: "hidden",
    border: ring ? `${Math.max(2, Math.round(size / 28))}px solid var(--gold)` : "none",
    boxShadow: ring ? "2px 2px 0 var(--outline)" : "none",
  };
  if (photo) {
    return <img className={className} src={photo} alt="" aria-hidden="true" style={{ ...base, objectFit: "cover", display: "block" }} />;
  }
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{
        ...base,
        display: "inline-grid",
        placeItems: "center",
        background: color || "#2b4aa8",
        color: "#fff",
        fontSize: Math.round(size * (avatar ? 0.55 : 0.46)),
        fontWeight: 800,
        lineHeight: 1,
      }}
    >
      {avatar || initial}
    </span>
  );
}
