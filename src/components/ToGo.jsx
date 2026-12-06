import { pointsToGo, toGoText } from "../data/pointsToGo";

// The small "24 to go" line under a total in a score table (see data/pointsToGo.js).
export default function ToGo({ total, target, unit }) {
  const left = pointsToGo(total, target);
  if (left == null) return null;
  return <span className="to-go">{toGoText(left, unit)}</span>;
}
