// Drawings for the hats and frames people earn (data/unlockables.js).
// Everything is sized in percentages of the face it sits on, so one set of
// numbers works from a 24px scoreboard dot up to a TV-mode avatar.

const HATS = {
  santa: {
    viewBox: "0 0 100 72", w: 84, left: -4, top: -46, rot: -14,
    body: (
      <>
        <path d="M14 58 C18 26 44 6 74 10 C90 13 98 28 94 44 C88 34 80 30 70 32 C62 40 56 50 54 58 Z" fill="#D62839" />
        <rect x="6" y="52" width="74" height="18" rx="9" fill="#F7F7F2" />
        <circle cx="93" cy="47" r="8" fill="#F7F7F2" />
      </>
    ),
  },
  crown: {
    viewBox: "0 0 100 64", w: 72, left: 14, top: -42, rot: 0,
    body: (
      <>
        <path d="M12 54 L6 16 L30 34 L50 6 L70 34 L94 16 L88 54 Z" fill="#F2C14E" stroke="#A87A12" strokeWidth="4" strokeLinejoin="round" />
        <rect x="12" y="48" width="76" height="12" rx="3" fill="#E0A82E" stroke="#A87A12" strokeWidth="4" />
        <circle cx="50" cy="30" r="6" fill="#D62839" />
        <circle cx="28" cy="42" r="4.5" fill="#2E7DD7" />
        <circle cx="72" cy="42" r="4.5" fill="#2E7DD7" />
      </>
    ),
  },
  party: {
    viewBox: "0 0 100 80", w: 64, left: 8, top: -52, rot: -12,
    body: (
      <>
        <path d="M50 10 L80 74 L20 74 Z" fill="#7B5CF0" />
        <path d="M36 44 L64 44 M28 60 L72 60" stroke="#F2C14E" strokeWidth="7" />
        <circle cx="50" cy="9" r="9" fill="#F2C14E" />
      </>
    ),
  },
  beanie: {
    viewBox: "0 0 100 72", w: 82, left: 9, top: -40, rot: -6,
    body: (
      <>
        <path d="M14 58 C14 28 32 14 50 14 C68 14 86 28 86 58 Z" fill="#2F8F5B" />
        <path d="M30 22 L30 56 M50 14 L50 56 M70 22 L70 56" stroke="#247349" strokeWidth="5" />
        <rect x="9" y="50" width="82" height="18" rx="8" fill="#E9F0F7" />
        <path d="M22 52 V66 M36 52 V66 M50 52 V66 M64 52 V66 M78 52 V66" stroke="#C3CFDD" strokeWidth="4" />
        <circle cx="50" cy="11" r="10" fill="#F7F7F2" />
      </>
    ),
  },
  tiara: {
    viewBox: "0 0 100 60", w: 80, left: 10, top: -30, rot: 0,
    body: (
      <>
        <path d="M8 52 C22 40 36 36 50 36 C64 36 78 40 92 52" fill="none" stroke="#C9D3E6" strokeWidth="7" strokeLinecap="round" />
        <path d="M18 44 C20 30 28 24 34 30 C38 22 44 10 50 6 C56 10 62 22 66 30 C72 24 80 30 82 44" fill="none" stroke="#C9D3E6" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M30 40 C34 32 40 28 44 32 M70 40 C66 32 60 28 56 32" fill="none" stroke="#9AA8C2" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M50 14 L57 24 L50 34 L43 24 Z" fill="#E2559B" stroke="#9E2F68" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="34" cy="30" r="4" fill="#5BC0EB" stroke="#2E7DA8" strokeWidth="2" />
        <circle cx="66" cy="30" r="4" fill="#5BC0EB" stroke="#2E7DA8" strokeWidth="2" />
        <circle cx="50" cy="6" r="3.5" fill="#FFFFFF" stroke="#9AA8C2" strokeWidth="2" />
      </>
    ),
  },
  nightcap: {
    viewBox: "0 0 100 72", w: 86, left: -6, top: -46, rot: -14,
    body: (
      <>
        <path d="M10 60 C20 30 50 6 80 8 C92 10 96 24 92 40 C86 30 76 26 66 30 C56 40 50 52 48 60 Z" fill="#3B5BDB" />
        <circle cx="36" cy="38" r="3.5" fill="#FFE08A" />
        <circle cx="58" cy="22" r="3" fill="#FFE08A" />
        <circle cx="76" cy="18" r="2.5" fill="#FFE08A" />
        <rect x="4" y="54" width="66" height="15" rx="7" fill="#E9F0F7" />
        <circle cx="92" cy="44" r="8" fill="#FFE08A" />
      </>
    ),
  },
  pilgrim: {
    viewBox: "0 0 100 80", w: 76, left: 12, top: -58, rot: -4,
    body: (
      <>
        <rect x="26" y="8" width="48" height="56" rx="4" fill="#2B2B33" />
        <rect x="26" y="44" width="48" height="10" fill="#7A4E2D" />
        <rect x="43" y="42" width="14" height="14" rx="2" fill="none" stroke="#F2C14E" strokeWidth="4" />
        <rect x="8" y="62" width="84" height="10" rx="5" fill="#2B2B33" />
      </>
    ),
  },
};

