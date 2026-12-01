import { useEffect, useMemo, useState } from "react";
import { subscribeToUsage } from "../data/usageRead";
import { subscribeToPlayers } from "../data/players";
import { summarizeUsage } from "../data/usageSummary";
import { formatLastPlayed } from "../data/format";
import { useIsOwner } from "../data/useIsOwner";
import SkeletonPage from "../components/Skeleton";

// Who opens the app and what they use. Owner only: reached from the Me tab.
export default function Usage() {
  const [events, setEvents] = useState(undefined); // undefined = loading, null = couldn't read
  const [players, setPlayers] = useState([]);
  const owner = useIsOwner();

  useEffect(() => subscribeToUsage(setEvents), []);
  useEffect(() => subscribeToPlayers(setPlayers), []);

  const s = useMemo(() => (events ? summarizeUsage(events, players) : null), [events, players]);

  if (owner === undefined) return <SkeletonPage />;
  if (!owner) return <p className="empty-state">This page is only for the app owner.</p>;

  return (
    <div>
      <h1 className="page-title">
        <span className="suit black">📈</span> Usage
      </h1>

      {events === undefined && <SkeletonPage />}
      {events === null && (
        <div className="card-surface">
          <p className="empty-state">Couldn't read the usage log. The Firestore rules for scorecard_usage need to allow reads.</p>
        </div>
      )}
      {s && s.totalEvents === 0 && (
        <div className="card-surface">
          <p className="empty-state">Nothing logged yet. It starts filling in once people open the updated app.</p>
        </div>
      )}

      {s && s.totalEvents > 0 && (
        <>
          <div className="card-surface">
            <table className="score-table tight">
              <tbody>
                <tr><td>App opens</td><td>{s.opens}</td></tr>
                <tr><td>Opens, last 7 days</td><td>{s.opens7}</td></tr>
                <tr><td>Devices seen</td><td>{s.devices}</td></tr>
              </tbody>
            </table>
          </div>

          <div className="card-surface">
            <h2>By player</h2>
            <table className="score-table tight">
              <thead>
                <tr><th>Player</th><th>Opens</th><th>Views</th><th>Top page</th></tr>
              </thead>
              <tbody>
                {s.people.map((p) => (
                  <tr key={p.playerId || "none"}>
                    <td>
                      {p.name}
                      <span className="cell-sub">{formatLastPlayed(p.last)}</span>
                    </td>
                    <td>{p.opens}</td>
                    <td>{p.views}</td>
                    <td>{p.topPage || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card-surface">
            <h2>Most-used screens</h2>
            <table className="score-table tight">
              <tbody>
                {s.pages.slice(0, 15).map((p) => (
                  <tr key={p.path}><td>{p.path}</td><td>{p.count}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card-surface">
            <h2>Opens per day</h2>
            <table className="score-table tight">
              <tbody>
                {s.days.map((d) => (
                  <tr key={d.day}><td>{d.day}</td><td>{d.count}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
