# TallySpace v3.7.3 · Company materials and mining careers

## Try it in a save

1. Register a claim. In **HQ → Materials**, expand the claim. Compare the best ore bid against buying ten units of metal locally. If you need the material, authorize one batch after the next cut. Cut with the flagship or leave a rigged miner on the claim.
2. One batch consumes 12 ore and 210 GT. The rented mill makes 10 metals in three days. Up to three prepaid batches run sequentially. Finished metal waits at the claim, even when no miner is assigned. Collection uses cargo space. A future instruction is revocable and costs nothing until a shift supplies ore. It does not order the captain to mine at a loss.
3. Collect locally or post a shipment to an owned outpost. The posting sets the metal aside. Pick delivery only or allow a paid return. Hire a carrier from Materials after bids arrive, or send a company ship. The freight account is separate from the company’s cash. The carrier receives the metal at pickup. Only delivered units enter the receiving warehouse.
4. Look at the arrival date for each option. If the orbital watch will run out of food first, get food moving. The estimate includes dated food deliveries and orbital consumption. Storms, surface transfers, local production and losses can change the result.
5. Expand a station in Materials. Protect two or four batches, pause unneeded production at the site, and check reserve gaps. These are export limits. Existing bookings, life support and explicit uses such as repairs can still draw stock. Regional agreements retain their own minimum.
6. In **HQ → Cash and mining → Change duty**, move an idle miner now or queue another company claim. The named follow-up is an owner instruction. The ship keeps its captain, cover and risk limits, and starts with the new claim’s default buyer. Clear the queue if you change your mind. A contested assignment holds for review. Ordinary work and storage release the dedicated escort to hold. Crew keep earning pay in storage.

Existing saves retain normal trade, with no mill commitments or automatic claim moves. No paid shipment or construction follows just from selecting a stock policy.

## Findings

### When to process

At Ember Wells in the browser check, a buyer offered 2,016 GT for 12 ore. Buying 10 metals locally cost 962 GT. With the 210 GT mill fee, **selling and buying back was ahead by 1,264 GT before transport**. Processing is worth considering when the buyer is distant, the trip is costly or local metal is unavailable. A forecast is not a reservation.

### When to hire

[72 freight trials in 36 matched pairs](MILL-FREIGHT-v3.7.3.csv) used 12 seeds, one to three batches and two dispatch choices. A prepared station at Lark started with no metals, a stocked pantry and no further food deliveries. A company ship already waited at Ember Wells. The comparison awarded either that ship or the lowest quoted outside bid and ran for another 36 days. No paid return was requested.

| Metals offered | Transport | Awarded | Delivered | Mean charge per awarded run | Days from posting | Parts made across runs |
|---:|---|---:|---:|---:|---:|---:|
| 10 | Own ship | 10/12 | 100/100 | 24,537 GT | 17 | 80 |
| 10 | Outside | 12/12 | 119/120 | 2,494 GT | 9 | 192 |
| 20 | Own ship | 10/12 | 200/200 | 24,610 GT | 17 | 0 |
| 20 | Outside | 12/12 | 230/240 | 2,841 GT | 9 | 368 |
| 30 | Own ship | 10/12 | 300/300 | 23,794 GT | 17–18 | 0 |
| 30 | Outside | 12/12 | 360/360 | 3,415 GT | 9 | 288 |

The two unavailable company assignments at each load size left their metal at the claim. All awarded company ships delivered in full. On every larger company run the station had zero food at landing and was offline. The 20-unit outside jobs produced more parts than the 30-unit jobs because the last batch took three extra days to prepare.

**Balance remains uneven.** The table uses recorded freight spending. It excludes the original ship purchase, mining, milling, unassigned fleet costs and idle flagship. Outside spending is the bill paid by the player. Company ship spending includes operating charges. Absolute profit and the benefit of owning a ship require a wider comparison. This single corridor strongly favors hiring. Test smaller hulls, equal travel speeds, a working food line and paid backhauls before changing prices globally.

### Career and regression checks