const FRAMES = {
  bronze: "linear-gradient(135deg, #F3CDA4, #A5622C 55%, #F3CDA4)",
  silver: "linear-gradient(135deg, #FFFFFF, #8E98A5 55%, #EEF1F5)",
  gold: "linear-gradient(135deg, #FFF6D6, #C9962B 55%, #FFF0B8)",
  rainbow: "conic-gradient(#FF5E5E, #FFB347, #FFE45E, #5EDB8A, #5EB8FF, #A77BFF, #FF5E5E)",
  holly: "repeating-conic-gradient(#1E7A46 0deg 22deg, #C8102E 22deg 30deg)",
};

// The hat alone, for item tiles: fills its box.
export function HatIcon({ id, size = 48, style }) {
  const h = HATS[id];
  if (!h) return null;
  return (
    <svg viewBox={h.viewBox} width={size} height={size} aria-hidden="true" style={{ overflow: "visible", ...style }}>
      {h.body}
    </svg>
  );
}

// A frame alone, for item tiles: a ring of the given size.
export function FrameIcon({ id, size = 48 }) {
  const bg = FRAMES[id];
  if (!bg) return null;
  const ring = Math.max(4, Math.round(size * 0.14));
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: "50%",
        background: bg,
        WebkitMask: `radial-gradient(circle, transparent ${size / 2 - ring}px, #000 ${size / 2 - ring + 0.5}px)`,
        mask: `radial-gradient(circle, transparent ${size / 2 - ring}px, #000 ${size / 2 - ring + 0.5}px)`,
      }}
    />
  );
}

// Puts a hat and/or a frame on whatever round face is inside. `ring`: frame
// thickness as a % of the face (the frame sits just outside it).
export function Wear({ hat, frame, ring = 10, children, style }) {
  const h = hat ? HATS[hat] : null;
  const bg = frame ? FRAMES[frame] : null;
  if (!h && !bg) return children;
  return (
    <span className="wear" style={{ position: "relative", display: "inline-flex", flex: "none", ...style }}>
      {bg && (
        <span
          aria-hidden="true"
          style={{ position: "absolute", inset: `-${ring}%`, borderRadius: "50%", background: bg, boxShadow: "0 1px 2px rgba(0,0,0,0.3)" }}
        />
      )}
      <span style={{ position: "relative", display: "inline-flex", borderRadius: "50%" }}>{children}</span>
      {h && (
        <svg
          viewBox={h.viewBox}
          aria-hidden="true"
          style={{
            position: "absolute",
            width: `${h.w}%`,
            left: `${h.left}%`,
            top: `${h.top}%`,
            transform: h.rot ? `rotate(${h.rot}deg)` : undefined,
            overflow: "visible",
            pointerEvents: "none",
            zIndex: 2,
            filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.25))",
          }}
        >
          {h.body}
        </svg>
      )}
    </span>
  );
}

export const HAT_IDS = Object.keys(HATS);
export const FRAME_IDS = Object.keys(FRAMES);
