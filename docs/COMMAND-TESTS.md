# Command deck playtest · v3.8.0

## What to try first

Start a Normal Derelict career. On the first watch ask your partner about contracts and compare the cost of saving the Kittiwake. Check a job before accepting. Ask for a lead and follow the local introduction to the station. After hiring a second captain, enable approval orders and compare the time remaining on a request with the time to send a reply. There is no pause on a deadline while the post catches up.

[Controls, save compatibility and timing](COMMAND.md)

## Release checks

- The complete automated suite passed **1,365 checks** across five shards. The 45 WARD checks cover navigation, old saves, date handling, orders, correspondence, account reconciliation, relief, family stories and remote decisions.
- Chrome ran the offline build in isolated browser contexts with networking disabled. New careers with a sister, a business partner and a twin retained their opening conversation after reload. Nine practice files imported, opened and resumed at 320, 390 and 1,280 pixels. These are browser widths on a computer. No physical handset was involved.
- The practice files include staged scenarios and simulation checkpoints. They cover a failed job with the co-founder, the recovered ship, a job awaiting approval, small craft, a governor visit, a debrief by radio, a losing second ship, a family leave request and an ion storm near Line Three. They do not establish that an unaided player will reach all these states.
- The local tour contains 40 pairs of screenshots. Both display modes were opened and decoded at each of the three widths. The browser did not require an external font, asset host or game server.
- At 390 × 844, the early Bridge panel measured 1,466 pixels and the late Bridge 1,509, down from 18,621 on the earlier late save. The mature Crew page measured 3,787 and HQ 2,923. These measurements use the initial state of the folds. Expanding all specialist controls is still a long scroll. The sampled panels showed no horizontal page overflow or clipped control text.
- A read-only sweep during development opened 200 saved career states. Across 690 views, 1,204 crew appearances and 7,217 responses it found no invalid text or persistent simulation changes. This ran before the last family and itemization additions. Repeated appearances are not distinct people.

### Corrections during verification

The test runner originally called async functions without waiting. A deliberately failing privacy test exposed that the runner could print a success and then exit before checking the result. The release count comes from rerunning all shards with awaited tests. Two snapshot comparisons now ignore the save timestamp. One checks the actual opening expenses and another uses a contract ID the save loader accepts. Hiring forecasts now filter undelivered and expired remote postings, just as direct approvals do.

A live scouting completion also exposed an out-of-scope actor reference. A survey lead now records the actual participant when known. Stopped checks are kept separate from completed careers.

## Messages in motion

In a staged New Canaan–Arclight exchange, a captain’s approval request stayed out of the terminal and HQ until 00:12. The job was quoted at 28,373 GT on both screens. The return order needed another twelve minutes. In a separate distressing job, Nell’s letter arrived at 00:12. Backing her left cash unchanged until 00:24. Relief then cost 211 GT. Confirmation arrived at 00:36. A two-way check-in preserved the answer as written even after the sender’s condition changed.

A routing check used 169 address records with the starter network. It ran twice, once to New Canaan and once with the receiver relocated to Arclight after dispatch. One local delivery was already complete before the move. Under the flat 21-day limit, 54 letters arrived remotely and 114 expired in each run. Of those, 78 had a route and were still in transit. After allowing scheduled travel time plus seven days for forwarding, 132 arrived remotely and 36 without an open route expired in each run. The slowest successful delivery took 51 days. Vesta Ring took three days, or three days and 12 minutes with forwarding. No letter appeared early or twice.

This isolates packet routing, reloads and clock movement, with a fixed network and a staged change of position. It does not simulate running a company for 51 days or the flight time of an actual diversion. The 169 addresses include frontier entries. They are not 169 independent star systems.

### When a letter arrives too late

![A letter sent on day 315 arrives on day 340 after its deadline](command38/LateLetter.png)

In freight career 85, Ari North wrote on day 315 after an emergency delivery. Two people aboard Shoestring wanted a debrief by day 319. The letter arrived on day 340 by postal cutter. At 320, 390 and 1,280 pixels, the letter showed **Window closed before delivery** with a way to inspect today’s crew. The expired decision was unavailable. Checking the Bridge, Fleet, Crew and HQ at the day 315, 320, 328 and 337 checkpoints found no early appearance of that message. The mail was waiting at Line Three on day 339 while the flagship was still in transit.

