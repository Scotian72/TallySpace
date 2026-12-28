# Opening years and command succession · v3.7.13

## What changed

**Emergency command.** Check HQ or the combat screen before risking the flagship. A flightworthy berthed escape skiff takes priority. Otherwise the first eligible reserve in roster order takes the founder aboard. It needs at least 20% hull, a free berth and a settled port. A docked, idle formation can release a member. A patrol, voyage, active assignment, impound, lay-up or repair booking can leave the company without a fallback. The reserve keeps its captain and nominated deputy. The remaining formation can pass command to another fit captain. A bounty defection still leaves the choice to the owner.

**What is lost.** Ship combat can disable a hull at 13–25% or destroy it at 12% or below. An escape does not restore lost cargo, reverse a failed job or save everyone. Check Crew emergencies for live pod signals. If there is no eligible reserve or escape skiff, losing the flagship ends the career even if another hull is busy elsewhere.

**Cash.** Job margin values outbound fuel consumption. Cash before settlement counts the advance, new fuel actually needed at origin, stores, expected voyage expenses, overdue wages and scheduled bills. The empty return uses remaining fuel first, then prices the shortfall at destination. The two ending balances include a week back at home. Expected cash weights the job outcomes. The failed-job figure assumes the ship can still return. These estimates assume today's prices and crew, no other receipts, no unexpected damage and no new delays. A lost ship or a new emergency can cost far more.

**Captain repairs.** Set the daily limit and repair threshold on the fleet ship. Captains use real yard time and book one repair scope at a time. Critical systems take priority over weapons, sensors, cargo and engineering, then bridge, quarters and medical bay. Repairs respect the daily balance, reserve floor and outstanding wages. A low cap can mean a partial repair. A captain cannot use a yard at a wild location. Active specialist missions retain their own work and return schedules.

**Delegated work.** At HQ, a flagship watch can now book critical repairs and repair job equipment below 60%. Freight services industrial bays, survey looks after sensors and security maintains weapons. The watch checks the greater of the HQ reserve and a week of payroll. The captain rechecks work after the yard releases the ship. The original job may no longer be available. A watch can pause for a decision, a shortage of cash, or lack of viable work.

**Crew trust.** The long-career test exposed a repeatable way to reach perfect loyalty by cycling the crew through danger and paying for routine debriefs. Cover still costs money, reduces strain and improves morale. Debriefs raise loyalty up to 95 and preserve higher trust earned elsewhere. Dismissing a concern can still lose trust.

## Browser checks

These are controlled replays in offline Chrome, separate from the new-career sample.

| Starting position | Observed result |
|---|---|
| Two idle reserves grouped, then independent | Both transferred to Charter 01 after the same flagship loss. One reserve remained. Cargo was lost and three pods were transmitting. |
| Arclight Yard to Hollow Drift, eight-day survey, 1 fuel aboard | Bought 57 units at 70 GT. Cash changed by +1,034 GT at launch. Estimated 242,451 GT before pay and 250,857 GT after the empty return and week at home. |
| Same save and job, 100 fuel aboard | Bought none. Cash changed by +5,024 GT at launch. The two projections rose to 246,441 and 254,847 GT. The difference at all three checkpoints was 3,990 GT. |
| Sensors at 18%, daily limit 0 then 1,000 GT | At zero the captain spent nothing. At 1,000 the order cost 936 GT and survived a reload. The next day sensors reached 24%. |
| Security watch with weapons at 30% | Paid 7,210 GT, restored weapons to 100% and accepted a bounty. |

The launch comparison measures actual cash at departure. The later figures are forecasts. A successful contract pays differently from its probability-weighted estimate. Bridge, HQ, Crew, Fleet and Contracts fit within 390 and 1280 CSS pixels on the tested save.

## Is the opening challenging?

