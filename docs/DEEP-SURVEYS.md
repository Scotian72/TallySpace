# Independent survey teams · v3.7.74

On **Bridge → Region map → System**, choose a planet, moon or belt. The upper controls send your flagship on an ordinary, one-day resource flight. **Independent deep survey** assigns a second ship. The best fit observer leads the search. Other ships and your flagship can keep working. The campaign clock runs when you travel, work or advance time as usual.

- A local team needs two days for a moon or belt and three for a planet. The preview shows the leader, skill, estimated chance of a discovery, immediate payment, length and operating estimate. Check the ship’s staffing, sensors, spending limit and other assignments if it is unavailable.
- At a neighbouring port in the same region, pick **Return home** or **Stay there**. Staying leaves the ship holding at the destination after the search. You can then survey the other two bodies, issue new orders or send it home at your expense.
- In charted frontier territory, stage at the crossing’s departure port. Carry enough fuel for the whole trip plus a margin. A filed crossing and a ship capable of independent travel are required. Frontier scouts return to staging. A long multi-hop trip may need a larger tank than a starting scout carries.
- **Expeditions** below the map tracks progress. Recall a team before it finishes searching, or end its assignment at a settled stop and forfeit the sample. Wages, supplies and other expenses already incurred stand. A delay, a crew shortage, a closed crossing or a cash shortfall can put a ship on hold. Estimates assume current conditions.
- The **field ledger** lists completed reports and the last 24 incomplete trips. Open a body from the ledger to revisit its report. Earnings include actual sales only. Expenses include crew wages, supplies, berth and other ship costs and fuel purchased. To value existing fuel, net also includes starting fuel minus remaining fuel at the departure price. An increase in tank stock reduces the operating cost. Ship purchase, loan payments and unrelated company overhead are excluded.

## Discoveries

Each body has one deep search per campaign. Skill, sensor condition, probe equipment, a prior ordinary survey and frontier location affect success. The result uses the campaign seed and target, so reloading a completed search cannot reroll the find. The lead earns research practice and experience when the search is delivered. A successful search also supplies an ordinary resource report if the body was uncharted. A blank search leaves ordinary surveys available. Frontier building claims still need instruments and the filing fee.

| Outcome | Decision |
| --- | --- |
| Rare minerals | Sell assay and prospecting rights automatically if the departure region's board can afford them. Try again later if it cannot. The ordinary ore and water deposits remain separate. |
| Alien ruins | Sell the report or decode the first archive. Its frequency index flags possible technology targets, which can still turn out blank. |
| Recovered technology | Sell the design or give all survey teams a permanent 12-point skill bonus, capped at 100. This upgrade does not stack. |
| No recoverable signature | No sale or study benefit. All operating costs remain. |

The available grants share regional public contract funds. Sales reduce the available balance. Unfunded finds remain in **Review discoveries**. Studying a find gives up its sale value permanently. No alien species, factions or history are fixed by these discoveries.

## Can it pay?

Run `node tools/test-exploration.mjs 40`. Each row uses the same 40 seeds and an already staffed second ship. Local crews search New Canaan. Other crews depart New Canaan for Arclight. Return crews fly home after each body. Stay crews relocate once and search the next bodies locally. The script attempts planet, moon and belt in order, sells discoveries when funded, stops on a blocked order, and releases stalled teams after the expected finish plus five days where possible. All ship costs are checked against the fleet ledger.

| Hull and policy | Profitable runs | Total receipts | Ship costs | Fuel adjustment | Net GT per ship-day | Worst run | Best run |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pathfinder local | 28/40 | 376,382 | 169,997 | 29,760 | +631 | −5,538 | +17,349 |
| Pathfinder return | 5/40 | 381,870 | 605,952 | 92,552 | −319 | −18,164 | +8,191 |
| Pathfinder stay | 25/40 | 381,818 | 224,244 | 59,434 | +244 | −7,488 | +25,463 |
| Mule local | 24/40 | 346,028 | 259,385 | 28,458 | +217 | −8,058 | +11,144 |
| Mule return | 2/40 | 385,282 | 916,483 | 130,394 | −660 | −32,338 | +7,890 |
| Mule stay | 16/40 | 404,581 | 366,242 | 61,918 | −58 | −12,172 | +22,159 |

Across 240 short trials, 700 assignments started, 326 returned blank, 365 produced discoveries and nine were withdrawn. Some trials stopped before all three orders were available. Local and remote searches cover different bodies. Compare the two Arclight policies to isolate the effect of repeat travel. Staying ends the trial at Arclight. The cost of returning later is excluded. This benchmark tests operations, not acquisition, long-term solvency or a fresh career.

## Checks

- `node tools/run-tests.mjs --suites=DSUR,ORBS,ORBT` covers 17 checks including blank searches, depleted budgets, double sales, study bonuses, lost ships, recalls, concurrent orders, saves in transit, valid crossings and return fuel.
- With `BOT_DEEP=1`, `node tools/run-bot.mjs 30 2 careful normal` uses a two-ship fixture. One seed yielded three blanks, another earned 18,418 GT in gross receipts.
- Offline Chrome at 390 and 1480 pixels verified dispatch, reloading, keeping a sensor array, selling a vault report for 5,788 GT, and staying at Arclight. The phone-width trial also checked the mineral sale and a blank belt. An engine trial sent the flagship on an escort to Kejik Gate while a scout searched Arclight and returned.
- Save format v3 keeps an optional exploration book. The test harness uses prepared fleets. Existing companies do not need to restart.
