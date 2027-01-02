# Underserved markets · v3.7.36

**Before buying a ship**, open HQ → Underserved markets. The shipyard has the same comparison. Choose a spare freighter with at least three fit crew, room for materials and permission to accept freight independently or within a sector. The list starts with the highest recorded standby bills, then crowded ports and low earnings. A busy route, formation, paid batch, return or unfinished voyage keeps a ship out of the list.

## Reading the recommendation

- **Current bids** compares local processors, inputs, engineering yield, buyer shortages, inbound cargo and your other processing captains. The desk models up to three consecutive batches against finite stocks and budgets. It allows a different buyer for each batch. The route card names the first buyer.
- **First trip** subtracts the one-time move from the first batch margin. The move includes loaded fuel consumed, wages, departure berth, gate fees and required stores. Each delivery covers inputs, processing, risk and an empty return.
- **90 days** is a scenario. Assume the quoted mix repeats at 85% utilization after travel, give each active processor an equal share of regional funding and charge standby for remaining time. The estimate uses fractional throughput. Demand may dry up, rivals can undercut you, and accidents cost extra. When there is no local batch, the comparison assumes the ship stays idle. Side jobs and a standby release can do better.
- **Try** means the projected ship net is both positive and better than staying. **Smaller loss** flags an alternative that beats sitting still while still costing money. Neither predicts the whole company's result.

Open **Review move** to check the stops and confirm. The move replaces local work and changes the sector for sector captains. Processing specialists keep their trade. No purchase, stock deduction or escrow occurs at scan time. Each hop checks open lanes, reserve and spending limits. Captains may take eligible freight along the way. They check bids again at the new base. To cancel the assignment, use Fleet → Standing orders → Processing and standby. A ship underway completes its current hop. After materials are paid for, the usual delivery and forfeiture rules apply.

While the assignment is active, HQ shows the transfer cash result, operating net since the order and the same net with fuel valued at departure prices. It includes work in progress, so a paid batch can show red until it sells. The transfer closes once, separately from the first delivery. Ending the assignment removes this comparison. The ship's operating accounts and reports retain their usual history.

## Matched 90-day study

Run `node tools/relocation-study.mjs 24 90 5000`. [Per-run results](relocation-v3.7.36.csv).

These are staged capacity tests. Each company starts with a flagship, three used Mules, a charter, ample working capital and a transit licence. Alternate between Arclight Yard and Halvorsen Deep. Run shared processing for at least 15 days, select the free ship with the highest recorded idle bill and fork the same save three ways.

1. Continue the current orders.
2. Move the ship to HQ’s highest-ranked alternative, even when HQ warns of a loss.
3. Keep the current ships and buy another used Mule at the crowded yard. Hire to minimum complement and give it the same orders.

The comparison sums the processing fleet's operating accounts, including wages, berth, inputs, processing fees, fuel purchases, tolls, supplies and repairs, and values changes in fuel at opening prices. Cash on an unfinished batch has gone out even if its payment is due tomorrow. It excludes the flagship, common overhead, financing, depreciation, hull resale value and the separate purchase and signing outlay. The buyer pays cash. Outcomes use actual simulation rolls. Decisions change the order of later events.

The initial 24 comparisons used different seeds and ranked the first few batches alone. They exposed the risk of moving inside the same regional budget. The final comparison uses the longer scenario above. The sample covers two deliberately congested yards, with local overflow work turned off. It cannot establish that expansion is generally unprofitable.

### Results in Galactic Tallies

| Decision group | Cases | Fleet stays | Fleet moves one | Fleet buys one | Selected ship after moving |
|---|---:|---:|---:|---:|---:|
| HQ recommends a move | 14 | −100,124 | −29,912 | −170,718 | +21,068 |
| HQ sees no profitable improvement | 10 | −71,691 | −1,626 | −119,589 | −15,495 |
| All starts | 24 | −88,277 | −18,126 | −149,415 | +5,834 |

All figures are mean operating results over 90 days. Across all starts the purchase also required an average 140,751 GT up front. The player still owns the extra ship. In the CSV, `forecast` is the selected ship's projected 90-day net, `transfer` is the quoted move cost, `arrival` is the actual arrival day, and `delta` is the change in fleet operating net from moving instead of staying. The two selected columns cover only the individual ship. A stay flag includes loss-reduction suggestions.

- **14 recommendations.** The selected ship averaged −49,374 GT if left at home and +21,068 GT after moving. Ten turned a profit. Moving improved the fleet result in 13 cases, by an average 70,212 GT across all 14. Only three fleets ended above zero. All 14 moves beat buying another ship at the congested yard on operations alone.
- **10 cautions.** Forcing the best alternative still helped eight fleets. Four moved ships made money. A loss-making ship can free up enough work back home to improve its sisters' results. HQ estimates the individual ship and does not simulate that benefit. Some choices also change later random events.
- **Success.** Seed 6582 moved FS-2 from Arclight to Debris Court on day 16. It arrived on day 40 and made 25,726 GT over the full window. The processing fleet made 83,961 GT. Staying lost 14,493 GT.
- **Failure.** Seed 5565 projected +13,185 GT for the ship going to Arclight. It lost 36,209 GT. In seed 6695 the moved ship made 28,081 GT while the fleet finished 2,961 GT worse than staying.

### Verification

The full suite passed 951 checks. After the final locker carry-forward and display changes, 42 related checks passed with `node tools/run-tests.mjs --suites=XM,DX,MC,ZM,MO`. The 72-run comparison repeated with identical output. In offline Chrome at widths 390 and 1280, the Arclight ship took a multi-hop order for Penny Ferry, reloaded in transit and arrived on day 20. HQ and Shipyard shared the receipt. Its 7,014 GT transfer cash cost is net of any en-route earnings and excludes the value of fuel already aboard.
