// App-wide little touches, installed once from Layout:
//  - a quick "bump" on a score cell when its number changes (so you notice a
//    total moving, including when someone else's phone updates it)
// The bump is a CSS animation, so the Settings > Feel > Animations switch and
// the phone's reduce-motion setting turn it off without any code here.

export function installMicroMotion() {
  if (typeof document === "undefined") return () => {};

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
    observer.disconnect();
  };
}
