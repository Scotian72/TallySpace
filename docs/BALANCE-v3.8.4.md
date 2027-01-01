# TallySpace v3.8.4 balance report

**Nine of twelve colonies paid their final year's operating bills. All twelve still had unrecovered operating losses over the full history of the site.** Fixed-region surveying became substantially harder. Moving to different markets rescued four of those five bankruptcies.

[How the new decisions work](CAPITAL-v3.8.4.md) · [200 career records](balance384-careers.csv) · [20 survey records](balance384-survey.csv)

## Results from the same 100 starts

| Outcome | v3.8.3 | v3.8.4 |
|---|---:|---:|
| Reached year 1 | 77 | 77 |
| Reached year 5 | 74 | 73 |
| Reached year 20 | 68 | 66 |
| Finished year 50 | 61 | 55 |
| Median final cash among survivors | 19,957,987 GT | 18,924,960 GT |
| Reached 3 / 5 / 10 hulls | 26 / 24 / 14 | 26 / 24 / 14 |
| Positive auxiliary fleet margin | 23/36 | 24/36 |
| Positive auxiliary ship margin | 134/208 | 135/208 |
| Below minimum crew | 46/208 | 49/208 |
| No crew | 37/208 | 41/208 |
| Opened a station | 13 | 14 |
| Began building a surface colony | 13 | 12 |
| Opened a surface colony | 11 | 12 |
| Viable colonies at year 50 | 10 | 12 |
| Viable with positive final 28 days | 2 | 9 |
| Viable with positive final 365 days | unavailable | 9 |
| Viable with cumulative operating profit | 0 | 0 |

All 45 final failures were bankruptcies. IDs 88, 90 and 94 survived after previously failing. IDs 2, 8, 12, 22, 32, 44, 54, 62 and 67 failed after previously surviving. Of 52 surviving pairs, 22 finished richer and 30 poorer. Median paired cash change was −934,058 GT. The early survival rate did not change.

## Colony economics

All twelve settlements followed the tenth ship. They opened between days 8,355 and 9,549, about 23 to 26 years into play. Median operating surplus over the final year was 500,771 GT. One wet site lost 97,084 GT. Both dry sites still required subsidies, 294,833 and 505,204 GT. Annual accounts include service costs, freight, defence and packaging wages. The older build retained only 56 days of transactions. Its annual results cannot be reconstructed from those saves.

For the eleven companies completing 50 years with the same site in both builds, excluding the new colony in ID 60, the combined figures were as follows.

| Measure | Earlier | Current |
|---|---:|---:|
| Final 28 days | −173,595 GT | +242,985 GT |
| Final 56 days | −377,824 GT | +431,875 GT |
| Operating balance since project start | −333,503,878 GT | −192,350,602 GT |
| Total shortage days | 6,603 | 180 |

Cumulative operating losses shrank 42.3%. The aggregate shortage count fell 97.3%, with most of the change on two dry worlds. Project dates and supply decisions vary. These comparisons measure the whole build and cannot isolate a single cause. Construction capital is separate. The history includes running the orbital site before settlers arrived.

The first v3.8.4 test exposed a dry-world problem. Food could be abundant while every ration order demanded water. The initial ID 15 company failed on day 10,113. ID 80 ended with one resident. I changed the dry recipe, protected drinking water and added two-stage household recovery. I replayed both affected seeds from the start and used both replays in the final panel. They each finished with 18 residents, 100 health, 100 approval and no shortages on the final day. They recorded 28 and 75 shortage days respectively. ID 15 sold no dry lots and ID 80 sold 331. Conservation helped them survive, but they need a different source of industrial income.

## Competition and specialist careers

| Strategy, ten each | Earlier survivors | Current survivors |
|---|---:|---:|
| Mixed | 7 | 8 |
| Skiff | 0 | 0 |
| Survey, standard policy | 10 | 5 |
| Recovery | 10 | 10 |
| Outlaw | 6 | 5 |
| Freight | 5 | 5 |
| Security | 9 | 9 |
| Mining with side jobs | 10 | 9 |
| Expansion | 4 | 4 |
| Reckless | 0 | 0 |

Rivals took 62,008 specialist orders in 33 careers. Their fees come from regional purchasing funds. No measure of individual poaching attempts was recorded. The staffing regression warrants another review before increasing competing offers.

- **Survey.** The standard approach stayed in the six home ports. A separate ten-career replay purchased the fleet gate licence around day 1,830. Those crews visited 67 to 131 ports, and nine finished. Median cash among survivors was 8,055,696 GT with the licence and 3,476,913 GT without it. IDs 2, 12, 22 and 32 recovered. ID 62 failed in both and failed earlier with the licence. Two of the five surviving pairs had less cash after expanding. These ten replays are excluded from the main result.
- **Recovery.** All ten survived. Median ending cash dropped from 21,303,680 to 15,713,059 GT. The strategy is still unusually safe in this sample.
- **Mining.** Nine crews sold ore, compared with ten before. Among sellers, median direct ore margin rose from 41,939 to 68,137 GT. Median side-job margin after standby was 8,116,000 GT in the new panel. Those results do not demonstrate that pure extraction can sustain a company. Separate medians cannot be added as a typical combined return.
- **Freight and expansion.** Neither strategy gained survivors. The automated players kept their purchasing rules. They did not act on the new HQ advice or lease berths. The [matched charter comparison](CAPITAL-v3.8.4.md) separately tested the optional lease and recovered its cost in four of six shipment sizes.

## Verification and limits

The [v3.8.3 protocol](BALANCE-v3.8.3.md) uses the Normal Derelict start, fixed seeds and 18,250 daily turns or earlier loss. It measures survival, independent hull operating margins and the first frontier project. Viability requires finishing with at least 16 people, 60 health, 50 approval, no site arrears and no wage debt. Auxiliary margins cover ships owned when the career stopped, before purchase and financing. Fleet and site costs overlap. Do not add their net results.

The earlier 100 results were reused from v3.8.3. There were 112 new launches, including the two dry-world replacements and ten optional licence runs. The same seeds improve comparability, though changing actions also changes later random events. Ten cases per strategy and only two dry worlds are too few for population estimates. No simulation flags were recorded.

Use the same environment settings as the earlier protocol, a new output folder and the following commands. The two CSV labels for the survey comparison are final and gates.

```powershell
node tools/power-careers.mjs 9 18250 ../Balance384/v384
node tools/balance383.mjs ../Balance383/verified ../Balance384/v384 --economics --csv=docs/balance384-careers.csv
$env:SURVEY_GATE='1'
node tools/power-careers.mjs 3 18250 ../Balance384/gates 2 12 22 32 42 52 62 72 82 92
node tools/balance383.mjs ../Balance384/v384 ../Balance384/gates --economics --survey-pair --csv=docs/balance384-survey.csv
node tools/charter-comparison.mjs ../Balance383/verified/0-end.save
```

All 1,396 regression checks passed. Offline Chrome at 390 and 1,280 pixels verified the HQ quote, lease purchase, reload, ration pause and discounted award using a prepared late-game save. The career simulations ran in Node. Human enjoyment, optimal route choice and simultaneous multi-world profitability remain unmeasured.
