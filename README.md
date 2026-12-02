# TallySpace

A browser-based space logistics management sim. You run a small shipping company with one worn-out ship: take contracts, keep the hull flying and the crew willing, and stay out of debt.

Current version: **v1.1.0**. See [docs/ROADMAP.md](docs/ROADMAP.md) for what's next.

## Run it

No build step and no dependencies. ES modules need to be served over HTTP, not opened as a file:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

## How to play (short version)

1. **New Game:** name your captain, pick an archetype, two companions and a starter ship.
2. **Missions tab:** pick a contract. The briefing shows pay, voyage length, success chance and wages for the trip.
3. **Accept & Launch:** the ship departs immediately. Advance days until you arrive. The contract resolves on arrival (success, partial or failure).
4. **Between jobs:** refuel, repair (Patch Hull / Critical Repairs / Full Overhaul) and rest the crew.
5. Wages are paid every day, so idle days cost money.

The full guide is in the in-game **How to Play** tab.

## Saving

- The game **autosaves after every action** (browser localStorage). Reloading the page shows a **Continue** screen.
- **Download Save** / **Import Save** move a company between browsers or devices.
- Each new game gets its own random seed. The seed and RNG state are stored in the save, so a loaded game continues exactly where it left off.

## Developer tools

```bash
npm test          # engine regression tests (Node 18+, no installs)
npm run bot       # autoplay bot: 365 days × 5 runs per starter ship, balance summary
node tools/run-bot.mjs 100 10   # custom: days, runs per ship
```

In the browser, the **Dev Tools** tab runs the same bot on a *copy* of your current game (fixed seed, reproducible) and reports invariant failures.

## Code layout

| Path | What lives there |
|---|---|
| `src/engine/GameSession.js` | All game rules, player actions, the daily simulation, save/load. No DOM. |
| `src/engine/*` | Ship, crew, company, contract board, RNG, new-game factory |
| `src/data/*` | Systems, ships, species, archetypes, traits |
| `src/ui/*` | DOM rendering (`UIController`) and the new-game screen |
| `src/main.js` | Wires the UI to a `GameSession`: screens, autosave, import/export |
| `src/testing/*` | Autoplay bot, invariant checker, bot report |
| `tools/*` | Node test runner and bot CLI |

## Changelog

### v1.1.0
- **Save/load works.** Full round-trip of the game state, including the RNG. Continue screen on reload, autosave, download/import save files, and a clear error for corrupt or old saves.
- **Unique games.** Every new game gets a random seed. The RNG was replaced with mulberry32 (exact 32-bit math, reproducible).
- **Damage fix.** Failed contracts and travel incidents damaged the hull 1.5× the logged amount. They now apply once, and integrity always mirrors the hull compartment (new ships started out of sync).
- **Repair fix.** Repairs could spend more cash than you had. Spending is now capped. Three real repair scopes (Patch Hull, Critical Repairs, Full Overhaul) with prices shown on the buttons.
- **Contracts honour their length.** Accepting a contract launches the voyage for its `durationDays` (adjusted by operation mode) and it resolves on arrival. No more travelling elsewhere and leaving a contract unresolved forever. The contract board only lists jobs at your current station. Payouts were rebalanced as a day rate to match the real voyage length.
- **Bot fixes.** It runs on a sandbox copy and never touches your game. The "mission stuck" counter resets per mission (it used to raise false failures after about 45 total mission days). It plays by expected profit and reports mission outcomes.
- **Performance.** One render per action instead of one per log line. Advance 10 Days stops early when something important happens.
- Game logic moved out of `main.js` into `GameSession`, so it can run headless in Node.
- HTML escaping for names and log text, a How to Play tab, and a version number defined in one place.
