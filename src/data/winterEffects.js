// Falling snowflakes drawn with canvas-confetti (emoji shapes), used by the
// Christmas greeting and the snow-burst on the tree in the top bar.
// Respects Settings > Feel > Animations and the phone's reduce-motion.
import confetti from "canvas-confetti";
import { motionEnabled } from "./preferences";

const Z = 9100; // above the greeting (9000), below the winner reveal (9999)

export function snowBurst(ms = 1500) {
  if (!motionEnabled()) return;
  try {
    const flake = confetti.shapeFromText({ text: "❄️", scalar: 2 });
    const end = Date.now() + ms;
    const rand = (a, b) => a + Math.random() * (b - a);
    (function frame() {
      for (let i = 0; i < 2; i++) {
        confetti({
          particleCount: 1,
          startVelocity: 0,
          ticks: 260,
          origin: { x: Math.random(), y: rand(-0.15, 0.1) },
          shapes: [flake],
          scalar: rand(1, 2),
          gravity: rand(0.35, 0.6),
          drift: rand(-0.5, 0.5),
          flat: true,
          zIndex: Z,
          disableForReducedMotion: true,
        });
      }
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  } catch {
    /* effects are decoration only */
  }
}
