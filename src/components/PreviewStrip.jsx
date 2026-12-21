import { previewOn, setPreview } from "../data/seasonal";

// Shown only on the owner's device while previewing the Christmas Eve drop.
export default function PreviewStrip() {
  if (!previewOn()) return null;
  return (
    <div className="preview-strip" role="status">
      <span>Preview of the Dec 24 winter theme, all items unlocked (only you see this)</span>
      <button
        type="button"
        className="btn ghost small"
        onClick={() => {
          setPreview(false);
          window.location.hash = "#/me";
          window.location.reload();
        }}
      >
        Exit
      </button>
    </div>
  );
}