**The first payrolls are consequential. The recovery itself is predictable once learned.** All 50 standard-policy starts recovered the Kittiwake on days 14–17. Eight companies went bankrupt and one lost both ships. All nine failures came before the first anniversary. All five reckless runs failed. Four of 45 careful runs failed too, including two freight-focused starts.

**Cash pressure falls away faster than the workload.** In year one, 172 of 4,399 accepted jobs projected a negative balance if the job failed. In years two and three combined, just one of 9,065 did. These are decisions the bot actually accepted. Safer choices and the disappearance of weaker companies contribute to the drop. A cash-rich fleet can still lose ships or people.

| Year | Completed | Median jobs | Median events | Median closing GT | Estimated hands-on minutes | Failed job would leave negative cash |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 41 | 101 | 114 | 460,110 | 46–112 | 172 / 4,399 |
| 2 | 41 | 109 | 107 | 1,517,289 | 47–115 | 0 / 4,546 |
| 3 | 41 | 108 | 109 | 2,519,936 | 50–122 | 1 / 4,519 |

For a typical survivor, budget roughly **2 hours 20 minutes to 5 hours 45 minutes** for the first three years of hands-on play. Those estimates are the medians of the three-year totals for each pace. See the timing assumptions below.

| Policy | Three-year survivors out of five | Median year-one closing GT including failures |
|---|---:|---:|
| Mixed | 5 | 978,837 |
| Public board | 4 | 460,110 |
| Survey | 5 | 441,090 |
| Recovery | 5 | 626,285 |
| Outlaw | 4 | 73,058 |
| Freight | 3 | 419,875 |
| Security | 5 | 455,557 |
| Mining | 5 | 339,622 |
| Expansion | 5 | 816,889 |
| Reckless | 0 | −8,432 |

The five security careers all reached day 1,096. Three of their matched v3.7.12 counterparts lasted that long. Freight slipped from five to three and outlaw from five to four. The samples are small and the player logic changed too. Across all 50 careers, captains paid 2,834,472 GT for 411 yard bookings. The harness found no invariant, reload or industry balance failures.

An earlier five-year development sweep finished with 43 of 50 companies afloat. That preceded the final trust adjustment and some maintenance changes. Use the later three-year check for the release assessment. The 777-test suite passed. After improving the staffing explanation, all 49 focused checks passed including the additional staffing case.

**Next design priority.** Let captains repeat reliable work and surface exceptions. Give a profitable operator a reason to decide between a long commitment with a dependable customer, a riskier expansion and keeping a reserve crew or hull for emergencies. Watch whether a loss changes next month's plan. Avoid turning routine work into hundreds of nearly identical approvals.

## Choices that changed the outcome

### Sell the survey suite or keep it

Five extra mixed careers used the same starts as runs 0, 10, 20, 30 and 40. The only change in policy was to decline the sale of the survey suite. Both players could still sell the lab stores. These are observed career outcomes. Taking different amounts of time changes which contracts and events are available.

| Seed | Recovery day, sell / keep | Cash after recovery, sell / keep | Year-one cash, sell / keep |
|---|---:|---:|---:|
| 371101 | 15 / 33 | 11,362 / 4,095 | 423,024 / 831,698 |
| 372324 | 17 / 34 | 11,183 / 3,214 | 1,129,429 / 991,334 |
| 373547 | 15 / 67 | 12,235 / 2,894 | 978,837 / 908,386 |
| 374770 | 16 / 31 | 11,866 / 2,975 | 1,038,306 / 855,037 |
| 375993 | 16 / 20 | 11,169 / 5,019 | 709,469 / 691,331 |

All ten reached the first anniversary. Keeping the suite roughly doubled the median time to recovery and left less than a third as much cash at that point. Selling finished ahead in four of five pairs. The first seed is a strong counterexample to any universal rule.

### Take the fight or run

One reckless company lost the Kittiwake on day 22 between Blackline Expanse and Hollow Drift. The Shoestring carried on. The captain flew the reverse lane, lost the skiff on day 23 and ended the company with 5,155 GT still in the account.

