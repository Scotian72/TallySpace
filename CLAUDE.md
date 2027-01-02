# CLAUDE.md: guide for continuing TallySpace

Claude Code loads this file at the start of every session in this repository. It holds what a new session needs to pick up the work: who it's for, how the game is built, how to change it safely, the plan, and what's still open.

---

## Current handoff · v3.10.1

Read [the specialist trials](docs/SPECIALISTS-v3.10.1.md). The cash purchase path is optional. A watch uses local applicants, ordinary Fleet orders and existing budget checks. The captain's signing money belongs in ship costs. Only the hull and fitting belong in totals.initialOutlay. Older ships have no stated basis. Keep BoardFunds escrow finite. Run node tools/run-tests.mjs --suites=SPX,ATL and the full suite. Practice save 08 comes from a fresh career at the first affordable mining purchase.

Read [the atlas audit](docs/ATLAS-v3.10.0.md) before the earlier examples. The recovered hull has a missing plate and an erased core. Choose a name on recovery. Retain existing player names on load. Historical names below are obsolete for new careers. Keep sovereignty, port operators, species and firms distinct. The active political simulation lives in ClusterCouncil and Treaties. Run node tools/run-tests.mjs --suites=ATL and the full regressions after changes. Use node tools/build-lore.mjs before packaging a changed questionnaire. Keep personal data out of commits.

## 1. The owner and what they want

- **Who:** a YA novelist and parent who builds apps for their son's sports teams and loves sports and space management sims. Their other big project is **TallyLax Box Lacrosse President**, a youth lacrosse manager.
- **Style they value:** consistency. Plot threads that build over time. Characters who are relatable, flawed and likeable. Systems grounded in how things really work. Plain, clear writing.
- **Their vision for TallySpace:** a company sim with free rein. Run a ship and then a company. Hire people who grow by doing. Take contracts of every kind, build an HQ and spaceport, design ships on a point budget, and deal with factions, rival companies and money (stocks). Capital ships carrying small craft. A colony as the stretch goal.
- **Inspirations:** Privateer, Wing Commander, Star Control, Starflight, Elite, FTL, Mount & Blade. Borrow their *mechanics* only. Never recreate a specific existing game (names, characters, art, levels or look).
- **How they work:** they ask big, open requests ("build the next part", "audit and fix 160 things") and trust Claude to plan, build, test and report. Report honestly, including what got worse. Use **they/them** for the owner.

## 2. Where the code lives and how to reach it

- **GitHub:** `Scotian72/TallySpace`. Active branch: `claude/laughing-einstein-hjoy9f` (active development branch).
  - Draft PR **#19** into `main`: https://github.com/Scotian72/TallySpace/pull/19
  - PRs #15 and #17 (Codex) target the old `main` and conflict; recommend closing them.
- **Download a zip:** https://github.com/Scotian72/TallySpace/archive/refs/heads/claude/laughing-einstein-hjoy9f.zip
- **Ways to work on it with Claude Code:**
  - **Claude Code on the web / mobile app** (claude.ai/code): start a cloud session on this repo and branch. The container is temporary, so commit and push before it ends.
  - **Claude Code CLI or desktop app on your computer:**
    ```bash
    git clone https://github.com/Scotian72/TallySpace.git
    ```
    ```bash
    cd TallySpace && git checkout claude/laughing-einstein-hjoy9f
    ```
    ```bash
    claude
    ```
  - **VS Code / JetBrains extensions:** same local clone; they read this file too.
- **Run the game:** no build step and no dependencies. ES modules need HTTP, not `file://`:
  ```bash
  python3 -m http.server 8080
  ```
  Then open http://localhost:8080. Saves live in the browser's localStorage (`SAVE_KEY` in `src/constants.js`); Download and Import move a save between machines.

## 3. Commands

| Command | What it does |
|---|---|
| `npm test` | Runs `tools/run-tests.mjs` in plain Node. |
| `node tools/run-bot.mjs <days> <runs> <careful\|reckless> <easy\|normal\|hard> [classic\|derelict]` | Autoplay bot sweep over all three starter ships. Prints one line per career and an average. Exits 1 on any invariant failure. |
| `BOT_NO_TRADE=1 node tools/run-bot.mjs ...` | The same sweep with bot trading off, for comparison. |
| `BOT_COPPERHEAD=freeholds node tools/run-bot.mjs 120 6 careful normal` | Answer the Reach dispatch and seek Kejik relief when the operating reserve allows. Use `consortium` for the sale campaign. In PowerShell, set `$env:BOT_COPPERHEAD` before the command. |
| `BOT_PASS_OPPORTUNITIES=1 node tools/run-bot.mjs 365 6 careful normal` | Leave optional offers unanswered and delegate fleet calls. Reports how many opportunities passed. |
| `BOT_CINDER=haul node tools/run-bot.mjs 120 6 careful normal` | Start the test career at Ember Wells and pursue Cinder tenders. Use `pass` to hand them off and verify independent carrier deliveries. PowerShell uses `$env:BOT_CINDER`. |
| `BOT_CINDER=route node tools/run-bot.mjs 120 6 careful normal` | Seed a crewed second ship at New Canaan, assign it to the ore run, and pass plates to Windlass while the flagship works other jobs. |
| `BOT_FLEETS=1 node tools/run-bot.mjs 120 6 careful normal` | Seed five charter fleets running bulk freight, patrol and survey work while the flagship handles ordinary contracts. |
| `BOT_RECOVERY=1 node tools/run-bot.mjs 80 6 careful normal` | Start with a stolen hull and pursue the registry and dock leads through recovery. |
| `BOT_HANGAR=1 node tools/run-bot.mjs 120 6 careful normal derelict` | Start after recovering the Kittiwake. Carry, unberth and recover its original skiff at another port. |
| `BOT_FLIGHT_DECK=1 node tools/run-bot.mjs 150 12 careful normal derelict` | Start with a crewed flight deck and a raider encounter. Count combat sorties, scouts and craft losses. In PowerShell, set `$env:BOT_FLIGHT_DECK` before the command. |
| `BOT_CARRIER=1 node tools/run-bot.mjs 12 6 careful normal` | Start with a staffed Mothlight and a local pod emergency. Track screen, scout and rescue launches and craft losses. |
| `BOT_CARRIER_COMMAND=1 node tools/run-bot.mjs 10 6 careful normal` | Start with a Mothlight convoy in contact and record the bot's live escort orders, Flint launches and settled engagements. |
| `BOT_ROBOTICS=1 node tools/run-bot.mjs 180 12 careful hard classic` | Fund a Classic career and let the careful bot buy, service, and staff a robot roster and hire specialists. Reports unit-days on duty and specialist contracts. |
| `BOT_CONTACT=trade node tools/run-bot.mjs 80 8 careful normal classic` | Start at a frontier relay and fly the first Tessaran tender. Use `pass`, `relief`, `courier`, or `wait` for the alternate outcomes. PowerShell uses `$env:BOT_CONTACT`. |
| `BOT_DEMAND=haul node tools/run-bot.mjs 12 8 careful normal classic` | Start at a Vesta shortage and report the result. Use `hired`, `own`, `escort`, or `pass` to change the shipment. Use `wait` or `unfunded` for longer market tests. PowerShell uses `$env:BOT_DEMAND`. |
| `BOT_DEMAND=bid node tools/run-bot.mjs 92 8 careful normal classic` | Seed six clean Vesta deliveries, bid below the incumbent’s rate, and dedicate the flagship to the lane while it holds first call. Use `distress` for a competitor with a low starting balance. |

**Baseline sweeps to compare against (v3.5.0, 18 careers each):**

| Sweep | Result |
|---|---|
| `365 6 careful normal` | 16 paid off, 0 lost |
| `730 6 careful hard` | 14 paid off |
| `150 6 careful normal derelict` | 17 rescued |
| `365 6 reckless normal` | about 12 lost (expected: it fights every raider) |

**V3.6 sweeps** use the same seeds and equal the four opening outcomes above. In two-year careful Normal Classic careers, 18 of 18 proved the Arclight route. In one-year careful Derelict careers, all 18 proved the route, including the captain who continued after losing the wreck. A one-year Normal Classic career proved the route in six of 18 runs.

**V3.6.1 sweeps.** Freeholds won 3 of 18 control careers and 15 of 18 careers where the bot pledged to them. The bot forwarded relief in 17. The Consortium won all 18 when the bot backed its purchase. Across 18 two-year Normal Classic careers, all proved Arclight and 17 had a positive margin in their latest completed term. The bonus is outside that margin.

**V3.6.2 sweeps.** The four standard sweeps matched the opening outcomes above. The 18 Normal Classic careers that let offers pass logged 1,039 missed opportunities. In that sweep, 14 paid off the loan and three lost their careers. The regular careful sweep paid off in 16 careers and lost none.

**V3.6.3 sweeps.** The four standard sweeps matched the opening outcomes above. In 18 Classic careers seeded at Ember Wells for 120 days each, the hauling bot delivered 146 Cinder loads and Windlass delivered another 54. The pass-only bot handed all tenders to Windlass, which delivered 231 loads and filled 114 full yard orders. These targeted runs start in the Belt to exercise the chain.

**V3.6.4 sweeps.** The four standard sweeps matched the opening outcomes above. The 120-day standing ore sweep delivered 99 ore loads across 18 careers. Windlass delivered 130 shipments, and Bellows filled 100 full yard orders. Fifteen careers paid off the loan and two lost their ships.

**V3.6.5 charter sweep.** Eighteen 120-day careers ran 90 charter fleets concurrently. They made 2,353 full or partial deliveries. Eighty-five fleets had a positive operating balance. The test fixture seeds the ships and working capital. A Chrome playthrough formed five groups from 25 owned hulls and reloaded concurrent convoy and survey jobs in flight.

**V3.6.6 charter sweep.** With per-ship spending caps and company pay floors, the same 90 formations made 2,329 full or partial deliveries and 72 showed a positive operating balance. The lower margins include the higher payroll. Chrome verified a tender restoring a stranded ship, and an exported v3.6.4 save completed the ore and plate chain.

