import { useEffect, useRef, useState } from "react";
import { clampCrop, fileToPlayerPhoto, MAX_ZOOM } from "../data/photo";

const VIEW = 260; // the circle, in px

// After picking a photo: drag to move it, pinch / slider / scroll to zoom,
// inside the same circle it will show in. "Use photo" makes the small
// square image (data/photo.js) and hands it to onDone.
export default function PhotoCropper({ file, onDone, onCancel }) {
  const [img, setImg] = useState(null); // { url, w, h }
  const [crop, setCrop] = useState(null); // { zoom, cx, cy }
  const [saving, setSaving] = useState(false);
  const pointers = useRef(new Map());
  const pinch = useRef(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      setImg({ url, w: im.naturalWidth, h: im.naturalHeight });
      setCrop(clampCrop({ w: im.naturalWidth, h: im.naturalHeight }));
    };
    im.onerror = () => {
      alert("Couldn't read that image.");
      onCancel();
    };
    im.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const box = img && crop ? clampCrop({ w: img.w, h: img.h, ...crop }) : null;
  const scale = box ? VIEW / box.side : 1;

  function update(next) {
    setCrop((c) => clampCrop({ w: img.w, h: img.h, ...c, ...next }));
  }

  function onPointerDown(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: box.zoom };
    }
  }
  function onPointerMove(e) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !box) return;
    const now = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, now);
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      update({ zoom: pinch.current.zoom * (d / pinch.current.dist) });
    } else if (pointers.current.size === 1) {
      update({ cx: box.cx - (now.x - prev.x) / scale, cy: box.cy - (now.y - prev.y) / scale });
    }
  }
  function onPointerUp(e) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }
  function onWheel(e) {
    if (!box) return;
    update({ zoom: box.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1) });
  }

  async function use() {
    setSaving(true);
    try {
      onDone(await fileToPlayerPhoto(file, box));
    } catch (err) {
      alert(err.message);
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crop your photo"
      style={{ position: "fixed", inset: 0, zIndex: 9500, background: "rgba(16, 22, 31, 0.8)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
    >
      <div className="card-surface" style={{ maxWidth: 340, width: "100%", margin: 0, textAlign: "center" }}>
        <h2 style={{ marginTop: 0 }}>Move and zoom</h2>
        <div
          className="crop-view"
          style={{ width: VIEW, height: VIEW }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
        >
          {box && (
            <img
              src={img.url}
              alt=""
              draggable={false}
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: img.w * scale,
                height: img.h * scale,
                maxWidth: "none",
                transform: `translate(${VIEW / 2 - box.cx * scale}px, ${VIEW / 2 - box.cy * scale}px)`,
              }}
            />
          )}
        </div>
        <label className="crop-zoom">
          <span>Zoom</span>
          <input
            type="range"
            min="1"
            max={MAX_ZOOM}
            step="0.01"
            value={box ? box.zoom : 1}
            onChange={(e) => update({ zoom: Number(e.target.value) })}
            disabled={!box}
          />
        </label>
        <div className="btn-row" style={{ justifyContent: "center" }}>
          <button type="button" className="btn primary" onClick={use} disabled={!box || saving}>
            {saving ? "Saving…" : "Use photo"}
          </button>
          <button type="button" className="btn ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
