# TallySpace v3.6.108 playtest

## What to try

Start with the two founders at Hollow Drift. The short Arclight job expires on day five. It takes you to a cheaper parts supplier, but you give up repair time and must get home. Staying at the wreck and selling equipment is still possible. The repair forecast assumes immediate supply, steady labour and current wages. Each recruit preview changes one worker at a time. Allow for launch hires, delays and damage.

**Bridge → Compare margins & payroll** ranks legal and illegal work by expected margin per day, putting jobs with enough projected cash before settlement first. Select a row to review its full terms and job lead. The expected margin values fuel even if you already own it. Cash before settlement counts the advance and forecast bills. The empty return estimate excludes weather, inspections, cargo delays and a second paying job.

* **Survey.** Watch sensor condition. Use Ship to calibrate the instruments before they fall below 55 for survey or 50 for scouting. Keeping the wreck's suite improves skills, scan and fuel economy. Look at the survey desk at an open border on alternate four-day rotations. A cross-region survey includes an extra 4,600 GT. A licensed gate check found 48 originating stations with such an offer.
* **Salvage.** Scrapping favours a sound cargo bay. Salvage leads pay for longer runs. The desk works independently of owning a tug.
* **Underworld.** Start with contraband, including return loads toward shadow ports. Piracy needs working weapons. Heat, warrants, access to ordinary clients and fines still matter.
* **Switch paths.** Jobs use the ship and people you have today. No career selection locks out the other desks. On a phone, use All stations for the full roster of tabs, saves and longer time controls.

## Fresh Normal careers

Run `node tools/run-career-paths.mjs 6`. Each policy starts six fresh long campaigns with the same Dockside Engineer, engineer friend, worlds 78001–78006 and event seeds 88001–88006. The careful test captain changes the kinds of contracts considered. Incidental trade, maintenance, travel and wreck recovery remain enabled. Survey captains also budget for calibration. These are matched comparisons with one play style. They cannot establish a human win rate.

| Contract selection | Healthy on day 366 | Median closing cash, GT | What happened |
| --- | ---: | ---: | --- |
| Public board | 4/6 | 50,139 | Bankrupt on days 240 and 315 |
| Board and legal commissions | 6/6 | 409,246 | The captain still favoured bounties in several worlds |
| Scouting, survey and prospecting | 6/6 | 469,038 | All stayed in business without freight contracts |
| Scrapping, salvage leads and mining | 6/6 | 354,217 | The desk offered enough work without a tug |
| Smuggling and piracy | 5/6 | 70,535 | One bankruptcy on day 267. The five survivors took 77–87 smuggling jobs and 6–14 piracy jobs each |

All 30 recovered the Kittiwake and reloaded. No invariant failures were reported. Healthy means day 366 with nonnegative cash, minimum fit crew, no wage arrears and no loan default. Medians include early failures and round to a whole Tally. Closing cash includes trade and spending on assets. It measures liquidity, not profit. In the first pass survey crews lost access to jobs once the sensors wore out, while smugglers too often flew empty or waited at public ports. Both groups had zero healthy finishes before calibration and the return work changes.

A separate 1,000-world day-one comparison used the same opening as the v3.6.107 audit. Previously 465 boards lacked a launchable job with positive expected margin. Every new board offered one or more, including after hiring the first available applicant. An estimate is no guarantee that the job succeeds or pays for the next hire.

## Outlaw post

One rented lockup at a time. Dock at a shadow broker or a non-wilderness port with security at most 45. Convert it for 18,500 GT over six days. Rent of 280 GT starts on opening day. If the account cannot pay, the post closes. A fence starts with 84,000 GT, recovers up to 3,600 per day and reserves the full cargo value before each departure. Successful post raids include 16,500 GT extra for intact cargo.

Assemble a remote Pirate raid fleet at the post. Use two armed escorts or strike ships, a freight ship with at least 70 free hold space and a captain. Give the commander permission to act, clear conflicting orders, then select **Raid and return** under Underworld. The formation flies the actual route while the flagship is free. Crew objections, operating reserves, combat, travel time and the commander's limits apply. A protection watch uses a different fleet. This version uses funded raid contracts for targets. Named carriers and diversion decisions remain part of protection watches.

Success adds two exposure and other outcomes add three. At four, Patrol schedules a sweep eight days out. Suspend orders early enough for exposure to drop below four at one per idle day. An underway voyage continues. Warrants survive suspension. The current threshold makes two uninterrupted raids trigger a warning predictably.

### Paired fleet test

Run `node tools/run-posts.mjs`. Ten funded fixtures (1235–1244) each used two Wardens and a Mule at Hollow Drift, one idle flagship, no outstanding loan and 45 days after opening. Both policies dispatched two raids. One stopped on the first sweep warning and the other ignored it.

| Policy | Posts retained | Positive post ledger | Positive company cash change |
| --- | ---: | ---: | ---: |
| Stand down | 10/10 | 3/10 | 0/10 |
| Ignore the warning | 0/10 | 2/10 | 0/10 |

For seed 1244, standing down preserved the post and the pair of raids grossed 119,750 GT. The post reported +31,959 GT against setup, rent and fleet costs during assignment. Total cash fell 70,832 GT from before construction through day 52. Payroll and operating expenses continue after suspension and the flagship had no income. The local ledger excludes costs after release. This is a deliberately idle-company stress test. Long-term profitability with a working flagship or repeated deployment remains unproven.

## Regression and browser checks

* Replayed the former-employee collision using Patrol Survivor and medic, seeds 78001 and 88001. The run reached day 366 and reloaded cleanly. Stowaways use the reserved name list and respect the co-owner's bunk. Old conflicting records keep both people.
* The skiff kept its 44 fuel and the Petrel had its own 84 on recovery. A second check used 19 in the skiff. The Petrel's single compact rack is labelled correctly. Carrier, flight and cruiser designs with a redundant deck are rejected.
* Tiered ordinary board jobs reserve funds at acceptance on flagship and remote ships. Known carrier firms pay from their route accounts. Other sponsors and public regions have separate accounts capped at 90,000 GT with up to 2,400 GT in daily grant funding. Unused reserves return on settlement or abandonment. Specialist commissions, warrants and tenders retain separate arrangements.
* Browser checks used local saves at desktop width and 390 × 844. Verified founder previews, all six opening map stations, recovery sales before scrap, menu search and help. A scouting run paid 584 GT up front and 1,023 GT more on partial delivery. Another fresh save sold lab stores, converted a lockup and paid three days of rent by day nine. Remote raid outcomes were exercised in the simulation.
* `npm test` passed all 626 checks. OB1–OB9 cover funding, return of deposits, fuel, sensor maintenance, paired Patrol outcomes, duplicate decks, gate postings and hire forecasts.
