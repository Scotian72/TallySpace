# Fleet logistics and first-year decisions · v3.7.31

**63 of 100 companies reached year 21.** The other 37 went bankrupt. Ten failures came after year ten. Of the 24 acquisitions still on the books at each run's last observation, nine had paid for themselves. All nine used the player's fleet. One of those companies still went bankrupt.

[Career results](LOGISTICS-v3.7.31.csv) · [Paired openings](OPENINGS-v3.7.31.csv)

## Which ship goes where

Flints and Gulls are Tier 1. Deploy them from their carrier for local work, screening, scouting and rescue as the flight deck permits. Recover them before changing systems. If you leave one behind, return to the port shown in Ship. Direct dispatch, itinerary orders, patrols and group transit use the same boundary even within a region. The Shoestring is a Tier 2 skiff and retains independent travel. The Tier 3 Kittiwake can carry it. Fuel, supplies and room for the return remain the practical limits on larger ships. No new fixed radius applies to Tier 2 and above.

## The founders' advantage

The original Kittiwake's fixed Quartermaster rack reads old Free Fleet seals. On ordinary freight, emergency deliveries and courier jobs it adds 12% for the first 1,095 days from recovery, then 6%. A return to the previous port adds eight percentage points. The bridge, reactor and cargo bay must each be at 45% when booked. The rate locks at acceptance. The original registry survives renaming. Buying another Petrel does not duplicate it.

The founders start with 15,000 GT on Normal. Losing or stripping the wreck ends syndicate support. Running the original skiff as flagship then costs 600 GT a day in commercial support, with a licensed operator retaining 65% of ordinary posted earnings. Separate sponsor and warrant terms still apply. Replacing the hull removes the restriction. This is a substantial deliberate penalty. A less abrupt option for a future pass would be a licence the player can earn through difficult work.

In ten paired starts using identical seeds, crew backgrounds and variants, all ten recovery attempts succeeded on days 15–24. Median cash after one year was 985,652 GT with recovery. Eight companies had multiple ships. Without recovery, two closed early. Median terminal cash including closures was 1,666 GT. One skiff finished with 16,159 GT and another financed a second hull. None of the ten skip strategies lasted beyond 1,097 elapsed days in the long runs. The comparison measures the whole opening, including starter restrictions and ship differences. It cannot attribute all of the gain to the rack. Ending cash excludes hull values and outstanding debt.

## Running an acquired settlement

1. In Powers, win a settlement bid, restore funding and choose a free ship with a captain. The ship has to be able to provision the round trip. Review any eligibility warnings.
2. Below two periods of inventory, the supplier tries to refill four periods from the staging market. It uses real food, water, fuel, cargo space and crew. The town operating cap also limits cargo spend per dispatch. Travel and wages are additional. HQ respects company reserves and ship spending rules. Local convoys can still fill shortages.
3. Choose immediate supply or wait for at least 20 funded cases. Hardship overrides the wait. The ship can resume other work between trips. Recall cancels an unloaded order or lets an underway shipment finish.
4. A healthy workshop uses a spare part to make up to twelve cases per 28-day period and holds at most 24. The old operator and friendly buyers compete based on the volume they can afford after claims and a 130,000 GT reserve. The quoted price is up to 3,600 GT a case and falls in downturns. Buyer funds are committed at pickup. The company earns only when cargo reaches staging.
5. Review freight costs and sales separately from the whole settlement balance. They are already included in that balance. Do not add them a second time. Ship acquisition, financing and unrelated overhead remain at company level.

At an owned station, enable the workshop and visiting repairs. Each job uses two finished parts and pays 38% of a qualifying carrier's won contract from its treasury. At most four visits per station per round. Maintain 36 staff, 55% integrity, working life support and standing of 45 with the buyer. Paid relief can help retain staff. Routine small supply runs consolidate when stores are safe.

## Results