- One fresh Normal Derelict career on the long calendar, seed 100001, ran through day 7,301. The owner registered Ember Face on day 241, bought a Bastion for 120,000 GT on day 259 and assigned it on day 265. At the end the company had **3,883,012 GT and no loan balance**. The claim sold 1,131 ore, lost 21 and earned 67,074 GT directly. The miner switched buyer once and launched 1,229 other jobs. Standby alone cost 2,263,565 GT. The owner also worked. This tests career continuity and flexible orders. It provides no win rate or fresh colony profitability result.
- Nine prepared 90-day bot runs processed one batch each. Before standby and local jobs, direct mining net totaled +50,509 GT for the three Iron Ledger runs, −8,664 GT for Boundary Mark and −22,615 GT for Needle Path. The bots retained the metal and earned no sale value for it.
- Chrome at 1,280 and 390 pixels used a prepared station to change the stock policy, process two batches, reload, post ten metals with a paid return permitted, fund the freight account, award an outside bid and confirm pickup. Both layouts fit. Separate engine checks verify delivery and cancellation.
- The first full regression run caught two broken legacy exports on standby. Standby sites can once again release existing surplus within the new reserve limits. All 695 checks passed, including 42 new cases. After the final layout and panel-state changes, 76 focused checks passed and both browser widths completed the workflow again.

### Reproduce

```powershell
node tools/run-tests.mjs
node tools/run-tests.mjs --suites=MW,MO,FP,CL
node tools/run-mine-orders.mjs 0 flex 7300 ember
node tools/run-mill-freight.mjs 12
$env:BOT_MINING='mill'
node tools/run-bot.mjs 90 3 careful normal classic
```

## Change register

The 125 entries include gameplay, decision support, safeguards, accessibility and testing tools. The individual regression cases are not counted as separate improvements.

### Claim processing

1. Commission a paid mill at a registered mining claim.
2. Convert depot ore into usable metal without a public sale.
3. Order one to three batches in one transaction.
4. Release finished batches every three days during a larger order.
5. Enforce a 60-unit finished-goods storage limit before taking payment.
6. Reject overlapping production runs.
7. Keep milling independent of the flagship’s location.
8. Show completion dates before committing to each order.
9. Give the owner a depot receipt when each batch finishes.
10. Keep processed ore depleted even after the finished goods leave.
11. Collect finished metal in the flagship’s normal trade hold.
12. Support partial collection when only part of the shipment fits.
13. Carry the processing fee into the collected cargo’s cost basis.
14. Prevent collection during impoundment, a voyage or an active job.
15. Keep physically reserved freight off the manual pickup list.

### Standing instructions and decisions

16. Authorize a one-time mill request before extraction.
17. Limit the next cut to a specified maximum processing bill.
18. Cancel an unstarted request without spending money.
19. Process only complete lots if less ore arrives than requested.
20. Run the instruction before loading the next commercial shipment.
21. Expire unsuccessful requests without spending on a later day.
22. Respect protected company cash for immediate and deferred milling.
23. Deduct committed ore from captain sale forecasts.
24. Include anticipated mill charges in the projected voyage margin.
25. Estimate extra cutting time needed to replace the diverted ore.
26. Remove paid shift costs from the remaining spending estimate.
27. Count only the remaining days of a shift in progress.
28. Compare a batch with the highest funded regional bid for the same ore.
29. Check the local market for enough replacement metal before quoting a purchase.
30. Calculate the advantage of selling and buying back versus processing before hauling.

### Company freight

31. Post a private freight order from an individual claim.
32. Choose a company destination without travelling to it.
33. Cap suggested loads by uncommitted metals, destination capacity and freight limits.
34. Subtract open metal postings when suggesting the next load.
35. Check the chart and open course before offering shipment.
36. Reserve private inventory when the posting opens.
37. Keep supplies separate when two claims share a port.
38. Prevent private postings from reducing public market availability.
39. Use the existing company fleet for mill deliveries.
40. Invite funded carrier bids on the same order.
41. Remove the public purchase price from company ship cost estimates.
42. Exclude company-owned cargo from carrier purchase escrow.
43. Debit the actual quantity loaded once, at pickup.
44. Keep pickup and delivered quantities distinct when cargo is lost.
45. Restore the uncollected stock to availability on cancellation or expiry.

### Freight decisions in HQ

