// A small identity marker shown beside a player's name — never a color or
// emoji/photo standing in for the name itself, always alongside the text.
// `hat`: marks the dot so the winter theme (src/winter.css) can put a Santa hat on it; draws
// nothing at any other time of year.
export default function PlayerDot({ color, avatar, photo, size = 18, hat = false }) {
  const hatClass = hat ? "hat-host" : undefined;
  const gap = size >= 26 ? 8 : 6;
  if (photo) {
    return (
      <span className={hatClass} style={{ display: "inline-flex", alignItems: "center", marginRight: gap, verticalAlign: "middle" }}>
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
      <span className={hatClass} style={{ display: "inline-flex", alignItems: "center", marginRight: gap, verticalAlign: "middle" }}>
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
