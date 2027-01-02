# Paid captain work while docked · v3.7.16

## How to get back into space

At a staffed port, open **Bridge → Captain work & launch budget**. If your ship is short of crew, out of fuel, badly damaged or the company is overdrawn, look for **Take captain work** above the Bridge. You can take outside work with a working ship and a current loan. An impounded ship still uses the separate release counter.

1. Choose a funded relief voyage, or take a local dock shift. Complete or release any conflicting orders first. A relief posting uses the existing calendar simulation. You decide whether to split the bonus with a pilot. Your own ship stays docked. The employer pays you from its operating account.
2. Compare the base pay after room, meals, berth and flagship payroll. Loan payments, interest and other ships can change your balance. An overdue loan can still trigger impoundment. An unsecured company can still go bankrupt.
3. Transfer pay to the company account. Settle crew claims and bank default as needed. The launch budget shows the lowest local signing costs, a fuel top-up for one jump and eight days up to tank capacity, a hull patch to 55%, and three days of berth and flagship wages. The estimate includes the next installment or the amount to reinstate a defaulted loan.
4. Buy any of those items individually. The yard takes time. The crew list and prices can change as the days pass. The full Crew and Ship screens remain available between postings. Some jobs require more than minimum staffing, different cargo space, better equipment or extra supplies.

## Fresh save through delivery

Run `node tools/test-comeback.mjs --matrix --stranded` from the repository. The first leg uses the [previous test's Normal career](IMPOUND-v3.7.15.md) with world seed 372324, an ex-navy founder and navigator Ari North. A reckless player lost the Kittiwake and Shoestring. A careful player financed the Turnstone and recovered it from customs. Replaying the old decisions through day 455 reproduces the two companies that could no longer launch. The new optional port-work policy is switched off in this historical portion only. No cash, crew, fuel or damage was injected.

Both captains still had the same registered Turnstone, 47% hull and one fit person for two required seats. Neither ship was held. I played the New Canaan recovery in offline Chrome at 390 pixels and Hollow Drift at 1280 pixels. Both saved and resumed during the first posting and again after launch. I chose the first offer, kept the bonus if on time and moved each payment into company cash. I waited for at least 1,500 GT beyond the estimated budget. This was a test strategy. You can leave earlier.

| Measure | New Canaan | Hollow Drift |
|---|---:|---:|
| Day 455 cash | −4,794 GT | −16,613 GT |
| Starting fuel | 1 | 0 |
| Outside postings | 5 | 11 |
| Cash before purchases | 8,870 GT | 11,900 GT |
| Back wages paid | 1,413 GT | 1,312 GT |
| Loan reinstatement | 0 GT | 1,714 GT |
| Eight hull points | 1,360 GT | 2,080 GT |
| Fuel purchased | 28 units · 1,736 GT | 30 units · 2,340 GT |
| Signing bonuses | 150 GT | 131 GT + 205 GT |
| Launch day | 479 | 511 |
| Cash before launch advance | 4,001 GT | 3,917 GT |
| First delivery | Arclight Yard, day 482 | Vesta Agricultural Ring, day 514 |
| Cash after delivery | **5,593 GT** | **3,344 GT** |

The New Canaan captain accepted a patrol inspection and left salvage alone. Freight paid 2,042 GT. The Hollow Drift captain hired a third hand to qualify for freight. Pirates demanded 2,300 GT for safe passage and the captain declined a rush bonus. Freight paid 2,735 GT, leaving the company 573 GT below its prelaunch balance after costs. The delivery succeeded but the trip lost money.

The independent day-one mobile check started with a healthy Shoestring and 15,000 GT. A five-day posting paid 2,300 GT into savings. The company retained 14,425 GT and all 44 fuel units. Combined cash rose by 1,725 GT.

## What changed in the year-long comparison

The test player also ran the two day-90 paths with the new policy enabled for the following 365 days. Each path used five continuation seeds. All ten finished with positive cash, sufficient fit crew and no flagship hold. Six still had principal outstanding. The reinstatement branches carried between 57,378 and 120,798 GT in debt. These are cash balances and loan amounts, not a measure of profitability. The sample comes from one career.

In a separate check I started the careful test player from the two old day-455 saves for another 120 days with seeds 1 and 4. Both original ships were in transit on day 575 with two fit crew. Hollow Drift finished four jobs, with 3,800 GT cash and 5,848 GT of principal remaining. New Canaan finished 18 jobs and had 8,922 GT cash with the loan paid. Neither run logged a state invariant failure.

The first regression run flagged high average morale after the test player started taking long postings even when it could immediately hire a replacement. The careful player now checks whether current fuel, hull and cash already cover the hire and a berth before committing. The morale threshold and crew morale rules stayed unchanged.

The final `node tools/run-tests.mjs` run passed all 793 checks. Focused tests RCV12–15 cover docked work and reloads, conflicting orders, yard timing, current fuel rates and stale signing offers. The original impoundment and ship-loss paths remain covered by the RCV, DB and LOSS suites.
