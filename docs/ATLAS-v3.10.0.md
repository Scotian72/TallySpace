# TallySpace v3.10.0 · The cluster atlas

## A first trip

1. Start a Normal Derelict career. At Hollow Drift the cruiser has no nameplate or identity in its core. The hull class can be recognized. Give it its first name when you bring it into service or launch unregistered. Existing careers keep ship names.
2. Open **Regions → Cluster atlas** or select the station flag. Find **Tally Reach**, then **From Vyxe**. Gold links and numbered stops follow the real import corridor. The diagram shows known connections. Timing comes from the port graph. Only the local office confirms a consignment and date.
3. Open **Market** and buy food. At **Treaties → My desk**, compare your cost with the offer on Ark passage. Eight units across one or several deliveries earn 180 days of toll relief for that corridor. Compare the immediate sale margin with wages, travel and other uses of the cargo. The certificate has little value without the licence to cross.
4. If you expect repeated crossings, consider underwriting the public escort. The quote shows the protection firm and the break-even crossing count for your hull. A patrol costs 240 GT for 84 days. It adds 15 percentage points to the certificate and reduces the raid roll for public loads using the corridor from 17% to 4%. The player still needs private protection. An embargo interrupts savings.
5. Survey a body from **Bridge → System**. Compare **Survey exchange** bids after ten days of analysis, or 21 in wild space. Public release gives +2 trust on the buyer’s links. An exclusive sale earns 70% extra. Lanhk, Imperial Tendu and Rha desks pay a 20% research premium. Older data loses value down to a fifth. A sale consumes the rights and the buyer’s money. You keep your map.
6. On the frontier, a seeded evacuation trace can turn up on roughly one body in eleven. Search locally before selling the report or leave the ship alone. A day of work costs fuel and requires safe return reserves. A failed tether damages sensors. Success yields salvaged tech and a manifest that raises the report’s base value from 12,400 to 14,500 GT for an unsold find. The price agreed on a signed job stays fixed.

[Opening map](atlas-map.png) · [Food imports](atlas-trace.png) · [Flags](atlas-flags.png) · [Government portraits](atlas-faces.png) · [Company marks](atlas-houses.png) · [Station families](atlas-ports.png) · [Working ships](atlas-fleets.png)

## Follow an action through the build

| Layer | Source and authority | Check |
|---|---|---|
| Identities | src/data/sovereigns.js defines 15 governments, 30 organizations, 27 agreements and seven disputes. Culture is defined in peoples.js. Local port operators retain their own standing and contracts. | ATL1 checks identities, portraits, actual capital ports and the 105 bilateral pairs in both directions. |
| Routes | Treaties.js matches maintained gates to the two governments. ClusterCouncil.js builds 46 import paths from real connected ports, using laneDays plus two handling days. Regions.js quotes tollFor for the ship in question. | ATL1 walks every port edge. ATL3 checks both directions, launch, expiry, suspension and unrelated crossings. ATL15 traces inbound stock on the chart. |
| Money | GameSession advances Council.tick daily. Every 28 days offices draw 5–9 units, collect income linked to service and the business cycle, fund production, tender and dispatch. CompanyEconomy.publicAward posts each established winner’s net to its own operating account. | ATL2, ATL6, ATL7, ATL9 and ATL13 check payments, capacity, late arrivals, a depleted treasury and repeat processing. |
| Choice | A desk calls offer before acting. Trade.settleCargoSale removes the matching cost basis. A sponsored patrol pays one specific firm. Regional customs and licence rules still apply. | ATL10 checks cash, duration and competing restrictions. ATL11 compares protected and unprotected loads using identical draws. |
| Messages | A dispute can halt departures for 56 days. Dispatches.report carries the dated suspension and reopening to a certificate holder. An already launched shipment continues. | ATL14 blocks a second bid through the same closed crossing and tests delivery after reload. |
| Survey and salvage | BodySurveys supplies the survey record, flight checks, lead skill and fuel cost. The council tracks the search result and issues one licence per record. Trade and OperatingAccounts record cargo and proceeds. | ATL5 tests both bids. ATL12 plays a seeded success and failure and reloads both. |
| Commissions | SurveyCommissions.js prices a rival quote, reserves the entire price at signing and releases a quarter up front. A late result sends the remaining escrow back to the sponsor and earmarks future sales to recover the advance. | ATL19 through ATL22 check filing, deadlines, competitor outcomes and separate browser actions. |
| Commercial operations | PublicOperators.js manages eight small divisions with cash, retainers, available boats and 56-day construction. A fence pays half of stolen cargo value. The receiving desk keeps the last manifest with its bill, losses, carrier and guard. | ATL16 through ATL18 check insolvency, construction, cash flow and availability. ATL23 reconciles a raided shipment. ATL24 checks the six role silhouettes. |
| Persistence | GameSession restores the atlas after body reports and saves offices, work, agreements, shipments, wrecks and licences. Council.problems reconciles the cash equation. | ATL4 checks old and malformed records, ATL8 checks registration and legacy names. |
| Display | UIController and Atlas.js read engine quotes. Heraldry.js supplies the same small silhouettes for flags, the chart and Flag book.html. Portraits and station families are sprite sheets in assets. | The standalone book and the playable file use the same art. The political chart hides unconfirmed destinations. |