**Play the timing decision** with practice save 09. In the replay, Cleo Kowal passed the engineering check and Kittiwake docked on day 340. Powering down in the ion storm kept the letter out of the inbox until day 341. The terminal displayed 25 and 26 days in transit respectively. Both outcomes were played in offline Chrome at three widths and retained the receipt time through reload.

Across the terminal archives at the end of the 100 first-year trials there were 7,385 entries, including 1,699 received after sending. 20 spent more than 21 days in transit. 72 arrived past a stated deadline, including 68 crew messages. This is a sample of retained mail only. Some older messages had already rolled off the terminal. The next design question is which local decisions the captain should be able to settle before the owner can possibly hear back.

The inbox shows received correspondence. Menus can still show current strategic data. Delayed mail does not provide universal information hiding across market, personnel and company screens.

## First year

The earlier first-year candidate used Normal, long campaign, the Derelict start and 100 fixed seeds beginning at 3,757,501. The ten policies deliberately include skipping the wreck and taking reckless risks. 89 recovered the Kittiwake, 81 finished the year, 80 had positive cash and no unpaid wages, 37 reached two ships, 25 reached three, eight reached five and 19 obtained HQ. 19 went bankrupt. Nine of ten skiff-only careers failed. Outcomes depend on the scripted decisions as well as the seed.

The release gameplay build with a weekly conversation opportunity ran the same 100 seeds through 365 days. It recovered 89 wrecks, reached two ships 34 times, three ships 24 times, five ships nine times and HQ 18 times. There were **82 companies still in play and 18 bankruptcies**. Of those still in play, 80 had positive cash and no unpaid wages. The skiff-only survivor was 7,209 GT below zero. One of the two reckless survivors was 8,209 GT below zero. Across all 100 scripts, seven flagships were lost and 15 crew died. No invariant or reload failures were recorded. Later changes to the terminal help text and duration display did not change the simulation.

Among the 82 remaining companies the median number of terminal entries was 150.5. It rose to 412 for the nine who reached five ships. This includes local entries. A weekly reader can handle this mechanically. For human play I would group routine dispatches into a dated summary per ship, with separate named messages for danger, decisions and personal news. Each item should retain its actual arrival time.

The older benchmark suite remains useful for regression testing. Most of those scenarios start from Classic, which is unavailable as a normal new career.

| Benchmark | v3.5 reference | This run |
|---|---|---|
| Normal careful Classic, 365 days | 16 paid off, none lost | 3 paid off, none lost |
| Hard careful Classic, 730 days | 14 paid off | 12 paid off, 2 lost |
| Normal careful Derelict, 150 days | 17 rescued | 18 rescued, none lost |
| Normal reckless Classic, 365 days | About 12 lost | 9 lost |

Each row comprises 18 scripted runs. The careful recovery script is effective enough to conceal the pressure an unfamiliar player faces.

## Twenty-one years

A frozen development build used the same career IDs, starting seeds and policies twice. In the intervention, the bot reads its mail and attempts a private conversation whenever eligible. No comparable effort is required of a player.

| Outcome | No optional conversations | Intensive listening |
|---|---:|---:|
| Solvent on day 7,666 | 56 | 59 |
| Bankrupt | 44 | 41 |
| Reached two ships | 38 | 38 |
| Rented HQ | 30 | 30 |
| Stations at end | 17 | 18 |
| Colonies at end | 5 | 9 |
| Ships destroyed | 5 | 10 |
| Crew deaths | 14 | 19 |

48 pairs survived in both groups. Eleven failures became survivors and eight survivors failed. Among pairs surviving both ways, exactly 24 ended with more cash after intensive listening. Median difference was −710.5 GT. The intensive survivors had a median 4,654 conversations. Divergent decisions change later risks and random outcomes. This experiment gives little reason to require constant personal attention or to claim that conversations prevent insolvency.

### Economic exposure

A later weekly-cabin candidate completed a separate sweep of the same 100 starts over 21 years. 65 kept the company solvent and 35 went bankrupt. 89 recovered Kittiwake. 38 reached two ships, 28 reached three, ten reached five, 30 rented HQ, 18 had stations and 13 colonies. There were 23 hull losses and 33 crew deaths. The reckless group accounted for every crew death in this cohort.

