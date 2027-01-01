# TallySpace v3.8.5 · 100 careers over 50 years

**Survival stayed at 55%. Fewer people quit at companies that lasted, but failures left more ships empty.** Dry assembly workshops cut losses on two established worlds. Neither new dry settlement attempt opened. The next priority is keeping expansion from consuming the operating cash needed to pay people.

[Player guide and lore](CLUSTER-v3.8.5.md) · [Paired data, 200 rows](balance385-careers.csv) · [Previous panel](BALANCE-v3.8.4.md)

## Fresh starts

Ten fresh Normal Derelict starts per strategy, 18,250 days or earlier failure. The same 100 seeds were compared with archived v3.8.4 results. Ten outcomes flipped each way. All 45 losses were bankruptcy. No simulation flags were recorded. Ending cash excludes the value of remaining assets and is not cumulative profit.

| Strategy | v3.8.4 finishers | v3.8.5 finishers | Median ending GT among new finishers |
|---|---:|---:|---:|
| Mixed | 8 | 8 | 43,324,566 |
| Skiff only | 0 | 0 | — |
| Survey | 5 | 8 | 2,795,688 |
| Recovery | 10 | 10 | 13,950,182 |
| Outlaw | 5 | 6 | 93,383 |
| Freight | 5 | 3 | 15,072,292 |
| Security | 9 | 9 | 17,020,823 |
| Mining with recovery work | 9 | 10 | 36,959,775 |
| Expansion | 4 | 1 | 17,642,558 |
| Reckless | 0 | 0 | — |

| Measure | v3.8.4 | v3.8.5 |
|---|---:|---:|
| Reached years 1, 5, 20 | 77, 73, 66 | 79, 75, 66 |
| Median ending GT among finishers | 18,924,960 | 15,792,853 |
| Reached 3, 5, 10 ships | 26, 24, 14 | 27, 26, 16 |
| Positive auxiliary fleet net among owners | 24/36 | 23/37 |
| Positive auxiliary hull net at stop | 135/208 | 131/223 |
| Short of minimum crew at stop | 49/208 | 98/223 |
| Empty at stop | 41/208 | 83/223 |
| Recorded quits | 954 | 985 |
| Arrears departures on file | 893 | 908 |
| Stations, colonies started, colonies open | 14, 12, 12 | 17, 14, 11 |
| Viable colonies | 12 | 10 |
| Viable and profitable over final year | 9 | 6 |
| Viable with cumulative operating surplus | 0 | 0 |

Viability requires finishing with 16 residents, 60 health, 50 approval, no site arrears and no wage debt. Site operating margin excludes construction. Hull net excludes purchase and financing. Fleet and site expenses overlap. Each strategy has only ten trials. Species, traits, wages, job selection and the sequence of subsequent draws can all change. The matched panel cannot isolate a single cause.

## Crew and salvage

Among the same 45 finishers in both panels, 101 auxiliary ships were held in each version. Quits fell from 85 to 71 and arrears departures on file from 60 to 31. Across all 55 new finishers, none of the 124 auxiliary ships ended below minimum crew. All 83 empty ships were on failed companies. The gap matters. A voluntary handover will never replace people when the owner cannot pay them.

Two extra freight replays turned on a 14-day reserve at HQ and used available cash to pay back wages. ID 5 failed on day 2,848 instead of 2,748 after one repayment. ID 75 failed on day 4,373 instead of 4,429 after three repayments. The reserve only governs eligible spending. It cannot fix a losing business. Prioritize a forecast of committed payroll and supply costs **before** another hull or construction order, with an option to scale back.

For the recovery strategy, completed salvage commissions fell from 43,577 to 38,771. Rival wins rose from 25,736 to 25,811. The larger change is in access to cleared claims and rates. Median ending GT fell from 15,713,059 to 13,950,182, yet all ten still survived. This is a test of the recovery desk strategy. It does not isolate running a tug business or extracting ore alone.

## Dry-world test beyond the panel

The fresh runner pursues one site per career. Both Veil Ridge attempts (15, 80) failed during construction. A separate two-colony regression put paid carrier bids on opposing food and parts routes between Veil Sluice and Veil Ridge, reloaded and checked actual deliveries and expenses. It tests stock transfers, not sustained two-site profit.

To isolate the new market, continue each **previous** Veil Ridge save for 365 days in the new engine, with and without pump sales. The managed branch calls the outpost manager during ordinary bot actions. The unattended branch leaves existing orders in place without that additional management. No money or stock was added. Changes in other sales and expenses mean the net difference can differ from receipts less fitting wages.

| Old save | Management | Pumps | Sales GT from pumps | Fitting GT | Site net off | Site net on | Improvement GT |
|---|---|---:|---:|---:|---:|---:|---:|
| 15 | Active | 82 | 242,505 | 44,280 | −435,044 | −301,420 | 133,624 |
| 80 | Active | 80 | 271,409 | 43,200 | −414,364 | −254,093 | 160,271 |
| 15 | Unattended | 8 | 27,880 | 4,320 | −451,359 | −418,818 | 32,541 |
| 80 | Unattended | 71 | 235,688 | 38,340 | −684,980 | −532,642 | 152,338 |

Both managed sites finished with 18 people and 100 health. Without active management, ID 15 fell to one resident and zero health in both branches. A profitable manufacturing order can still leave a colony dependent on subsidies.

## Reproduction

Use the settings below in PowerShell, empty output directories and the v3.8.4 archive. In the CSV, v384 is the baseline and verified is v3.8.5. Nine early mixed starts (0 through 80 by tens) were replaced after a region assignment and crew adjustments, giving 109 launches for the 100-result panel. Additional reserve tests, workshop continuations and scenario checks are excluded. Payroll Watch is advisory and was added while the panel ran. The main strategies do not use it.

```powershell
$env:CAREER_SEED_BASE='3757501'
$env:BOT_CABIN='weekly'
$env:FAMILY_ORIGIN='cycle'
$env:FAMILY_POLICY='roster'
$env:BOT_DELEGATE='1'
$env:BOT_PACED='0'
$env:BOT_CIVILIAN='1'
$env:BOT_BUILDERS='1'
$env:BOT_PAYROLL_WATCH='0'
node tools/power-careers.mjs 9 18250 ../Balance385/verified
node tools/balance383.mjs ../Balance384/v384 ../Balance385/verified --economics --cluster --csv=docs/balance385-careers.csv
node tools/pump-comparison.mjs ../Balance384/v384/15-end.save ../Balance384/v384/80-end.save
node tools/pump-comparison.mjs ../Balance384/v384/15-end.save ../Balance384/v384/80-end.save --unattended
$env:BOT_PAYROLL_WATCH='1'
node tools/power-careers.mjs 2 18250 ../Balance385/reserve 5 75
```

All 1,404 regression checks passed in two shards. Several earlier test seeds no longer produced the intended crew or combat state. Scenario fixtures were updated to reach those branches, including an explicit check on either side of displayed interception odds. The separate comeback replay lost two hulls on day 94, paid 1,248 GT in claims before borrowing and rebuilt in five one-year continuations. Historical day-23 replay options require the older simulation. Offline Chrome at 390 and 1,280 pixels checked founder choices, all seven profiles, a v3.8.4 import and persistence of the pump pause after reloading. Career runs were in Node.