**V3.6.7 recovery and hangar sweeps.** The careful bot reclaimed all 18 seeded stolen hulls and completed all 18 carry, unberth and re-berth cycles in seeded Kittiwake careers. A 240-day Hard charter sweep across 36 funded careers produced 9,337 full or partial deliveries. The initial derelict rescue count stayed at 17 of 18, and its net worth now includes the original skiff.

**V3.6.8 flight-deck sweeps.** Seventy-two seeded Kittiwake careers on Normal and Hard flew 227 combat sorties and 1,028 scouts. The careful bot lost no craft in those runs. A forced-loss regression verifies rack cleanup and crew injuries. Chrome verified buying and staffing both craft, local dispatch and rendezvous, an in-combat save and recall, and scouting from the Bridge.

**V3.6.9 robotics balance.** A paired 180-day test ran 36 funded careers per difficulty and policy. On Normal the bot with robotics and specialist hiring paid off 2 loans and lost 5 careers, compared with 14 payoffs and 1 loss in the control. On Hard it paid off 0 and lost 5, compared with 2 payoffs and 1 loss in the control. Equipped careers recorded 1,352 compartment repair points in total, and all 144 runs passed the invariant checks. A scripted combat case verified Ward injury prevention. Chrome verified task-unit purchases, the Arclight petition, hiring, save/reload and field repair.

**V3.6.10 first-contact sweeps.** In five 24-career Normal batches, the bot met every player parts tender and manual relief delivery, funded every courier, and produced the expected rival delivery or occupation in every pass and wait case. A 500-seed Normal/Hard pass covered 31,000 career days with no invariant failures. It recorded 100 manual relief deliveries, 99 player tenders, all 100 delegated tenders and 100 occupations after an unanswered distress call. Careful bot captains opened the interior lanes in 15 of 100 picket fights. Chrome exercised both first-contact branches and rechecked five fleets, 25 hulls and a v3.6.4 Cinder save.

**V3.6.11 shortage sweep.** Across 576 seeded Vesta careers on Normal and Hard, the six bot modes recorded 413 full and 120 partial deliveries, 35 cargo losses, and eight tenders still pending at the end of the 12-day runs. There were no invariant failures. Chrome verified a loaded flagship and save/reload, Marrow Line’s replacement shipment, company escort movement, a paid escort contract, and a Penny Ferry delivery at 390 px. A fresh Classic market opened the first Vesta tender on day 13. With no player intervention, Marrow Line later delivered 40 parts and Vesta’s mid price fell from 214 GT to 191 GT on delivery.

**V3.6.12 account sweep.** Ran 216 seeded careers on Normal and Hard. All 36 funded pass runs settled and 30 brought at least some cargo. In the 180-day tests, all 36 normal-funded careers ended with a Vesta delivery on record. Of the 36 Hard careers started with 850 GT in Vesta’s account and empty shelves, 35 ended unable to fund a full shipment and one recovered enough to record a partial delivery. Chrome verified a three-unit spot sale against the 850 GT budget, supplier production restarting after a sale, and a reputation-20 captain gaining access to the first natural Vesta tender.

**V3.6.14 route competition sweep.** Ran 108 seeded careers without invariant failures. All 36 qualified bid fixtures won the initial discount bid. Eleven retained first call through day 69 with the flagship dedicated to the route. Of 36 normal-funded careers with the flagship working elsewhere, 34 Marrow Line offices were still hauling at the end of 180 days and two had switched to escorts. All 36 deliberately distressed Vesta offices closed within 180 days, with three paid escort trips before closure. Chrome verified incumbent pickup, bidding and release at 390 px, a named paid escort after a pivot, and a replacement carrier accepting work after closure.

**V3.6.15 audit.** Fresh Normal and Hard Classic runs preserved 15 and 9 payoffs per 18 careers at one year. With trial freight available, 10 Normal and 7 Hard careers recorded qualifying Arclight deliveries and none proved a regular route within the test horizon. All 24 prequalified Vesta fixtures won their discounted bid and 10 held their terms through 92 days. The [game audit](docs/GAME-AUDIT.md) records the full baseline and the remaining progression gaps.

**V3.6.16 connected freight.** The engine suite passed 293 tests. All four factories received two or three budgeted input shipments in each of three 180-day simulations with the chart available and no player deliveries. Chrome verified the Vesta-to–Little Haven course through the gates, a ten-unit player delivery, next-day production and the exclusive Longward tender. The regional chart passed at 390 px without horizontal overflow.

**V3.6.17 earned freight and rescue.** All 298 regression tests passed. Chrome won a Vesta bid, assigned the second ship, rescued Etta while the freighter was working, transferred her onto it, and reloaded with the return voyage, operating ledger and civilian work agreement intact. The browser ship was paid 5,399 GT for 40 units but showed a 2,339 GT cash loss once the empty return departed. With the day’s remaining fuel valued at assignment prices the operating estimate was 1,099 GT below zero. In three paired Vesta trials, a light tender with two hands was profitable in two while the larger Mule was profitable in none.

**V3.6.23 company registry and crew names.** Public jobs can have a stable company sponsor selected by sector, work type and reputation without a new source of funds. Ninefold and Reed negotiate from the existing demand books. `CrewNames` updates live name references on hangar seats, voyage witnesses and pending encounters while preserving historical records.

**V3.6.22 crew debriefs.** `CrewSafety` reads new job pressure and the saved answer from each crew record. Supporting someone charges relief cover and builds loyalty. Repeated strain can block risky jobs across flagship, independent ships and formations. Resignation notices follow the person and take effect in port.

**V3.6.21 station decks and crew job records.** Hollow Drift, Kejik Gate and Penny Ferry have port-specific maps and recruiting contacts. Penny Ferry’s clinic quotes direct medical freight at the Little Haven pickup. `CrewJobMemory` saves outcomes and witnessed moments on individual crew records, with a departure manifest for formation contracts.

**V3.6.20 direct work and survivor relationships.** Vesta’s Arclight office gives a one-load quote on the same New Canaan tender the broker uses for the public route. Incoming calls depend on stock, reputation and available funds. Booking uses the existing escrow and can pass to Marrow. Generated distress survivors carry their rescue and decisions about training and keepsakes in the crew save. Alma Jeong can be met at the chandlery.

**V3.6.19 Arclight public deck.** Use the Deck tab or walk from the Bridge while docked. Dessa’s first greeting can open at Dispatch and retains the original event choices. Teo, the bar roster and clinic referrals share the saved hiring pool. Fuel, repairs, shore leave, market and contracts use the normal actions.

**V3.6.18 first meetings and generated survivors.** Chrome verified both answers to a distress call at Breaker’s Shelf. One career evacuated and hired Wren Pellegrini at Arclight, then reloaded with their rescue memory and civilian work limit intact. A second career relayed the call and received a named Patrol rescue report. I also verified that Marrow’s initial greeting paused the calendar and could end without a contract or charge.

The bot's output line shows:
- `fights[w,s,f,b,d]`: fights won, surrendered, fled, beaten, drawn.
- `pts passed/avoided`: action points passed and avoided.
- `trade[...]`: trades made and trade profit.
- `fac[U.. C.. F.. cop:.. bla:..]`: faction standings and how each conflict ended.
- `route[1w/0l 1 terms first@...]`: bids won and lost, terms proven, and the day the first scheduled route was established.

**Browser checks:** Playwright and Chromium are preinstalled in cloud sessions. Serve the files through `context.route` interception rather than a background server, and check at 1280 and 390 px wide for 0 console errors and 0 horizontal overflow.

## 4. Architecture

- **The engine has no DOM.** `src/engine/GameSession.js` holds all state and player actions. The UI (`src/ui/UIController.js`, `src/main.js`) only renders and calls session methods. This is what lets the bot and the tests play the whole game.
- **Balance numbers live in `src/data/*`**. Engines read them, so tune there first.
- **Each system is a pair: engine plus data.**