46. Offer delivery-only orders that leave return cargo alone.
47. Offer paid returns using the existing funded cooperative agreements.
48. List active mill freight and deadlines across all sites.
49. Display outside transport prices alongside company ship estimates.
50. Show why an individual company ship cannot accept a posting.
51. Separate escrow from cost and calculate the cash shortfall before a carrier award.
52. Compare delivery dates with the first food shortage, including scheduled arrivals.
53. Fund the freight account directly from Materials.
54. Show return cargo and the expected balance after commission and transport.
55. Explain why a return cannot be quoted.
56. Award an outside bid directly from HQ.
57. Dispatch an eligible owned ship from the same comparison.
58. Cancel an open shipment from HQ.
59. Track the carrier, cargo aboard, next leg, spending and delivery quantity.
60. Show recent shipment results and per-unit costs, including partial deliveries.

### Regional supply policy

61. Set the stock policy separately for each station.
62. Retain normal trading by default in older saves.
63. Protect two or four production batches from discretionary exports.
64. Increase the metal target while the machine shop runs.
65. Reserve water across concurrent production lines.
66. Set aside parts to supply the medical workshop.
67. Keep orbital ore for the reclamation foundry.
68. Retain extra finished parts when the station needs repairs.
69. Recalculate requirements when the owner pauses a line.
70. Protect food, medicine and fuel buffers under the new policies.
71. Account for concurrent aid and repair requests.
72. Prevent outbound network contracts from draining protected operating stock.
73. Keep existing staged shipments intact when policies change.
74. Protect foundry inputs from automated return-leg ore sales.
75. Apply the same ore floor to manual collection.

### Station operations and oversight

76. Protect finished parts from manual collection and direct fleet exports.
77. Limit cooperative sales to the higher of their existing floor and the new parts target.
78. Feed extra finished parts into station stores to support clinical production.
79. Divert boxed food and water into low orbital stock before discretionary sale.
80. Prevent new cooperative return bookings from promising protected supplies.
81. Fix the duplicate arrears requirement in the upkeep cash test.
82. Sort the HQ site list by active incidents and reserve gaps.
83. Show occupied space against actual warehouse capacity for each resource.
84. Account for inbound suppliers, tenders and awarded network freight in shortages.
85. Identify the next shipment quantity and estimated arrival day.
86. Show current targets and remaining deficits for each protected good.
87. List machine recipes with output and cycle times.
88. Limit quoted batch capacity by the available output space.
89. Identify missing inputs for the next batch above operating reserves.
90. Give HQ a shortcut to the correct site without first switching the active colony.

### Captains and mining careers

91. Compare other registered claims within a miner’s current region.
92. Rank alternative claims by eligible expected daily net.
93. Move a docked miner to a different claim without disbanding its escort.
94. Queue a named follow-up claim for the final delivery.
95. Clear a future assignment while the current work continues.
96. Recheck the follow-up claim and hold if another miner took it.
97. Preserve risk, profit limits and coverage during a move.
98. Keep receipts and costs with their original claim on transfer.
99. Release a miner to ordinary work while preserving captain authority.
100. Lay up a miner directly from HQ at a suitable yard.
101. Restore the mining order if the yard refuses storage.
102. Compare daily idle and storage costs with crew still on payroll.
103. Calculate days of berth savings needed to recover reactivation costs.
104. Show how long a hold has lasted and the coming week’s idle cost.
105. Show funded alternative bids for ore already aboard when docked.

### Safety, reporting and testing

106. Prevent releasing a paid shift halfway through extraction.
107. Reject new assignments to exhausted claims with empty depots.
108. Apply normal flight readiness checks when assigning a miner.
109. Discard obsolete broker offers when the ship starts mining.
110. Block escort transfers while the escort is still travelling.
111. Report missing or unfit escorts instead of silently failing to launch under managed orders.
112. Check whether the daily captain cap can pay for cutting supplies before sending a miner.
113. Show mill charges separately in claim accounts.
114. Reconcile direct claim cash with side jobs and standby, excluding unsold stock.
115. Flag production needing inputs in the HQ decision queue.
116. Connect ready claim metal to an HQ warning when a site lacks metal.
117. Surface incident deadlines and response blockers in the materials view.
118. Give keyboard users visible focus on the new controls.
119. Keep expanded HQ materials cards open across refreshes and adapt the stock grid and touch targets for phones.
120. Repair inconsistent mill stock on load without recreating missing processed goods.
121. Validate private order origins, commodity and stock commitments during reload.
122. Check conversion balances and overbooking in the daily invariants.
123. Extend the automated player with next-cut processing and cost reports.
124. Add selectable regression suites that fail on empty selections.
125. Add matched private freight trials reporting transport costs, delivery failures and actual factory output.
