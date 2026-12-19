// Turns a picked image File into a small square data: URI, stored directly
// on the player's Firestore doc. No Firebase Storage bucket to set up this
// way — the whole app already runs on Firestore alone. Crop is a square:
// centered by default, or the part picked in the crop pop-up
// (components/PhotoCropper.jsx). Resized down aggressively since
// it's rendered as a ~40px circle everywhere and Firestore caps a document
// at 1MB.
const OUTPUT_SIZE = 160;
const JPEG_QUALITY = 0.82;

// Keeps a crop inside the picture. `zoom` 1 = the largest square that fits;
// (cx, cy) = the square's center in image pixels. Returns the square to cut.
export function clampCrop({ w, h, zoom = 1, cx = w / 2, cy = h / 2 }) {
  const z = Math.min(MAX_ZOOM, Math.max(1, zoom || 1));
  const side = Math.min(w, h) / z;
  const half = side / 2;
  const x = Math.min(w - half, Math.max(half, cx));
  const y = Math.min(h - half, Math.max(half, cy));
  return { zoom: z, side, cx: x, cy: y, sx: x - half, sy: y - half };
}
export const MAX_ZOOM = 4;

// `crop`: { zoom, cx, cy } from the crop pop-up; leave it out for a centered square.
export function fileToPlayerPhoto(file, crop) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please pick an image file."));
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const { side, sx, sy } = clampCrop({ w: img.width, h: img.height, ...crop });

        const canvas = document.createElement("canvas");
        canvas.width = OUTPUT_SIZE;
        canvas.height = OUTPUT_SIZE;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

        resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read that image."));
    };
    img.src = url;
  });
}
