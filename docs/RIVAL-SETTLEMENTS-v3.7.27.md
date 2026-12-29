# How rival settlements fare in v3.7.27

## Playing the new rules

In **Regions → Factions**, look for a town under an industrial power. Select the name to find it on the map. The panel shows staff, residents, morale, health and the date of the next review. Open **Supplies and accounts** for wages, expenses, losses and stock against the next 28 days of demand.

A town short of a full period of supplies can buy the missing amount directly from your flagship. The offer pays twice the usual base value, subject to a payroll and upkeep reserve. It is a spot order. You receive no advance, the buyer reserves no space, and a resupply can close the offer before you arrive. Fly to the actual site, bring the full amount in your trade hold and sell through the faction panel. Food and water used for a delivery will no longer be available to your expedition.

Delivering raises standing and puts the cargo in the town's own stockroom. It does not also create goods in the port market. A shortage during the previous review can still show until the next review. A healthy neighbour can offer station defence, while one with wage debts, too few workers, low health or failing morale will keep its ships home.

## What the simulation charges

Rival towns use an aggregate 28-day simulation. Player settlements retain their individual daily rules, buildings and ship orders. A rival supply convoy is a capacity and loss calculation, with no individual pilot or flight path. Factions can sponsor one settlement each. Only a site already registered by a rival is eligible. Your claim is protected.

* **Bids.** A power needs at least two ships, an office, positive operating income, 24 units of industry stock and 246,000 GT in working capital. Construction commits 156,000 GT and 24 units. The advantage from extra cash is capped. Local needs, logistics and a seeded competitive bid also count. Heavy Consortium shipments incur 1,250 GT of refining and handling above the first two contracts per period.
* **Staff.** An 84-day build includes a landing party and initial stores. The workforce target grows from eight to 48 as the population grows to 200. Sponsors pay 145 GT per worker each period and 260 GT per new hire. Unpaid balances carry over. Staff can resign, health can deteriorate and families can leave.
* **Supplies.** The depot buys real food, water, medicine and parts at home-market prices. More ships can move more stock. Each launch takes three units of industry inventory and 550 GT. A lost convoy still costs money and removes goods. Immigration slows when the fleet cannot carry the next cohort's needs.
* **Failure.** Local revenue depends on residents, staffed jobs and functioning transport. A town closes after seven consecutive distressed periods or when health or staffing reaches zero. Remaining wage claims follow the sponsor. The sponsor must wait six periods before rebidding. The original land registration stays in force and a different sponsor can fund the site.
* **Continuity.** The Union and Orthean each have up to twelve discounted operating periods, the Consortium eight. The reduction is at most 4,000 GT, only when the industrial fleet is down to one or two hulls and ordinary costs would take cash below 50,000 GT. It does not replenish cash, cover a settlement's payroll or resurrect a lost fleet. Usage persists through saves. The allowance is hidden from players.

## Fresh careers

[All career results](CAREERS-v3.7.27.csv) include 100 different world seeds, ten policy preferences and ten sets of operating choices. Each starts on day one of the Derelict scenario on Normal with long pacing. The horizon is 7,300 elapsed days or an earlier game-ending loss. No test grants of ships, inventory or cash. The bot can fall back on other work, so a career label describes its preferred work. Ending cash includes all activity and is not operating profit. Reaching year 20 does not require a colony or prove financial health.

**85 reached year 20.** Fifteen went bankrupt. Median cash was 5,819,564 GT overall and 8,120,091 GT among those reaching the horizon. Thirty-two companies reached a third ship, 28 rented HQ, 27 signed a pact and 16 opened a station. The test captains hired relief 557 times for 2,149,000 GT. All 100 end saves reloaded without invariant failures and all 700 industrial treasuries reconciled. The test runner also reproduced the accounts, milestones and balances for IDs 7 and 22 on a second run.

| Preference | Reached year 20 / 10 | Median ending GT |
|---|---:|---:|
| Mixed | 10 | 7,448,197 |
| Keep the skiff at the start | 10 | 16,863,071 |
| Survey | 10 | 5,059,155 |
| Recovery | 10 | 10,682,053 |
| Outlaw | 7 | 469,530 |
| Freight | 8 | 4,847,417 |
| Security | 10 | 8,901,990 |
| Mining | 10 | 18,097,513 |
| Fleet expansion | 10 | 5,237,356 |
| Reckless | 0 | −8,447 |

All ten mining companies assigned a mining ship. Mining still had the largest median closing balance. The industrial changes target rival expansion, not the player's ore sale price. The skiff preference skips recovery at the start and still permits fleet purchases. Six skiff starts reached a third ship. This is a separate opening-balance concern.

