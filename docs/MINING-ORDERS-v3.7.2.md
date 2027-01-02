# v3.7.2 · Mining orders and headquarters

## Play it

1. On the sector map, survey and register a claim. Expand a buyer under the available mining ship to see the current quote before assignment. Fit a mining rig or stocked mining drones, assign a captain and provide at least 24 cargo space.
2. Assign the ship. **HQ → Cash and mining** and the claim card share the same standing orders. New assignments and old saves start on **Fixed buyer**. The owner can always change policy, choose another regional buyer at berth or bring a load back to the claim. Finish a crossing before diverting it.
3. Choose the minimum expected Galactic Tallies per day and the maximum chance of interception on a loaded leg. A zero margin setting still requires a positive expected net. Set the captain’s daily spending limit and protect zero, seven or fourteen days of fixed company bills. The spending cap covers routine purchases. Payroll, berths and emergencies can still draw cash.
4. Check **HQ → Decision queue** for holds and ships showing a loss over 28 days. The 30-day cash outlook projects payroll, berth fees, scheduled debt, office rent and site upkeep with no new income. It excludes future discretionary spending, emergency repairs and unbooked jobs.

| Order | When a trip fails the limits |
|---|---|
| Fixed buyer | Keep the original route and existing spending rules. No automatic margin test. The ship holds after exhaustion. |
| Ask before changing | Wait and recheck the selected buyer. The owner can change buyer, lower limits or release the ship. |
| Switch buyers | Pick the qualifying regional buyer with the best expected net per day. Hold if none qualifies. |
| Switch or take local work | Also try one suitable legal contract in the same region, then recheck the claim. Continue looking for local jobs after depletion until released. |

A captain set to **Ask before taking work** cannot switch or accept a side job independently. The mining assignment itself authorizes cutting and deliveries to the designated buyer if eligible. Local contracts pass the normal broker, funding, range, equipment, crew, risk, law, work-focus and spending checks. Loaded ships finish their cargo order. A dedicated escort keeps the pair together and prevents unrelated contracts. A shared patrol can continue protecting other miners.

### Reading the estimates

The quote prices the next loaded trip and empty travel. It estimates extraction time, payroll, supplies, fuel at local prices, tolls, berths, hired or dedicated cover, wear and raid losses. The raid ceiling uses the most exposed loaded leg. It measures the chance of attack, not the probability of losing cargo. Shared patrol costs stay on the patrol ledger.

The quote deducts other company cargo already inbound against available space, purchasing cash and sponsored ore. It estimates a second load using the remaining stock and demand. It assumes no intervening replenishment, uses conservative cost allowances and does not reserve a sale. A later delivery can still receive a different price or leave ore unsold. A full bin, a new storm or a crew refusal can change the next decision.

## Twenty fresh careers

[Annual snapshots and terminal results](MINING-CAREERS-v3.7.2.csv) · Normal Derelict · long calendar · four worlds · 7,300 elapsed days or bankruptcy. Four seeds use three combinations of captain background and best friend specialty. The owner took recovery work and traded, paid off the loan, registered a claim, bought a used second hull outright, fitted a rig and hired a captain. No money, ships or claims were granted. The bot suppressed unrelated ship purchases to keep this a two-ship comparison.

Each pair used the same initial world, ship, price, claim and assignment date. All had a seven-day reserve, a 5,000 GT daily limit, hired crossing protection and sector authority. The Cinder Belt owner bought a gate licence, travelled to Ember Wells and used Bellows Station's yard. The first buyer was deliberately set to distant Furnace Nine to test correction. The Reach owner used Carrow Tailings and its sole regional outlet, Arclight. A third Cinder Belt policy kept the first buyer and manually returned the miner to ordinary sector work as soon as the claim was exhausted.

| Region and starting seed | Fixed, then hold | Fixed, then redeploy | Flexible | Flexible ship operating net |
|---|---:|---:|---:|---:|
| Cinder Belt 100001 | 5,481,696 | 7,916,323 | 1,129,887 | +7,244,643 |
| Cinder Belt 103531 | 1,809,414 | 19,997,788 | 13,557,599 | +8,020,732 |
| Cinder Belt 107061 | 418,166 | 9,528,873 | 9,437,900 | +6,455,333 |
| Cinder Belt 208079 | Bankrupt day 6,880 | 1,374,183 | 5,130,998 | −2,322,722 |
| Reach 100001 | Bankrupt day 3,424 | — | 4,417,845 | −3,178,247 |
| Reach 103531 | 2,258,979 | — | 7,727,401 | +3,405,415 |
| Reach 107061 | 2,515,413 | — | 5,409,725 | +5,407,253 |
| Reach 208079 | 4,372,690 | — | 4,424,928 | +3,847,521 |

