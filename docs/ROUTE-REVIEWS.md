# Captain route reviews · v3.7.55

A captain asks for a review when a completed supply run is losing money, waiting could erase the profit, a pickup was missed or the ship has been blocked for three consecutive days at the source. The review waits for cargo in transit to settle. It estimates the next cycle using the two fuel prices, current stock price, wages, expected berth time and average repair costs and permitted extra earnings per completed cycle. Estimates exclude new incidents and unforeseen delays.

**HQ → Review agreement** opens the captain’s recommendation in Market. Choose any of the following.

- **Keep running** leaves orders unchanged and defers the review reminder for seven days. Pickup deadlines and ordinary consequences still apply. Ignoring a review also leaves the captain working.
- **Release ship** keeps the agreement. Cover the next pickup yourself or assign another captain.
- **End agreement and hold** costs one buyer trust and two faction standing. Pay and berthing continue.
- **End agreement and fly** accepts one specific local freight or emergency job and breaks exclusivity at the same cost. Dock the flagship at a trading port first. The ship holds at the destination on arrival. No automatic return or onward job is included.

The captain checks legal work in the same region under current risk, staffing, authority, cash and spending limits. A quote ranks positive one-way opportunities by expected margin after an empty return. It reserves no money until accepted. If circumstances change and the job no longer qualifies, the agreement stays intact. A partial payment or failure remains possible.

![Comparison with a Kejik Gate job](reviews55/loss55.png)

### Putting unused cargo space to work

Enable **Fill spare outbound space** under Captain’s limits. The captain may accept one additional freight load for the existing destination if at least eight cargo units remain and the timetable fits. The buyer’s lot has priority. Fleet’s freight restrictions still apply. The extra load settles independently and carries normal delivery risks. Existing saves default to off. Paid return freight is separate.

![Allowing extra freight](reviews55/space55.png)

## Fresh-save tests

Run `node tools/run-captain-accords.mjs`. Thirty Normal, compact, tiered Derelict starts used the same opening as the [previous study](CAPTAIN-ACCORDS.md). Eleven qualified for the Shoestring comparison. The other 19 did not meet this scripted setup. The tests cover one lane and one ship type.

### Did accepting another job help?

Eight qualified careers offered a live replacement at a review on the standard repair policy. For each, the study branched from the same snapshot, keeping the flagship docked. Each comparison ends on the same day for its three branches, at least two days beyond the alternative’s scheduled duration and once all three ships are docked with no outstanding supply order. Figures are incremental ship operating results in GT including starting fuel consumed, wages and berth charges during the observation period. They exclude the value of lost standing, future supply rights, financing and overhead. Ships can end at different ports.

| Seed | Day | Days observed | Keep agreement | Withdraw and hold | Switch jobs |
|---|---:|---:|---:|---:|---:|
| 50102 | 119 | 9 | 791 | −2,088 | −5,317 |
| 50105 | 163 | 7 | 1,565 | −1,344 | 420 |
| 50108 | 172 | 9 | 700 | −2,286 | −2,034 |
| 50112 | 111 | 8 | 1,422 | −1,075 | −1,986 |
| 50113 | 123 | 9 | −2,178 | −2,178 | −1,053 |
| 50121 | 155 | 9 | −1,918 | −1,719 | 1,955 |
| 50122 | 137 | 8 | 2,743 | −1,384 | 589 |
| 50126 | 136 | 8 | 740 | −1,992 | −2,358 |

**Keeping the agreement won six comparisons.** Changing jobs won two and turned a profit in three. A positive one-way estimate is a weak reason to surrender a route. Kejik Gate looked profitable in one direction in six quotes but all six showed a loss with an empty return. An owner planning to work at the destination might still take one.

In offline Chrome at phone width, the day 172 Kejik Gate job in 50108 paid 1,874 GT on a partial delivery. The day 155 Arclight job in 50121 paid the full 4,548 GT. After operating costs through day 164, switching in 50121 made 1,955 GT while staying lost 1,918 GT.

![A replacement that could cover its return](reviews55/other55.png)

### Did spare outbound cargo help?

Each of the eleven assignments ran four ways. All sought paid returns with a 5,000 GT floor and 5,000 GT departure ceiling. The figures below cover assignment earnings after fuel replacement. Standard repairs target 60% with 3,000 GT per 28 days. Lean repairs target 50% with 1,000 GT.

| Repair policy | Spare freight | Extra loads | Combined net GT | Profitable |
|---|---|---:|---:|---:|
| Standard | Off | 0 | −23,770 | 3/11 |
| Standard | On | 5 | −22,550 | 3/11 |
| Lean | Off | 0 | −6,739 | 5/11 |
| Lean | On | 2 | −8,058 | 5/11 |

Extra freight generated 1,567 GT in gross receipts under standard repairs and 754 GT under lean repairs. Changing jobs can also change wear, morale and future opportunities. The sample is small, with few qualifying extra loads. The results support leaving the choice with the owner.

### Verification

- `node tools/run-tests.mjs --suites=RVA,CDY,CAZ` checks review timing, routing from HQ, snoozing, stale quotes, failed authority and funding checks, withdrawal, delivery through reload, cargo capacity and separate income.
- Offline Chrome checks at 320, 390 and 1,280 pixels cover the HQ link, decision controls, cargo permission, reload and the illustrated manual. These are simulated widths.
