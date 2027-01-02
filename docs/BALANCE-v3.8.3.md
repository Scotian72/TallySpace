# TallySpace v3.8.3 fleet and settlement balance

**More companies can keep a fleet earning. Surface colonies still need a subsidy.** On the same 100 starts, three tuning passes raised 50-year survival from 58 to 61. The clearest improvement was staffing. The share of auxiliary hulls below minimum crew dropped from 40.1% to 22.1%.

[Download the complete career table](balance383-careers.csv) · [Settlement construction](SETTLEMENT-v3.8.2.md)

## Four measurements of the same 100 starts

Each pass used the preceding results to choose fixes. The last column is a separate run after the third set of changes. Counts are careers unless specified.

| Measure | v3.8.2 | After 1 | After 2 | After 3 |
|---|---:|---:|---:|---:|
| Reached 365 days | 77 | 77 | 77 | 77 |
| Reached 5 years | 73 | 73 | 74 | 74 |
| Reached 20 years | 66 | 66 | 68 | 68 |
| Finished 50 years | 58 | 59 | 61 | 61 |
| Reached 3 / 5 / 10 ships | 26 / 24 / 13 | 26 / 24 / 13 | 26 / 24 / 14 | 26 / 24 / 14 |
| Positive auxiliary fleet margin | 19/36 | 20/36 | 23/36 | 23/36 |
| Positive auxiliary ships | 118/197 | 123/197 | 135/208 | 134/208 |
| Ships below minimum crew | 79 | 65 | 46 | 46 |
| Ships with nobody aboard | 66 | 53 | 37 | 37 |
| Stations opened | 13 | 13 | 13 | 13 |
| Surface builds started | 9 | 9 | 13 | 13 |
| Colonies opened | 9 | 9 | 11 | 11 |
| Viable at year 50 | 7 | 8 | 9 | 10 |
| Viable and positive over final 28 days | 0 | 3 | 1 | 2 |
| Median final 28 days, all opened sites, GT | −18,083 | −10,513 | −14,296 | −8,755 |
| Median cash of survivors, GT | 19,932,067 | 19,957,987 | 19,957,987 | 19,957,987 |

## What changed and why

1. **Find customers for stocked warehouses.** Colonies were storing food and water while paying freight and guards. Visiting industrial carriers can now buy up to six surplus food and water pairs per paid call. Each purchase consumes stock and debits the carrier, capped at 22% of the job value with a 120,000 GT cash floor. The site must operate a commercial terminal and retain its reserves. Three viable sites finished in surplus for the last 28 days, but 65 ships still ended below minimum crew.
2. **Make the cost of the next ship visible.** A low asking price masked the cost of a large watch. Used listings show staffing gaps, pay and projected cash after purchase, signing, known bills and 28 idle days. Arclight rotates capital auctions and keeps a small commercial option. Outer yards retain their local hulls. Civilian captains can look for funded alternatives when none of the ranked offers can launch under orders. Four more builds started. Only one viable colony ended with a 28-day surplus, down from three in the first pass.
3. **Keep small dry settlements supplied.** Recyclers retain fractional output. A staffed, protected dry station with a grow room and sound pumps can recover two water units per day at the cost of one extra part per week. Emergency transfers retain two days of orbital water. Governors can count available boxed provisions above protected floors. Cargo customers can also buy up to two spare parts, subject to their funds, storage and a 15% ticket cap. One more colony cleared the viability test. Survival stayed flat and one fewer ship earned a positive margin.

## Where the gains held up

Six previous failures survived (IDs 8, 10, 15, 58, 65, 78). Three former survivors went bankrupt (38, 48, 88). All six changes in the expansion strategy cancelled out. Among the 55 companies surviving both builds, seven ended richer, seven poorer and 41 with exactly the same cash. The median paired cash change was zero.

| Strategy, 10 starts each | Baseline survivors | Final survivors |
|---|---:|---:|
| Mixed | 6 | 7 |
| Skiff only | 0 | 0 |
| Survey | 10 | 10 |
| Recovery | 10 | 10 |
| Outlaw | 6 | 6 |
| Freight | 3 | 5 |
| Security | 9 | 9 |
| Miner | 10 | 10 |
| Expansion | 4 | 4 |
| Reckless | 0 | 0 |

