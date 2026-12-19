// "Last 3 months | All time" switch for the Hall of Fame (data/hofPeriod.js).
// Reuses the Favorites/Everyone pill styling.
import { useHofPeriod } from "../data/hofPeriod";

const OPTIONS = [
  ["3mo", "Last 3 months"],
  ["all", "All time"],
];

export default function PeriodToggle() {
  const [period, setPeriod] = useHofPeriod();
  return (
    <div className="scope-toggle" role="group" aria-label="Time period">
      {OPTIONS.map(([value, label]) => (
        <button key={value} type="button" className={period === value ? "on" : ""} aria-pressed={period === value} onClick={() => setPeriod(value)}>
          {label}
        </button>
      ))}
    </div>
  );
}
