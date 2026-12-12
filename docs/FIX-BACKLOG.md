# TallySpace follow-up backlog

100 work items identified after v3.6. Completed changes are marked with their release. Each item includes the behavior to verify.

## Opening and navigation

1. **Put the next action beside the countdown.** Give a new Derelict captain a direct checklist button above the tab grid. At 390 px it must be visible without scrolling. **Done in v3.6.1.**
2. **Add a Classic first-contract callout.** Highlight one launchable, low-risk contract and show cash runway until the first loan payment. Remove the callout after the first launch. **Done in v3.6.1.**
3. **Explain missing setup choices earlier.** Show the captain, background, ship, and crew requirements beside the start button. Move focus to the first missing field after an incomplete submission. **Done in v3.6.1.**
4. **Show the real cost of rescuing the derelict.** Put mandatory parts and estimated work-party payroll beside the starting cash. Refresh the estimate after purchases, hires, and changes in repair speed.
5. **Make the rescue work order editable.** Let players move bought parts to the front of the queue and preview days to life support, engines, and the orbit boost.
6. **Preview the effects of scrapping her.** State the cash recovered, the fate of the work party, and that the skiff career continues. Verify a cancelled choice preserves the wreck.
7. **Explain the Classic hull tradeoffs with one comparable trip.** Show modelled fuel, wages, and weekly debt side by side for the same sample contract.
8. **Keep the most-used tabs in reach on a phone.** Put Bridge, Contracts, Crew, and the current goal in a compact top row. Keep every other panel keyboard reachable.
9. **Give Continue a useful recap.** Show the current trip or port, urgent decisions, next payment or sailing, and last business milestone. Test a save mid-dialog.
10. **Distinguish next-turn effects from immediate actions.** Show which choices consume a day, which launch, and which prepare the ship while docked. Verify the next action can be predicted from its label.

## Scheduled routes and rivals

11. **Compare second-ship cash and finance quotes side by side.** Show the down payment, additional weekly debt, and cash remaining after an estimated payroll reserve.
12. **Add a buyer's route suitability check to the yard.** Preview likely sailing time, hiring target, and expected fuel and repair pressure before the player commits to a hull.
13. **Add a service log for all ten legs.** Record scheduled departure, actual departure, arrival, result, and credit. Keep the last completed term available after rebidding.
14. **Show full route profit.** Separate freight, service credits, payroll, fuel, dock fees, and repairs. Verify repositioning costs are visible and never counted twice. **Done in v3.6.1.**
15. **Warn before a sailing becomes impossible.** Surface a named blocker and next due date on the Bridge when the assigned ship cannot crew, refuel, or use the lane.
16. **Define a weather exception in bid terms.** Give the buyer an explicit rule for verified port closures. Test the same closure under firm and flexible terms.
17. **Compare standby offers from multiple carriers.** Give each available carrier a quote, operating region and capacity. Keep a booked carrier committed until the one reserved slot passes.
18. **Let Dessa react to a bruising but successful term.** Write separate follow-ups for excellent reliability, a narrow pass, missed sailings, and a withdrawal. Persist which reaction already ran.
19. **Give Marrow Line a visible tender record.** Report why they hold or lose a route and how it affects their fleet strength. Test records after they are bought, fold, or negotiate a deal.
20. **Add a second scheduled market with different economics.** Prototype a passenger service at Kejik with life-support and timetable requirements. Verify the payoff favors a different hull and crew than freight.

## Contracts and cargo

21. **Preview a route before accepting a job.** Let players see waypoints, estimated fuel, and high-risk sectors while the ship is still docked.
22. **Reserve cargo from a selected contract.** In the Market, show exactly how much space remains for trade goods if that contract is accepted.
23. **Explain launch blockers in order of urgency.** Group required modules, legal limits, fuel, and missing fit crew. Link each blocker to the screen that can resolve it.
24. **Show both stations' factions on job cards.** Include the active crisis side where relevant. Verify an ownership change updates already-visible cards on refresh.
25. **Give escort work a recognizable duty.** Let players choose formation or convoy priority on departure and see the impact on the escorted ship and their own risk.
26. **Add time windows to emergency contracts.** Display the medical or mechanical deadline and partial recovery value. Test delays before and after the expiry.
27. **Make mining a career with its own decisions.** Give a claim selectable extraction effort and visible gear wear. Check that a small ship can enter the trade without getting stuck.
28. **Carry successful prospecting into later work.** Turn a found deposit into a recorded claim, sale option, or mining lead. Ensure each lead can only be redeemed once.
29. **Give passenger jobs a manifest and care obligations.** Track berth use, comfort, and delivery consequences. Test the result of rerouting or damaged life support.
30. **Add a supported contract exit.** Let a captain abandon or transfer a job at the next dock with disclosed fee, standing consequence, and treatment of the original deposit.

## Trading and finances

