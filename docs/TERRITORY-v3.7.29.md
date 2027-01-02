# Territory and credit downturns · v3.7.29

## Reading the frontier

Open **Regions → Factions → Territory** to see registered rival sites, including those without a sponsor. The register shows the current operator, takeover warnings, goods needed and the most recent transfer date. Selecting a charted town opens the map. For an unvisited region the link leads to the staging port. Site reports and the Bridge use the same ownership records.

Each power can finance **three operating concessions**. A registry filing and an operating concession are different. A firm can retain its filing after a town closes. A rival can finance a new attempt there. Your registered projects stay outside this process. A concession covers one site and gives its operator local reach for attacks and paid defence. It confers no automatic control over the other sites on the planet or the whole region.

When your neighbour is in trouble, you can deliver supplies for payment from its treasury or let another operator take its chances. Check the delivery berth carefully. A shortage at one town cannot be filled at another, and a quote from the previous operator expires at handover. A sponsor must cover wages, arrears and upkeep across its holdings before it can buy your cargo.

## Why expansion can fail

| Minimum before a bid | First | Second | Third |
|---|---:|---:|---:|
| Uncommitted ships | 2 | 4 | 6 |
| Commercial offices | 1 | 2 | 3 |
| Treasury in GT | 246,000 | 331,000 | 416,000 |
| Industrial stock | 24 | 30 | 36 |

- Each winning bidder commits 156,000 GT and 24 stock. Bidders need a profitable operating period and no unpaid claims. Existing towns must be established and stable. Coverage in the same region helps a bid, while each existing concession reduces its score.
- Each additional town ties up a commercial slot and costs 1,800 GT per period. Convoy capacity is divided among the active towns. The oldest gets first call on scarce ships. Stock, treasury, payroll and the actual home depot are shared. Each town still has its own workers, residents, local stores, morale, health and accounts.
- Treasury pressure begins when the operator has less than 50,000 GT plus two periods of payroll and settlement obligations. A fleet below three available hulls for two sites or five for three also causes pressure. It rises one point per strained review and falls one per sound review.
- At three points the youngest holding is vulnerable. Three hardship periods can also expose a troubled town in a multi-site portfolio. A town gets six periods of protection after filing or transfer. A qualified rival must still pay the full investment. At most one takeover or new concession is funded per review.
- A takeover keeps people, staff, local accounts, health and stores in place. The outgoing operator remains liable for unpaid wages. A complete failure can instead close the town. The former sponsor must wait six periods before bidding again. Each faction can still lose its last town to insolvency or a persistent supply crisis.

## Credit calendar

The world seed determines a squeeze in each 52-period block. A period is 28 days. The warning is visible 56 days in advance in Factions and on the public contract board. A squeeze lasts five to nine periods, followed by two periods of recovery. Reloading cannot reroll the calendar.

The peak cut of 16–28% applies to settlement sales. Local industrial orders pay about four fifths of that percentage less and fewer slots are offered. Private firms outside the route simulation lose half that percentage of weekly customer revenue. New public freight, passenger and feeder work pays 8–14% less. Courier, survey and prospecting offers take a smaller cut. Existing contracts, emergency rates and already posted work keep their terms. Other factors such as reputation, port conditions and risk still apply.

## Controlled benchmarks

The tests below reset home markets to normal every 28 days and advance 260 industrial periods. They isolate the economic rules from the rest of a career. Only powers the player has contacted may bid.

- `node tools/faction-frontier.mjs 100 --independent` let rivals explore without player assistance. Across 100 seeds there were 696 survey reports, 568 occupied towns at the end, 113 abandonment events and 61 transfers. The Consortium won 50 first sites and held 203 towns at the end. It also lost 30 concessions to other operators. The Union held 76 towns and never reached two simultaneously in this test.
- `node tools/faction-frontier.mjs 100` used five opening dates for Cinder Veil with automatic scouting disabled. Across 500 worlds, 1,978 of 2,000 sites had residents at the end and there were 246 abandonment events. The previous version recorded 1,830 and 179. Heavy turnover can mask how quickly vacancies fill. The Consortium won 204 of 500 first sites, up from 196.

| Independent worlds | Average operating result per power per period | Closures per 1,000 occupied town-periods |
|---|---:|---:|
| Normal | +4,426 GT | 1.3 |
| Warning | +3,762 GT | 0.6 |
| Downturn | −4,300 GT | 1.1 |
| Recovery | +943 GT | 3.1 |

