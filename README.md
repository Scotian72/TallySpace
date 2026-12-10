# TallySpace

A browser-based space logistics management sim. You own one tired old ship, a small crew and a very large loan. Haul cargo across the Tally Reach, keep your people paid and the hull together, and pay the ship off before the bank takes it back.

Current version: **v2.0.0**. See [docs/ROADMAP.md](docs/ROADMAP.md) for what's next.

## Run it

No build step and no dependencies. ES modules need to be served over HTTP, not opened as a file:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

## How to play (short version)

1. **New Game:** pick a difficulty (the loan terms), name your captain, choose a background, two companions and a starter ship.
2. **Contracts tab:** each job shows pay, deposit, voyage length, odds, who decides it, and the *expected net* after wages and fuel. Accepting pays a 20% deposit and launches the ship.
3. **Advance days.** Events pop up on the way (distress calls, customs, pirates, crew trouble). Choose what to do; some choices are skill checks.
4. **On arrival** the job resolves: success pays in full, partial pays 55%, failure keeps only the deposit and damages the ship.
5. **Docked:** refuel, repair, give shore leave, hire, and buy upgrades at a shipyard.
6. **Win** by paying off the loan (weekly payments plus any extra you choose). **Lose** if you miss three payments or stay past your overdraft limit for a week.

The full guide is in the in-game **How to Play** tab.

## Saving

- The game **autosaves after every action** (browser localStorage). Reloading the page shows a **Continue** screen.
- **Download** / **Import** move a company between browsers or devices.
- v1.1 saves load automatically: the ship gets a Normal-difficulty loan and the game carries on.
- Each new game gets its own random seed. The seed and RNG state are stored in the save, so a loaded game continues exactly where it left off.

## Developer tools

```bash
npm test                                   # 40 engine tests (Node 18+, no installs)
npm run bot                                # careful bot: 730 days × 5 runs per ship
node tools/run-bot.mjs 730 6 reckless      # reckless bot (should lose more often)
node tools/run-bot.mjs 730 4 careful hard  # days, runs, style, difficulty
```

In the browser, the **Dev** tab runs the same bot on a *copy* of your current game (fixed seed, reproducible) and reports rule failures.

## Code layout

| Path | What lives there |
|---|---|
| `src/engine/GameSession.js` | Game state, player actions, the daily tick, loan, win/lose, save/load and migration. No DOM. |
| `src/engine/EventDirector.js` | Picks choice events, works out skill-check odds, applies outcomes |
| `src/engine/Modifiers.js` | Combines quirks, upgrades, background, command style and crew traits into one set of bonuses |
| `src/engine/Loan.js`, `Career.js` | Loan maths and the end-of-career score |
| `src/engine/*` | Ship, crew, company, contract board, RNG, new-game factory |
| `src/data/rules.js` | **All balance numbers**: difficulties, contract types, upgrades, quirk/trait/perk effects |
| `src/data/events.js` | The 18 choice events (text, options, checks, outcomes) |
| `src/data/*` | Systems (with map positions), ships, species, archetypes, names |
| `src/ui/art.js` | Procedural SVG: sector map, ship schematics, crew portraits, icons |
| `src/ui/*` | DOM rendering (`UIController`) and the new-game screen |
| `src/main.js` | Wires the UI to a `GameSession`: screens, autosave, import/export |
| `src/testing/*` | Autoplay bot (careful/reckless), invariant checker, bot report |
| `tools/*` | Node test runner, bot CLI, v1.1 save fixture |

## Changelog

### v2.0.0: a complete game
- **A goal and a way to lose.** The ship is financed by Canaan Mutual. Weekly payments on a two-year loan; pay it off to win (with a career grade from S to D), then keep flying in free play. Three missed payments and the ship is repossessed; a week past your overdraft limit and the company is closed. Easy, Normal and Hard set the loan, interest, starting cash and event severity.
- **18 choice events** pause the calendar: distress beacons, customs, pirates, coolant leaks, crew disputes, stowaways, medical emergencies and more. Options can be skill checks with the odds and the crew member shown.
- **Contract types play differently.** Each is decided by a different skill (captain's command, best navigator or best engineer), some need a working ship system (weapons bay for escorts), and each has its own pay, length, damage and reputation rules. Clients pay a 20% deposit. Bigger hulls get bigger jobs.
- **Reputation** (Unknown → Renowned) raises pay and the number of jobs offered.
- **Everything on the character sheet now does something:** ship quirks, captain backgrounds, command styles and 21 crew traits feed one modifier system, listed on the Ship tab.
- **Shipyard upgrades:** eight modules (cargo pods, armor, engine tune, sensor suite and more) in limited slots.
- **Crew:** injuries and healing, a founder captain who never quits and draws no wage, dismissals with severance, bounced payroll, wage rises with level, 2,500 name combinations.
- **Running costs:** daily fuel burn in flight (emergency tenders if you run dry), dock fees, quarterly reports.
- **New interface:** status HUD, bridge with an interactive SVG sector map, per-hull ship schematics coloured by damage, procedural crew portraits by species, contract cards with expected net profit, finances with loan controls and a 10-day ledger, event/result/report/victory/game-over dialogs. Works on phones.
- **Balance** tuned with the bot: careful play pays the loan off in roughly 200–550 days on Normal; reckless play loses about a quarter of the time.
- Save format v3 with automatic migration from v1.1 saves. 40 engine tests.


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