| Script, ten starts each | Solvent at 21 years | Reached a second ship | Colonies | Median cash of survivors, GT | Median ports visited, all starts |
|---|---:|---:|---:|---:|---:|
| Mixed | 9 | 9 | 9 | 992,526 | 52 |
| Skiff only | 0 | 0 | 0 | — | 6 |
| Survey | 10 | 0 | 0 | 5,367,938 | 6 |
| Recovery | 10 | 0 | 0 | 11,722,108 | 6 |
| Outlaw | 8 | 0 | 0 | 82,473 | 5 |
| Freight | 5 | 9 | 4 | 734,336 | 73.5 |
| Security | 9 | 0 | 0 | 8,712,796 | 6 |
| Miner | 10 | 10 | 0 | 16,645,086 | 59.5 |
| Expansion | 4 | 10 | 0 | 9,655,995 | 27 |
| Reckless | 0 | 0 | 0 | — | 5 |

A subsequent ledger candidate with optional conversations off recorded 61 solvent companies, 38 bankruptcies and one interrupted trial. The weekly and ledger candidates were different revisions. The difference in totals cannot isolate the effect of conversations. The matched experiment above is the better comparison.

**Freight 15** stopped after 5,355 days. A stolen ship had left a settlement return load and its preferred supplier pointing at the departed hull. The release clears the assignment and refunds the verified reservation to the buyer once. A regression test covers all 24 cases at 2,916 GT each. A fresh replay with the fix reached day 5,419 after two thefts. It went bankrupt with −437 GT in cash and 49,285 GT in unpaid wages. This is a replay of the same seed. It does not replace the failed record in the original cohort.

The strongest specialist here is mining. A high cash balance does not imply that the business was complex or the player had more choices. Expansion, meanwhile, put every company into a second ship and only four reached the end. Before adding more ships I would test whether a captain can distinguish useful capacity from an expensive idle berth.

## One ship’s operating result

On the later ledger run, miner policy 7 had a 90-day Kittiwake operating surplus of 169,490 GT. Old Promise lost 80,903 GT. Its 106,353 GT in receipts had to cover 168,120 in wages, 8,700 in repairs, 6,742 in fuel and 3,694 in fees. It waited ten of the last 28 days for suitable work. Ship results exclude hull purchase, finance and formation receipts. No cash is created to credit a guard or an internal delivery.

## Keeping a settlement alive

Five established colonies from an early simulation were continued for one year each using the same company and site at the start of each comparison. The bot changed to caretaker duty. It protected essential stores, kept arrivals paced, permitted rest, hired a governor, authorized 4,500 GT for repairs and set a 50,000 GT cash floor. The governor had 50,000 GT of freight authority per budget period. No additional cargo or cash was injected.

| Career | Previous policy, days offline | Route-aware policy, days offline | Final population | Final health | Site operating net, GT |
|---|---:|---:|---:|---:|---:|
| 0 | 68 | 41 | 9 | 100 | -979,938 |
| 10 | 78 | 55 | 8 | 100 | -2,297,050 |
| 50 | 18 | 2 | 11 | 100 | -947,744 |
| 65 | 117 | 60 | 10 | 100 | -1,206,931 |
| 80 | 252 | 210 | 1 | 49 | -1,346,863 |

Paying a premium for speed where an earlier arrival was available produced the same endpoints as the route-aware policy in these five trials. The build retains the least-expensive eligible bid and orders sooner. Raising freight authority alone from 50,000 to 100,000 did not improve the earlier policy. These are continuations of five selected businesses, four on the same site. Outcomes do not estimate the survival rate of all colonies. An operating loss at a site and a positive company cash flow can occur together.

## Leave, family and company survival

Eleven selected seeds cover the eleven founding relationships. The same IDs recur for each experiment. Each relationship has a different career seed, so the sample cannot rank siblings, friends or business partners. These scripts exercise family hiring and responses to leave and transfer requests. Some also help with education. They are experiments with management policies.

