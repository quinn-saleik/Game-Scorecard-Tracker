// App-wide little touches, installed once from Layout:
//  - a soft tap vibration when a button, tile or chip is pressed
//  - a quick "bump" on a score cell when its number changes (so you notice a
//    total moving, including when someone else's phone updates it)
// The bump is a CSS animation, so the Settings > Feel > Animations switch and
// the phone's reduce-motion setting turn it off without any code here.
import { haptic } from "./haptics";

const TAP_TARGETS = "button, .btn, .game-tile, .tile-star, .player-chip, a.icon-btn";

export function installMicroMotion() {
  if (typeof document === "undefined") return () => {};

  const onClick = (e) => {
    const el = e.target?.closest?.(TAP_TARGETS);
    if (el && !el.disabled) haptic("tap");
  };
  document.addEventListener("click", onClick, true);

  // React rewrites a text node in place when a number changes (characterData);
  // a freshly drawn row is new nodes (childList), so first paint doesn't bump.
  const bump = (td) => {
    td.classList.remove("num-bump");
    void td.offsetWidth; // restart the animation
    td.classList.add("num-bump");
  };
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type !== "characterData") continue;
      const td = m.target.parentElement?.closest?.("td");
      if (td && td.closest(".score-table") && (m.oldValue ?? "") !== m.target.data) bump(td);
    }
  });
  observer.observe(document.body, { subtree: true, characterData: true, characterDataOldValue: true });

  return () => {
    document.removeEventListener("click", onClick, true);
    observer.disconnect();
  };
}