All 13 final surface builds started after the company reached ten ships. Eleven opened between days 8,337 and 9,991, roughly 23 to 27 years in. Builds 25 and 75 stopped with 168 and 919 workdays completed out of 1,008. The ten-ship milestone measures peak ownership. It does not certify ten productive hulls or impose a hard unlock.

Eight matched careers opened the same site in both builds and completed 50 years (0, 5, 20, 35, 50, 70, 80, 85). Their combined final 56-day operating deficit fell from 427,711 to 253,413 GT, a **40.8% reduction**. Their combined full-history operating deficit fell only **9.7%**, from 263,990,307 to 238,252,082 GT. Opening dates differ. Every final colony was still cumulatively negative before construction capital. Only ID 5 was profitable over both the final 28 and 56 days.

Dry worlds remain precarious. ID 80 at Veil Ridge ended with 18 residents, up from one in the baseline, yet experienced 5,152 shortage days out of 8,260 settled days. ID 15 ended with 14 people. An endpoint health score misses years of deprivation.

## How to read the data

- Each career starts fresh on Normal with the Derelict opening and runs daily for 18,250 days or until loss. The 39 final losses were bankruptcies. Survival is one outcome in an open-ended game. It says little about whether a human will enjoy a strategy.
- Each batch reused the same 100 seeds, founder variants and automation settings. Changes in actions can change later random events. This is a tuning sample with only ten starts per strategy. The final batch tests the changes on familiar seeds. It cannot establish an overall improvement for unseen players.
- The same opt-in builder policy ran even on the baseline game. The old test player stopped buying at four hulls. Mixed and freight founders can now seek a charter, target up to twelve hulls and assign up to three suppliers during construction. Variants include deliberate fleet abstention. Purchases use game cash, local markets and real staff. These results are specific to Cinder Veil and should not be compared directly with older capped campaigns.
- Auxiliary margin sums lifetime operating income less recorded costs of ships still owned at the endpoint, including early failures. It excludes hull purchase and financing. Vacancies include walkouts. Site operating net subtracts station, colony, repair, supply, freight and guard costs from sales, excluding capital. Do not sum fleet and site results because some costs overlap.
- Viability requires finishing 50 years with an open colony, at least 16 residents, health of 60 or better, approval of 50 or better, no site arrears and no company wage arrears. The CSV records the first project and uses elapsed days for career duration and game days for milestones.

## Reproducing a batch

Use a new output folder for each build. The runner resumes by skipping existing IDs. Use the same test tools with the baseline game at 94ffafa to reproduce the original comparison.

```powershell
$env:CAREER_SEED_BASE='3757501'
$env:BOT_CABIN='weekly'
$env:FAMILY_ORIGIN='cycle'
$env:FAMILY_POLICY='roster'
$env:BOT_DELEGATE='1'
$env:BOT_PACED='0'
$env:BOT_CIVILIAN='1'
$env:BOT_BUILDERS='1'
node tools/power-careers.mjs 9 18250 ../Balance383/repeat
node tools/balance383.mjs ../Balance383/repeat --csv=../Balance383/repeat.csv
```

The comparison tool accepts multiple folders in order. It checks IDs, seeds, elapsed time, cash and auxiliary ledger totals against end saves. No career raised a recorded simulation flag. A regression check caught missing regional specialty hulls during yard rotation. The eleven final workers that had loaded the earlier code were replayed on the corrected build before compiling the panel. Each seed counts once per batch.

All 1,386 automated checks passed. After the panel, a guard against negative boxed material forecasts during player-ordered isolation was added and tested separately. The career policies do not select isolation. The used yard was also checked in Chrome at 390 and 1,280 pixels and the offline build was opened locally.

## Next balance work

1. Compare paid freight and guard duty against self-supply over rolling 365-day windows. Show owners the annual subsidy and the production volume needed to cover it before settlement.
2. Track consecutive shortage days and lost residents alongside end health. Test a dry planet through pump outages and spare-part shortages on new seeds.
3. Revisit freight and expansion failures before raising rewards. Compare the same crews buying a ship, chartering cover and declining the purchase. Keep the risk of insolvency.