| System | Engine | Data |
|---|---|---|
| Loan, win/lose, career score | `GameSession`, `Loan`, `Career` | `rules.js` |
| Contracts and kinds of work | `ContractBoard`, `Work` | `rules.js` |
| Events | `EventDirector` | `events.js` (+ `waypointEvents.js`, `factions.js`, `characters.js` beats) |
| Courses and action points (v3.2) | `Course` | `sectors.js`, `waypointEvents.js` |
| Combat (v3.3) | `Combat` | `combat.js` |
| Trade goods (v3.4) | `Trade` | `trade.js` |
| Factions and conflicts (v3.5) | `Factions` | `factions.js` |
| Regular routes and bids (v3.6) | `ServiceRoutes`, `Fleet` | `serviceRoutes.js` |
| Cinder Belt supply chain and ore run (v3.6.4) | `SupplyChain`, `Fleet`, `Trade` | `supplyChain.js` |
| Map dispatch and fleet command (v3.6.5) | `Fleet`, `FleetCommand` | `fleetCommand.js` |
| Fleet pay and relief (v3.6.6) | `Payroll`, `FleetRelief` | `fleetCommand.js` |
| Ship recovery and hangar (v3.6.7) | `ShipRecovery`, `Hangar` | `fleetCommand.js`, `derelict.js` |
| Kittiwake flight deck (v3.6.8) | `Hangar`, `CarrierSorties`, `Combat`, `Course` | `smallCraft.js` |
| Task robots and specialist contracts (v3.6.9) | `Robotics`, `GameSession` | `robotics.js` |
| First contact (v3.6.10) | `Contacts`, `Regions`, `Factions`, `Trade` | `contact.js`, `frontierChart.js`, `combat.js` |
| Shortages and escorts (v3.6.11) | `Demand`, `Trade`, `Reach`, `Fleet` | `demand.js` |
| Port and carrier accounts (v3.6.12) | `DemandAccounts`, `Demand`, `Trade` | `demand.js` |
| Route competition (v3.6.14) | `CarrierCompetition`, `Demand`, `Reach` | `demand.js` |
| Connected freight and regional specialities (v3.6.16) | `Demand`, `Trade`, `Reach`, `Shipyard`, `Characters` | `demand.js`, `regions.js`, `shipyard.js`, `characters.js` |
| Delegated freight and Etta’s rescue (v3.6.17) | `Demand`, `Fleet`, `Characters`, `EventDirector` | `demand.js`, `characters.js` |
| Public distress calls (v3.6.30) | `PublicDistress`, `CombatRelief`, `Reach` | Local civilian and company calls, rescue outcomes, sector security and port standing |
| Sector patrols (v3.6.29) | `FleetCommand`, `CombatRelief`, `RemoteFleetCombat` | Sector assignment, local passages, authorization, and relief reports |
| Combat relief dispatch (v3.6.28) | `CombatRelief`, `RemoteFleetCombat`, `FleetCommand` | Responder ETA, fleet or ship dispatch and actual arrival in the report |
| Remote fleet combat (v3.6.27) | `RemoteFleetCombat`, `FleetCommand`, `BattleFormation`, `Combat` | Voyage contacts, standing orders, relief deadlines and battle reports |
| Formation battles and custom carrier decks (v3.6.26) | `BattleFormation`, `Combat`, `CarrierSorties`, `Hangar` | Battle orders, real hulls, pilot assignments and convoy losses |
| Fleet fitting and combat (v3.6.25) | `FleetCommand`, `FlightEquipment`, `Combat`, `ShipBuilder` | `fleetCommand.js`, `shipyard.js`, `combat.js` |
| Competitive freight (v3.6.24) | `CarrierCompetition`, `DemandAccounts`, `CompanyMarket` | `demand.js` carrier tiers, cash, service records and vacancy window |
| Company registry and crew names (v3.6.23) | `ContractBoard`, `Demand`, `CrewNames` | `companies.js`, existing contract and crew records |
| Crew debriefs and refusal (v3.6.22) | `CrewSafety`, `CrewJobMemory`, `UIController` | Individual crew records and existing mission results |
| Regional decks and crew job records (v3.6.21) | `StationDeck`, `CrewJobMemory`, `FleetCommand` | `StationDecks.js`, existing hiring pools and contract results |
| Vesta company office and dispatch (v3.6.20) | `Demand`, `CompanyWork`, `StationDeck` | `companyOffices.js`, existing Vesta ledger |
| Survivor relationships (v3.6.20) | `SurvivorBonds`, `Characters`, `Course` | Waypoint rescue data and persistent crew records |
| Arclight public deck (v3.6.19) | `UIController`, `StationDeck` | `DeckArt.js`, existing station and crew data |
| First meetings and procedural survivors (v3.6.18) | `GameSession`, `Characters`, `Distress`, `CrewGenerator` | `introductions.js`, `waypointEvents.js`, `crewArchetypes.js` |
| Living Reach, rival Marrow Line | `Reach` | `reach.js` |
| Regions and the jump gate | `Regions` | `regions.js`, `systems.js` |
| Frontier atlas and named areas (v3.6) | `Regions`, `Course`, `Trade` | `frontierChart.js` |
| Fleet and captains' radio calls | `Fleet`, `FleetCalls` | `fleetCalls.js`, `shipyard.js` |
| Shipyard and ship design | `Shipyard`, `ShipBuilder` | `shipyard.js` |
| Ship-to-job forecasts | `YardComparison` | Live postings, fittings, local fuel and loan rules |
| Fleet headquarters | `Headquarters`, `OperatingAccounts` | Recent booked work, ship costs, shared formation receipts and owner decisions |
| Outer chart and crew careers (v3.6.31) | `outerChart`, `CrewCareer`, `Officers` | Ten outer sectors, local operator and training data, duty credit, targeted XP and command qualification |
| Officers, growth, characters | `Officers`, `Growth`, `Characters` | `officers.js`, `growth.js`, `characters.js` |
| Derelict story start (v3.1) | `Derelict` | `derelict.js` |

- **Randomness:** `RNG.js` (mulberry32, its state is saved). Reach, Market and Factions each have **their own random stream**, so adding a world system never reshuffles the others.
- **Events are data.** Option fields:
  - `requires(s)`: returns a reason string when the option is disabled.
  - `check {skill, dc, bonus}`: a skill check, with `success`/`failure` effects.
  - `effects`: an object or a function.
  - `hint` and `title` can be functions.
  - `labelFn` sets the label at run time.

  `scripted: true` events never fire at random. Effect keys are handled in `applyEffects` in `EventDirector.js`.
- **Turn model:** one turn is one day. Docked actions are free, then Next Day. Combat, fleet radio calls and immediate incidents pause the calendar. Events with a `pass` definition can be reviewed or left alone. Their written outcome runs at the next day or departure. A `pass.option` points to an unconditional option, or `pass` supplies its own effects and text.

### Checklist for adding a system (follow it every time)

1. Data file plus engine module, with no DOM.
2. State on the session: init in `newGame`, load in `fromSave` (sanitise everything; old saves must load), and serialize in `toSave`. `SAVE_VERSION` is 3. New fields are optional with defaults, and `SaveValidator.js` cleans nested data.
3. Invariants in `src/testing/InvariantChecker.js`.
4. Bot behaviour in `src/testing/AutoplayBot.js`, plus a field in `BotReport.js` and a column in `run-bot.mjs`.
5. UI: a tab or panel, at both 1280 and 390 px.
6. Tests in `tools/run-tests.mjs`, named with a two-letter prefix and a number (`TR1…`, `FA1…`), placed before "UI modules load".
7. Docs:
   - README how-to-play, code layout and changelog
   - the `index.html` How to Play section
   - `docs/VISION.md` table
   - `docs/ROADMAP.md` "Where things stand"
8. Bump `GAME_VERSION` in `src/constants.js`.
9. Run the bot sweeps, compare with the baseline above, and report honestly.
10. Commit, push, and update the PR body.

**Gotchas already hit:**
- Write long edit scripts to a scratch file and run them with Python; huge inline heredocs get blocked.
- `-0` vs `0` breaks strict deep-equal after a save round trip, so normalise with `|| 0`.
- `modValue` returns 0 by default for additive keys and 1 for `...Mult` keys.
- Accepting a contract launches the ship at once, so the bot must buy cargo first.

## 5. Git and PR rules

- Commit on the session's assigned branch, then push with retries: `git push -u origin <branch>`. Never force-push someone else's work.
- Commit messages end with the attribution lines the session gives you. Never put model names in commits, PRs or code.
- Keep the owner's email and personal details out of anything pushed or sent to an outside service.

## 6. The world (keep it consistent)

- **Currency:** one Galactic Tally, multiple Galactic Tallies, abbreviated GT.
- **History:** **the Meridian War ended two hundred years ago.**
  - **The Union of Inner Worlds** won and runs the Reach: the Patrol, customs and the bank (Canaan Mutual).
  - **The Meridian Free Fleet** lost and left on **the Long Withdrawal**, past the Shoals.
  - The Kittiwake’s old Free Fleet band (`ECHO_LINES`, `s.echoes`) can lead to the optional Long Road investigation. The reply at Ninefold explains the rescue band and civilian manifests. The fleet’s final destination stays unresolved.
- **The derelict:** a Petrel-class warship, true name **Kittiwake**, in orbit around **Tessel**, a moon of the gas giant **Carrow**, near Hollow Drift.
- **Regions:**
  - **The Tally Reach:** New Canaan, Kejik Gate, Arclight Yard, Hollow Drift, Vesta Ring, Blackline Expanse.
  - **The Ferrous Shoals,** through the Kejik gate: Lantern Gate, Halvorsen Deep, Saltmarsh, Copperhead, Pale Reef, Wren's Edge.
