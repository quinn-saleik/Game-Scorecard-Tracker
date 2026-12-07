import { useEffect, useMemo, useState } from "react";
import { subscribeToErrors } from "../data/errorRead";
import { subscribeToPlayers } from "../data/players";
import { summarizeErrors } from "../data/errorLogLogic";
import { formatLastPlayed } from "../data/format";
import { useIsOwner } from "../data/useIsOwner";
import SkeletonPage from "../components/Skeleton";

// Crashes reported from people's phones, one row per distinct problem. Owner only:
// reached from the Me tab.
export default function Errors() {
  const [events, setEvents] = useState(undefined); // undefined = loading, null = couldn't read
  const [players, setPlayers] = useState([]);
  const owner = useIsOwner();

  useEffect(() => subscribeToErrors(setEvents), []);
  useEffect(() => subscribeToPlayers(setPlayers), []);

  const rows = useMemo(() => (events ? summarizeErrors(events, players) : null), [events, players]);

  if (owner === undefined) return <SkeletonPage />;
  if (!owner) return <p className="empty-state">This page is only for the app owner.</p>;

  return (
    <div>
      <h1 className="page-title">
        <span className="suit black">🛠️</span> Errors
      </h1>

      {events === undefined && <SkeletonPage />}
      {events === null && (
        <div className="card-surface">
          <p className="empty-state">Couldn't read the error log. The Firestore rules for scorecard_errors need to allow reads.</p>
        </div>
      )}
      {rows && rows.length === 0 && (
        <div className="card-surface">
          <p className="empty-state">No errors reported. Crashes on anyone's phone will show up here.</p>
        </div>
      )}
      {rows &&
        rows.map((r) => (
          <div className="card-surface error-row" key={r.fp}>
            <h2>{r.message}</h2>
            <p className="cell-sub">
              {r.count} {r.count === 1 ? "time" : "times"} · {r.count7} in the last 7 days · {r.devices}{" "}
              {r.devices === 1 ? "device" : "devices"} · last {formatLastPlayed(r.last)}
            </p>
            <p className="cell-sub">
              {r.page || "unknown screen"} · build {r.build || "?"}
              {r.people.length > 0 && ` · ${r.people.join(", ")}`}
            </p>
            {r.stack && (
              <details>
                <summary>Details</summary>
                <pre className="error-stack">{r.stack}</pre>
              </details>
            )}
          </div>
        ))}
    </div>
  );
}
