import { Link } from "react-router-dom";
import PlayHeader from "../../../components/PlayHeader";

const VARIATIONS = [
  { icon: "👥", label: "2-Person", path: "/euchre/2p/setup", soon: false },
  { icon: "🧑‍🤝‍🧑", label: "3-Person", path: "/euchre/3p/setup", soon: false },
  { icon: "♣️", label: "Traditional (2v2)", path: "/euchre/traditional/setup", soon: false },
  { icon: "🃏", label: "15-Card", path: "/euchre/15card/setup", soon: false },
  { icon: "🤝", label: "Pick Your Partner", path: "/euchre/partner/setup", soon: false },
];

export default function EuchreVariationSelect() {
  return (
    <div>
      <PlayHeader suit="black" icon="🌽" title="Euchre" subtitle="Select variation" />
      <div className="game-grid">
        {VARIATIONS.map((v) =>
          v.soon ? (
            <div className="game-tile fam-club disabled" key={v.label}>
              <span className="icon">{v.icon}</span>
              <span>{v.label}</span>
              <span className="soon">Coming soon</span>
            </div>
          ) : (
            <Link className="game-tile fam-club" to={v.path} key={v.label}>
              <span className="icon">{v.icon}</span>
              <span>{v.label}</span>
            </Link>
          )
        )}
      </div>
    </div>
  );
}
