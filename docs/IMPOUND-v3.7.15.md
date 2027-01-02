# Working through impoundment · v3.7.15

## The decision at Kejik Gate

On day 70, customs held the Turnstone 1 with 11 fuel, 52% hull and only the founder aboard. The company was 1,824 Galactic Tallies overdrawn. It owed 2,094 GT to Nell Savoie and 22,030 GT to Canaan Mutual. The bank wanted 1,714 GT to release the ship. Surrender would credit 9,717 GT toward the loan, leaving 12,313 GT of principal and the entire wage claim.

Open **Captain work, release or surrender** above the Bridge or use **Finances → Debt recovery**. You can still review the rest of the game before signing. While on a posting you can advance one day, finish the voyage or respond to interruptions. Returning to command, bribing customs, releasing and surrendering require finishing the posting first. The held ship remains the company's property, with its existing registry, fittings, fuel and damage.

This uses the calendar-based relief contracts introduced in v3.7.14. You select an employer and decide whether to split the bonus with a pilot. The game resolves the voyage without direct flight controls. The employer reserves your pay. A late voyage costs you the bonus and two reputation. Berth fees, wages, interest, other company operations and crew decisions continue while you work. Job estimates deduct meals, lodging, the current berth and flagship payroll. Interest, other ships and changes during the posting can move the actual balance.

## Fresh Normal career and browser results

Run `node tools/test-comeback.mjs --matrix`. The normal long-calendar start uses seed 372324 with Ari North and the ex-navy founder. A reckless mixed-work captain (872324) lost the Kittiwake on day 22 and the Shoestring on day 23. From the resulting Blackline save, careful seed 3 took two postings and financed the Turnstone. Three missed payments opened default on day 68. Customs impounded the ship two days later. No cash, crew, damage or lender state was inserted.

I imported that same day-70 save into offline Chrome at 390 and 1280 pixels. I tested both paths at each width, reloaded during the first posting and verified the new voyage after another reload. Both paths took four five-day relief voyages, selected the first offer and kept the full bonus. All four voyages were on time in this replay.

| Day | Company cash while held | Personal savings | After reinstatement | After settling wages too |
|---|---:|---:|---:|---:|
| 70 | −1,824 | 0 | −3,538 | −5,632 |
| 75 | −2,534 | 3,045 | −1,203 | −3,297 |
| 80 | −3,019 | 5,870 | 1,137 | −957 |
| 85 | −3,505 | 8,700 | 3,481 | 1,387 |
| 90 | −3,995 | 11,535 | 5,826 | 3,732 |

- **Release.** The day-90 payment moved 5,709 GT from savings, covered the overdraft and applied 1,714 GT to principal. I deposited the remaining savings, paid Nell, hired Remy Calder for 152 GT and bought 20 fuel for 1,700 GT. The original Turnstone launched an emergency delivery with 1,880 GT before the advance and 20,469 GT of remaining principal.
- **Surrender.** I gave up the ship on day 70 and worked ashore. The company avoided further berth charges. On day 90 I paid Nell, reinstated the remaining loan, rented the Turnstone 2 for 3,600 GT including the bond and hired Remy. The salvage run launched with 1,926 GT before the advance and 10,684 GT of principal. Rent would come due again in 14 days.

## One year after launch

The test player continued each day-90 launch for 365 days using the same five seeds. Balances are cash on day 455 in GT. The loan columns include any later borrowing. These numbers measure liquidity, not profit.

| Seed | Release cash | Loan | Jobs won | Surrender cash | Loan | Jobs won |
|---|---:|---:|---:|---:|---:|---:|
| 1 | −16,613 | 15,602 | 8 | 16,609 | 0 | 74 |
| 2 | 54,129 | 102,331 | 102 | 65,223 | 0 | 79 |
| 3 | 79,603 | 0 | 92 | 30,240 | 0 | 99 |
| 4 | −4,794 | 0 | 37 | 100,311 | 0 | 82 |
| 5 | 106,172 | 0 | 97 | 76,454 | 0 | 81 |

All ten careers remained open. All five surrender branches eventually returned the rental and bought another ship. Two of the five release branches ended with only one fit person for two required seats and negative cash. No branch had an active flagship impound on the last day. The surrender branch benefited from a fresh rental, less debt and different work. Five pairs from one damaged skiff cannot establish the better decision for every hull.

## Regression coverage

- The final `node tools/run-tests.mjs` run passed all 789 checks. All ten year-long follow-ups passed their state checks.
- `node tools/run-tests.mjs --suites=RCV,DB` covers payroll, preserved registry, interrupted postings, lender settlement, wages, surrender, rental, bribery and invalid saves.
- The first full run flagged the long-career morale test. One of its three companies was now returning to work after impoundment. The test player now budgets for the first voyage, missing crew, the next payment and payroll before releasing a ship. The original morale test and threshold are unchanged.
- The first rental follow-up stalled at expiry. The careful test player can now return a rental when renewal would leave too little for the bank. This is a test-player decision. The player retains the choice of renewal, return or purchase.
