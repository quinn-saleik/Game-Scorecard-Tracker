import { HatIcon, FrameIcon } from "./ItemArt";

// An achievement's emoji, or the drawing for a hat or frame that was unlocked.
export default function BadgeArt({ badge, size = 22 }) {
  if (badge.art?.kind === "hat") return <HatIcon id={badge.art.id} size={size} style={{ verticalAlign: "middle" }} />;
  if (badge.art?.kind === "frame") return <span style={{ verticalAlign: "middle", display: "inline-flex" }}><FrameIcon id={badge.art.id} size={size} /></span>;
  return badge.emoji;
}