## What moved in testing

The original neighbor-only model left several governments rationing supplies for most of a century. Even with multihop routing the quickest supplier repeatedly won with an almost empty hold. One diagnostic run saw Xeyvo ration in 830 of 1,303 cycles. Pricing a complete shipment ahead of a short trip brought the worst result in that diagnostic below 50 rounds. The final runs also include recessions and different procurement costs.

[100 public ledger trials](council-ledgers-v3.10.0.csv) pair 50 seeds with the same 50 under a renewed two-year embargo at every Arlevak border. Each runs 50 calendar years and checks inventory conservation, cash, arrival times and periodic restore. This isolates public offices. It skips ordinary company upkeep, player choices, crew ageing and other career events.

| Measure | Control | Embargo |
|---|---:|---:|
| Procurement rounds per office per run | 651 | 651 |
| Convoys launched | 482,783 | 481,346 |
| Arlevak rationed rounds during the two-year window | 4 | 314 |
| Arlevak rationed rounds over the following two years | 9 | 32 |
| All offices’ rationed rounds across 488,250 office-rounds | 3,493 | 3,907 |
| Lowest reserve cash after procurement | 26,054 GT | 30,281 GT |
| Boats ordered by the eight new independent firms | 701 | 704 |
| Boats sold | 346 | 356 |

The first fiscal pass never took any office below 49,180 GT from an opening 52,000. Cutting funding uniformly triggered prolonged failure in multiple economies. The current formula prices a basic service allowance by the commodity, reduces collections during downturns and charges triple base plus 70 GT a unit for emergency stocks. The Arlevak trial still favors solvent governments. The wider blockade trials below reached the 18,000 GT austerity threshold. None of the small organizations closed during this experiment. ATL17 forces loss of business to test closure. A toll certificate can be suspended even while the public accounts stay solvent.

[Embargo comparison](atlas-embargo-v3.10.0.csv) repeats a two-year closure for each of the 15 governments with six pairs of ten-year runs per government. Each pair uses the same seed with and without the closure. A round counts once per office that cannot cover consumption. Kelorn’s closure produced 244 additional rationed office-rounds across all six paired runs, Brador 236, Rha 199 and Galan 31. The target itself saw the most rationing during closure at Snphl Exchange, with 45 rounds against 10 in its controls. Minimum cash anywhere in the cluster reached 6,986 GT in the Vyxe and Imperial closures. These are imposed shocks. The game does not decide to blockade an entire government on its own.

[160 one-year careers](atlas-careers-v3.10.0.csv) cover 20 seed and policy combinations with eight species on each. Every captain made one reserve delivery, received 448 GT gross and recovered the cruiser. All 120 careful captains reached day 365. Eight of 40 reckless captains lasted. The 32 losses were bankruptcies. Only 23 careers ended with more than one ship.

| Bot policy | Completed | Mean operating margin before loan payments |
|---|---:|---:|
| Mixed | 24/32 | 662,550 GT |
| Survey | 24/32 | 292,440 GT |
| Mining | 31/32 | 485,591 GT |
| Recovery | 25/32 | 368,614 GT |
| Outlaw | 24/32 | 22,771 GT |

The previous v3.9.3 cohort also had 128 completions. Mean margin fell from 375,488 to 366,393 GT. Margins include early failures and exclude asset valuations and loan repayments. The policies mix activities. Species share seeds. These are regression comparisons, with no estimate of human completion rates. No bot in this panel sold a survey licence. Separate tests exercise both sales and both wreck outcomes.

[40 ten-year careers](atlas-decade-v3.10.0.csv) tested the prior checkpoint 5bc8504 with five careful policies and eight species per seed. All survived with no recorded flagship losses. Mixed operators ended with three ships each and averaged 13,239,156 GT operating margin. The four specialist policies ended with one ship each. Mean margins ranged from 637,258 GT for outlaws to 4,966,063 GT for miners. The bot’s manageFleet policy requires packet qualification for the early purchase, a proven service route for later purchases and stops buying after two additional ships. This panel measures the limits of that strategy. It cannot establish a three-ship limit in the game or prove that other methods of expansion fail. The later independent company budgets and survey commissions were tested separately.

## Can an expedition pay?

At a staging port, file a bearing and open **Survey exchange**. A government with funds can sponsor a first chart of the entry port. Match a rival quote, pass the assignment to that surveyor or keep your options open. A signed bid pays 25% now with the remainder held until an analyzed report reaches any of the sponsor’s desks. A charter for a nearby body runs for 35 days. A frontier job allows 84 days. Missing the date costs eight trust points. Later sales repay the advance. A rival can fail in the field. Its result travels by dispatch.

