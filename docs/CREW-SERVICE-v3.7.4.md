# v3.7.4 · Learning on the job

## What to try

Open **Crew → Recruits** and expand the ship name. Compare the best available skills, the short-handed penalty, free bunks, daily pay, signing bonus and 30-day wage commitment. Check the current job odds with the usual lead. A high command skill alone does not replace the captain. The job preview checks crew and equipment fit. Fuel, authority, deadlines and access can still prevent departure. It does not forecast raises, injuries or business profit. A dock fee is per ship and only charged while docked.

Open **Fleet → crew member → Command readiness and experience**. A qualified captain's heading changes. Look for the work log, XP sources and command checklist. The record counts full, partial and failed duties, including work done under the last eight captains. Previous saves retain their XP, watches, postings and command jobs. The new breakdown begins when you play this build.

A captain or First Officer needs 55 command, 12 command watches, five command jobs and 58 reliability. They also have to be fit. Recognition does not transfer a ship automatically. A field career can now meet these requirements without regular board work. Put a qualified officer in charge when you are ready.

## Credit rules

- The mine pays training credit on a productive cutting shift and on the last sale of a load. Loading, returning ore, waiting for a buyer and cancelling a shift pay none. Handling one load across several payments counts once. A company escort earns tactical practice for intercepting raiders.
- Wreck sweeps teach even on an empty search. A paid tow, stripped wreck or hull recovery teaches the tug and its own escort on closeout. A failed loaded recovery gives reduced credit. A missed pickup does not.
- Company construction, station supplies, colony freight, exports, paid return cargo and station defence teach the ship that did the work. Outside carriers do not train the player's crew. The lead ship on a protection demand takes the outcome on its record.
- Survey fixes and public rescues retain their existing XP and gain service history. Normal contracts and formations retain their settlement path. Non-contract work does not manufacture paid jobs, cash or conventional contract wins.
- The new specialist watches include the captain, executive officer, lead and relevant officers. Other fit hands rotate up to the normal complement in order of least service on that duty. Injured and airborne personnel are excluded. Ship officers learn more on relevant assignments. Post duty and XP scale with the work.
- Remote ships cannot earn passive mentoring XP or port practice while parked. Intentional shore courses remain available. The player flagship still supports supervised mentoring dockside. Fatigue now reduces job effectiveness gradually above 70, up to a 40% reduction at exhaustion. Injury penalties remain separate.

## Matched assignment trials

Run `node tools/crew-careers.mjs`. Ten prepared starts per policy use seeds 1111–1120. Each starts on day 12 with a four-person auxiliary, 180,000 GT, no loan and a registered Ember claim. The flagship stays put. No new assignments or rescues by the player after launch. These trials isolate orders and deliberately let unattended businesses fail. XP is the total earned by the original 40 auxiliary hands, including XP spent on levels. Qualifying for command is distinct from an appointment.

| Orders | 90-day XP | Hands earning XP | Captains qualified by day 90 | Median days to qualify | Survived one year | Survived five years |
|---|---:|---:|---:|---:|---:|---:|
| Fixed | 11,262 | 40 | 10 | 26 | 0 | 0 |
| Flexible | 13,410 | 40 | 10 | 26 | 10 | 10 |
| Ordinary contracts | 14,150 | 40 | 10 | 39 | 10 | 10 |
| Parked | 0 | 0 | 0 | — | 0 | 0 |

In v3.7.3 the same fixed crews sold 6,960 ore in 90 days for zero XP. In v3.7.4 they sold 7,371. Outcomes diverge as crew gain levels and the simulation consumes different random rolls. These are controlled starting conditions, not identical later events. Mining qualifies a captain quickly because cutting and hauling are distinct duties. Revisit that advantage as more career paths are compared.

| Orders | Level 3 | Level 5 | Level 8 | Level 10 | Median morale at 90 days | Company departures counted as quits |
|---|---:|---:|---:|---:|---:|---:|
| Fixed | 100 (18) | — | — | — | 62 | 70 |
| Flexible | 96 (37) | 283 (21) | 880.5 (14) | 1,585 (10) | 65.5 | 73 |
| Ordinary contracts | 97 (37) | 258 (22) | 841 (9) | 1,615.5 (8) | 62 | 65 |
| Parked | — | — | — | — | 62 | 70 |

Level columns show median days among the original hands reaching each level and their count in parentheses. Quits are company-wide over all ten runs through failure or year five. They include people outside the original mining teams. There were zero recorded crew deaths. Fixed claims exhausted in every trial and the bank closed those companies at a median of 294 days. Parked companies lasted a median of 216 days.

The mine has a finite reserve. A fixed order deliberately holds when the claim runs out. Queue another claim or switch to flexible work before depletion. The Fleet report now prices this wait and HQ flags paid idle ships even before their recent operating balance turns negative. Other bills include the flagship. These tests do not establish that dedicated mining with active management is unprofitable.

## Fresh starts and regression checks

Run `node tools/run-bot.mjs 365 3 careful normal derelict` and repeat with `reckless`. Three starting teams and three seeds per team per policy. All 18 recovered the derelict. Nine careful and five reckless companies survived year one. Two pilot and two security runs went bankrupt under reckless orders. The engineer starts did well, but three seeds per policy are insufficient to rank companions. The bot now includes XP spent on levels and serving fleet crew in its XP figure.

The protection patrol test changed by 24 GT. Nine demands brought the lead captain to level 2 on day 55. Three payrolls at eight GT extra moved the net from 4,537 to 4,513 GT. The test checks the duty results, raise and revised costs independently.

703 automated checks passed. In isolated Chromium profiles at 1280 and 390 pixels, signing Jory Yilmaz for 195 GT plus 195 GT per day showed 6,045 GT over the first 30 days, with scrapping odds going from 73% to 76%. The hire survived a reload. The mining save showed a qualified captain with 44 watches, 13 shifts and six ore deliveries. These are desktop browser viewports, not tests on physical phones.

Run `node tools/run-tests.mjs --suites=XW,TUG,PW` for focused checks and `node tools/run-tests.mjs` for the full suite. The remaining balance question is how a well-managed specialist fleet compares with a general fleet of equal cost. That belongs in the hull comparison pass.
