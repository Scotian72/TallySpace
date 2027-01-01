# Expansion under pressure · v3.8.6

**59 of 100 companies reached year 50.** Four more survived than in v3.8.5. Both target careers gained survivors. Larger fleets were less common and the flagship still subsidized many other ships. [Player guide](EXPANSION-v3.8.6.md) · [Paired career ledger](balance386-careers.csv) · [Skiff experiment](balance386-skiff.csv)

## Fresh Normal Derelict starts

Ten seeds per policy, followed until bankruptcy or 18,250 days. All 41 failures were bankruptcies. There were zero simulation flags. The ledger pairs each new start with the same seed in the archived v3.8.5 panel. Eight previously lost companies survived and four previous survivors failed. Among 51 pairs that finished both times, 13 ended richer, 4 poorer and 34 unchanged. The median paired change was zero.

| Policy | Prior finishers | New finishers | Median GT left among new finishers |
|---|---:|---:|---:|
| Mixed | 8 | 8 | 52,897,160 |
| Skiff only | 0 | 0 | — |
| Survey | 8 | 8 | 2,795,688 |
| Recovery | 10 | 10 | 13,950,182 |
| Outlaw | 6 | 6 | 93,383 |
| Freight | 3 | 4 | 47,597,529 |
| Security | 9 | 9 | 17,020,823 |
| Mining with recovery work | 10 | 10 | 42,288,399 |
| Expansion | 1 | 4 | 32,475,851 |
| Reckless | 0 | 0 | — |

The last column is closing cash. It excludes the assets, debts and results of failed companies. Each group is small. These are strategy checks with scripted decisions, so they cannot establish player win rates. The freight policy restricts flagship board jobs to freight, passenger, emergency delivery and courier work. Other activities and autonomous auxiliary jobs remain available. Expansion targets five ships including the flagship.

## Where owners still get hurt

| Measure | v3.8.5 | v3.8.6 |
|---|---:|---:|
| Reached years 1, 5, 20 | 79, 75, 66 | 79, 75, 66 |
| Median ending cash of survivors | 15,792,853 | 16,384,568 |
| Reached 3, 5, 10 ships | 27, 26, 16 | 26, 22, 12 |
| Positive auxiliary fleet operating net | 23/37 owners | 21/37 owners |
| Individually profitable auxiliary ships at stop | 131/223 | 119/190 |
| Auxiliary ships below minimum crew | 98/223 | 41/190 |
| Empty auxiliary ships | 83 | 25 |
| Recorded quits | 985 | 740 |
| Stations, colony starts, open colonies | 17, 14, 11 | 16, 13, 11 |
| Viable colonies | 10 | 11 |
| Viable and positive in final year | 6 | 7 |
| Viable and positive over lifetime operations | 0 | 2 |

* **Expansion.** All ten reached five ships. Six went bankrupt. Only two of the four survivors had positive combined auxiliary ship net. The other two kept going with 12.6m and 20.1m GT in cumulative auxiliary losses. Check how much work the flagship is financing before adding a new wage bill.
* **Freight.** Three survivors reached 12 hulls and ended with positive auxiliary margins. The fourth reached four ships, opened a dry colony and carried a 14.75m GT auxiliary deficit. One failed before the first year was out. Better established rates cannot rescue an opening cash crisis.
* **Crew.** Every short watch at the end belonged to a failed company. Fewer failures and smaller fleets explain part of the aggregate change. Even among the 51 matched finishers, quits rose from 96 to 116. Retention still needs work.
* **Colonies.** Both Veil Ridge colonies opened. One earned 45,644 GT in the last year and the other lost 507,739 GT. Both had lifetime operating deficits. Only two Veil Basin sites covered cumulative operations. Site net deducts station costs, colony costs, repairs, supplies, freight and guards. It excludes construction capital. Viability requires reaching the end, at least 16 residents, health 60, approval 50 and no site or company arrears.
* **Next balance priority.** Price the benefit that freight escorts and supply ships deliver to other assets, then have HQ compare those benefits with the cost of replacing or withdrawing a ship. Recovery and mining hybrids still won all ten runs apiece. An across-the-board income increase would widen the gap.

## What changed in the test

Rates and broker selection changed in the engine. Freight and expansion policies also used the eight-week forecast, waited 90 days between acquisitions and looked for at least 25,000 GT after reserves. The expansion buyer compared payroll on suitable hulls. These decisions are optional in play. The comparison measures those changes together. Different decisions also change subsequent random draws. The automated careers do not choose the new discretionary equipment, industrial products or research. Those use separate focused tests.

## Holding the skiff in reserve

Another 20 fresh careers used the same freight and expansion seeds and disabled the test captain’s skiff deployments. These runs are separate from the primary 100. The standard policy can deploy the skiff when eligible. Both policies can buy other ships. The comparison tests a strategy, including any replacement spending it induces.

| Policy | Standard finishers | Reserve finishers | Positive auxiliary net, standard → reserve |
|---|---:|---:|---:|
| Freight | 4/10 | 5/10 | 3 → 3 |
| Expansion | 4/10 | 1/10 | 2 → 0 |

Holding the skiff helped freight seeds 55 and 65 but lost seed 15. It lost expansion seeds 18, 28 and 98. Both expansion policies reached five ships ten times. Keeping a free hull in the bay while shopping to a fixed ship count can be expensive. Freight seed 5 finished with 37,702,933 GT under the standard policy versus 17,366,046 GT in reserve. A negative skiff account is a reason to review the job and its alternatives. It does not demonstrate that the company would do better without the ship.

## Reproduce

Use a new output directory for each run. The runner skips completed IDs. The baseline directory below contains archived v3.8.5 data. The paired ledger uses “verified” for the baseline and “v386” for the new run.

```powershell
$env:CAREER_SEED_BASE='3757501'
$env:BOT_CABIN='weekly'
$env:FAMILY_ORIGIN='cycle'
$env:FAMILY_POLICY='roster'
$env:BOT_DELEGATE='1'
$env:BOT_PACED='0'
$env:BOT_CIVILIAN='1'
$env:BOT_BUILDERS='1'
$env:BOT_CAPITAL='1'
$env:BOT_RESERVE_SKIFF='0'
node tools/power-careers.mjs 9 18250 ../Balance386/v386
node tools/balance383.mjs ../Balance385/verified ../Balance386/v386 --economics --cluster --csv=docs/balance386-careers.csv
$env:BOT_RESERVE_SKIFF='1'
node tools/power-careers.mjs 3 18250 ../Balance386/hold 5 15 25 35 45 55 65 75 85 95 8 18 28 38 48 58 68 78 88 98
node tools/compare-skiff.mjs ../Balance386/v386 ../Balance386/hold docs/balance386-skiff.csv
node tools/run-tests.mjs
```

All 1,412 checks passed in two regression shards. The long careers use Node. Offline Chrome at 390 and 1,280 pixels checked all seven intelligence records, portrait comparison, the workshop pause and reload, a change to pharmaceuticals, unberthing and recovering the skiff, starting Whalom research, the used-hull forecast and buying personal supplies and equipment. Browser scenarios used a prior late-game save and a prepared rescued ship at Arclight.