| Six-year policy | Reached six years | Bankrupt | Check stopped | Paid hands due for pickup | Cost per day, GT | Longest wait after due date, days |
|---|---:|---:|---:|---:|---:|---:|
| Neither early family hiring nor discretionary leave and transfer approvals | 11 | 0 | 0 | 0 | 0 | 0 |
| Early family hiring alone | 11 | 0 | 0 | 0 | 0 | 0 |
| Discretionary approvals alone | 7 | 4 | 0 | 60 | 13,796 | 2,098 |
| Both | 6 | 5 | 0 | 34 | 8,100 | 2,108 |
| Staffing check, cash runway and first available berth, morning pickup | 10 | 1 | 0 | 10 | 2,533 | 2,045 |
| Also collect on arrival | 10 | 0 | 1 | 1 | 233 | 0 |
| Also reserve named contacts | 11 | 0 | 0 | 1 | 233 | 0 |

The pickup columns count everyone due on the final day or earlier across surviving companies. A zero-day wait includes somebody due today. Dead companies are excluded from those columns.

An off-duty hand could miss a ship that arrived after the morning check and departed before tomorrow’s check. The second roster check runs after travel and cannot charge a second wage. The controlled bot checks 21 days of pay and coverage, limits simultaneous absences and allows pickup by another eligible vessel. Players keep the original-ship option. Neither policy promises transport when a ship never visits or has no free bunk.

Expansion ID 8 exposed a different problem in both the six- and fifty-year sweeps. A remote automatic hire had used Juno Okafor’s name years before the named pilot appeared. The former employee had left to run a company. Hiring the pilot then produced a roster conflict. Automatic recruitment now reserves named contacts and current applicants. The same seed lasted six years and went bankrupt on day 2,455 in the longer replay.

| Management policy, 11 starts each | Survived 50 years | Bankrupt | Check stopped | Waiting at end | Longest wait, days |
|---|---:|---:|---:|---:|---:|
| Rotate origins without extra family management | 5 | 6 | 0 | 0 | 0 |
| Generous family policy | 1 | 10 | 0 | 6 | 673 |
| Also exercise academy and watch assignments | 1 | 10 | 0 | 8 | 507 |
| Staffing and cash checks with morning pickup | 6 | 5 | 0 | 6 | 1,476 |
| Add arrivals | 7 | 3 | 1 | 0 | 0 |
| Also fix name reservation and stolen shipments | 7 | 4 | 0 | 0 | 0 |
| Final communications rules | 6 | 5 | 0 | 1 | 3,086 |

The first three rows change multiple decisions. These policies are stress tests, not an estimate of the effect of education or the cost of having children. A generous policy can ruin the company by keeping additional people on the payroll without budgeting for their return.

The release replay also checked the first 21 years independently. Nine of eleven made it through, with three colonies. The expansion and freight scripts went bankrupt. One hand in a surviving company was waiting eleven days beyond the return date at 384 GT per day. The more cautious policy reduced avoidable missed pickups. It could not create a berth or a ship at a remote port.

All eleven 50-year replays matched the corresponding independent 21-year run on cash at the checkpoint or on the earlier failure date and balance. **All three colony owners surviving year 21 went bankrupt before year 50.** This small sample is a warning about the automatic management strategy. It does not establish that all player colonies will fail.

### The miner who left someone behind

In the final 50-year miner run, Elin Nakamura went on leave at Anchorage on day 15,158. They could take the first available berth from day 15,165. Neither of the two hulls revisited that port on any of the 3,086 following days. A diagnostic replay checked each day's positions and matched the original ending state for cash, elapsed time, ships, settlements and arrears. The 246 GT daily rate amounted to 759,156 GT for the wait alone. Bringing Elin aboard would have put those wages back to work, without removing them from payroll.

I tried the course from two checkpoints using ordinary fuel purchases, travel and the bot’s event decisions. Going as soon as scheduled leave ended took five days from Windlass via Bellows. Company cash fell by 16,084 GT over that period. Starting from the distant end-of-run position took 17 days and company cash fell by 70,334 GT. Both pickups worked. Those cash movements include the whole company, so neither is a fare quote. The first test assumes the owner used the scheduled date at HQ. It does not assume instant receipt of the crew member’s letter.

