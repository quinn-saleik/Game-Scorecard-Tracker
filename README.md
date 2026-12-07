# Scorecard

A family card-game score tracker: pick a game, pick players, keep score, see stats. Built with React + Vite, synced live across devices with Firebase Firestore, deployed free on GitHub Pages. No login — anyone with the site link plays.

Beyond scorekeeping: achievement badges, a Hall of Fame, per-player/per-game stats, a big-screen TV mode built for phones, post-game recap with confetti + one-tap rematch, and free-text notes on any past game.

## Games in this build

| Game | Players | Notes |
|---|---|---|
| Oh Heck! | 3+ | Bidding trick-taking, see rules below |
| Flip7 | 2+ | Push-your-luck card game |
| Euchre — 2-player | exactly 2 | See rules below |
| Euchre — 3-player | exactly 3 | See rules below |
| Euchre — Traditional (2v2) | exactly 4 (2 teams) | See rules below, includes team shuffler |
| Euchre — 15-card | exactly 4 (2 teams) | Trump-suit + bid-winner entry, includes team shuffler |
| Euchre — Pick your partner | 3+ | Bidder calls a partner (or goes alone); trump calling with a once-per-game Hi-No/Lo-No |
| Royal Rum | 2+ | Counts down (lower score wins) |
| Catchphrase | 2+ (2 teams, any size) | |
| 31 | 2+ | |
| Golf | 2-6 | Counts down; negative hole scores supported (e.g. a hole-in-one at -4 or lower) |
| Secret Hitler | 5-10 | |
| Dutch Blitz | 2-4 | |
| Nertz | 2-6 | |
| Codenames | 4+ (2 teams, any size) | |
| Egyptian Ratscrew | 2+ | |
| Skip-Bo | 2+ | |
| Phase 10 | 2+ | Counts down |
| Other (custom) | 2+ | Make up any game — name, icon, scoring direction, optional target, bid tracking — save it once and it gets its own Home tile for everyone from then on |

Every game's Play screen has an entry into **TV mode** — a fullscreen, always-dark scoreboard meant to be propped up and read from across the room (or held up in portrait, which is what it's mainly tuned for). Rows fill the whole screen with no scrolling and auto-scale their text to however many players are in the game; past 5 players in landscape it splits into two columns.

