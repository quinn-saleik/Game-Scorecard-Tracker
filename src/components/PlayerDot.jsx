import { useLook } from "../data/looks";
import { Wear } from "./ItemArt";

export const WEAR_MIN_SIZE = 24;

// A small identity marker shown beside a player's name — never a color or
// emoji/photo standing in for the name itself, always alongside the text.
// `hat`: marks the dot so the winter theme (src/winter.css) can put a Santa hat on it; draws
// nothing at any other time of year.
// `pid`: the player's id, so the hat and frame they earned (data/looks.js) show on
// dots 24px and up. Too small to read below that, so plain there. While the winter
// Santa hat is on (`hat`), it takes the hat spot and the earned hat waits.
export default function PlayerDot({ color, avatar, photo, size = 18, hat = false, pid }) {
  const look = useLook(pid);
  const wear = look && size >= WEAR_MIN_SIZE ? look : null;
  const wearHat = wear && !hat ? wear.hat : null;
  const wearFrame = wear ? wear.frame : null;
  const hatClass = hat ? "hat-host" : undefined;
  const gap = size >= 26 ? 8 : 6;
  if (wear && !photo && !(avatar && color)) {
    // A plain dot is too small to dress, so someone wearing something gets a face: their initial on their color.
    return (
      <span className={hatClass} style={{ display: "inline-flex", alignItems: "center", marginRight: gap + 2, verticalAlign: "middle" }}>
        <Wear hat={wearHat} frame={wearFrame}>
          <span
            aria-hidden="true"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: size,
              height: size,
              borderRadius: "50%",
              background: color || "#2b4aa8",
              color: "#fff",
              fontSize: Math.round(size * 0.5),
              fontWeight: 800,
              lineHeight: 1,
            }}
          >
            {wear.initial}
          </span>
        </Wear>
      </span>
    );
  }
  if (photo) {
    return (
      <span className={hatClass} style={{ display: "inline-flex", alignItems: "center", marginRight: wear ? gap + 2 : gap, verticalAlign: "middle" }}>
        <Wear hat={wearHat} frame={wearFrame}>
        <img
          src={photo}
          alt=""
          aria-hidden="true"
          style={{
            display: "inline-block",
            width: size,
            height: size,
            borderRadius: "50%",
            objectFit: "cover",
            border: color ? `2px solid ${color}` : "1px solid rgba(0,0,0,0.15)",
          }}
        />
        </Wear>
      </span>
    );
  }

  if (avatar && color) {
    // Emoji + color together get their own badge — a filled circle in the
    // player's color with the emoji centered on top, the same 18px size
    // and treatment as a photo (just a color fill standing in for the
    // image). This is what makes color+avatar feel like a deliberate
    // combo instead of two separate, disconnected markers.
    return (
      <span className={hatClass} style={{ display: "inline-flex", alignItems: "center", marginRight: wear ? gap + 2 : gap, verticalAlign: "middle" }}>
        <Wear hat={wearHat} frame={wearFrame}>
        <span
          aria-hidden="true"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: size,
            height: size,
            borderRadius: "50%",
            background: color,
            border: "1px solid rgba(0,0,0,0.15)",
            fontSize: Math.round(size * 0.6),
            lineHeight: 1,
          }}
        >
          {avatar}
        </span>
        </Wear>
      </span>
    );
  }

  return (
    <span className={hatClass} style={{ display: "inline-flex", alignItems: "center", gap: 4, marginRight: gap, verticalAlign: "middle" }}>
      <span
        aria-hidden="true"
        style={{
          display: "inline-block",
          width: 10,
          height: 10,
          borderRadius: "50%",
          background: color || "transparent",
          border: color ? "1px solid rgba(0,0,0,0.15)" : "1px dashed var(--border-soft)",
        }}
      />
      {avatar && (
        <span aria-hidden="true" style={{ fontSize: 14, lineHeight: 1 }}>
          {avatar}
        </span>
      )}
    </span>
  );
}
