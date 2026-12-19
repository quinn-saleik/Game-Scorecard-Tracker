import { lazy, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import { migrateToFavoritesIfNeeded } from "./data/favoritesMigration";

// Code-split everything except Home: a given visit only ever plays one game,
// so there's no reason to ship every game's Setup/Play bundle up front.
// Layout's <Suspense> around <Outlet/> covers the load gap.
const Players = lazy(() => import("./pages/Players"));
const Me = lazy(() => import("./pages/Me"));
const WhatsNew = lazy(() => import("./pages/WhatsNew"));
const PlayerDetail = lazy(() => import("./pages/PlayerDetail"));
const Stats = lazy(() => import("./pages/Stats"));
const Wrapped = lazy(() => import("./pages/Wrapped"));
const HallOfFame = lazy(() => import("./pages/HallOfFame"));
const Recap = lazy(() => import("./pages/Recap"));
const GameHistoryDetail = lazy(() => import("./pages/GameHistoryDetail"));
const Feedback = lazy(() => import("./pages/Feedback"));
const Usage = lazy(() => import("./pages/Usage"));
const MyLook = lazy(() => import("./pages/MyLook"));
const Errors = lazy(() => import("./pages/Errors"));
const Flip7Setup = lazy(() => import("./pages/games/flip7/Flip7Setup"));
const Flip7Play = lazy(() => import("./pages/games/flip7/Flip7Play"));
const OhHeckSetup = lazy(() => import("./pages/games/oh-heck/OhHeckSetup"));
const OhHeckPlay = lazy(() => import("./pages/games/oh-heck/OhHeckPlay"));
const EuchreVariationSelect = lazy(() => import("./pages/games/euchre/EuchreVariationSelect"));
const TwoPlayerSetup = lazy(() => import("./pages/games/euchre/TwoPlayerSetup"));
const TwoPlayerPlay = lazy(() => import("./pages/games/euchre/TwoPlayerPlay"));
const ThreePlayerSetup = lazy(() => import("./pages/games/euchre/ThreePlayerSetup"));
const ThreePlayerPlay = lazy(() => import("./pages/games/euchre/ThreePlayerPlay"));
const TraditionalSetup = lazy(() => import("./pages/games/euchre/TraditionalSetup"));
const TraditionalPlay = lazy(() => import("./pages/games/euchre/TraditionalPlay"));
const Euchre15Setup = lazy(() => import("./pages/games/euchre/Euchre15Setup"));
const Euchre15Play = lazy(() => import("./pages/games/euchre/Euchre15Play"));
const PartnerSetup = lazy(() => import("./pages/games/euchre/PartnerSetup"));
const PartnerPlay = lazy(() => import("./pages/games/euchre/PartnerPlay"));
const BadgeAudit = lazy(() => import("./pages/BadgeAudit"));
const OtherSetup = lazy(() => import("./pages/games/other/OtherSetup"));
const OtherPlay = lazy(() => import("./pages/games/other/OtherPlay"));
const CatchphraseSetup = lazy(() => import("./pages/games/catchphrase/CatchphraseSetup"));
const CatchphrasePlay = lazy(() => import("./pages/games/catchphrase/CatchphrasePlay"));
const ThirtyOneSetup = lazy(() => import("./pages/games/thirty-one/ThirtyOneSetup"));
const ThirtyOnePlay = lazy(() => import("./pages/games/thirty-one/ThirtyOnePlay"));
const RoyalRumSetup = lazy(() => import("./pages/games/royal-rum/RoyalRumSetup"));
const RoyalRumPlay = lazy(() => import("./pages/games/royal-rum/RoyalRumPlay"));
const GolfSetup = lazy(() => import("./pages/games/golf/GolfSetup"));
const GolfPlay = lazy(() => import("./pages/games/golf/GolfPlay"));
const SecretHitlerSetup = lazy(() => import("./pages/games/secret-hitler/SecretHitlerSetup"));
const SecretHitlerPlay = lazy(() => import("./pages/games/secret-hitler/SecretHitlerPlay"));
const DutchBlitzSetup = lazy(() => import("./pages/games/dutch-blitz/DutchBlitzSetup"));
const DutchBlitzPlay = lazy(() => import("./pages/games/dutch-blitz/DutchBlitzPlay"));
const NertzSetup = lazy(() => import("./pages/games/nertz/NertzSetup"));
const NertzPlay = lazy(() => import("./pages/games/nertz/NertzPlay"));
const CodenamesSetup = lazy(() => import("./pages/games/codenames/CodenamesSetup"));
const CodenamesPlay = lazy(() => import("./pages/games/codenames/CodenamesPlay"));
const EgyptianRatscrewSetup = lazy(() => import("./pages/games/egyptian-ratscrew/EgyptianRatscrewSetup"));
const EgyptianRatscrewPlay = lazy(() => import("./pages/games/egyptian-ratscrew/EgyptianRatscrewPlay"));
const SkipBoSetup = lazy(() => import("./pages/games/skip-bo/SkipBoSetup"));
const SkipBoPlay = lazy(() => import("./pages/games/skip-bo/SkipBoPlay"));
const Phase10Setup = lazy(() => import("./pages/games/phase-10/Phase10Setup"));
const Phase10Play = lazy(() => import("./pages/games/phase-10/Phase10Play"));

function App() {
  // Runs once per app load; the migration is per-player idempotent (only
  // players with old group memberships and no `favoriteIds` yet are touched
  // — see data/favoritesMigration.js), so this is safe on every load.
  useEffect(() => {
    migrateToFavoritesIfNeeded();
  }, []);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/me" element={<Me />} />
        <Route path="/whats-new" element={<WhatsNew />} />
        <Route path="/players" element={<Players />} />
        <Route path="/players/:playerId" element={<PlayerDetail />} />
        <Route path="/stats" element={<Stats />} />
        {/* Unlinked — which badges has anyone earned? */}
        <Route path="/badges-audit" element={<BadgeAudit />} />
        <Route path="/wrapped" element={<Wrapped />} />
        <Route path="/wrapped/:year" element={<Wrapped />} />
        {/* Unlinked — lets the owner test Wrapped before Nov 26 (data/wrappedGate.js). */}
        <Route path="/wrapped/preview" element={<Wrapped preview />} />
        <Route path="/hall-of-fame" element={<HallOfFame />} />
        <Route path="/recap/:sessionId" element={<Recap />} />
        <Route path="/history/:sessionId" element={<GameHistoryDetail />} />
        {/* Not in the nav bar on purpose — see src/pages/Feedback.jsx. */}
        <Route path="/feedback" element={<Feedback />} />
        <Route path="/usage" element={<Usage />} />
        <Route path="/look" element={<MyLook />} />
        <Route path="/errors" element={<Errors />} />
        <Route path="/flip7/setup" element={<Flip7Setup />} />
        <Route path="/flip7/play/:sessionId" element={<Flip7Play />} />
        <Route path="/oh-heck/setup" element={<OhHeckSetup />} />
        <Route path="/oh-heck/play/:sessionId" element={<OhHeckPlay />} />
        <Route path="/euchre" element={<EuchreVariationSelect />} />
        <Route path="/euchre/2p/setup" element={<TwoPlayerSetup />} />
        <Route path="/euchre/2p/play/:sessionId" element={<TwoPlayerPlay />} />
        <Route path="/euchre/3p/setup" element={<ThreePlayerSetup />} />
        <Route path="/euchre/3p/play/:sessionId" element={<ThreePlayerPlay />} />
        <Route path="/euchre/traditional/setup" element={<TraditionalSetup />} />
        <Route path="/euchre/traditional/play/:sessionId" element={<TraditionalPlay />} />
        <Route path="/euchre/15card/setup" element={<Euchre15Setup />} />
        <Route path="/euchre/15card/play/:sessionId" element={<Euchre15Play />} />
        <Route path="/euchre/partner/setup" element={<PartnerSetup />} />
        <Route path="/euchre/partner/play/:sessionId" element={<PartnerPlay />} />
        <Route path="/other/setup" element={<OtherSetup />} />
        <Route path="/other/setup/:gameId" element={<OtherSetup />} />
        <Route path="/other/play/:sessionId" element={<OtherPlay />} />
        <Route path="/catchphrase/setup" element={<CatchphraseSetup />} />
        <Route path="/catchphrase/play/:sessionId" element={<CatchphrasePlay />} />
        <Route path="/thirty-one/setup" element={<ThirtyOneSetup />} />
        <Route path="/thirty-one/play/:sessionId" element={<ThirtyOnePlay />} />
        <Route path="/royal-rum/setup" element={<RoyalRumSetup />} />
        <Route path="/royal-rum/play/:sessionId" element={<RoyalRumPlay />} />
        <Route path="/golf/setup" element={<GolfSetup />} />
        <Route path="/golf/play/:sessionId" element={<GolfPlay />} />
        <Route path="/secret-hitler/setup" element={<SecretHitlerSetup />} />
        <Route path="/secret-hitler/play/:sessionId" element={<SecretHitlerPlay />} />
        <Route path="/dutch-blitz/setup" element={<DutchBlitzSetup />} />
        <Route path="/dutch-blitz/play/:sessionId" element={<DutchBlitzPlay />} />
        <Route path="/nertz/setup" element={<NertzSetup />} />
        <Route path="/nertz/play/:sessionId" element={<NertzPlay />} />
        <Route path="/codenames/setup" element={<CodenamesSetup />} />
        <Route path="/codenames/play/:sessionId" element={<CodenamesPlay />} />
        <Route path="/egyptian-ratscrew/setup" element={<EgyptianRatscrewSetup />} />
        <Route path="/egyptian-ratscrew/play/:sessionId" element={<EgyptianRatscrewPlay />} />
        <Route path="/skip-bo/setup" element={<SkipBoSetup />} />
        <Route path="/skip-bo/play/:sessionId" element={<SkipBoPlay />} />
        <Route path="/phase-10/setup" element={<Phase10Setup />} />
        <Route path="/phase-10/play/:sessionId" element={<Phase10Play />} />
      </Route>
    </Routes>
  );
}

export default App;
