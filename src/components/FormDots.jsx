// Last few results as dots: gold = win, hollow = not this time. Deliberately no
// red or "loss" styling, just a quiet shape so a streak is easy to spot.
export default function FormDots({ results }) {
  if (!results.length) return "—";
  const wins = results.filter((r) => r.won).length;
  return (
    <span className="form-dots" title={`Last ${results.length}: ${wins} win${wins === 1 ? "" : "s"}`} aria-label={`Last ${results.length} games, ${wins} won`}>
      {results.map((r) => (
        <span key={r.id} className={r.won ? "fd-win" : "fd-no"} />
      ))}
    </span>
  );
}