| Automated strategy | Reached 20 years / 10 | Median survivor cash in GT | Stations opened |
|---|---:|---:|---:|
| Mixed | 8 | 8,447,016 | 9 |
| Skip the wreck | 0 | — | 0 |
| Survey | 10 | 4,436,810 | 0 |
| Recovery | 10 | 10,441,044 | 0 |
| Outlaw | 8 | 95,367 | 0 |
| Freight | 5 | 4,802,921 | 8 |
| Security | 9 | 8,562,705 | 0 |
| Mining with fallback work | 9 | 14,937,142 | 0 |
| Rapid expansion | 4 | 665,634 | 0 |
| Reckless | 0 | — | 0 |

The runs covered 538,582 company days. Nineteen closures coincided with wage judgments, fifteen with overdrafts and three with loan default. Twelve failures had previously held more than one million GT. Freight improved from three survivors in v3.7.30 to five here. Different seeds limit the comparison. Four freight companies failed after year ten. Mining still has the highest survivor cash but its captains do other jobs. Comparing that cash to a mine's direct operating margin would overstate mining returns.

Across 36 bids and 26 acquisitions, 24 were retained at the end of the run or closure. Fourteen of those cleared operating expenses. Fourteen recorded fleet deliveries, totaling 348 shipments and 13,010 units. Return receipts totaled 21,238,992 GT against 8,460,354 GT in attributed shipment costs. Twelve covered shipment costs. Nine covered the town's full costs including purchase. No retained town without a fleet delivery recouped its purchase. Supplier selection was voluntary, so this does not establish causation.

* Career 15 delivered 775 units over 26 trips. Return sales were 1,165,680 GT against 407,613 GT in freight costs. The town cleared 697,747 GT after purchase. The company finished with 194,345 GT.
* Career 5 spent 621,542 GT on nine deliveries for 529,200 GT in sales. The town remained 90,381 GT underwater at bankruptcy.
* Career 75 cleared 1,021,346 GT on the town but failed on payroll. A successful asset cannot guarantee company solvency.

Seventeen companies opened stations. Six of them failed. Ten stations retained at least 36 workers at last observation. Rival powers opened 511 settlements, lost 88 to closure and transferred 36 between rivals. At least six industrial powers remained active in every run. The Consortium held 133 of the 397 remaining rival sites, the Freeholds 100, and the Ortheans only three. Concentration and weak late freight liquidity remain balance risks.

The permanent settlement permit opens on day 7,301 and requires 180 supplied station days. The main test stops there. A separate 28-day continuation of all eleven surviving station owners attempted a landing whenever legally available, with ordinary careful automation between decisions. Ten landed settlers on days 7,305–7,306. Career 40 never restored the orbital operation needed for landing. This short check cannot establish long-term colony viability.

## Verification and reproduction

All 911 automated tests passed. Offline Chrome checks at 320, 390 and 1280 pixels exercised assignment, reload, recall and the opening text. A separated Gull's pickup location was checked at 390 pixels. Browser checks used staged saves. The long careers used fresh Normal starts. The reload audit checked 100 current and 100 v3.7.30 end saves for invariants and ledger continuity, allowing the new optional fields.

Run from the repository with empty output directories. The harness skips completed IDs. Each ten-career group changes the founder background, friend specialty and strategy variant. During tuning, IDs 0, 5, 10, 15, 20, 25 and 30 were rerun after the shipment and station policy changes. Only the replacement result for each seed is counted. Empty CSV cells indicate unavailable metrics. Terminal cash includes the whole company.

```powershell
node tools/run-tests.mjs
node tools/power-careers.mjs 9 7300 ../audit31
node tools/power-summary.mjs ../audit31 ../audit31.csv
node tools/power-careers.mjs 1 365 ../skip31 1 11 21 31 41 51 61 71 81 91
$env:PAIR_RECOVERY='1'
node tools/power-careers.mjs 1 365 ../recover31 1 11 21 31 41 51 61 71 81 91
Remove-Item Env:PAIR_RECOVERY
```
