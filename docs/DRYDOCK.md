# TallySpace v3.7.48 · The dry dock

[100 changes](100-IMPROVEMENTS-v3.7.48.md) · [Desktop fitting board](drydock48/dock1280.png) · [Phone fitting board](drydock48/dock390.png) · [Supply watch](drydock48/watch390.png) · [First-year records](drydock48/careers.json)

![Four lighting conditions on a Mothlight fleet carrier](drydock48/lights48.png)

## Inside the offline copy

Open **Flight manual.html** from the same folder as the game. Select a hull, try a lighting condition and press any component to see its job, tier, fitting points and power. **Compare with another hull** pins the current fit. Choose a second hull to see the changes in storage, bunks, crew, equipment and performance. Both the drawing and the comparison use example loadouts. Check actual order costs and permissions in the game.

[Phone manual](drydock48/book390.png) · [Desktop manual](drydock48/book1280.png)

## A first flight

1. In The Derelict, use **Choose a portrait** for each founder. You can browse 96 variations per person. A name change keeps the face. Species changes redraw it. You can leave either person on the original generated appearance.
2. Inspect the Kittiwake. Pick a numbered system or its matching row to find the work order and price. Check your remaining cash before spending on the optional computer. Inspection is free.
3. Visit the ship’s record to choose one of 12 insignia and six colours. The mark stays with that hull through a rename. It grants no bonuses.
4. At the shipyard, pick a frame. Press a mount on the drawing or use the named controls. Check power, space, labour, running needs and changes in capacity. Try switching the mission bay between a probe rack and drones. **Undo** restores the last layout.
5. **Keep draft** saves up to three layouts with this career. Downloading the save carries them to another machine. Loading a draft only changes the drawing. Choose **Compare** at a yard to check a retained layout against local work. The order still needs a suitable yard, clearance and cash. A suggestion that solves a mechanical fit problem can still require travel.
6. On a designed flagship, use the service bench to preview and then book an individual component. The ship spends real time in the yard. The work order survives closing the game.
7. On a carrier, check the assigned pilot, systems officer, fatigue and fuel before extending a flight. The recall estimate shows the return day and reserve. An extra day away can strand the craft.

[Portrait picker](drydock48/picker390.png) · [Recovery controls](drydock48/rescue390.png) · [Insignia](drydock48/patch390.png) · [Flagship refit](drydock48/service390.png) · [Flight watch](drydock48/wing390.png)

![The Petrel recovery board on a narrow screen](drydock48/rescue390.png)

## Art register

The following sheets use the game's actual art functions and rendered hulls. They are reference sheets. The phone and desktop images above are captures of the offline interface. The portrait sheet mixes staged ages, species, posts, morale, fatigue and kit to make differences easy to inspect.

- [17 frame families and two small craft](drydock48/keels48.png)
- [62 choices across nine component slots](drydock48/systems48.png)
- [32 utility modules](drydock48/utilities48.png)
- [48 sample faces](drydock48/people48.png)
- [12 pieces of personal equipment and six stores](drydock48/locker48.png)

Hull lighting is rendered ahead of time with `tools/render-keels.mjs`. Fittings, wear, damage and the active selection are added in game. Starting a career, trying another face or rotating through the four views uses no paid service and requires no network connection.

## When the colony goes short

Open **Supply watch** on the active settlement. Orbit and ground have separate inventories. Coverage uses routine consumption, including booked settlers. A harvest, production order or repair can change the outcome. Inbound cargo is shown separately. Fuel powers shuttle flights and guard launches. Reserve drums for the shuttle only if you can accept the risk of a missed defence.

- When the depot cannot operate, a protected settlement can lift spare provisions from the surface. The shuttle still needs fuel, a safe berth and paid staff. It leaves resident rations, medical supplies and emergency commitments in place.
- Request a district kit on the surface or set aside materials for an orbital works. A request changes delivery targets. It spends no money by itself. Existing freight authority can still pay carriers. Clearing a request leaves booked cargo in transit.
- Give the governor a separate repair allowance of 1,800, 4,500 or 9,000 GT per 28 days. Spending counts through changes of limit. The governor needs parts and cash above the company and local floors. Outside aid remains your call.
- The site ledger compares the latest 28 days with the preceding 28 once both periods exist. The coloured bar breaks expenses into station, colony, repairs, stores, freight and guard duty. Construction stays separate.
- Open the supply agreement to see **What could close the gap?** Each alternative assumes one product and the same buyer purse. The estimate excludes stock you already promised or protected. It is a gross sales target before the cost of the next flight. A sale counts only when cargo arrives.

## Playtest evidence

### First year from a fresh save

`node tools/run-career-paths.mjs 20` ran 20 matched seeds per policy, 78001 through 78020. Runs used Normal, long pacing, the Derelict start, a dockside engineer with an engineer friend, and a careful test captain. Policies limit contract selection. Incidental trade and rescues remain possible. The public board can include armed work.

| Contract selection | Healthy at day 366 | Median closing GT | Range in GT |
|---|---:|---:|---:|
| Public board | 20/20 | 439,303 | 132,998 to 743,893 |
| Mixed including commissions | 20/20 | 876,086 | 483,200 to 1,075,052 |
| Survey | 20/20 | 441,828 | 307,054 to 546,774 |
| Recovery | 20/20 | 604,359 | 466,695 to 697,670 |
| Outlaw | 18/20 | 49,265 | −8,712 to 74,446 |

Closing cash includes the two bankrupt runs and is rounded to the nearest Galactic Tally. Profit also depends on changes in assets and debt. A healthy company must reach day 366 with nonnegative cash, sufficient active crew, no wage arrears and no loan default. All 100 recovered the Kittiwake and reloaded their final save. The bot reported zero invariant failures. The two bankruptcies were outlaw seeds 78004 and 78009 on days 206 and 52.

