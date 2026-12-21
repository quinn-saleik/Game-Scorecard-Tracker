import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useWhoamiId } from "../data/whoami";
import { useBannerSlot, BANNER_PRIORITY } from "../data/bannerSlot";
import { dropLive } from "../data/seasonal";
import { useUnlockCount, lookIntroSeen, markLookIntroSeen } from "../data/looks";
import { HatIcon } from "./ItemArt";

// The surprise reveal for hats and frames: once per device, the first time
// someone who has picked who they are opens the app after the drop. On Dec 24
// and 25 the holiday greeting carries this news instead (and marks it seen), unless it was already seen.
export default function LookIntro() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const whoamiId = useWhoamiId();
  const [closed, setClosed] = useState(false);
  const eligible = dropLive() && !!whoamiId && !closed && !lookIntroSeen();
  const count = useUnlockCount(whoamiId, eligible);
  const wanted = eligible && count !== null && !pathname.includes("/play/") && pathname !== "/look";
  const show = useBannerSlot("lookIntro", BANNER_PRIORITY.lookIntro, wanted);

  useEffect(() => {
    if (show) markLookIntroSeen();
  }, [show]);

  if (!show) return null;
  const close = () => setClosed(true);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New: hats and frames"
      onClick={close}
      style={{ position: "fixed", inset: 0, zIndex: 9000, background: "rgba(16, 22, 31, 0.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
    >
      <div className="card-surface" style={{ maxWidth: 340, width: "100%", margin: 0, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "center", gap: 10, paddingTop: 6 }}>
          <HatIcon id="santa" size={48} />
          <HatIcon id="crown" size={48} />
          <HatIcon id="party" size={48} />
        </div>
        <h2 style={{ margin: "12px 0 6px" }}>New: hats and frames</h2>
        <p style={{ margin: "0 0 18px", color: "var(--muted)" }}>{count > 0 ? `You've earned ${count}. Try one on.` : "Earn them by playing."}</p>
        <div className="btn-row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              close();
              navigate("/look");
            }}
          >
            See my look
          </button>
          <button type="button" className="btn ghost" onClick={close}>
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
