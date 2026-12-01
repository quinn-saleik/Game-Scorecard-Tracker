// Small helpers for round-by-round score entry, installed once from Layout and
// only active on game screens (<main data-screen="play">):
//  - the keyboard's Enter key becomes "Next" and jumps to the next player's box
//    (and "Done" on the last one, which submits the round as usual)
const FIELD = 'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([disabled])';

function fieldsOf(el) {
  const form = el.closest("form");
  if (!form || !el.closest('[data-screen="play"]')) return null;
  return [...form.querySelectorAll(FIELD)].filter((f) => f.offsetParent !== null);
}

export function installPlayAssist() {
  if (typeof document === "undefined") return () => {};

  const onFocusIn = (e) => {
    const el = e.target;
    if (!el.matches?.(FIELD)) return;
    const list = fieldsOf(el);
    if (!list || list.length < 2) return;
    el.enterKeyHint = list.indexOf(el) < list.length - 1 ? "next" : "done";
  };
  const onKeyDown = (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    const el = e.target;
    if (!el.matches?.(FIELD)) return;
    const list = fieldsOf(el);
    if (!list) return;
    const i = list.indexOf(el);
    if (i >= 0 && i < list.length - 1) {
      e.preventDefault();
      list[i + 1].focus();
      list[i + 1].select?.();
    }
  };
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("keydown", onKeyDown);
  return () => {
    document.removeEventListener("focusin", onFocusIn);
    document.removeEventListener("keydown", onKeyDown);
  };
}