31. **Show freshness in the price book.** Display the day observed and flag stale quotes. Leave unvisited stations as unknown.
32. **Include hold exposure in expected profit.** Show the average buy cost, projected bulk sale, legal risk, and the expected margin after fuel on a selected lane.
33. **Cap convoy transactions by actual cargo and cash.** Verify both purchase and sale quantities against current hold limits and funds when the choice is resolved.
34. **Publish commodity shocks as named events.** Let a blockade, harvest, or refinery outage change supply for a bounded duration and display the reason in the market.
35. **Connect crisis relief trade to named deliveries.** Make medicine and repair supplies count when a faction asks for them. Verify ordinary market purchases elsewhere cannot complete the request.
36. **Show debt terms after adding a fleet ship.** Explain the new balance, next payment, remaining term, and what happened to the old amortization schedule.
37. **Fix language around repeat loan payoff.** Keep the first payoff milestone in the career record and describe a later refinance explicitly when it is cleared.
38. **Add a working-capital reserve control.** Let the owner set how much cash captains leave available after optional hires or repairs. Test an emergency that overrides the reserve and logs why.
39. **Prototype insurance against one defined loss.** Compare premiums with the terms for a documented tow or hull claim and prevent duplicate payouts for the same incident.
40. **Separate owner withdrawals from operating results.** In quarterly reporting, show one-off purchases and debt payments alongside operating margin without treating financing as freight revenue.

## Crew, wages, and growth

41. **Tune late-career XP using milestones.** Record time to first level 5, level 8, and level 10 across both starts and all hulls. Adjust the upper curve while retaining early growth.
42. **Show why a skill advanced.** In a crew record, link promotions and specialties to posts, checks, and jobs that earned them.
43. **Add the Quartermaster post.** Give the post a cargo-planning or purchasing effect visible in quotes. Verify the benefit leaves when the incumbent transfers away.
44. **Add the Medic post.** Show how treatment changes recovery and who is still unfit to work. Test a fleet captain using their own doctor.
45. **Add the Science Officer post.** Give them decisions on survey leads and recovered signals. Verify a science pick changes what can be discovered.
46. **Save named crew training plans.** Charge money and time for one discrete training goal with a preview. Make interrupted training resumable under the same terms.
47. **Give the starting companion a recurring story.** Resolve a disagreement over how the company expands and revisit it after the second ship starts work.
48. **Make raises a conversation with numbers.** Show the request, new daily and quarterly wage, loyalty risk, and a deferred review option with a date.
49. **Expose fatigue and rest across ships.** Add a company roster view for unfit hands, open posts, estimated recovery, and safe transfers.
50. **Pay off a mentorship.** Let a trained crew member ask for their own post or captaincy and remember how that request was handled.

## Routes, hazards, and combat

51. **Show the plotted path on the first click.** Highlight the sequence, fuel gaps, and closed legs before confirming a multi-stop course.
52. **Offer two distinct safe paths.** Compare a fast track against a lower-risk route when both exist. Verify route choices remain available after a save.
53. **Give a closed lane a reroute option.** Explain what changed and offer alternate stops or a wait until reopening without dropping the paid cargo.
54. **Tell the crew why they ran out of fuel.** Break down departure burn, weather, detours, and delays in the tender report.
55. **Audit sensor forecasts against outcomes.** Run thousands of seeded lane encounters and compare advertised percentages with observed counts within defined tolerances.
56. **Show mode effects on the route as well as the contract.** Preview changes to days, burn, fatigue, and arrival probability before launch.
57. **Add a fighting withdrawal summary.** Preview surrender cost, likely cargo loss, and ship system damage. Test the resulting finance and hold changes.
58. **Keep bounty difficulty tied to the actual target.** Show how the target's upgrades, crew, morale, and local security contribute to threat.
59. **Give tactical orders a post-fight breakdown.** Record incoming and outgoing damage, failed checks, disabled systems, and what ended the fight.
60. **Add focused combat balance scenarios.** Sweep a weak courier, a rated escort hull, and a damaged freighter through retreat and victory paths separately.

## Factions, geography, and story

61. **Communicate Copperhead before players can cross the gate.** The dispatch alerts a docked captain and Regions shows how long the vote has left. **Done in v3.6.1.**
62. **Give Reach captains a Copperhead participation window.** Open pledges from the Reach and allow one shipment of relief via Kejik Gate. **Done in v3.6.1.**
63. **Add a targeted bot sweep for both Copperhead sides.** Answer the dispatch, visit Kejik through normal travel for relief, and record the pledge, relief, winner and final balance. **Done in v3.6.1.**
64. **Make Copperhead's price effects consistent with ownership.** Update station text, services, and quotes when the refinery sells or holds.
65. **Use Juno's existing Patrol story at Camp Seven.** Let her prior inquiry or commission decision change how she approaches Adaeze. Save the outcome for later crew events.
66. **Connect Mira's family to Copperhead without requiring her recruitment.** Keep both versions of the conflict playable and give her an authored consequence if she does serve aboard.
67. **Write the first Free Fleet signal payoff.** Turn repeated pings into a location the player can reach and evidence the crew can interpret. Preserve the fragments already collected on older saves.
68. **Show faction consequences before choices.** Make standing, fines, blocked markets, and competing obligations visible when the player is asked to pick a side.
69. **Give the Shoals a distinctive operating constraint.** Prototype local stock cycles, scheduled convoys, or charter rules and test that it changes how a captain plans.
70. **Let settled conflicts alter later jobs.** Create one follow-up contract for each possible winner and verify it survives export, import, and a delayed visit.