### Oh Heck! rules as implemented
- Config at game start: starting card count (default 8), and a bid-rule toggle — **Traditional** (dealer can't bid the number that would make total bids exactly equal the cards dealt) or **Bang 'em** (no restriction, bids just labeled over/under/even).
- Round progression: down to 1 card, the 1-card round is played twice, then back up to the starting count, then the game ends (e.g. 5→4→3→2→1→1→2→3→4→5).
- Dealer rotates one seat per round in the order players were selected at setup; bidding goes in turn order starting left of the dealer, dealer bids last.
- Scoring: hit your bid exactly → bid + 10. Miss it → however many tricks you actually won, no bonus.
- Bids and tricks are written live to the shared game session as they're entered, so every device watching (including TV mode) sees the same in-progress state, not just the device doing the scoring.
- Like Flip7, the final round's win doesn't lock in until you tap "Confirm winner & finish" — there's an undo-last-round option first.

### Euchre rules as implemented
- **2-player**: pick 2 players (order sets who deals first), configurable win threshold (default 50). Every hand splits a fixed 12 points/tricks between the two — enter only the caller's raw points taken (0-12) and the app computes both deltas automatically (`caller: points >= 7 ? points : -7`, `other: 12 - points`). Dealer alternates automatically each hand.
- **3-player**: pick 3 players, configurable starting score (default 15, counts down). Each hand, every player gets an outcome: 1-5 points taken (subtracted from their score) or **SET** (+5, moves them further from the goal). First to 0 or below wins.
- **Traditional (2v2)**: tap players to assign Team 1 / Team 2 (2 each, or use the 🎲 Shuffle teams button), configurable win threshold (default 10). Each hand you enter each team's points, added cumulatively to a shared team score. The winning team's individual players each get credited with a win in Stats, same as every other game.
- **15-card**: exactly 4 players, 2 teams (assign or shuffle, same as Traditional). Each hand: call the trump suit, enter who won the bid and for how much, then just the bid-winning team's tricks won — the app derives the rest.
- **Pick your partner**: 3 or more players, no fixed teams. Each hand: the bidder calls trump (a suit, or a once-per-game Hi-No/Lo-No — no trump, high or low card wins each trick) and their bid amount, then how many tricks they actually took (score = tricks if they made their bid, negative the bid if they didn't), then who their partner was (or that they went alone, credited with the bidder's own score), then one shared entry for everyone else's trick count.

## Achievements, Hall of Fame, and stats

- **Achievement badges** (23 total, shown on each player's page, locked/unlocked): career milestones (first win, win streaks, games played, games tried) plus game-specific ones built from real round-by-round data — Went Alone / Lone Wolf / Solo Streak (Pick Your Partner), Perfect Game / Zero Hero / Nil Streak (10+ hit zero-bids in one game, Oh Heck!), Untouchable / Survivor / Double Trouble (same-round set) / Comeback Kid (3-player Euchre), Shutout (Traditional Euchre), Skunked (2-player Euchre), Big Flip (Flip7), Iron Man / Clean Sweep (games in a single day), Camera Ready (full profile personalization — color + avatar + photo).
- **Hall of Fame** (`/hall-of-fame`): all-time records across the whole roster — most games played, most wins, longest win streak ever, Euchre Royalty (combined wins across every Euchre variant), Flip7 High Score (best single round, not final total), Table Regular (most distinct opponents played with), Rivalry (the most-frequent opponent pair, with each one's head-to-head win tally), and Biggest Achiever (whoever has unlocked the most achievement badges).
- **Per-player stats** (`/players/:id`): overview numbers, current/longest win streak, then a game-by-game breakdown (games played, win %, average score, best score — direction-aware, so a 3-player Euchre "best" is the lowest finish) for every game that player has history in.
- **Stats page** (`/stats`): roster-wide play counts and favorite games; `/hall-of-fame` and each player's own page cover the record-keeping above.
- **Game notes**: any past game's scorecard (`/history/:sessionId`) has a free-text notes field — a casual, unstructured "anything worth remembering about this one?" box, not part of any stat.
- **Fixing a wrong winner**: any completed game's scorecard has an "✎ Edit winner" control — tap to select who actually won, no reason needed. Winner selection is manual everywhere in this app (scores never auto-decide a winner), so this is also how to correct a game recorded under the wrong rule or a plain misclick at the table.
- **Post-game recap**: confetti, final standings, and a one-tap "Rematch — same players" button that starts a fresh session with the same roster and settings.

## One-time setup (~15 minutes)

### 1. Create the GitHub repo

1. Create a new repo on GitHub (public or private — private works fine with Pages on a paid plan; public is free either way).
2. Push this code:
   ```
   git init
   git add .
   git commit -m "Initial scorecard app"
   git branch -M main
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

### 2. Create a Firebase project (free)

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → **Add project** → name it (e.g. `family-scorecard`) → skip Google Analytics (not needed).
2. In the project, click **Build → Firestore Database → Create database** → start in **production mode** → pick any region close to you.
3. Click **Build → Authentication → Get started** → enable the **Anonymous** sign-in provider. (This lets the app quietly sign everyone in behind the scenes — no login screen — just so Firestore's security rules can require *some* authenticated session.)
4. Go to **Project settings** (gear icon) → **Your apps** → click the `</>` web icon → register an app (any nickname) → copy the `firebaseConfig` values shown.
5. In **Firestore Database → Rules**, paste the contents of `firestore.rules` from this repo and click **Publish**.

### 3. Wire the Firebase config into the app

You need the config in two places:

**For local development:** copy `.env.example` to `.env` and fill in the values from step 2.4.

**For the deployed site:** GitHub Actions builds the site, so the values need to be GitHub repo secrets, not just in your local `.env` (which is gitignored and never gets pushed). In your GitHub repo: **Settings → Secrets and variables → Actions → New repository secret**, and add each of these six secrets with the matching value from your Firebase config:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### 4. Turn on GitHub Pages

**Settings → Pages → Build and deployment → Source: GitHub Actions.**

That's it — the workflow in `.github/workflows/deploy.yml` already builds and deploys on every push to `main`. Push (or re-run the workflow from the **Actions** tab) and your site will be live at `https://<your-username>.github.io/<repo-name>/`.

## Local development

```
npm install
npm run dev
```

Requires `.env` to be filled in (step 3 above) for the app to talk to Firestore.

## How data is structured

- **`players`** collection — one doc per player (`{ name, firstName, lastName, active, color, avatar, photo, groupIds }`). Added from the Me page (or the Setup screen's inline "add a player") — first + last name required; exact-duplicate names are blocked. No seeded roster — the app starts with an empty player list. "Removing" a player just flips `active: false` so past game stats still resolve their name. Each player can be given a color, an emoji avatar, and/or a photo (photo takes over from the emoji wherever they're shown), plus any number of `groupIds` — see "Who am I, the Me page, and groups" below.
- **`groups`** collection — one doc per group (`{ name, createdAt }`, doc id slugified from the name). Created from the Me page; a one-time migration seeds the pre-groups roster into a "Worthington Family" group the first time the app loads with none yet (see below).
- **`gameSessions`** collection — one doc per game played, shared by every game type: `{ gameType, players, config, rounds, totals, notes, status: 'in_progress' | 'completed', winnerIds }`. Every round/hand is written to Firestore as it's scored (not just at the end), so nothing is lost if someone closes the tab mid-game. `notes` is the free-text field from the game's history page.
- **`customGames`** collection — one doc per "Other" game someone's made up (`{ name, icon, scoreDirection, targetScore, bidding }`). Saving one gives it a permanent Home tile; sessions still play through the generic `other` gameType, so editing a custom game's rules later never changes a game already in progress or already in the history books.

## Resuming in-progress games

`src/components/OngoingGames.jsx` shows any game(s) still `in_progress`: on the Home screen it shows every ongoing game across all types (so nothing gets lost if you wander off to Stats mid-game); on each game's Setup screen it's scoped to just that game type, so picking a game you're already mid-way through offers to resume it. Each entry shows a live players/scores summary and has **Resume** (jumps back into the Play screen) and **Quit & delete** (hard-deletes the session — used for a game that was abandoned or started by mistake) buttons.

## Who am I, the Me page, and groups

- **Who am I** (top-bar pill, every screen): pick which player you are from the roster — stored only in `localStorage` on that device (`src/data/whoami.js`), never synced or enforced server-side. Purely a convenience default: pre-selects you when starting a new game (still fully adjustable), floats your own row to the top of Stats, and drives the group filtering below. Works fine with nothing picked — a shared/passed-around phone, or someone who never bothers, sees the app exactly as before this feature existed.
- **Me page** (`/me`, nav icon 👤) replaced the old Players nav tab: your own stats (same breakdown as a player's detail page), your name/color/avatar/photo, and your group memberships, all in one place. If you haven't picked who you are yet, it offers the roster to choose from, or an "add yourself" form that creates a new player and picks you in one step — this is also now the only place a brand-new player normally gets created for themselves (starting a game still lets you add someone new inline too).
- **Groups** — a player can belong to any number of groups (`groupIds` on the player doc, managed from the Me page: tap to join/leave, or create a new one). The point is "cleaner UI for a big shared roster," not a permission system — there's still no login, and nothing here is enforced server-side. Once you've picked who you are and joined at least one group, every game's Setup screen, Stats, and Hall of Fame default to showing only players/games that share a group with you; someone in only one group sees only that group's people, while someone in several (Quinn: "Worthington Family" + "Nashville Friends") sees the union. No whoami picked, or your player isn't in any group: nothing is filtered, same as before groups existed. A lightweight admin view at `/players` (linked from the bottom of Me) still shows and edits everyone, including group membership, for the rare case of fixing someone else's info from a shared device.

## Display settings

The ⚙️ menu in the top bar (every screen) has a light/dark theme toggle and a text-size preset (Normal/Large/Extra large) — both apply app-wide, including TV mode.

## Access

No login for players — anyone with the site link can use it, matching a trusted ~10-person family audience. The silent anonymous Firebase auth (see setup step 2.3) is purely a backend security measure, invisible to users.

## Adding the next game

Each game gets its own folder under `src/pages/games/<game>/` with a Setup screen (who's playing + config) and a Play screen (turn-by-turn scoring), following the pattern in `src/pages/games/flip7/`. Wire new routes into `src/App.jsx` and add a tile to `src/pages/Home.jsx`. The `gameSessions` and `stats` data layers are already generic — no changes needed there for a new game, as long as it stores `players`, `totals`, and `winnerIds` the same way.

## Checks, deploys and monitoring

**Checks and deploys** (`.github/workflows/deploy.yml`). Every push and pull request runs lint, the tests and a build. Pushes to `main` that pass then publish `firestore.rules` and deploy the site, in that order, so the new app never runs against old rules. If a check fails, nothing is deployed.

**Publishing the Firestore rules automatically** (optional, one-time):

1. Firebase console → Project settings → Service accounts → Generate new private key (downloads a JSON file).
2. Google Cloud console → IAM: give that service account the **Firebase Rules Admin** role (and **Service Usage Consumer**, which the CLI needs).
3. GitHub repo → Settings → Secrets and variables → Actions → New repository secret named `FIREBASE_SERVICE_ACCOUNT`, with the whole JSON file as the value.

Without that secret the workflow skips the rules step and says so in its log; you can still paste `firestore.rules` into the console by hand. Never commit the JSON file.

**App Check** (blocks scripts that copied the public API key; optional, inert until the key is set):

1. Register the site at google.com/recaptcha/admin as **reCAPTCHA v3** with your GitHub Pages domain. Copy the site key and secret key.
2. Firebase console → App Check → your web app → reCAPTCHA v3 → paste the secret key.
3. Add the site key as a GitHub secret named `VITE_APPCHECK_SITE_KEY` (and to `.env` for local use), then deploy.
4. App Check → Firestore → leave it on **Monitor** for a week and check that nearly all requests show as verified (phones need to open the new version first).
5. Only then switch it to **Enforce**. Old cached versions of the app stop working at that point until they reload.

For local development, a debug token is printed in the browser console; add it under App Check → Apps → Manage debug tokens.

**Error log.** If the app throws on someone's phone, one small report is written to the `scorecard_errors` collection (at most 5 per session, one per distinct crash, never while offline). The owner sees them under Me → Owner tools → Errors, grouped by problem with how often, on how many devices, the screen and the app version (the build's commit id). A crashing screen shows "Something went wrong" with Reload instead of a blank page. Add the `scorecard_errors` block from `firestore.rules` if you publish rules by hand.

**Offline.** `public/sw.js` keeps the app's files on the phone: build files load from cache first, other files try the network for 3 seconds and then fall back to the cache, and fonts are cached. After one visit the app opens with no connection.