The three policy columns show company cash in GT at day 7,301 or the failure date. Ship operating net includes the miner’s receipts and costs across its whole service, including idle time. Acquisition, rig purchase and claim registration are separate capital or setup costs. Company cash includes the flagship, those purchases and other activity. Neither measure is liquidation value.

- All four flexible Cinder Belt captains switched to Tern. The average direct mining result across those four went from a loss of 86,855 GT at Furnace Nine to a gain of 46,618 GT with flexible orders, before standby and other contracts. The Reach provided no second legal buyer. All eight flexible companies reached year 20 solvent. Six miners finished with positive ship operating net. In two companies the flagship and other income kept the company afloat despite a losing miner.
- Manual redeployment finished with more company cash in three of four Belt cases. The flexible miner itself earned more than the manually redeployed ship in three of four. Different decisions change later jobs, incidents and random draws. Eight paired starts do not establish human win rates.
- The starting claims are finite. Under fixed orders in the Belt, the owner could redeploy the miner by day 443, 446, 429 or 600 respectively. Many years of the flexible results come from non-claim contracts. The fixed-and-hold control intentionally leaves an exhausted ship on payroll. Use the redeployment comparison to judge whether you want to delegate that decision.

The CSV records ore sold, direct mining margin including claim setup, standby expenses, local contract receipts less voyage costs and the ship’s full operating net. The hold count records new episodes, not days. The jobs count records local contracts launched. Delivered is the flagship's overall mission success count. Values are cumulative, so do not sum successive annual rows.

## Six-month fleet pressure test

[168 operating trials](MINING-PRESSURE-v3.7.2.csv) · six seeds · seven combinations each of one to three miners, buyers and protection · four policies. These use prepared companies, finite deposits and ordinary costs after setup. The flagship stayed at berth. The review policy received no manual intervention.

| Standing order | Company gained cash | Lost before day 180 | Median cash change | Buyer changes | Other contracts |
|---|---:|---:|---:|---:|---:|
| Fixed | 0/42 | 12 | −178,620 GT | 0 | 0 |
| Ask | 0/42 | 9 | −159,637 GT | 0 | 0 |
| Switch | 0/42 | 8 | −171,870 GT | 98 | 0 |
| Flexible | 32/42 | 0 | +64,930 GT | 42 | 1,135 |

Medians are rounded to the nearest GT. Changing buyers alone improved cash relative to fixed orders in 30 of 42 cases. Payroll and idle time still consumed the gains. In review mode 39 individual mining ledgers were positive before standby costs, but only six remained positive after those costs. Taking other contracts helped pay for the gaps.

With flexible orders, 10 of 18 single-miner companies, 10 of 12 two-miner companies and all 12 three-miner companies gained cash. The median paired improvement over fixed orders was 240,995 GT. The amount of ore sold fell from 75,781 to 49,747 units. The higher cash result came with less material reaching industry. A fleet supplying its own factory may want a fixed buyer even on a poor commercial run.

`mineNet` includes setup and patrol costs. `combined` adds contract voyage net and subtracts standby. `cashChange` starts after setup and includes the rest of the business. These controls use ships already owned. The results cannot establish the return on buying a new hull.

## Verification

All 653 automated checks passed. Twelve new tests cover buyer selection, budgets, authority, exposure, a buyer running out of money, safe release, cargo and escort locks, standby costs, resuming after a contract and save migration. The fresh careers checked daily invariants and final cash and order state after reload. Six additional 56-day bot runs exercised the flexible policy.

Chrome at 1280 and 390 pixels used a prepared save to place a miner on review, follow the HQ hold, change the minimum margin to 100 GT per day, authorize switching and reload. The captain changed from Furnace Nine to Tern Kilns. The selection and margin survived and both layouts fit the viewport. The 20-year careers were automated engine tests.

### Reproduce

For each index from 0 through 3, run the first five commands with that index. The last commands run the prepared comparisons and regression suite.

```sh
node tools/run-mine-orders.mjs 0 fixed 7300 ember
node tools/run-mine-orders.mjs 0 redeploy 7300 ember
node tools/run-mine-orders.mjs 0 flex 7300 ember
node tools/run-mine-orders.mjs 0 fixed 7300 carrow
node tools/run-mine-orders.mjs 0 flex 7300 carrow
node tools/run-industry-pressure.mjs 180 fixed audit
node tools/run-industry-pressure.mjs 180 review audit
node tools/run-industry-pressure.mjs 180 switch audit
node tools/run-industry-pressure.mjs 180 flex audit
node tools/run-tests.mjs
```