### Does avoiding combat actually work?

I repeated the same seeds with `node tools/run-career-paths.mjs 20 no-bounty civilian runner`. [All 60 comparison runs](drydock48/alternatives.json) reloaded without an invariant failure.

| Policy | Healthy | Median closing GT | What changed |
|---|---:|---:|---|
| Mixed without bounties | 20/20 | 770,729 | 412 salvage leads and 21 escorts |
| Civilian | 20/20 | 754,931 | No bounties, escorts, piracy or smuggling |
| Selective raider | 17/20 | 57,489 | 1,318 smuggling jobs and only two piracy jobs |

The mixed crews took 526 bounty jobs. Removing those reduced closing cash on 15 of 20 seeds, with a median paired difference of 50,718 GT. Civilian crews still beat the public board in 19 of 20 pairs. Access to commissions appears more important than any single type of armed job here. The travel and incident sequences diverge when crews pick different jobs, so the difference cannot be attributed entirely to the price of a bounty.

Try **Contracts → Ready to fly → Civilian only**. That compares legal transport, exploration and extraction from all desks. Sort by daily margin, expected cash after returning or cash after a failed job. The comparison uses the lead you picked and prioritizes jobs that cover bills through settlement. Picking a row opens its terms. Other jobs remain available below.

[Phone comparison](drydock48/jobs390.png)

### Consequences over a decade

Nine careful Derelict runs went to day 3,651 with 7,021,741–13,355,762 GT remaining, median 10,618,643 GT. Each bought only one additional hull. The matching reckless test captains went bankrupt between days 106 and 565, median day 123. Eight failed by day 146. These results describe the automated policies. Human completion rates are unknown. The careful policy rarely reinvests. A comfortable cash balance under that policy tells us very little about the cost of commanding a large fleet.

To repeat, enable `BOT_LONG_CAMPAIGN`, `BOT_ACADEMY`, `BOT_PURSUIT`, `BOT_RECON`, `BOT_MAIL` and `BOT_SECURITY` with value 1. Run `node tools/run-bot.mjs 3650 3 careful normal derelict` and repeat with `reckless`. The three runs per background cover engineering, piloting and security.

### Settlement trials

These are independent **staged** scenarios with capital and ships already available. They do not demonstrate a fresh captain reaching a colony.

- The isolated mature settlement with a fuel plant, protected stores and a governor authorized for 4,500 GT per 28 days kept 40 residents at 100% health for 365 days. It refined 174 drums, recorded no shortage days and spent 151,408 GT. No manual repairs or relief deliveries were needed. The cash-poor comparison lost on day 92. Life support can last a year while the company still needs income.
- In 15 shorter Cinder Veil tests, both policies founded ten colonies. Moving to paid freight and conserving parts raised the aggregate resident count from 59 to 117 and reduced combined shortage days from 364 to 128.
- Nine separate 365-day Cinder Veil starts used a funded expedition, three haulers and one guard. Eight reached a colony in each comparison. The table totals all nine trials. The financial column sums the final 56-day site operating reports, including station and shipping costs. It excludes capital expenditure.

| Supply policy during development | Residents | Shortage days | Recent site net |
|---|---:|---:|---:|
| Earlier resupply rules | 54 | 357 | −721,947 GT |
| Reserve plant materials and call the fuel ship earlier | 85 | 295 | −606,359 GT |
| Also withhold nine drums from guard launches | 85 | 302 | −589,960 GT |

Keeping nine drums back saved money in this group but added seven shortage days. Guards therefore retain priority by default. To run the current expedition policy, set `BOT_TERRITORY=cinder-veil` and `BOT_COLONY_TRADE=1`, then run `node tools/run-bot.mjs 365 3 careful normal classic`. Earlier policy rows are development snapshots.

**The biggest open problem is settlement income.** Paid relief can keep more people alive while consuming the cash that a young settlement needs to expand. Next, compare regular outbound loads against single-purpose supplier voyages using the same colonies and available buyer budgets. Do not assume a product sells just because a price is listed.

### Verification

The full run passed 1,100 of 1,100 tests. A profile test initially mistook text inside an encoded PNG for a numeric error. It now checks the rendered markup separately from the image payload.

- After the final lighting render, all 27 focused tests passed. All 70 ship and flight-deck PNGs decoded to distinct complete images. Six red-alert images use 4,096 lighting samples per pixel and the other 62 main hull images use 12,288. The resolution is 256 × 132 in both cases.
- In the standalone flight manual, all 68 combinations of hull and light, the mount readouts and the Petrel to Mothlight comparison worked at 320, 390 and 1,280 CSS pixels. The three extracted file contents were checked against the originals.
- The fitting sweep ran 1,054 individual substitutions on the 17 base frames, yielding 918 distinct layouts. All 38 rejected trials had at least one mechanically valid one-part alternative. Affordability, yards and clearance are separate checks.
- Offline Chrome covered the opening, founder portraits, inspection, fitting, persistent drafts, contract comparisons, refits, insignia, carrier recall and colony controls. The narrowest checks used 320 CSS pixels. These were browser viewports on a PC. Physical phone controls remain unverified.
- Run `node tools/run-tests.mjs` for the full suite or `node tools/run-tests.mjs --suites=DK,LR,ASX` for the focused checks. `DOCK_REPORT=1` and `BLOCKADE_REPORT=1` print the fitting and isolation results.
- To build the portable copy, run `node tools/build-offline.mjs ../TallySpace-v3.7.48-Offline`. Open **Play TallySpace.html** from the extracted directory. Download and import a save to move a company, including kept drafts, between browsers.