Finally I replayed the same seed from the beginning and changed a single bot decision after the reminder reached the company. Elin wrote on day 15,165. The message arrived on day 15,169 and the weekly review read it on day 15,170. Kittiwake finished its passage and set a course from Anchor Commons on day 15,174. Elin rejoined on day 15,176. Total company cash declined by 9,282 GT from the review through collection. Both careers reached year 50. This intervention is an audit experiment. The game still needs a pickup order that can price a detour against a budget and a deadline.

### A station owner's bad year

Career 0 with the final rules opened a colony on day 7,305. At 21 years the company had 664,064 GT. The company later went bankrupt on day 8,891, owing 65,789 GT in wages. Its terminal recorded this sequence.

| Written on day | Received on day | What the owner learned |
|---:|---:|---|
| 8,841 | 8,864 | Silt reported that Red Winch Recovery was approaching. Defence was needed by day 8,848. |
| 8,848 | 8,871 | No guard was ready. The station lost 30 integrity and 19 parts. |
| 8,862 | 8,879 | Ari reported that Shoestring had lost 45,725 GT over 90 days. |
| 8,862 | 8,885 | Silt had one resident, zero approval and 7,008 GT of overdue upkeep. |

A captain's report and a settlement's report written on the same day reached the terminal six days apart. The incoming warning was already too late to order a defence by return post. This is a reason to position protection locally. It does not establish that a guard would have saved the company.

## Ten priorities revisited

| Earlier audit finding | Change and remaining risk |
|---|---|
| HQ decisions | Put exceptions first. Check the ship, the crew and the cost of pickup before assigning new work. Idle support still needs human judgment. |
| Dense Bridge | A staffed room and shorter default layout give the ship a home screen. Long specialist menus remain. |
| Vessel earnings | Show operating costs, unitemized legacy costs and consecutive losses. The benefit of an escort is still hard to measure. |
| Settlement decline | Forecast supplies, pace arrivals and budget for the length of the crossing. All five selected sites still lost money. |
| Survey progression | A completed scouting job can point to actual local field work. The survey policy can still survive on very few ports. |
| Opening choice | Compare repair days, the cash shortfall, sales and a real job. An experienced bot recovers almost every wreck it attempts. |
| Crew decisions | Put the person beside the job and record their response. Private conversation has small effects. It is possible to ignore it. |
| Combat | Track stores and injuries by hull, including after reload. A fuller explanation of enemy intent before a turn still needs work. |
| Navigation | The atlas inset shows gates and the plotted course. Finding the ship is easier. Complex routes still need more testing with new players. |
| Automated player | Exercise relationships, correspondence, exposure to leave and pickup policy. It still cannot value every internal service or measure enjoyment. |

## Reading the data

[Career results](command-careers.csv) includes the cohort, career ID, seed, policy, days observed, ending state, cash, milestones and diagnostic count. The two first-year groups are releaseYear and fresh38. The matched conversation experiment uses control and paired. The later weekly and itemized cohorts are release and ledger. repairs21 is the replay. The first four six-year policies are planOnly, noLeave, noHire and familyAll respectively. The following three are roster6, dock6 and firm6. The 50-year variants use cycle50, support50, legacy50, roster50, dock50, firm50 and release50. The long studies used snapshots during development. The shipped21 and release50 groups replay the eleven roster starts with the final rules. trace7 is the position audit and reply7 is the single intervention. STOPPED_CHECK marks interrupted simulations.

A blank milestone means it was never recorded. The same seeds recur across cohorts. Do not pool these as independent observations. The 21-year policies assign ten distinct seeds per career type. Comparing across careers also changes the seed. These automated stress tests measure scripted policies. Player completion rates remain unknown.

## What remains weak

- The automated explorer can survive while staying close to home. Survival alone is a poor measure of exploration or variety.
- The cost of a support ship is much clearer. Savings from providing internal defence, logistics or capacity are still hard to value. A loss is a prompt to investigate.
- Separate the cost of supporting a family from the cost of hiring another full-time crew member. Require the test player to price the actual open post, current pay and runway before making a recommendation.
- Test an unassisted first session and a late colony rescue with human players. Browser scripts verify controls. They cannot establish enjoyment or tell us whether a player understands a loss.
