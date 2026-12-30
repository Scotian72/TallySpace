# Captain supply runs · v3.7.54

## Getting a second ship to work

1. In Market → Commercial relations, take two supply lots from Hollow Drift to Arclight. Deliver each one at the yard. Keep at least 35 faction standing to negotiate exclusive terms at either end.
2. Recover the Kittiwake, unberth the Shoestring and appoint a captain. Supply enough fit crew, allow freight and give the captain sector authority covering both ports or independent authority. A ship in formation or already committed to another route must be released first.
3. Sign and open **Assign a captain**. The estimate uses the current stock quote, fuel on both legs, scheduled waiting time, pay and berth fees. Aim above the displayed break-even amount. Repairs, tolls, extra stores, delays and changing market conditions can eat the difference.
4. Review the result under **Last assignment**. Release at a berth or ask the captain to finish the leg in progress. The ship holds for fresh orders. You keep any unexpired agreement and its obligations.

![Assigning Juniper at Hollow Drift](captains54/assign54.png)

## Limits and risks

One company can hold one exclusive agreement at a time across the ten supply lines. An 84-day term has six scheduled pickups, each with a seven-day collection window. Miss two funded orders and the buyer ends exclusivity. A buyer unable to fund a qualifying window can waive it. The crew still draws pay while waiting.

- The departure ceiling covers stock, fuel, provisions and tolls. The ship’s daily cap also applies. Captains preserve the largest of 5,000 GT, your cash floor or the HQ reserve, plus overdue wages. Payroll, berthing and emergencies can still cost money below the floor.
- The separate 28-day repair allowance starts on assignment. Changing limits preserves prior spending. Repairs use real yard time and tackle critical systems first. Below 35% the captain waits for repairs. A zero repair budget can leave the ship stranded.
- The buyer reserves payment at pickup. Disputed manifests can delay payment. Intervene in Market or leave the captain to wait. On the way back the captain checks for local demand for the plant’s output. A funded regional order buys the goods and reserves the delivery fee. Otherwise the captain tries the freight board. Empty returns remain possible. Turning off return freight in Fleet takes priority.
- The ledger charges all stock bought, actual fuel purchases, wages including idle days, fees, repairs and other operating costs. The last line values any shortfall from the starting tank at the source price. This estimate leaves the cash balance unchanged. Loans, company overhead and the opportunity cost of using the ship elsewhere are outside the assignment.

![Active assignment](captains54/active54.png)

## Fresh career comparison

Run `node tools/run-captain-accords.mjs`. The script starts 30 Normal, compact, tiered Derelict careers from seeds 50100–50129. After 80 days of bot play it attempts the same short approach to Hollow Drift, flies two qualifying orders, signs the agreement, unberths the original skiff and appoints Juniper Vale. No money, ships, cargo or reputation are granted. The flagship keeps working separately.

Eleven saves reached assignment. Seventeen lacked the required recovered ship and berthed skiff combination, one lacked a direct connection, and one could not load the order. These are limits of the scripted approach. A player could reposition or change ships.

Each qualified save branches three ways with a 5,000 GT departure limit and 5,000 GT cash floor. Runs continue to five days past the scheduled term. The ledger closes when the duty ends. The figures include early failures. Different decisions can lead to different damage, staffing and market outcomes.

| Return policy | Repair trigger | 28-day cap | Paid returns | Profitable assignments | Combined net GT | Median net GT |
|---|---:|---:|---:|---:|---:|---:|
| Empty | 60% | 3,000 | 0 | 0/11 | −143,091 | −13,877 |
| Seek freight | 60% | 3,000 | 39 | 3/11 | −23,770 | −1,353 |
| Seek freight | 50% | 1,000 | 37 | 5/11 | −6,739 | −643 |

### Net after fuel replacement in Galactic Tallies

| Seed | Empty | Seek freight | Seek freight with lean repairs |
|---|---:|---:|---:|
| 50100 | −13,223 | 4,991 | 5,857 |
| 50102 | −18,249 | −17,021 | −16,254 |
| 50105 | −10,496 | −1,296 | −643 |
| 50108 | −14,520 | −2,165 | −709 |
| 50112 | −16,502 | −1,353 | 5,678 |
| 50113 | −14,902 | −1,197 | 3,018 |
| 50117 | −3,604 | −3,604 | −3,094 |
| 50119 | −12,058 | 454 | −2,039 |
| 50121 | −7,913 | 4,534 | 6,421 |
| 50122 | −13,877 | −3,023 | 2,264 |
| 50126 | −17,747 | −4,090 | −7,238 |

Seed 50100 made six deliveries for 32,544 GT and five paid returns for 13,210 GT under standard repair limits. Costs were 7,600 stock, 5,304 fuel, 16,020 payroll, 4,410 fees and 2,749 repairs. The 9,671 GT operating surplus fell to **4,991 GT** after allowing 4,680 GT to replace the missing fuel.

Seed 50102 completed just one round trip on standard paid returns. Its ship spent 15,066 GT on wages alone. In seed 50113 the term ended at Arclight with one fit crew member where two were required. Profitability depends on utilization. These results cover one ship and lane and cannot establish the best settings for other ships or long-term wear.

![Completed assignment](captains54/result54.png)

## Verification

The full suite passed 1,180 of 1,180 checks. Separate staged Warden runs completed one round trip on each of the ten lines. Vigil and Reed required their regional clearances. Nine ships recorded a paid return. These short tests check routing only.

- `node tools/run-tests.mjs --suites=CDY,CAZ` covers assignment, limits, yard time, late delivery, withdrawal, corrupted saves, stranded ships and the previous manual orders.
- Offline Chrome at 320, 390 and 1,280 pixels verified assigning, updating limits, reloading, releasing, stepping time and reading the final ledger. At 390 pixels Juniper delivered on day 139, paid 126 GT for the reactor on day 140 and booked a 2,720 GT load on day 141. Reloading in transit preserved the order and it paid once on day 143.
- The offline manual includes three illustrated chapters for this feature. All 76 hull views, chapter navigation and the link into the game were checked at each width.