## Fleet, shipyards, and infrastructure

71. **Let the founder change flagships at a common dock.** Preserve contracts, crew posts, loans, and chart history during the exchange. Block the swap while either ship carries an unresolved job.
72. **Show fleet budget alerts before a bad quarter.** Break out idle cost, excessive repairs, and repeated unprofitable work. Link the alert to the relevant ship.
73. **Give a waiting fleet ship a clear reason.** Distinguish fuel, orders, crew, closed lanes, and rejected jobs instead of one generic docked message.
74. **Let a captain request a relief crew before missing work.** Make a radio request depend on the actual payroll, fatigue, and next departure.
75. **Compare custom designs on one live job.** Show pay, legal capacity, voyage time, and reserve estimate under the same assumptions for both designs.
76. **Enforce a hull design point budget.** Assign meaningful costs to major systems and migrate stock designs as legal presets. Verify a player can still load earlier designs.
77. **Model a leased berth as the first property.** Tie the fee and available services to route demand. Test what happens if the owner fails to renew.
78. **Add warehouse storage with an inventory ledger.** Move goods between hold and warehouse only at the same port and preserve quantity, cost basis, and contraband status.
79. **Give a construction yard a capacity and delivery queue.** Allocate parts and slip time. Test cancelled orders, failed suppliers, and ship handover.
80. **Prototype a carrier and its pilots on one contract.** Measure hangar capacity, pilot fatigue, sortie costs, and recovery. Keep carried craft out of the company balance sheet twice.

## Saves, accessibility, and browser usability

81. **Keep a previous autosave for recovery.** Open the latest readable slot after a failed write or corrupt import and tell the player which day was restored.
82. **Offer multiple named careers.** Make import create a new slot by default and require explicit selection before overwriting another career.
83. **Test saving during every decision type.** Include combat, fleet radio, faction choices, service departures, route substitution, and quarterly reports.
84. **Explain blocked or full browser storage.** Surface a persistent message and a download action. Verify play remains possible when writes fail.
85. **Handle two tabs without silent replacement.** Give the stale tab a read-only summary and an export option. Test same-day and same-action races.
86. **Name the map controls for screen readers.** Provide a readable station list with the same navigation and status available on the graphical map.
87. **Preserve keyboard focus after state updates.** Return focus to the triggering control or a meaningful successor when a panel redraws.
88. **Test 200% and 400% zoom.** Check both starts, the Market, Fleet, and the largest combat dialog for scrolling, legibility, and reachable actions.
89. **Use persistent labels alongside color.** Verify risk, condition, contract result, and faction stance remain understandable in forced-colors and grayscale modes.
90. **Add a reduced-motion mode check.** Verify animations, transitions, and scroll behavior honor system preferences and never delay a decision.

## Testing, delivery, and the long game

91. **Run the engine suite on every pull request.** Pin a supported Node version, fail on regressions, and publish the command results in CI.
92. **Add browser smoke coverage to CI.** Start both careers, launch a contract, finish a pending encounter after a reload, and buy and assign a fleet ship.
93. **Publish a repeatable progress dashboard.** Track payoff and rescue rates, route awards and terms, first terminal loss, and balances at shared milestone days.
94. **Give each profession an autoplay profile.** Benchmark freight, mining, smuggling, and fleet operation with fixed scenarios and distinct success measures.
95. **Keep the README, help screen, and latest release in sync.** Compare the version and test count against the engine and publish the exact commit used for a playtest.
96. **Move the playable branch into the default delivery path.** Resolve the difference between the active draft and the default branch. Verify a clean clone serves the current game.
97. **Write a repeatable fifteen-minute human playtest.** Observe whether new players find their first action, budget the next payment, and understand the first expansion goal.
98. **Model company financing with one bond before a stock market.** Disclose coupon, maturity, repayment priority, and the downside of issuing too much debt.
99. **Prototype a chartered colony supply budget.** Give a survey site population, consumption, and resupply cadence. Verify missed resupply changes growth and risk.
100. **Link company prestige to sustained operations.** Require a proven route, capable captains, and a funded base before awarding a company-era milestone. Keep sandbox play open after each achievement.