In a separate staged test the Kittiwake started at 26% hull against threat 95. Across 100 paired seeds, always closing cost 91 hulls and 104 immediate crew deaths. Always running cost 15 hulls and 16 immediate deaths. Ten retreating hulls were disabled but intact. These numbers describe a badly damaged ship facing raiders, not the chance of losing a healthy ship on a routine job.

## Time at the controls

One new game in offline Chrome started on Normal with Robin and Corin. The player sold both salvage lots, hired two workers initially and expanded the party later. The Kittiwake flew on day 14 with 10,867 GT left. Automated input reached the recovery decision in 29 actions, excluding setup and tab navigation.

The browser player tried HQ watches, then the job comparison when no watch was available. It chose the first enabled event response and made no effort to retain staff. Six hires left. By day 337 it was paying berth fees and getting no work, despite 93,734 GT in the bank. The watch had been hiding a staffing problem behind the general job refusal message. After the fix, reopening the save showed that four more fit crew were required. Hiring four at New Canaan cost 615 GT in signing charges. On day 366 the crew of six had 134,289 GT and 29 successful, seven partial and five failed jobs on record.

That first browser year took about 7 minutes 38 seconds of **automated** interaction across two timed stretches (429 and 29 seconds). This includes rendering, save reads and controller overhead on a busy test machine, excludes the pause between stretches and includes a long idle period. The opening ran on the development build. The staffing fix and continuation were checked in the release build. This is one example of how an unattended company can stall.

For a human planning estimate, the quick and deliberate columns allow 15–35 seconds per contract decision, 6–15 per event, 3–7 per combat round and 1–3 per other successful bot command. The estimates include ordinary interaction time. They exclude character creation, reading the manual, browsing menus for fun and extended tactical planning. They assume hands-on play with the bot's workload. Some events can be passed and HQ can batch work, while a new player can spend much longer comparing options. No human play session was timed.

## Method and limits

- The [career data](OPENING-YEARS-v3.7.13.csv) has one row per started year. A year is 365 elapsed days. Cash means current Galactic Tallies including trading and financing. It is neither operating profit nor net worth.
- The three-year check used 50 fresh Normal Derelict saves. Each block of ten used the same world, captain background and friend. Seeds started at 371101 and increased by 1223 per block. The bot seed was the world seed plus 500000. All used long pacing, tiered hulls and Measured command. The five friend roles in order were engineer, navigator, medic, security and pilot. The backgrounds cycled through dockside engineer, ex-navy officer and corporate defector.
- The ten policies in run ID order were mixed, public, survey, recovery, outlaw, freight, security, miner, expansion and reckless. Only the last used reckless decisions. The freight and security policies restricted board and commission selection. The others expressed preferences or management plans. Incidental trading and alternative income remained possible. The miner attempted the Ember claim. Expansion tried to buy and crew additional hulls after clearing debt. A policy label describes intent, not a guaranteed business outcome.
- The careful mixed and public test players now repair a recovered ship's weapons below 55% if the full bill leaves more than 4,500 GT. Security uses the mixed player's maintenance decisions. This is an owner action by the bot, separate from an HQ security watch. The sweep does not isolate a single cause of survival.
- At acceptance the harness captured the forecast if the job failed and the balance before settlement. Negative estimates indicate exposure, not certain insolvency. The other measurements include jobs, events, combat rounds, successful bot commands, crew deaths, hull losses, captain yard bills, save reloads, business ledgers and simulation checks.
- Five matched starts per policy can expose recurring problems. They cannot establish a human win rate. Yearly medians use completed years. Failures and cash exposures include partial years. Lost jobs and crew can have severe effects even with a positive forecast.
- Recheck the core rules with `node tools/run-tests.mjs --suites=LOSS,A,CR,PW` and the damaged-hull comparison with `node tools/run-loss-trials.mjs 100`.
