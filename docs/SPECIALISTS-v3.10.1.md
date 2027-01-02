# A second command · v3.10.1

## Play the decision

Open **Shipyard → Used ships → Hire a specialist watch** at a yard. Small and medium operations use the named crew available at that port. Hulls needing bulk ship's companies still use manual setup. Ordinary purchases, financing, refits and transfers remain available.

**Practice save 08** pauses a fresh Normal Derelict career on day 161. At Arclight, open **Old Courage → Mining**. The price includes 74,000 GT for the hull, 22,000 for the rig and 367 for the crew. Captain Alma Jeong brings command 72, while Iri Kiraa brings geology 69. Buying leaves 73,376 GT on hand. If the company sits at berth without new revenue, its scheduled bills leave 12,420 GT after 28 days. Repairs and voyages cost extra. You can pass, hire another watch or leave with your current ship.

The order buys the listed hull in cash, installs the fitting, signs the minimum watch and sets independent orders at steady risk with a 5,000 GT daily routine limit. The first recruit takes command. No flagship transfers, new loan or guaranteed booking. The deadline on a job and the captain's spending limits still apply. Review the crew strength and any trial appointment before paying. Bigger jobs may need extra hands.

| Watch | Fitting | Broker work |
|---|---|---|
| Survey | Sensor suite | Survey, scouting, prospecting |
| Mining | Mining rig | Mining contracts at extraction ports |
| Salvage | Cargo pods | Scrapping and salvage leads |
| Protection | Turret hardpoint on an armed hull | Escort and bounty hunting |

These are independent broker orders. Wreck towing, resource claims, patrols and deep expeditions still use their own controls. Orders can change in Fleet. Empty repositioning can cost money.

## Follow the money

**Fleet → After hull & first fitting** shows lifetime ship receipts less booked ship costs, then subtracts the original hull and fitting once. Signing already counts as a ship cost. This is cash recovery, including advances received on jobs still in flight. It excludes the resale value of the hull, later yard purchases and company overhead. Existing saves without an original package price keep their operating ledger.

## What changed under the hood

- The simulation already permitted manual cash purchases. The old test captain required a freight trial. The new optional policy buys one specialist on the same terms as the player's yard, only at condition 65 or better with its normal reserve and at least 5,000 GT remaining under the 28-day stress test.
- The mining broker used the jobs offered at the current port to guess where to move next. At an ineligible port this list was empty. The captain now uses the original order to prioritize eligible neighbours within the permitted lanes. When no relevant local work is possible and an eligible destination exists, the captain can reposition earlier. Approval, port limits, daily floors and fuel checks still apply.
- Salvagers faced repeated jobs from a cash-poor yard. A regional clearance desk can bid 85% of the base rate for an unfunded private recovery job. It must escrow the maximum bill from the existing public fund shared with discovery payments. The original buyer pays nothing. This can crowd out other work. It creates neither an additional broker slot nor a second sale.
- The UI calls GameSession.specialistPlans and buySpecialist. SpecialistExpansion checks the live listing and roster again. Shipyard, FittingMarket, Fleet and Payroll own the normal charges and appointments. Fleet works the brokers and books wages. BoardFunds reserves and settles payment. SaveValidator preserves the purchase basis.

## Forty fresh careers over two years

Five matched pairs per policy, Normal Derelict, long pacing and tiered equipment. The control skips the second purchase. Each pair shares an initial save and pilot seed. Each career ran 730 days. All 20 buyers bought without qualifying for packet freight, kept their ship and ended with no bank debt. No control bought a ship. Ship ledgers include departure advances. Removing advances on unfinished jobs does not change the number that repaid the initial investment.

| Second ship | Positive operating ledger | Repaid hull and kit | Median after capital (GT) | More cash than solo |
|---|---:|---:|---:|---:|
| Survey | 5/5 | 4/5 | 311,691 | 4/5 |
| Mining | 4/5 | 4/5 | 82,398 | 3/5 |
| Salvage | 5/5 | 5/5 | 22,914 | 3/5 |
| Protection | 5/5 | 4/5 | 150,620 | 4/5 |
| Total | 19/20 | 17/20 | 131,364.50 | 14/20 |

**Old Courage** collected 630,910 GT including a 1,688 GT open advance. Ship costs were 507,860 including signing. After the 96,000 GT hull and rig, the ship returned 27,050 GT. The company still ended 138,071 GT short of its solo comparison in cash. A specialist can compete for the same buyers and public funding as the flagship. Random events and decisions also diverge after the purchase. Comparing cash alone leaves out a second hull that can be sold.

**Iron Comet** earned 51,624 GT on its operations but cost 189,500 to buy and fit. That left 137,876 GT unrecovered. The worst miner lost 69,266 before the 87,000 GT investment. A losing ship and bankruptcy are different outcomes. All 40 careful pilots survived, so this trial gives little evidence about insolvency or reckless play.

**Balance concerns.** The median survey return was more than thirteen times the salvage median. Three salvage hulls cleared less than 23,000 GT in two years. Five pairs per role cannot establish a stable ranking. The next test should measure how often public clearance consumes regional funds, track failed chart sales, and compare moving a losing ship to mothballing or selling it. Both extraction policies allow the flagship to take mining and salvage work. The second captain follows the narrower order. These tests do not establish the viability of a whole company doing just one job type.

[All paired results](specialist-trials-v3.10.1.csv) · [390-pixel watch detail](specialist-watch.png)

## Verification

Run from the repository root. Both career commands write JSON lines. The browser check requires Playwright and Chrome. The game runs offline without those tools.

```sh
node tools/run-tests.mjs --suites=SPX
node tools/run-tests.mjs
node tools/specialist-careers.mjs 0 1 5 730 39400
node tools/specialist-careers.mjs 0 1 5 730 39400 --security
node tools/build-offline.mjs ../TallySpace-v3.10.1-Offline
node tools/atlas-practice.mjs ../TallySpace-v3.10.1-Offline
node tools/atlas-browser.mjs ../TallySpace-v3.10.1-Offline
```

The full six-shard suite passed 1,450 checks. Chrome completed 18 offline flows across 390 and 1,280 pixel widths. Those included a fresh start and the eight imported scenarios at each width. The yard check confirms the 96,367 GT debit, two recruits, rig, mining focus and investment after reloading. The two-year trials ran in the engine. The browser checks used desktop Chrome with two viewport sizes.