Operating results use the monthly operating ledger before expansion, concessions and survey investments. The closure rate uses the population of active towns at the start of each period. The recovery window saw 11 closures over 3,587 occupied town-periods. Timing alone cannot establish the cause of any individual closure.

## 100 fresh Normal careers

[Career and faction data](TERRITORY-v3.7.29.csv) contains one row per unique seed. All runs began in the Derelict with the long campaign calendar. Ten policies each used ten variants. The bot made choices through game actions. Each run continued to 7,300 elapsed days or a terminal game outcome. This sample measures bot behaviour. Its survival rate is not a prediction for human players.

**91 reached year 20, nine went bankrupt.** Eight failures were reckless captains and one was a skiff operator. All nine failures came before the first downturn. Among the survivors, freight career 35 ended with −324 GT and 584,420 GT in unpaid wages. Its station was still present. Reaching the horizon is not a solvency test.

| Policy | Reached 20 years | Player stations | Median final cash in GT |
|---|---:|---:|---:|
| Mixed | 10 | 9 | 10,166,602 |
| Skiff | 9 | 0 | 7,919,097 |
| Survey | 10 | 0 | 5,080,872 |
| Recovery | 10 | 0 | 11,754,870 |
| Outlaw | 10 | 0 | 828,197 |
| Freight | 10 | 9 | 2,196,287 |
| Security | 10 | 0 | 8,888,111 |
| Mining | 10 | 0 | 19,808,902 |
| Expansion | 10 | 0 | 2,467,087 |
| Reckless | 2 | 0 | −8,373 |

Cash includes failed runs and excludes asset value. Policies can supplement their primary work with other income. All ten expansion runs finished with five ships. Only mixed and freight policies explicitly pursued station construction. The calendar puts the surface colony milestone beyond this horizon.

### Territorial results

- 90 worlds saw a power with two populated settlements and 54 saw three. 57 worlds saw sustained overextension. 54 saw a takeover and 63 saw an abandonment.
- 658 openings minus 132 closures left 526 populated towns. The 76 transfers changed operators without creating a new town. At least five industrial fleets remained active at each monthly observation.
- 455 downturns covered 3,175 of 23,745 monthly observations. There were 15 closures and nine transfers during downturns. The remaining events occurred outside the squeeze itself. There was no comparison cohort without downturns, so we cannot attribute the losses to a particular cause.

| Operator | First concessions | Opened | Closed | Took over | Ceded | Populated at end |
|---|---:|---:|---:|---:|---:|---:|
| Union | 21 | 84 | 21 | 7 | 0 | 70 |
| Consortium | 41 | 223 | 45 | 17 | 41 | 154 |
| Freeholds | 15 | 175 | 24 | 22 | 23 | 150 |
| Orthean | 1 | 8 | 2 | 0 | 0 | 6 |
| Tessaran | 2 | 31 | 7 | 6 | 1 | 29 |
| Breakwater | 8 | 94 | 25 | 21 | 11 | 79 |
| Keel Syndic | 3 | 43 | 8 | 3 | 0 | 38 |

The Consortium has the strongest opening but finished just four towns ahead of the Freeholds. The Union rarely funded a second concession, and the Orthean presence was small. Contact requirements limit which powers can bid. Mining still led the cash rankings by a wide margin. The next balance check should compare earnings after capital cost and count distressed survivors separately.

### Verification and reproduction

Use a fresh output directory. The career runner skips completed IDs so an interrupted batch can resume.

```sh
node tools/run-tests.mjs
node tools/power-careers.mjs 9 7300 ../QA-Factions/fresh29
node tools/power-summary.mjs ../QA-Factions/fresh29 ../QA-Factions/fresh29.csv
```

- All 889 automated checks passed. Offline Chrome checks at 320, 390 and 1,280 pixels covered the territory list, a threatened concession, a food sale at the second settlement, the contract board warning and save reload. These checks used prepared saves.
- The first run of career 1 stopped on day 6,958 when a waypoint rescue reused a former employee's name. Rescue generation now checks the full name registry. IDs 0–17 were rerun from day one after the fix. Only the corrected results count. Career 1 reached day 7,301 with 70,139 GT.
- All 100 final saves passed reload and invariant checks. For each faction, opening cash plus sales minus spending matched cash on hand. Openings plus takeovers minus closures and transfers out matched the surviving populated towns. Another 112 saves from the previous two builds passed migration checks.