- **The frontier beyond the Shoals:** Pilgrim Chain, Cinder Belt, Glasswake, Charter Marches, Quiet Meridian, and Longward. The last two border charted sections of the old withdrawal corridor. The civilian records leave the Free Fleet's final destination unresolved.
- **Factions (v3.5):**
  - **The Union:** New Canaan, Kejik, Arclight, Vesta, Lantern Gate.
  - **The Halvorsen Consortium:** Halvorsen Deep, the Saltmarsh charter. Chair: **Ingrid Halvorsen**.
  - **The Freeholds:** the independent stations of the old Drift Compact (Hollow Drift, Blackline, Copperhead, Pale Reef, Wren's Edge).
- **The two conflicts:**
  - **The Copperhead question:** the Consortium tries to buy Copperhead. **Tamsin Rook** speaks for Copperhead.
  - **The Drift registration:** **Commissioner Adaeze Okafor** of the Reach Patrol tries to register Hollow Drift. Its mid-conflict event is the raid at **Camp Seven**.
  - Outcomes are saved in `s.factions.crises`, so later stories can refer back to them.
- **Rival company:** **Marrow Line**, owned by **Dessa Marrow**, home port Arclight Yard.
- **Written characters (pronouns):**

| Character | Pronouns | Waits at |
|---|---|---|
| Juno Okafor | she | Kejik Gate |
| Teodor "Teo" Brannock | he | Arclight Yard |
| Mira Hale | she | Lantern Gate |
| Nadia Voss | she | Hollow Drift |
| Pip Sandoval | they | Vesta Ring |
| Old Hask | he | Wren's Edge |

  Mira is secretly Mira *Halvorsen*, Ingrid's family.
- **Open naming question:** Juno **Okafor** and Commissioner Adaeze **Okafor** share a surname. Either make them related on purpose (a good plot thread) or rename one. Ask the owner.

## 7. What's built (version history)

- **v1.1:** save fixes.
- **v2.0:** a complete game: loan, events, upgrades, visuals.
- **v2.1:** a 160-item audit.
- **v2.2:** Shipyard.
- **v2.3:** fleet.
- **v2.4:** captains' radio calls.
- **v2.5:** the living Reach and Marrow Line.
- **v2.6:** the Ferrous Shoals.
- **v2.7:** officers and written characters.
- **v2.8:** growth by doing.
- **v3.0:** new kinds of work and the law (heat).
- **v3.1:** the derelict story start.
- **v3.2:** courses, action points, sensor forecasts.
- **v3.3:** turn-based combat.
- **v3.4:** trade goods.
- **v3.5:** factions with sides.
- **v3.6:** the Arclight Supply Run, Marrow Line bidding and standby, and an atlas of eight regions with 48 stations.

- **v3.6.24:** the four scheduled supply lanes have three-tier carrier competition. Small firms can earn expansion by running paid trials. Losing first call can lead to escort work or closure, and a player with a delivery record can bid for the vacancy.

- **v3.6.25:** fleets take research, rescue and pirate work. Custom hulls fit labs, railguns, missile racks, jammers and drone bays. Each missile volley or drone sortie spends real stores.

- **v3.6.26:** a fleet accompanying the flagship can fight as a formation. Escorts screen freighters, and both flagship and auxiliary flight tenders can use crewed craft and targeted drone orders.

- **v3.6.27:** hired commanders fight away from the flagship. Their distress calls leave the calendar running, and fleet reports track damaged hulls, contract losses and whether the flagship reached the sector in time.

- **v3.6.74** adds `FrontierColony.js` under a completed frontier station. Orbital stock and surface stores are separate. The shuttle requires fuel, the paid founding flight requires landing reserves, and shortages affect health and habitat maintenance. Factory parts and colony ore share `FrontierExports.js` and keep separate finite buyers. Run `BOT_TERRITORY=cinder-veil BOT_COLONY=1 node tools/run-bot.mjs 180 3 careful normal classic` for the funded staged build. CL tests near the end of the suite cover founding, isolation, recovery and export escrow.
- **v3.6.75** adds the tile-based district map and timed surface construction. `ColonyDistricts.js` handles capacity, staffing, terrain bonuses and processing inputs. Local-first shuttles replenish reserve levels. Pausing imports counts surface shortage days while orbital logistics continue. The CL tests include a populated colony sustaining food, water, medicine and repairs for 42 days with surface imports paused.
- **v3.6.76** adds `FrontierCommerce.js` for a finite regional supply agreement and mixed return loads. Surface districts pack local production once resident storage fills. Shuttles fill orbital needs before staging extra cargo. `FrontierAccounts.js` tracks operating results and capital separately over 56 days and since tracking began. CL5 exercises booking, reload and settlement. Run `BOT_TERRITORY=cinder-veil BOT_COLONY_TRADE=1 node tools/run-bot.mjs 210 3 careful normal classic` for staged trade.
- **v3.6.77** adds player-issued colony tenders and a separate NPC freight account. `FrontierTenders.js` books warehouse space, buys market cargo, follows frontier lanes and settles actual deliveries. Company freighters use the normal supply itinerary and attribute ship costs through the return to staging. CL6–7 verify both paths through reload.
- **v3.6.78** adds `FrontierIncidents.js` and `FrontierIndustry.js`. Colony operations resolve local failures and civilian relief from real surface stocks. Orbital industries retain production state and obey existing warehouse reservations. Water reclamation only recovers water residents actually used. CL8–9 cover aid, deadlines, repairs and both production paths.
- **v3.6.87** consolidates the HQ decision queue and adds `FleetUtilization.js` with a 28-day hull record. `YardComparison.js` checks acquisition with current local postings, reserve crew, local applicants and fixed bills. `AssignmentCrew.js` previews the acting officer, crew-wide restrictions, fatigue and other fit leads. See the [five-ship results](docs/HQ-DECISIONS-v3.6.87.md) and [personnel roadmap](docs/ROADMAP.md#personnel-and-delegated-command).
- **v3.6.86** gives HQ a floor and rolling spending ceiling through `SupplyBudget.js`, and an emergency freight wallet whose unspent escrow returns to that wallet. The surface forecast uses copied stock, dated arrivals, shuttle rules and local production. The cooperative tracks real remaining cash separately from quantity limits and honors existing reservations. `CRS7–CRS10` and `tools/run-colony-stress.mjs` verify budgets, late arrivals, and buyer funding. See the [stress results](docs/COLONY-STRESS-v3.6.86.md).
- **v3.6.85** adds `LocalSaves.js` with previous-autosave recovery and explicit write failures. `FreightCash.js` reconciles restricted network funds and escrow over 56 days. HQ exposes the colony's orbital and surface stocks, scheduled bills, and actual upkeep payments. Freight quotes retain their booking assumptions through settlement. See [replay accounts](docs/FREIGHT-ACCOUNTS-v3.6.85.md).
- **v3.6.84** adds opt-in paid returns to regular supply routes. `FreightBackhaul.js` shares the colony's cooperative demand and reserve rules with dedicated suppliers. Outside carriers earn 20% of actual sales. Raiders and missed deadlines can leave a completed inbound delivery with zero return revenue. `CRS4–CRS6` cover hired and owned freight, reload, missed sales and trip expenses. See the [two-colony trial](docs/COLONY-RETURN-FREIGHT-v3.6.84.md).
- **v3.6.83** uses the HQ logistics officer for recurring colony freight. Rules set a stock target, lot and booking interval, optional company hull, and escrow ceiling. The desk counts supply already inbound, leaves operating stock at the pickup, and can size a smaller outside bid or use the authorized staging market. `CRS1–CRS3` cover own ships, fallback fuel, budgets, role vacancies, and reload. The linked playthrough records both colony operating margins.
- **v3.6.82** adds the frontier freight network. At least one endpoint is company-owned. Awarding a job stages colony cargo above its orbital reserve and reserves destination space. Own ships keep a saved landing and safe-harbor itinerary. Outside bids use escrow and a company can only take one of your freight orders at once. `NF1–NF4` cover both carriers, sale, market pickup, cancellation and reload.
- **v3.6.81** stores claims by port, with a selection for the Bridge. Convert the legacy single claim on load. Resolve suppliers and guards by assignment, and advance all project ledgers daily. `FP5` covers two concurrently supplied sites and legacy migration.
- **v3.6.80** opens the freight book on filing a frontier claim. Outside carriers can fill construction shortages in standard lots or up to the exact remaining warehouse capacity. Fuel drums still need a company ship. `CL10` covers a five-unit construction tender, escrow, reload, and outpost opening.
- **v3.6.79** adds Brine March and Vane Chain to the maintained atlas and the Hush Deep to the survey frontier. Each staffed port has a deck, a named hire and six local briefs. The atlas has 154 approaches in 27 regions. AT, OC, FW, OY and FP tests cover the expanded graph, crews, work, ship fits, and the Hush Deep claim.
- **v3.6.73** adds `FrontierStation.js`. Separate construction reserves keep station supplies from consuming the build. Machine-shop parts can fill maintenance stock, ride on the flagship, or earn a funded return-leg sale. Armed guards fly through existing frontier logistics and use delivered supplies for the watch. `BOT_TERRITORY=cinder-veil BOT_STATION=1 node tools/run-bot.mjs 135 3 careful normal classic` exercises the complete upgrade from a staged expedition.
- **v3.6.72** adds `FrontierOutpost.js` and two Cinder Veil systems. Rival filings, claim state, materials, upkeep and supplier manifests are saved independently of wreck salvage and Kiln Anchorage. Run `BOT_TERRITORY=cinder-veil BOT_OUTPOST=1 node tools/run-bot.mjs 80 3 careful normal classic` for the staged supply test. FP tests cover the race and live supplier manifests across save and reload.
- **v3.6.71** adds `VoyageStores.js` for charted long passages and `HullLifecycle.js` for timed yard work and auxiliary lay-up. Keep fleet and flagship departures on the same stock, reserves and budget checks. Dismantling uses the HQ crew review and adds recovered materials to the flagship hold. VS and YL regression tests cover ship saves, departure costs, shortages, downtime and disposal.
- **v3.6.70** adds HQ and a 14-day operating book on owned ships and formations. Ship capital transactions and shared fleet payments sit in their own accounts. Older saves collect ship history as play resumes. The OH tests exercise the roster, choose crew transfers when selling a ship, approve work and restore saves.
- **v3.6.69** adds read-only live contract comparisons in Shipyard. The forecast uses the same fit, payout and route rules as play. It models a fresh crew, the empty return, a turnaround day and the payment for an added hull. It never advances the clock, draws the RNG or reserves a contract. The YC tests verify that a quote preserves the save.
- **v3.6.68:** Kiln Anchorage adds rentable company space, delegated dispatch and a materials-driven path from depot to owned station and shipyard. `CompanyDevelopment.js` handles cargo and upkeep. `OfficeDesk.js` enforces owner authority, forecasts and reserve. The designer and refit quotes share power and fit checks. `ShipPower.js` governs equipment, and probes use the existing survey-fix book. Run `node tools/run-fleet-growth.mjs 2 10 45 3` and `node tools/run-fleet-growth.mjs 11 25 35 2` to reproduce the [growth audit](docs/FLEET-GROWTH-v3.6.68.md).
- **v3.6.67:** Pivot Research Station is the first staffed site in Cinder Veil. The lab uses three parts per day, has 46,000 GT of working cash, and earns from a finite sponsor account. Supply tenders reuse the existing demand escrow, carrier competition, and delivery receipts. The parts desk can buy smaller lots. An eligible company escort brings both legs’ fuel, follows the slower passage quoted, and returns to Slag Hook. A fresh Derelict career built its third ship on day 263. [Results](docs/PIVOT-STATION-v3.6.67.md) cover the two owned convoy trips, hired cover and independent contracts.
- **v3.6.66:** Slag Hook, Refraction Array and Last Proof stage jumps to Cinder Veil, Vesper Static and Rime Expanse. `src/data/uncharted.js` defines approaches, survey leads, salvage competitors and candidate profiles. `src/engine/Uncharted.js` manages supplies, return plans and per-region saves. Use `BOT_TERRITORY=cinder-veil`, `vesper-static`, or `rime-expanse` with `node tools/run-bot.mjs 40 6 careful hard`. `BOT_ASHFALL=1` still works. Across Normal and Hard, 95 of 108 runs returned, including all 36 from Cinder Veil. Fuel losses concentrated in the heavy starter at the two farther destinations.
- **v3.6.65:** Ashfall Bearing uses the survey book and opens a three-day jump from Far Berth. Pack actual cargo and a sealed fuel reserve. Ashfall has no regular services, and competitors can strip Pale Vault before arrival. A surveyed future base remains pinned in the save. `BOT_ASHFALL=1 node tools/run-bot.mjs 35 6 careful hard` tests out-and-back flights. The two difficulty sweeps reached Ashfall in 36 of 36 careers and returned in 35.
- **v3.6.64:** Dispatch a scout from Survey leads on the Bridge. It flies exact measurement legs, credits the observer, pays the filing fee, and holds at the terminal. Recall keeps existing fixes. Bellows Spur opens a shortcut to Penny Ferry. `BOT_SURVEY=1 node tools/run-bot.mjs 40 6 careful normal` tests remote charting. All 36 Normal and Hard fixtures filed within 40 days.
- **v3.6.63:** Assign an armed sector patrol to Company mining patrol from the Bridge claim panel. It watches the lanes to its base and can scramble once a day. Standby wages, fuel, dock fees and repairs share one ledger. `BOT_MINING=watch` and `watch-hire` with `BOT_MINERS=1`, `2` or `3` vary the number of miners. In the Normal benchmark, the two-miner watch covered 138 of 144 approaches and saved 27,667 GT against the equivalent quotes across 18 careers. See [test details](docs/MINING-PATROL-v3.6.63.md).
- **v3.6.62:** Mining escort hires quote each loaded passage from crew time, fuel, tolls, risk and a provider margin. In 18 Normal 60-day careers per policy, hired mines lost 59 ore and made 104,683 GT after costs, while bare mines lost 1,112 ore and made 79,311 GT. The dedicated Warden escort fixture still lost money. In the browser, a quoted 2,125 GT escort charged exactly that and the first load produced positive margin. Mining captains can launch or start another shift when a cut ends.
- **v3.6.61:** Assign an armed company escort to a delegated mining claim. Both ships rendezvous and share the transit clock on the outbound and return legs. The claim ledger itemizes escort expenses. `BOT_MINING=own` runs the Warden escort fixture. See [browser results](docs/MINING-ESCORTS-v3.6.61.md).
- **v3.6.60:** 16 finite ore deposits and 14 operating refineries. Survey, register, cut and sell ore yourself or assign a rigged ship and captain. Mining ledgers track receipts, production costs, crew expenses, damage repairs and escort spending. Set `BOT_MINING` to `escort`, `bare` or `solo` for a targeted Classic run.
- **v3.6.59:** the Bridge opens Arclight route qualification, commissioning and the cash ledger during a current loan. The recovered skiff can bid on 18-unit medical packets. Fittings support legal standing requirements, limited shadow stock and alongside refits.
- **v3.6.58:** a finite lender budget funds a cutter that searches from the last bonded-port registry report. The player can evade its berth checks or negotiate a principal payment. Three public pirate warrants pay fixed escrow for on-time captures. See [the current game audit](docs/GAME-AUDIT-v3.6.58.md).
- **v3.6.57:** default opens a two-day recovery notice. Recovery ports enforce claims and some allow a temporary paid release. Shadow brokers post smuggling work. Sell or surrender collateral, track crew arrears, and resolve wage disputes or recover a ship taken by its captain.
- **v3.6.56:** the company can defer one ship payment for a week at a stated cost. Finance forecasts show the new due date. The Ship tab offers exact fuel-unit purchases and the careful bot buys less fuel when cash is tight.
- **v3.6.55:** qualified crews in relief formations split recovery and cover duties according to their hull, fleet role, crew boundaries, and fuel. Both credited crews and the lead captain's review are saved.
- **v3.6.54:** chart search finds staffed deck facilities and live freight, civilian rescue, and sponsored patrol activity. Recent reports use recorded carriers, arrivals, and stock deliveries.
- **v3.6.53:** dated 14-day company cash outlook and an optional one- or two-week floor for spending on new autonomous work. Manual orders still use the ordinary funding rules.
- **v3.6.52:** 22 schools and offices cover all 20 sectors, with real field endorsements, nine new academy concourses, and Penny Ferry’s training desk.
- **v3.6.51:** the Long Road signal is an optional playable route across Quiet Meridian and Longward, with real sweep evidence and a saved reply and decision at Ninefold.
- **v3.6.50:** qualified shore instructors coach actual courses, earn leadership practice and take 80 GT in teaching pay per day of attendance.
- **v3.6.49:** fleet tenders forecast cash margin, paid jobs and patrol terms retain actual expenses, and remote fleets can hold after two consecutive autonomous losses.
- **v3.6.48:** company personnel finder with actual location and career readout, command candidates, officer posts, deputies, courses and co-docked transfers.
- **v3.6.47:** captains request more or less work authority based on actual results, their temperament and their trust in the player. Requests expire without pausing the calendar.
- **v3.6.46:** commercial patrol terms use funded broker accounts, three physical check-ins and one successful civilian rescue per term. Unspent funds return to the buyer.
- **v3.6.45:** fleet tenders use the selected training leads and separate freight, escort and survey practice. Duty assignments and supervision survive reload.
- **v3.6.44:** optional company office lease, shore posts, paid rents and wages, discounted courses, co-docked transfers and lease history.
- **v3.6.43:** former crew leave at a physical port, can accept a rival berth or rejoin on new wages and safety terms, and retain their real crew and story records.
- **v3.6.42:** six outer hull classes with local design options and ten regional upgrade modules. Field workbenches only fit their local kit. Find equipment by name on the Bridge chart.
- **v3.6.41:** assign a remote ship’s training lead and odds floor. Captains supervise that crew member on suitable solo jobs or scheduled freight and report who did the work.
- **v3.6.40:** ten outer freight corridors and broker offices, 30 new competing carriers, and ten paid factory import links. The Atlas shows all active corridors with sector links.
- **v3.6.39:** 13 academy endorsements. Train, log two qualifying successful duties, then use the credential on matching jobs. Crew and chart search show the relevant programs.
- **v3.6.38:** carrier changes put former employees on local hiring boards for a limited time. Hire aboard a docked company ship or read who signed them after the deadline.
- **v3.6.37:** direct transfers between company ships sharing a dock. Acting appointments, promotions, qualifications, ship command and transfers enter each person's service record.
- **v3.6.36:** remote ship and fleet itineraries, two to six ordered stops, real check-ins, final work or patrol order, and saved distress diversions.
- **v3.6.35:** Bridge chart search and saved port pins. Chart lookups respect first contact and survey discovery.
- **v3.6.34:** six discoverable crossings. Gather two different fixes by sweeping a lane or finishing survey work. File a chart at an appropriate port to add its link to both flagship and fleet routing.
- **v3.6.33:** 348 frontier commissions with a persistent posting book and independent carrier reports. Assign a job lead before taking a public contract to give that crew member actual responsibility and experience.
- **v3.6.32:** 58 outer decks with contracts, fuel, markets, and named local recruits. Aid stations treat crew, fleet deputies retain their place after a save, and job reviews let you build trust or coach a captain.
- **v3.6.31:** 20 regions, 116 working stations, 194 lanes, 24 gates and 217 named route places. Officer duty earns rank, roles and outcomes award XP, schools create training opportunities, and First Officers can qualify for command before being appointed.
- **v3.6.30:** rescue civilian and company ships using your existing patrol permissions. Completed rescues raise sector security and standing at local ports. Security fades between rescues.
- **v3.6.29:** give a remote fleet a sector patrol and set whether its captain asks for clearance or answers eligible combat calls on their own. Patrols resume after the diversion and keep a count of completed passages.
- **v3.6.28:** send a ship or fleet to a remote combat call while the flagship keeps its own course. Each response leaves an ETA, actual arrival day and battle participation in the formation report.

**Current build, v3.7.75.** [Settlement ecology](docs/SETTLEMENT-ECOLOGY.md). Run `node tools/run-tests.mjs --suites=FLOR,DSUR`. Optional colony.ecology is restored after roads and districts. Botanical trips use the existing scout ledger and defer crew departure until a proper berth.

**v3.7.74.** [Independent teams](docs/DEEP-SURVEYS.md). Use `node tools/run-tests.mjs --suites=DSUR,ORBS,ORBT` and `node tools/test-exploration.mjs 40`. Save v3 has optional exploration records. `BOT_DEEP=1` selects a staffed Pathfinder in the classic bot fixture.

**v3.7.73.** [Body surveys](docs/BODY-SURVEYS.md). Run `node tools/run-tests.mjs --suites=ORBS,ORBT` or set `BOT_BODIES=1` for exploratory bot runs. Save v3 includes optional bodySurveys. New physical sites must be linked to the existing charter registry.

**v3.7.72.** [Bridge navigation](docs/NAVIGATION.md). Test `node tools/run-tests.mjs --suites=ORBT`. System views are transient UI. Keep chart discovery and travel permissions separate from geography artwork.

**Previous build, v3.7.71.** [Freight and renewals](docs/FREIGHT-RIVALS.md) and [breakaway fleets](docs/BREAKAWAYS.md). Test `node tools/run-tests.mjs --suites=BX,BV,PAIR,CAZ`, the full suite and the long-run scripts linked in the notes. Include yard proceeds as capital in reconciliation. A reserved return or exclusive shipment belongs to one ship. Each title has one crew register and a separate offer or journey. Keep expenses and purchases reconciled with the common treasury. Preserve existing carrier and paid convoy saves.

**v3.7.69.** [Ownership and succession](docs/PARTNERSHIP.md). Run `node tools/run-tests.mjs --suites=OJ,GL,XZ`, the full suite and both `tools/test-partnership*.mjs` simulations. Keep titles and crew identities unique between player ships, active Forge firms and ship recovery. Recompute settlement quotes at signature. Use fresh careers and staged fleet tests separately.

**v3.7.61.** [Generations and Legacies](docs/GENERATIONS.md). Use `node tools/run-tests.mjs --suites=GL,NGD,DR` and the full suite. Keep personnel IDs stable across transfers and reloads. Graduates enter the existing employment ledger once. When reproducing the long careers, use separate output folders for each strategy.

**Previous build, v3.7.60.** [Review, limitations and reproduction](docs/PILOT-REVIEW-v3.7.60.md) · [Changes](docs/CHANGES-v3.7.60.md). Run `node tools/run-tests.mjs --suites=TURNX,ARTS,NAVX,LOTS,RATE,DOCKX,PAIR,RPLC,ZQ,CAZ`. Run `node tools/run-captain-sweep.mjs 50100 30` for a shorter matched comparison. Qualifying is a filter, keep excluded attempts in reports. Do not count branches as independent starts. A depot client reserves the advance, balance and goods from the same finite fund. The player earns carriage only. Chart notes use remembered or typical prices. A relocation quote never claims the next port’s job. Faction convoys count in both local costs and treasury spending on dispatch. Rerun the long career treasury checks after changing transfers.

**Previous build, v3.7.59.** [Captain hiring and advance freight](docs/PAIRED-FREIGHT.md). Run `node tools/run-tests.mjs --suites=PAIR,RPLC,BIDN,RCVY,RVA,CDY,CAZ` and `node tools/run-paired-freight.mjs`. Fleet.reliefHire checks the commitment before paying a signing bonus. Never charge the 28 days of pay twice. ReturnBookings reserves public funds and far-port stock together. Track loaded and uncollected returns separately. Only pay delivered freight once.

**Previous build, v3.7.58.** [Replacement work](docs/ROUTE-RECOVERY.md). Run `node tools/run-tests.mjs --suites=RPLC,BIDN,RCVY,RVA,CDY,CAZ` and `node tools/run-route-recovery.mjs`. On a rival award, AccordDuty waits for existing return freight, then starts a bounded local search. Only explicit automatic authority permits booking. Requote through Fleet.replacementJob before launch and settle exactly once via normal Fleet work. Keep the ship's overall operations separate from its replacement receipts.

**Previous build, v3.7.57.** [Renegotiating supply terms](docs/RENEGOTIATION.md). Run `node tools/run-tests.mjs --suites=BIDN,RCVY,RVA,CDY,CAZ` and `node tools/run-renegotiation.mjs`. Use contractPay for exclusive quotes and pickupThrough for inclusive deadlines. Freeze the fuel index at reservation. The same rate feeds manual, delegated and hired delivery. An award on the buyer line bars re-entry until expiry. The rival still needs stock and working capital.

**Previous build, v3.7.56.** [Supply cover](docs/SUPPLY-COVER.md). Run `node tools/run-tests.mjs --suites=RCVY,RVA,CDY,CAZ` and `node tools/run-supply-cover.mjs`. SupplyCover.js books one exclusive pickup. Accords owns buyer escrow and AccordDuty keeps the regular assignment and accounts for both crews. An outside lot uses the regional company's books. Stock and fee leave the owner's cash at loading. Preserve the original captain, relief state and order carrier through reloads.

**Previous build, v3.7.55.** [Route reviews](docs/ROUTE-REVIEWS.md). Run `node tools/run-tests.mjs --suites=RVA,CDY,CAZ` and `node tools/run-captain-accords.mjs`. AccordDuty.review judges settled trips at the source. Fleet.replacementJob quotes without advancing the board or reserving funds. Revalidate on launch. The owner chooses whether to break exclusivity. Active spare cargo shares the normal contract slot and pays separately.

**Previous build, v3.7.54.** [Captain supply runs](docs/CAPTAIN-ACCORDS.md). Run `node tools/run-tests.mjs --suites=CDY,CAZ` and `node tools/run-captain-accords.mjs`. AccordDuty.js controls one named captain, checks limits before departure, tracks paid returns and closes into lastWatch. Accords.js owns the shared buyer reservation. Fleet.js handles ship operations. Keep starting fuel separate from cash paid at the pump.

**Previous build, v3.7.53.** [Corporate supply and mutual defence](docs/ACCORDS.md). Run `node tools/run-tests.mjs --suites=CAZ,WD,NGD` and `node tools/run-accords.mjs 12`. Accords.js settles pre-funded orders through firmBooks and Trade.settleCargoSale. Only use non-carrier firms with a real operating account. The automatic guard budget calls the existing PowerIndustry cover action. The cap is cumulative across the treaty.

**Previous build, v3.7.52.** [Criminal diplomacy and the matched defence trials](docs/DIPLOMACY.md). Run `node tools/run-tests.mjs --suites=NGD,NW,UW,BM` and `node tools/run-diplomacy.mjs`. Diplomacy.js stores pacts, paid sources, reinforcements and bribe escrow under session.rackets.diplomacy. NetworkRoster.js supplies the same guard list to previews and battles. Resolve the escrow once. Never dispatch a reserved guard on another network job.

**Previous build, v3.7.51.** [Criminal networks and testing](docs/CRIMINAL-NETWORKS.md). Run `node tools/run-tests.mjs --suites=NW,UW,BM,CB,DK`. StreetWar.js tracks network ownership, escrow, NPC ship readiness and attacks in session.rackets. Use controller(session, port) for today's owners and supplier(lot) for previous commitments. Holdings draw from the existing outlaw post. Ring fights use normal flagship combat. Territory challenges are separate from planetary ownership.

**Previous build, v3.7.50.** [Underworld and 1,500 trials](docs/UNDERGROUND.md). Run `node tools/run-tests.mjs --suites=UW,BM,PRZ,DK` and `node tools/run-underworld.mjs 300`. Market carries one flagged utility crate alongside any sealed lot. Trade checks both before clearing the one-use inspector flag. Keep the counterfeit sale audit after all sale blockers and before transferring money or crew. The actual prize title stays off-book.

**Previous build, v3.7.49.** [Bonded exchange and Night desk](docs/BONDED-TRADE.md). Run `node tools/run-tests.mjs --suites=BM,DK,ASX,LR,PIX` and `node tools/run-bonded.mjs 60`. The flagship holds one sealed lot in `market.broker`, separate from ordinary cargo. Keep both in capacity, loss and arrival checks. Broker gear and crew perks use the active watch. The offline manual uses art from `docs/drydock48` and `docs/drydock49`.

**Previous build, v3.7.48.** [Dry dock and supply watch](docs/DRYDOCK.md) and [change register](docs/100-IMPROVEMENTS-v3.7.48.md). Run `node tools/run-tests.mjs --suites=DK,LR,CL,ZL,BAL,GV,CAP,FD,PIX` and the full suite. Regenerate only the desired plates with `node tools/render-keels.mjs <file> <samples> <frames or all> <yard, sunset, flight or alarm>`. Carrier craft use flint,gull separately. Do not replace the game art with a partially rendered set. The fitting board is a preview. GameSession, ShipBuilder, Hangar and Shipyard own purchases and consequences. Optional ship.insignia, project.shuttleFloor, project.industryRequest, colony.kit and cabinet.repairs survive in existing saves. Founder portrait choices use the existing appearance seed. The dry dock stores three validated layouts in `dockDrafts` on each company save. Undo and redo are page-local. Keep private-yard drawings separate. Maintenance and freight require separate authority.

**v3.7.47.** [Port authority](docs/BLOCKADE.md) adds optional project fields protectStores, drillUntil, passage and counter. Safe passage runs through the local tender book. Preserve terms on awarded loads. Test with `node tools/run-tests.mjs --suites=ZL`. Set BLOCKADE_REPORT and BLOCKADE_SWEEP to 1 for individual results and twelve additional incident sequences.

**v3.7.46.** [Transport prizes](docs/TRANSPORT-PRIZES.md) uses pendingCombat.escort, fieldOps.capture and salvageRegistry.prize. The payroll roster shoreLeave now includes active prize watches with prizeDue. Preserve pickup dates, identity and earned duty. Suite ZT covers the new flow. Witness reports use registry at the time of the incident.

**Previous build, v3.7.45.** [Convoy boarding](docs/CONVOY-BOARDING.md) uses a live manifest key on pendingCombat. Combat pauses at the airlock. Settle cargo only once via FieldOps and reuse CutterBoarding for risk, skill and injuries. Test suite ZP and BOT_PURSUIT=1. Lawful bots never opt in by default.

**Previous build, v3.7.44.** [Field operations](docs/FIELD-OPERATIONS.md) adds Signals recruitment, a single 12-day watch, local prize lockers, finite rival loads, and attacks on actual ore and colony shipments. Use suite ZQ and BOT_RECON=1 with delayed communications. Recon orders use the dispatch queue. Check losses against mining receipts and frontier inbound reservations.

**Previous build, v3.7.43.** [Company security](docs/COUNTERINTELLIGENCE.md) uses live carrier bookings, separate branch remittances and a bounded share of operating cash. Never credit a second vault balance. Suite ZV covers these systems. BOT_SECURITY=1 exercises paid protection.

**v3.7.42.** [Dispatches](docs/DISPATCHES.md) covers the clock, interstellar packets, courier work, rescue and warrants. Preserve port IDs. The radio links use authored light minutes, separate from map coordinates. BOT_MAIL=1 exercises paid bags. Suite XY covers communications.

**v3.7.41.** [The Forge](docs/THE-FORGE-v3.7.41.md) covers wages, startup loans, ownership and freight. Keep canaan-mutual as the internal bank key. Forge.js owns the loan pool and venture actions. BoardFunds holds the buyer’s payment. A founder is the original employee in crewDepartures, never a second copy. Run XZ and BOT_FORGE=1. [Dispatch design](docs/DISPATCHES.md) describes a future communication model.

**v3.7.40.** See [crew requests](docs/CREW-REQUESTS-v3.7.40.md). CrewRequests.js runs requests, response memories and the paid roster ashore. GameSession and Fleet check objections before taking the job. Keep payroll, attendance, personal identity and clearance expiry together. Test XQ, XK and XN.

**v3.7.39.** See [crew life](docs/CREW-LIFE-v3.7.39.md). CrewLife.js tracks home, ambitions, family introductions and posting fit. Employment.js uses actual crew ties and former employment records for referrals. LifePage.js renders the profile. Run XK and XN. BOT_FAMILY=1 enables the starting family introduction in the bot.

**v3.7.38.** See [crew contracts and recruiting](docs/EMPLOYMENT-v3.7.38.md). Employment.js handles negotiation and employer budgets. Use portDeparture for a physical handoff and preserve crew identity through CrewDepartures. PayDesk.js shows offers and transfer fees. Run the XN suite. BOT_RELEASE_OFFERS=1 tests allowing transfers instead of retaining staff.

**v3.7.37.** See [crew careers](docs/CREW-v3.7.37.md). Professions.js supplies independent skills and post ratings. Academy.js runs fee and attendance logic through CrewCareer.trainDay. The profile is in Dossier.js. Use the XF suite and BOT_ACADEMY=1. Preserve the four legacy attributes, raw marks and existing wage cycle. Keep base ability and current effectiveness distinct.

**v3.7.36.** [Relocation decisions](docs/RELOCATION-v3.7.36.md). Run `node tools/run-tests.mjs --suites=XM,DX,MC,ZM,MO` and `node tools/relocation-study.mjs 24 90 5000`. Expansion.js compares finite batches and a separate repeat-work scenario. Preserve ship and market state during scans, then recheck each real leg and the live bids. Transfer cash closes separately from the first batch. The active order tracks both.

**v3.7.35.** [HQ processing dispatch](docs/DISPATCH-v3.7.35.md). Run `node tools/run-tests.mjs --suites=DX,MC,ZM,MO` and `node tools/captain-study.mjs 20 90 --compare`. DispatchBook.js plans incoming goods and regional commitments for one watch. Never debit account balances for an intent or double-count funds already in escrow. HQ coordination is opt-in and separate from the leased office.

**v3.7.34.** [Captain processing and apprentices](docs/CAPTAINS-v3.7.34.md). Run `node tools/run-tests.mjs --suites=MC,ZM,MO,OP` and `node tools/captain-study.mjs 20 90`. MillDuty.js stores a captain's assignment on the fleet entry. Handled batches and ship totals must survive a reload. The flagship order is separate. Apprentice.js awards practice and identifies the relief who actually saved a partial result.

**v3.7.33.** [Processing, rations and crew](docs/PROCESSING-v3.7.33.md). Run `node tools/run-tests.mjs --suites=ZM,OP,MO,YC,LOSS` and `node tools/processing-study.mjs 20`. Processing.js owns the port order and delivery. A loaded MP job holds the regional funds until settlement. VoyageStores consumes a saved ship pantry. Compare ore, relief voyages and standby separately before changing extraction rates.

**v3.7.32.** [Command and colony shifts](docs/COMMAND-v3.7.32.md). Run `node tools/run-tests.mjs --suites=OP,LOSS,CW,POD,MO,FC`. Watch limits are stored in watchOrders, and resumable orders in scheduleReview. Jobs overlays show actual utility and labour allocation. Test critical event stops and manual resume when changing the watch.

**v3.7.31.** [Logistics and career tests](docs/LOGISTICS-v3.7.31.md). Run `node tools/run-tests.mjs --suites=QL,FD,AC,TC,PI`. The Quartermaster rack follows the original Petrel registry. Tier 1 flight orders stay in the carrier system. The original skiff is Tier 2. The acquisition supplier in FrontierOutpost shares the ordinary provisioning checks. Keep the active haul separate from the preferred ship so a paid return can finish after the town closes. Fleet costs roll up into the town ledger and must only be debited once.

**v3.7.30.** [Acquisitions and solvency](docs/ACQUISITIONS-v3.7.30.md). Run `node tools/run-tests.mjs --suites=AC,MO,TC,WD,PI,RS`. Escrow is outside available cash. Count `powers.awards` when reconciling NPC holdings. Incoming ore in a forecast is tonnage. Pass a separate arrival day for pricing.

**v3.7.29.** [Territory and downturns](docs/TERRITORY-v3.7.29.md). Use `towns(account)` to enumerate the primary and outlying concessions. Use `node tools/run-tests.mjs --suites=TC,RS,PI,WD,IN` for focused checks. The credit schedule is a pure function of seed and day. Keep posted quotes locked. Use a new output directory for each career batch.

**v3.7.28.** [Rival exploration and tests](docs/RIVAL-EXPLORATION-v3.7.28.md). Keep public reports separate from a personal crossing and site survey. Run `node tools/faction-frontier.mjs 100 --independent` to isolate exploration and omit the flag for the matched Cinder Veil benchmark.

**v3.7.27.** [Settlement finance and 100 careers](docs/RIVAL-SETTLEMENTS-v3.7.27.md). Use node tools/run-tests.mjs --suites=RS,PI,WD for focused checks. Settlement goods are bought at home and paid relief goes directly into local stores. The registry and the settlement sponsor are distinct.

**v3.7.26.** [Station watch](docs/STATION-WATCH-v3.7.26.md) describes local deterrence, paid faction guards and orbital maintenance. Run node tools/run-tests.mjs --suites=WD,PI and node tools/watch-trials.mjs 5 730. Watch trials start at a prepared station and top up the stores daily.

**v3.7.25.** [Optional parts orders and route accounting](docs/ON-ROUTE-TENDERS-v3.7.25.md). Check paid positioning loads against the service ledger, including before and after a save. Run node tools/run-tests.mjs --suites=PI,SR,BL.

**v3.7.24.** [Industrial powers](docs/INDUSTRIAL-POWERS-v3.7.24.md) adds separate industrial accounts, scarce supplier stock, parts tenders, ship procurement, rival settlements and paid station threats. Run node tools/run-tests.mjs --suites=PI and node tools/faction-trials.mjs 100. Economic trials use prepared industrial periods. Keep career evidence separate.

**v3.7.23.** [Positioning freight](docs/POSITIONING-v3.7.23.md) uses a funded Freight contract only after the normal leg launches. No new stop, advance or extra departure cost. Preserve the original assignment. Run node tools/positioning-trials.mjs and node tools/run-tests.mjs --suites=BL,DF,CS,CW,RX.

**v3.7.22.** [Balance tests](docs/BALANCE-v3.7.22.md) compare 100 careers and paired fleet and colony runs. Run node tools/run-tests.mjs --suites=BAL,GV,OH for the new cases. Freight authorization and broker searches default to off. Do not turn them on during save migration.

**v3.7.21.** [Planetary office](docs/PLANETARY-OFFICE-v3.7.21.md) covers appointments, 28-day spending limits and testing. Run node tools/run-tests.mjs --suites=GV for those checks. Each world has its own cabinet. Keep promoted crew in the personnel, retirement and identity checks. [Planetary works](docs/PLANET-WORKS-v3.7.20.md) covers exclusive planetary development, new industry, station raids and air quality. [Colony works](docs/COLONY-GRID-v3.7.19.md) covers the surface networks, neighbourhoods, mining and production tests. Run node tools/run-tests.mjs --suites=UG,CL for the colony checks. Forecasts run actual production on detached copies. Keep new mutable district state isolated there.

**Previous build, v3.7.18.** [Station decks, charts and surface plots](docs/PORT-ART-v3.7.18.md) covers the 137 walkable ports, map shortcuts and colony art. Run node tools/run-tests.mjs --suites=AD,OC for the station checks.

**Previous build, v3.7.17.** [Bridge art and combat](docs/BRIDGE-ART-v3.7.17.md) covers the pixel portraits, hulls, damage and browser checks. Keep assets/Tessel.png with the web build. The offline builder embeds it automatically.

**Previous build, v3.7.16.** [Paid work while docked](docs/PORT-WORK-v3.7.16.md) covers ordinary port work and the two day-455 saves. Run node tools/test-comeback.mjs --matrix --stranded for those replays. A registry on a posting ties it to the docked ship. The held flag records impoundment at signing. Older registry postings default to held.

**Previous build, v3.7.15.** [Working through impoundment](docs/IMPOUND-v3.7.15.md) covers a captain working while the flagship remains an owned asset. Run node tools/run-tests.mjs --suites=RCV,DB and node tools/test-comeback.mjs --matrix. In that release all registry postings belonged to held flagships. Berth fees and payroll continue.

**Previous build, v3.7.14.** [A captain ashore](docs/COMEBACK-v3.7.14.md) documents final ship loss, relief postings, rentals and the broker. Use node tools/run-tests.mjs --suites=RCV,LOSS. While comeback.ashore is true the zero-hull flagship is a history record. Keep it out of service, collateral and valuations.

**Previous build, v3.7.13.** [Opening years and command succession](docs/OPENING-YEARS-v3.7.13.md) covers idle formations, the launch fuel bill, captain repairs and fresh careers. Run node tools/run-tests.mjs --suites=LOSS,PW,CR,A for focused checks.

**Previous build, v3.7.12.** [Ship loss and company operations](docs/SHIP-LOSS-v3.7.12.md) covers combat losses, pods, port fuel relief, delegation and operating results. Run node tools/run-tests.mjs --suites=LOSS and node tools/run-loss-trials.mjs.

**V3.7.11.** [Tactical plot](docs/TACTICAL-PLOT-v3.7.11.md) covers flagship movement, projected firing arcs and simultaneous fire. Run `node tools/run-tests.mjs --suites=TPX,CMDX,FB,BCD` and `node tools/combat-trials.mjs --plot`. Projection is pure. The browser replays the committed frame and never rolls damage. Quick orders and remote combat retain their existing range model.

**v3.7.10.** [Combat command](docs/COMBAT-COMMAND-v3.7.10.md) covers independent combat and boarding orders. Run `node tools/run-tests.mjs --suites=CMDX,FB,BCD,RB` and `node tools/combat-trials.mjs`. Use GameSession.captainStep for one delegated action. Previews must never advance RNG. Keep elapsed time in the browser only, and keep remote fleet contacts on game days.

**v3.7.9.** [Yard trade](docs/YARD-TRADE-v3.7.9.md) covers parallel slips, sales and frontier development. Run `node tools/run-tests.mjs --suites=YST,DOX,ASX`. Customer payments must use existing company or lane wallets. The main line stays on yard.work for legacy saves. Extra lines live in yard.extra.

**v3.7.8.** [Asset profiles](docs/ASSET-PROFILES-v3.7.8.md) collect ship, craft and property data in Assets. Run `node tools/run-tests.mjs --suites=ASX`. Directory selection is local UI state. Use existing live ledgers and ship calculations for additions.

**v3.7.7.** [Company yards and trials](docs/DESIGN-OFFICE-v3.7.7.md) covers the Shipyard design office. Run `node tools/run-tests.mjs --suites=DOX`. For staged frontier trials set BOT_TERRITORY=cinder-veil and BOT_YARD=1 with `node tools/run-bot.mjs 330 2 careful normal classic`. Keep company drawings local to the save and rebuild all bonuses from validated inputs in src/data/blueprints.js.

**v3.7.6.** [Ship’s companies and colony charters](docs/SHIP-COMPANIES-v3.7.6.md) covers time to build craft, support watches, promotion, staffing and migration. Run `node tools/run-tests.mjs --suites=SCX,FD,CAP` for focused checks.

**v3.7.5.** [Playtest notes](docs/PLAYTEST-v3.7.5.md) cover founder progression, personal equipment, independent salvage rolls, yard quotes, patrol costs, freight timing, eight career distinctions and portable packaging. Preserve the existing save version. Check the buyer budget, inactive crew and remote fleet before changing equipment. Run `node tools/field-trials.mjs 10` for paired year-one careers and `node tools/yard-audit.mjs 10` for matched quotes.

**v3.7.4.** [Crew service](docs/CREW-SERVICE-v3.7.4.md) covers hiring, work credit and qualifications. Run `node tools/crew-careers.mjs` for matched assignments. Keep training at the point of real outcomes. Regular routes already settle as contracts. The v3.7.5 pass compares ship roles, economics and hull art.

**v3.7.3.** [Company materials](docs/MATERIALS-v3.7.3.md) links claim processing, station policy, captain handoffs and private freight. Private bookings reserve at posting, debit on pickup and never purchase from the public market. Keep loaded cargo out of the free balance after reload. Use `node tools/run-tests.mjs --suites=MW,MO,FP,CL` for focused checks, then run the full suite. `node tools/run-mill-freight.mjs 12` compares company and outside transport at three load sizes.

**v3.7.2.** [Mining orders and HQ](docs/MINING-ORDERS-v3.7.2.md) covers fresh starts, budget checks and cross-sector limits. Orders belong to the claim. Preserve the core Fleet offer checks for local work and recheck mining profitability at each berth. `BOT_MINING=flex node tools/run-bot.mjs 56 1 careful normal classic` exercises the captain in a prepared mine. Use `node tools/run-mine-orders.mjs 0 flex 7300 ember` for an earned second ship. Keep standby and contract trips separate from ore costs.

**Previous build, v3.7.1.** [Company economics and specialist careers](docs/COMPANIES-v3.7.1.md) includes the exact fresh-save, pressure and fleet commands. CompanyEconomy.js reviews named businesses weekly. Scheduled carriers draw directly from their route books. Keep the two quotes on one commission slot, reserve the full success fee, and test reload before settlement. Save format 3. The 20-year threshold describes elapsed time and does not imply solvency.

**Previous build, v3.7.0.** The [living industry audit](docs/LIVING-ECONOMY-v3.7.0.md) covers the 20-year careers and pressure tests. Run `node tools/run-industry.mjs 0` (also 1 and 2), `node tools/run-industry.mjs 0 carrow` and `node tools/run-industry-pressure.mjs`. See src/data/industry.js and src/engine/Industry.js. Mining.miningDay runs one shift per day, then FrontierOutpost offers remaining tickets to colony co-ops. Keep actual inputs, booked cash and delivered parts distinct. Use the same yardSupply quote for HQ, the designer and ordering. Save format 3 still loads older plants without fabricating inventory.

**Previous build, v3.6.108.** Run `node tools/run-career-paths.mjs 6` for matched Normal openings and `node tools/run-posts.mjs` for paired staged raids. See [career results](docs/CAREERS-v3.6.108.md). Ordinary tiered contracts use BoardFunds. OutlawPost dispatches through FleetCommand and does not replace the protection watch.

**v3.6.107.** Run `node tools/run-first-year.mjs` for the long campaign comparison across all six specialties, including the 100-day Hard opening. Track solvency separately from companies still in play. The careful bot changed in this build. [First-year playtest](docs/FIRST-YEAR-v3.6.107.md)

**v3.6.106.** The New Game screen creates the Derelict founders. Legacy Classic saves and engine fixtures still load. `hullTiers.js` defines hull and mount ratings. `HullLifecycle.js` settles repairs and component work. Use `node tools/run-bot.mjs 110 6 careful normal derelict` to test the opening and `BOT_IGNORE_WRECK=1` for the skiff-only control. [Playtest and hull reference](docs/DERELICT-AND-HULLS-v3.6.106.md)

**V3.6.105.** `companyWork.js` defines which jobs each mix accepts. `Fleet.js` handles standing orders and local job search. `OperatingAccounts.js` keeps company settlement history independently of individual hull sales. The bot summary distinguishes opening victories from later payoffs. [Company transition and balance audit](docs/COMPANY-WORK-v3.6.105.md)

**V3.6.104.** Classic starts suggest a specialty and the nearest funded desk. `SpecialistWork.js` holds stable listings, regional cash and saved escrow. `node tools/run-specialist.mjs 90 6 careful normal` runs fresh careers restricted to each selected profession. [Specialist career playtest](docs/SPECIALIST-CAREERS-v3.6.104.md)

**V3.6.103.** HQ sets and saves personal fleet command mandates. The player can issue temporary ship orders and launch or recall a carrier's aircraft over live radio. A charter formation runs on 12 points of hull capacity. The Mothlight costs three points and berthed aircraft use its racks. [Fleet command playtest](docs/FLEET-COMMAND-v3.6.103.md)

**V3.6.102.** The Mothlight is a four-rack capital carrier from Arclight Yard. It needs a deck chief, a technician, and assigned pilots and systems officers. Local flights use the ship's current port as a recovery point. Flints protect loaded tows and ore shipments. Gulls scout lanes and retrieve up to two escape-pod survivors at a time. Short fuel or an unavailable deck can strand a craft. [Carrier playtest](docs/CARRIER-v3.6.102.md)

**V3.6.101.** Once a boarding team extracts the captives and clears the pirates, the cutter becomes a secured salvage claim. It can be stripped at the site or towed to a licensed yard. The yard can repair and register it, and the player chooses whether to sell it from the berth or add it to the fleet. Tow, title, refit and lender deductions appear in the operating accounts. [Captured cutter playtest](docs/CUTTER-SALVAGE-v3.6.101.md) · [Boarding playtest](docs/CUTTER-BOARDING-v3.6.100.md)

**V3.6.95.** Recovery rigs give fitted auxiliaries a tow rating. The Bridge dispatches them to paid work or recorded wrecks with hired cover or an armed company escort. The recovery ledger includes fuel, payroll, cover and combat damage. [Tug playtest](docs/TUG-OPERATIONS-v3.6.95.md)

**V3.6.94.** Verified Vesta registers support a targeted or early bid subject to delivery and reputation requirements. Exposure raises the standing bar for 18 days, and Marrow can bid back at renewal. Flagship crews can take prisoners, strip wrecks or tow salvage prizes for legal registration or off-book commissioning. [Vesta and prize playtest](docs/VESTA-PRIZES-v3.6.94.md)

**V3.6.93.** Crew and contacts have persistent portrait identities. The Regions tab links dossiers for known regions, factions and companies. Leena Saye's first Marrow Line intelligence brief uses the Vesta carrier book and reserves the fee from the buyer's operating cash. Twelve yard classes and the Petrel have separate silhouettes. [Intelligence playtest](docs/INTELLIGENCE-v3.6.93.md)

**V3.6.92.** One pirate fleet can cover two to four scheduled freight lanes at a junction. Carriers can pay, hire escorts, or divert via open lanes. The Tin Horn tests cover an operating profit, cheaper diversions, and a navy shutdown. [Patrol outcomes and costs](docs/PIRATE-PATROLS-v3.6.92.md)

V3.6.91 added funded faction frigates and defection bounties. The commander can refuse the offer, be replaced, or turn over the command ship. [Both outcomes and costs](docs/PIRATE-PROTECTION-v3.6.91.md)

V3.6.90 added five Classic starts, ten seasonal freight circuits with paid returns, and rival branches funded by retained earnings. The [systems audit](docs/FREIGHT-COMPETITION-v3.6.90.md) covers the 30-region atlas, crew, economy and colony gaps. The [world naming catalog](docs/WORLD-NAMES.csv) has stable IDs and space to propose replacements.

Details are in the README changelog.

## 8. What's next

The phased plan is `docs/VISION.md` §5; the near-term notes are `docs/ROADMAP.md`. In order:

- **Next depth pass:** [100-item follow-up backlog](docs/FIX-BACKLOG.md). V3.6.1 shipped the opening prompts, Arclight operating accounts, Copperhead access and targeted bot sweeps. Other rivals can use more scheduled markets as they are built.
- **v3.7 / v3.8 HQ:** a leased berth, then an outpost (warehouse, repair, quarters, academy), then defences, raids and a refinery.
- **v3.9 Design 2.0:** point-budget ship design, hull classes, interior layout, skins.
- **v3.10 Yards:** your own construction yard.
- **v3.11 Capital ships:** carriers with hangars, small craft and pilots.
- **v3.12 Money:** insurance, bonds, going public, takeovers.
- **v4.0 Colony.**
- **v2.9 (skipped so far):** Science Officer, Quartermaster and Medic posts, paid training, companion arcs.

## 9. Known issues and ideas

- **Level-10 XP pacing:** crew reach the level cap too fast in long careers. Still open; look at XP gains in `Growth.js` and `CrewMember.js` against `XP_PER_LEVEL`.
- **Reckless bot:** loses most careers since v3.3, because it fights every raider. That's intended, but watch for it creeping into careful play.
- **Copperhead:** the Consortium prevailed in 15 of 18 control runs. The Reach dispatch shifts the vote immediately, and a 2,800 GT Kejik Gate shipment can give the Freeholds additional support. Both are one-time actions.
- **Free Fleet echo thread:** v3.6.51 explains the call sign and the Ninefold watch. The last recorded direction of the withdrawal remains available for a later expedition.
- **More conflicts:** the crisis engine in `Factions.js` is generic, so a new conflict is mostly data plus events.
- **Contract cards:** could show the faction of each end.
