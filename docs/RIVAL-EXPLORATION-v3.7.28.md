# Independent exploration and frontier logistics · v3.7.28

## Play the race

Open **Regions → Factions → Frontier surveys**. Select the staging port to see it on the Bridge. The notice names the survey sponsor, the field crew that will file, the target site, the deadline and the number of other sites still open. Older reports remain available after the news feed rolls over. The Bridge also shows the report under the local Survey leads.

- A flight can launch from day 897. An eligible power spends 16,500 GT and 12 inventory units, and commits a ship for three 28-day periods. Only known sponsors with an office, at least three free ships, a profitable month, spare stock, a cash buffer and no outstanding claims or distressed settlement may launch.
- The survey can fail. Terrain threat determines the odds. An unsuccessful expedition costs the full amount and the next attempt must wait at least 168 days. A successful flight triggers a 644-day wait before another launch. There is one expedition slot across all powers.
- On success the field crew gives 112 days' notice for **one site**. If you arrived first, your original deadlines stand. If you come later, the other sites get their usual local clocks when you arrive. A filed company project blocks rival registration. An abandoned rival town can attract another sponsor under the same registry.
- Buy one distinct fix for 1,800 GT, or 900 GT from an ally. You can also do both readings yourself. Each purchase is paid to the sponsor, respects reserves and arrears, and gives no personal survey XP. It cannot reveal a hidden port, award a planet survey, file a crossing or create a player visit. File two distinct fixes, provision the flagship for the return voyage, jump, survey in orbit and file the site.
- Survey flags, funding, the registered claimant and the eventual settlement backer are separate. New fields are optional in version 3 saves. Older saves start without backdated scouting claims.

## Supply and staffing

A convoy covers each immediate need before taking extra stock. A lost load still costs what was actually packed. A recovering settlement can reduce its hardship count when staffed, paid, supplied and out of immediate danger. It still needs health of 60 to resume growth. Critical illness, unpaid wages, failed upkeep, missing supplies and prolonged understaffing can still lead to abandonment.

A recovering town that shrank can pay to send up to three surplus workers home in a period. It keeps a buffer of three above target. The accounts separate these transfers from resignations. No new treasury grant was added.

## Matched Cinder Veil benchmark

Run `node tools/faction-frontier.mjs 100`. The same 100 seeds open Cinder Veil at five different dates. This isolates sponsor and settlement behaviour by disabling independent exploration, resetting home supplies to normal monthly and advancing 260 economic periods. Each world has four sites. These are controlled economic trials, not full careers.

| Across 500 worlds | v3.7.27 | v3.7.28 |
|---|---:|---:|
| Occupied towns at the end | 1,562 | 1,830 |
| Abandonment events | 808 | 179 |
| Union abandonment events | 354 | 92 |
| Union towns occupied at the end | 227 | 385 |
| Consortium first bids won | 196 | 196 |

Closures count events, including repeated failures of the same site. The first bidding round was unchanged. Mining still took 39.2% of the first awards and held a populated town in 497 of 500 runs. Strong suppliers remain difficult to dislodge.

## No player exploration

Run `node tools/faction-frontier.mjs 100 --independent`. This keeps the monthly market reset, removes the scripted Cinder Veil entry and enables scouting. Across 100 seeds, all seven regions appeared as the first destination at least once. There were 700 successful reports, 142 failed expeditions, 387 occupied towns at the end and 34 abandonment events. The Consortium financed 45 first concessions and finished with a town in all 100 worlds.

Every world eventually reported all seven regions. The order varied, but the long-term coverage was predictable. Each faction can sponsor only one settlement, so a filed site can sit undeveloped even when it has a healthy neighbour. Testing the cost of a second town and finding uses for dormant claims are priorities for the next pass.

## Fresh Normal careers

Run the following with a new empty output directory. The harness skips IDs already on disk.

```sh
node tools/power-careers.mjs 5 7300 ../QA-Factions/replay28 0 1 2 3 4 5 6 7 8 9 10 15
node tools/power-summary.mjs ../QA-Factions/replay28
```

The sample uses ten policies, with additional mixed and freight variants. A 20-year horizon means 7,300 elapsed days. The reckless company went bankrupt after 179 days. The other eleven reached the horizon and all saw rival towns. Four built stations, the same number as the prior version on these IDs. All seven industrial fleets retained at least one ship in the sample. No personal colony claim is required for an industrial power to expand.

| Metric | Matched v3.7.27 | Revised v3.7.28 |
|---|---:|---:|
| Rival openings | 16 | 50 |
| Rival closures | 4 | 2 |
| Occupied at end | 12 | 48 |
| Player stations | 4 | 4 |

The final sample recorded 73 rival reports, 16 failed expeditions and 310 settlement-months with a shortage. The Consortium financed six first settlements and had a median of seven ships among surviving careers. The Union retained a town in all eleven, but had a median of only one ship and 101 shortage months. The Union is still vulnerable. The sample is small, and closures in particular need more testing before inferring long-run rates.

The first pass exposed 241 rejected tender awards in four station careers and 353 rejected purchase attempts in the expansion career. The earlier UI already checked cash and room. The tender view now shares the same checks as the transaction and the harness refreshes quotes between awards. The expansion pilot checks clearance and pays the fleet charter before buying a fifth hull. Those five careers were replayed from scratch and replaced their initial results. The revised set has no recorded rejected actions or invariant flags. These policy changes mean the comparison includes changes to pilot behaviour.

The expansion pilot bought its fifth ship on day 246 and finished with 1,602,370 GT cash. The earlier four-ship run finished with 7,571,782 GT. This is cash after purchases, not profit or liquidation value. The extra hull did not pay for itself in cash under that dispatch policy.

## Verification

- All 880 automated checks passed with `node tools/run-tests.mjs`. For focused checks use `node tools/run-tests.mjs --suites=RS,PI,CL,FP,AV,WD`.
- The save checks compared company cash, day, fleet IDs, industrial accounts, site races, expedition records and station fields on reload. They covered 100 prior careers, the first 12 new saves and the revised set.
- Offline Chrome at 320, 390 and 1,280 pixels used prepared saves for three different regions. The report fitted each viewport. Buying a fix credited the sponsor, removed the offer and preserved the original deadline after reload. The staging link opened the Bridge. These were simulated viewport sizes.
- A separate flight test started after Silt Basin was taken. The captain reached Hammer Ridge, surveyed it, returned and registered the alternate site.