[300 staged flights](charter-trials-v3.10.0.csv) cover 50 seeds, two strategies, two price schedules, then a separate 50 seeds at the revised rates. The same corvette flies from Slag Hook to Pivot, surveys the chosen target and returns. The trial charges the full stores purchase, auxiliary reserve, main refuel, wages and new damage at the return yard quote. It gives no value to leftover stores or salvage, no side work and no hull financing. All crews wait out the analysis period. The original test cut off seven delayed flights and left one decision pending. The corrected test resolves those delays and decisions for every price comparison.

| Case | Profitable trips | Mean after costs |
|---|---:|---:|
| Original sponsored | 0/50 | −12,227 GT |
| Revised sponsored | 33/50 | +944 GT |
| Separate seeds, sponsored | 29/50 | +412 GT |
| Original independent exclusive | 0/50 | −13,295 GT |
| Revised independent exclusive | 5/50 | −2,365 GT |
| Separate seeds, independent exclusive | 10/50 | −2,828 GT |

All 100 revised sponsored trips filed successfully. The worst still lost 9,127 GT and the best earned 6,580 GT. Independent exploration remains weak when the ship sits idle. The premium buyers, other work during analysis and physical recovery of a manifest can change the result. The comparison holds those decisions constant. The test starts with a filed bearing, so chart acquisition, hull capital and longer expeditions need separate testing.

## Limits and next decisions

* 35 regions contain 189 location records, including 32 wild locations. Seven regions are frontier territory. Fifteen of 50 gates are survey approaches. The uncharted fraction depends on which unit you count.
* The registry links 22 established firms and eight new public contractors or raiding groups. The latter have their own cash, upkeep and boat ledgers for the public market. They still lack full commercial offices and private hiring. Public contracts simulate capacity with quotes, availability and a fallback packet service. Ships in public convoys are timed consignments. They cannot yet be boarded or individually tracked in combat.
* Offices buy one critical input and export one surplus commodity. They operate separate appropriations from the retail market. Civilian income and emergency producers are abstracted. This is a limited reserve economy. Holding every route, seizing an entire state, political succession and negotiating new alliances remain future work.
* Government names come from the notes. Transcriptions including Snphl, Goha’ta and Eghawl, leader names, colour choices, charter terms and capital assignments are editable proposals. The eight orbital styles are shared across related docks. The six working ship illustrations represent job types. They add no new purchasable hulls. The derelict is a distinct new illustration. Unique walkable interiors for all locations remain future work.

## Release checks

All 1,445 tests passed across six shards. The browser found a duplicate action name that routed a report to the old chart-filing handler. After separating the actions, Chrome verified the 5,564 GT advance, passing the bid and a 16,692 GT final payment. Both sizes received the final payment. The first run caught a missing Petrel-class identification clue. The opening now identifies the ribs while leaving the erased name a mystery. Further tests caught a shared crossing that could remain eligible for the second quote in the same round after suspension. The order loop now checks each edge again before accepting a bid.

The packaged version passed all 16 browser scenarios, including a fresh start and seven optional practice saves at each width. [Mobile bid](atlas-bidding.png) · [Raided convoy receipt](atlas-docket.png)

Chrome ran the standalone file at 1,280 and 390 CSS pixels. The tests followed a fresh food purchase, eight-unit delivery (448 GT gross), 240 GT patrol and reload. The same widths loaded a v3.9.1 Mubb save, checked robot service, registered Copper Sky on day 14, traced Vyxe imports and selected government and company records. Prepared surveys tested a 554 GT public release and a 942 GT exclusive sale on day 11. A staged frontier pair on day 16 recovered 10 salvage in one case and damaged sensors in the other. Both survived reload. Narrow desktop emulation leaves physical phone file and browser support unverified.

## Reproduction

Run from the repository root with Node 22. The last command uses an installed Playwright and Chromium. PLAYWRIGHT_MODULE and CHROME_BIN optionally select their paths. The game itself has no such requirement. The career runner writes JSON lines. Replace the first two numeric arguments with a zero-based shard and shard count to split it.

```sh
node tools/run-tests.mjs --suites=ATL
node tools/run-tests.mjs
node tools/species-careers.mjs 0 1 20 365 39200 --atlas
node tools/species-careers.mjs 0 1 5 3650 39400 --atlas
node tools/council-audit.mjs 50 50 31000
node tools/council-audit.mjs 6 10 31300 all
node tools/survey-charters.mjs 50 1240
node tools/survey-charters.mjs 50 4600
node tools/build-lore.mjs
node tools/build-offline.mjs ../TallySpace-v3.10.0-Offline
node tools/atlas-practice.mjs ../TallySpace-v3.10.0-Offline
node tools/atlas-browser.mjs ../TallySpace-v3.10.0-Offline
```