Only the mixed, freight and survey policies set out deliberately for Cinder Veil. The ordinary survey policy waited for a proven freight route before buying its gate licence. This condition belongs to the test captain. Players can buy a licence without a regular route. The 20-year window also ends just before the long campaign normally allows the first player colony. The town counts below are rival settlements.

| Sponsor | Won first site | Opened | Closed | Occupied at end | Periods short of supplies |
|---|---:|---:|---:|---:|---:|
| Union | 4 | 14 | 10 | 4 | 159 |
| Consortium | 3 | 15 | 0 | 15 | 84 |
| Freeholds | 6 | 14 | 1 | 13 | 107 |
| Orthean | 0 | 1 | 1 | 0 | 16 |
| Tessaran | 0 | 6 | 0 | 6 | 18 |
| Breakwater | 2 | 8 | 1 | 7 | 60 |
| Keel Syndic | 1 | 6 | 4 | 2 | 75 |

At least six powers kept trading at every 28-day check. In 99 careers all seven stayed active. In career 84 the Keel Syndic lost its last industrial ship. In the 16 careers with rival towns, **64 opened, 17 closed and 47 remained occupied**. Twelve of those careers saw at least one closure. The Union closed ten of its fourteen towns. The Consortium held every town it opened in these runs. Its 21 closures in the larger controlled set show that failure remains possible. The main competitive gap is retention, especially for the Union. Losing a town should hurt, but the high number of failed Union ventures deserves another test of fleet capacity and resupply decisions.

**What the survey comparison changed.** Replaying the same ten solo survey seeds with an explicit detour to the licensing desk produced nine frontier races instead of zero. These additional runs opened 48 towns and lost 13, with no player station required. Ending cash rose in seven pairs and fell in three. The comparison is separate from the 100 careers. To reproduce, set the environment variable `SURVEY_GATE` to `1`, select a new output directory and append IDs `2 12 22 32 42 52 62 72 82 92` to the career command. Rival settlement growth still requires the player to chart the area. Testing autonomous exploration by the larger powers would address this gap.

## Matched land auctions

The five opening dates and 100 world seeds per date mirror the previous test. Each simulation spans 260 industrial periods. The test sets a chart date, lets rival claims mature and restores normal home-market availability each period to stand in for daily market drift. The two contact-dependent powers are outside this test's bidding pool. First bids are counted once per world. A town can fail and another can open, so closures count events, not unique worlds.

| Power | First wins in v3.7.26 | First wins now | Towns occupied at end | Closures | Fleets still trading |
|---|---:|---:|---:|---:|---:|
| Halvorsen Consortium | 296 | 196 | 497 | 21 | 500 |
| Union | 112 | 142 | 227 | 354 | 487 |
| Freeholds | 69 | 96 | 435 | 105 | 500 |
| Breakwater | 22 | 50 | 313 | 184 | 497 |
| Keel Syndic | 1 | 16 | 90 | 144 | 474 |

The Consortium went from **59.2% to 39.2%** of first investments. It still won 69 of the 100 earliest races and held a settlement in 497 of 500 worlds by the end. Across all sponsors, 1,562 towns remained occupied and 808 closures occurred, compared with 1,755 occupied and three closures under the previous model. The Union's repeated losses warrant attention. The new rules produce far more turnover, especially for early settlements exposed to decades of operating costs.

With the discounts disabled in the same 500 worlds, the Union retained 484 active fleets instead of 487. Orthean retained 499 either way. The Consortium retained all 500 either way and drew on the allowance in just one world. The discounts had a modest effect. Mining scale remains the strongest protection against failure.

## Reproduction

* `node tools/run-tests.mjs` runs all engine and interface checks. Use `--suites=RS,PI,WD` to focus on settlements, industry and defence.
* `node tools/faction-frontier.mjs 100` runs the controlled auction. Add `--no-charters` for the matched comparison.
* `node tools/faction-trials.mjs 100` exercises a prepared shipyard with and without a standing metal order. Markets are replenished each period. The test buys 279,120 units across 100 prepared alliance scenarios. This tests throughput given an existing agreement.
* `node tools/power-careers.mjs 7 7300 ../QA-Factions/careers27` starts the career test. Use a new output directory to avoid resuming completed IDs. Save files stay local. `node tools/power-summary.mjs ../QA-Factions/careers27 docs/CAREERS-v3.7.27.csv` validates the complete set and exports the table.

## Checks

All 871 tests passed. An additional migration check loaded 110 prior end saves and verified cash, ship identifiers, faction data and station records through a second load. Offline Chrome at widths 320, 390 and 1,280 used a prepared settlement at Hammer Ridge. Three food paid 240 GT, increased local food once and reduced the buyer's balance by the same amount. Reload preserved the transfer. Selecting Hammer Ridge opened the map.
