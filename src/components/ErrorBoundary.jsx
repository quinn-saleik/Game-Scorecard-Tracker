import { Component } from "react";
import { logError } from "../data/errorLog";

// Catches a crash while drawing a screen (including a screen file that failed to
// download because the phone is offline) so the top bar and nav stay usable
// instead of the whole app going blank. Layout keys it by route, so moving to
// another screen resets it.
const LOAD_FAILURE = /dynamically imported module|Importing a module script failed|error loading dynamically/i;

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    logError(error, "react");
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const loadFailure = LOAD_FAILURE.test(String(error?.message || error));
    return (
      <div className="card-surface error-card" role="alert">
        <h2>{loadFailure ? "Couldn't load this screen" : "Something went wrong"}</h2>
        <p>
          {loadFailure
            ? "Check your connection and try again."
            : "Your games and scores are safe. Reloading usually fixes it."}
        </p>
        <div className="btn-row">
          <button type="button" className="btn primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <a className="btn ghost" href="#/">
            Back to games
          </a>
        </div>
      </div>
    );
  }
}
