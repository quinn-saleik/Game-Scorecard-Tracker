// A different visual for each reaction, drawn with canvas-confetti (emoji shapes).
//   celebrate 🎉  confetti burst
//   clap      👏  hands pop up from the bottom
//   fire      🔥  flames rain down
//   wow       😱  faces burst out from the middle
//   ouch      💀  skulls drift slowly down
// All of them respect Settings > Feel > Animations and the phone's reduce-motion.
import confetti from "canvas-confetti";
import { motionEnabled } from "./preferences";

// Plain description of each effect (also what the unit test checks).
export const EFFECTS = {
  celebrate: { kind: "confetti" },
  clap: { kind: "emoji-burst", emoji: "👏", from: "bottom" },
  fire: { kind: "emoji-rain", emoji: "🔥", ms: 1500 },
  wow: { kind: "emoji-burst", emoji: "😱", from: "center" },
  ouch: { kind: "emoji-rain", emoji: "💀", ms: 1800, slow: true },
};

const Z = 9001; // above the page and banners, below the winner reveal

function shape(emoji, scalar) {
  try {
    return confetti.shapeFromText({ text: emoji, scalar });
  } catch {
    return "circle";
  }
}

export function playReactionEffect(type) {
  if (!motionEnabled()) return;
  const fx = EFFECTS[type] || EFFECTS.celebrate;
  try {
    if (fx.kind === "confetti") {
      confetti({ particleCount: 110, spread: 85, origin: { y: 0.25 }, zIndex: Z, colors: ["#ffd23f", "#2b4aa8", "#ff4d6d", "#f3f6ff"] });
      return;
    }
    const scalar = 3;
    const shapes = [shape(fx.emoji, scalar)];
    const common = { shapes, scalar, flat: true, zIndex: Z, disableForReducedMotion: true };
    if (fx.kind === "emoji-burst") {
      const origin = fx.from === "bottom" ? { x: 0.5, y: 1 } : { x: 0.5, y: 0.45 };
      confetti({
        ...common,
        particleCount: fx.from === "bottom" ? 18 : 14,
        spread: fx.from === "bottom" ? 70 : 360,
        angle: fx.from === "bottom" ? 90 : 90,
        startVelocity: fx.from === "bottom" ? 55 : 28,
        gravity: fx.from === "bottom" ? 0.9 : 0.6,
        ticks: 110,
        origin,
      });
      return;
    }
    // emoji-rain: a few drop in from the top edge for a moment
    const end = Date.now() + fx.ms;
    const tick = () => {
      confetti({
        ...common,
        particleCount: 2,
        angle: 270,
        spread: 40,
        startVelocity: fx.slow ? 6 : 14,
        gravity: fx.slow ? 0.35 : 0.9,
        drift: fx.slow ? (Math.random() - 0.5) * 1.2 : 0,
        ticks: fx.slow ? 320 : 220,
        origin: { x: Math.random(), y: -0.08 },
      });
      if (Date.now() < end) setTimeout(tick, fx.slow ? 160 : 90);
    };
    tick();
  } catch {
    /* canvas not available: the banner still shows */
  }
}
