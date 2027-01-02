# Living industry · v3.7.0

## Try it on the Kittiwake

Open **Market → Regional industry** or the chart's **Mining operations**. The port names open the chart. Compare buyers before cutting a load. A high empty-bin price means little if that refinery has no working cash. Check how many units it will take, then inspect factory orders and yard racks. A nearly full rack gives you a reason to place a build or switch buyer.

For an early example, fit a mining rig, repair sensors and take a navigator to Hollow Drift. Survey Carrow Tailings, register the claim, cut and load. Decide whether to pay for protection. Sell at Arclight Yard and follow the material through the next few shifts. Check the designer before ordering. Bigger orders still need the full deposit.

## What pays for what

- Sixteen works use regional docks. Local miners can sell small lots to quiet refineries after two weeks. The refinery pays from its own till. Player claims remain finite. Successful and partial paid Mining jobs supply up to 12 or 6 ore to a regional works if there is room. The worker already earned a contract fee.
- The refinery reserves processing money when quoting ore. It spends 20 GT per ore and places one refined unit per two ore on the market. A factory needs two pending units and two actual units in stock for each kit. Both counts fall together. Traders can take the goods first and delay fabrication. Stock of the same commodity is interchangeable.
- The factory pays the refinery 690 GT per kit. It can hold 24 pending units and the dock can store 16 kits per line. Today's ore cannot become a fitted kit on the same shift. When the racks fill, work backs up to the ore bins.
- Every seven days unused service jobs expire. New authorized work varies over a four-week cycle with a small allowance for completed voyages. Public maintenance generally leaves two kits in reserve. A fitting restores up to 690 GT to factory purchasing cash. A funded repair uses whole kits within the invoice. Three kits can save a build day, up to three days or a quarter of build time, within the non-refundable deposit. Previewing a ship consumes nothing. Cancelling after work starts leaves fitted kits spent. Standard construction still works with no local supply.
- Remaining regional jobs can consume delivered colony parts at staging depots. Each installation reopens one part order and 730 GT of co-op buying power. An outbound booking, lost load or empty depot cannot fund another shipment. The original delivery pays the company once. Two colonies sharing a depot rotate first refusal.
- An older save with no factory funds can get one kit financed against real stock and an open job. Settlement deducts the advance. Old smelting totals do not turn into free inventory.

**Scope.** Weekly dock customers and small independent mines are modeled in aggregate. They represent external demand and supply, with capped factory and refinery balances. The economy remains open. The Cinder plate convoy keeps its own cargo ledger. The factory-to-dock leg is regional processing, with no separate paid haul yet. Food and water agreements keep their existing limits.

## Fresh 20-year careers

[Annual figures and terminal snapshots](INDUSTRY-CAREERS-v3.7.0.csv) cover 273 records. All 16 starts used the tiered Normal Derelict, long pacing and careful bot. Three seeded worlds each ran five contract policies, plus a dedicated mining run on the first seed. The worlds share initial conditions within each column. These are repeatable comparisons, not estimated human odds. No cash grants, prepared assets or clock skips. The bot continued in free play after paying off its loan. Day 7,301 is 20 elapsed years. Each run checked invariants and reloaded final plant balances, stocks and player cash.

| Policy | 100001 | 103531 | 107061 |
|---|---:|---:|---:|
| Public | 3,452,036 GT | 3,392,885 GT | 3,601,980 GT |
| Mixed | 2,094,671 GT | Bankrupt day 6,685 | 771,842 GT |
| Survey | 4,281,228 GT | 1,919,240 GT | 1,008,272 GT |
| Recovery | Bankrupt day 2,552 | Bankrupt day 4,986 | Bankrupt day 5,031 |
| Outlaw | Bankrupt day 6,059 | Bankrupt day 3,396 | Bankrupt day 4,354 |
| Carrow then mixed | 1,175,318 GT | — | — |

Survivor figures are ending cash. All nine survivors had zero loan balance. Seven companies went bankrupt. The recovery and outlaw bot policies failed in all three worlds. These are restricted job preferences with the bot's usual trading and management decisions. They do not test every strategy a human could use.

**Direct test.** None of the first 15 bots sold claim ore. The extra run earned a 22,000 GT rig on day 223, surveyed on 226, registered on 227 and hauled 70 ore with hired protection. Arclight paid 8,820 GT gross on day 234. On day 237 the yard fitted three local kits to Tailings, a 275,000 GT custom heavy ship. It took a 27,500 GT deposit. The ship was ready on day 264 instead of 265. The company collected it on day 269 and financed 247,500 GT. The day 7,301 fleet had three ships. Its 70 claim ore and 624 contract ore were a small share of 128,992 independently supplied ore across all regions. The industry made 32,374 kits, fitted 32,339 in service and three to the new hull, and held 32. These figures count the whole network. They cannot identify the exact atoms in Tailings or attribute the company's ending cash to mining alone.

## What happens when miners push one buyer hard

[All 21 pressure tests](INDUSTRY-PRESSURE-v3.7.0.csv) use prepared Cinder Belt companies with 180,000 GT before claim setup, no debt, and one to three miners for up to 180 days. The flagship stays idle. The patrol remains on duty even when a claim runs dry. In split runs the second ship goes to Furnace Nine. The patrol is based at Tern. These are intentionally demanding operating tests.

| Seed 1234 | Ore sold | Full rack days at Tern | Mining result including cover | End |
|---|---:|---:|---:|---|
| One miner, bare | 1,044 | 0 | −5,086 GT | 180 days |
| One miner, hired cover | 1,200 | 0 | −8,354 GT | 180 days |
| One miner, standing patrol | 1,200 | 0 | −27,695 GT | 180 days |
| Two miners, Tern patrol | 2,531 | 128 | −78,670 GT | 180 days |
| Two miners, split | 1,309 | 0 | −135,881 GT | Lost after 151 days |

**Replenishment check.** For two miners at Tern in seed 1234 the factory started with 235,000 GT, spent 441,600 GT, recovered 440,220 GT from fittings, and closed with 233,620 GT and two kits. Across all three seeds this configuration recovered more than the initial budget and filled the racks for 126–128 days. The buyer kept operating after the old one-time budget would have run out.

**Balance warning.** Only two of 21 mining ledgers finished positive, both single miners in seed 1236. Hired protection netted 16,816 GT and no escort netted 17,573 GT with 55 ore lost. Nine companies failed early. A replenishing buyer does not pay for idle ships. Test faster reassignment between claims and shorter patrol commitments before increasing rates across the board.

In the pressure CSV, mineNet subtracts setup and operating expenses plus patrol accounts. cashChange includes the wider company's cash movement after fixture setup. full counts days ending with full Tern racks, low is minimum factory purchasing cash, value is kit input expenditure and renewed is net purchasing cash restored. In the career CSV, people counts the flagship crew roster, delivered counts successful missions, and hulls counts kits fitted to new builds.

## Repeat

Run from the repository root with Node. The career commands print one JSON record per run. The Carrow action trace goes to stderr.

```sh
node tools/run-tests.mjs
node tools/run-industry.mjs 0
node tools/run-industry.mjs 1
node tools/run-industry.mjs 2
node tools/run-industry.mjs 0 carrow
node tools/run-industry-pressure.mjs
```
