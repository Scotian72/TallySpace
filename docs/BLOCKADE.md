# Port authority · v3.7.47

A prepared Lark Sluice kept all 40 residents healthy and the station online through a full year without outside shipments. Fuel was only one of the problems. A working clinic, workshop and shuttle had to get the right supplies into orbit. Station repairs and payroll still needed money.

[Phone view](blockade47-phone.png) · [Desktop agreement](blockade47-desktop.png) · [All 19 runs](blockade47.csv)

## Playing the blockade

After the founding party lands, select the colony on the Bridge and open **Port authority**.

1. Check the water supply and the depot. The electrolysis plant takes 8 days, 22,800 GT, 14 metals and 10 parts. In a working station with room in the tank, two water make two fuel drums every three days. It leaves at least 12 water in orbit, or 16 under protection. Each drum holds four units of ship fuel. A shuttle trip costs one drum.
2. Use **Protect reserves** to set imports to local production first. The orbital targets are 18 food, 16 water, 5 medicine, 12 parts, 10 metals and 12 fuel drums. The existing industrial stock policy can hold back more. The new floors restrict discretionary freight, visiting ships, machine-shop inputs and orbital industry. Repairs, emergency relief, residents and defence can use these stocks. Raids can still destroy them.
3. The shuttle can now lift unboxed food, water, medicine, parts and metal above ground needs without a cooperative buyer. It leaves four days of rations, two clinic treatments and seven each of parts and metal, subject to surface storage and actual supply. Existing shortages stop this uplift. Switching back to full surface stockpiling prioritizes filling the ground warehouses. Releasing reserves leaves the current import mode in place.
4. Try **Start 365-day blockade exercise** on a backed-up save. It uses real time, resources, upkeep and repairs. Cancel the exercise at any time. A real cordon begins when a score-three warrant reaches its patrol date in the colony or staging region. The exercise control cannot lift a naval cordon. A warrant normally lasts 60 days after the latest report. The annual exercise holds the same commercial restrictions for the full test.
5. New supply runs, network freight, new return bookings, manual depot transfers and settler landings stop. Awarded jobs can finish. The patrol still allows guards and local shuttles. This models commercial access. It does not simulate a fleet fighting through an encirclement.

## Trader terms

Pick one available company. A short permit covers 14 days of awards with a 45% freight premium. The escorted agreement requires reputation 25 and covers 60 days with a 15% premium and stronger protection. Prices use reputation and local warrant pressure. You can ask for 25% off once a week. The displayed chance includes reputation and warrant pressure. A refusal loses that trader for seven days. The others remain available.

The permit fee comes out of company cash immediately and appears under freight. Fund the **local** freight board, post a lot, wait for a bid and award it. The trader needs capacity, stock and an open lane. The fee buys access, with no guarantee of cargo. Loaded goods can be lost. Unspent escrow returns to the local account. A reported raid in either region voids the agreement for future bids. Contracts already awarded retain their price and cover.

## Controlled year at Lark Sluice

The test begins on campaign day 79 with a staged colony in Cinder Veil, two sun farms, two ice water plants, quarry, workshop, clinic, housing and 40 settlers. Construction and growth use game actions with setup stock supplied before the test. The warehouse starts stocked. Downward imports are paused and the cooperative is off. No stocks or money are injected during the year. Unless stated otherwise the company starts with 2,000,000 GT, handles local failures and repairs orbital damage when affordable. Four reloads exercise persistence. The test checks game invariants on surviving days.

| Policy | Residents left | Surface shortage days | Station offline days | Drums made | Site spend in GT |
|---|---:|---:|---:|---:|---:|
| Prepared, sealed | 40 | 0 | 0 | 174 | 127,480 |
| Prepared, one paid parts shipment | 40 | 0 | 0 | 174 | 132,274 |
| No new measures | 1 | 261 | 334 | 0 | 70,492 |
| Plant alone | 1 | 261 | 334 | 2 | 92,392 |
| Reserves alone | 1 | 189 | 269 | 0 | 76,540 |
| Both measures, no repairs | 1 | 263 | 257 | 40 | 97,984 |
| Both measures, 60,000 GT start | 12 at loss on day 92 | 0 | 69 | 4 | 28,320 |

The sealed reference case ended at 100 health with 37 drums. The company ended with 1,314,246 GT. The 127,480 GT is site spending including the plant and repairs. Other company expenses also continued. The same well-supplied location under twelve more incident seeds (4701–4712) retained all 40 settlers with no shortage or offline days. Repair interventions ranged from 10 to 12 and spending from 127,480 to 129,280 GT. These runs vary incident timing after setup and share one layout. They establish a way to survive on a water-rich world. Poorer sites, other populations and financial independence need separate tests.

In the paid run the permit cost 804 GT on day 80. Veil Relay Freight delivered six parts for 3,990 GT. This shipment was optional in that layout. In offline Chrome at 390 and 1280 pixels, buying the permit a day earlier cost 799 GT. After a reload the six parts landed on day 89 for the same 3,990 GT and the plant had completed its first batch. A separate check with the cooperative on and surface imports resumed used 182 locally made drums with no shortages in either branch.

## Progression check

Nine cautious Derelict starts finished their first 365 days. A separate 180-day Cinder Veil bot check started with four auxiliaries and 540,000 GT. All three classic test hulls founded a colony, but their ordinary trade plans finished with only 7, 7 and 5 settlers, respectively. The Iron Ledger recorded 28 shortage days, Boundary Mark 32 and Needle Path 50. All three had negative recent site margins. None invoked the blockade policy. This is the next progression gap to investigate. The late-game survival test starts beyond that vulnerable founding phase.

## Reproduce

```powershell
$env:BLOCKADE_REPORT='1'
$env:BLOCKADE_SWEEP='1'
node tools/run-tests.mjs --suites=ZL
```

The CSV counts days from the test start. The seed column uses the setup seed for the reference cases and the replacement event seed for the twelve variations. Spending is the change in the project ledger. Cash is the end balance of the whole company. A resident leaving the settlement is not necessarily a death.
