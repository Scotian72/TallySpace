# The Forge · v3.7.41

[Startup proposal on a phone](forge41/found41-390.png) · [Freight bid on a phone](forge41/offer41-390.png) · [Desktop application](forge41/found41-1280.png) · [Desktop freight desk](forge41/offer41-1280.png)

## Getting started

Open **Crew → The Forge** or follow the link in HQ. Look in each employee’s **Life** page for savings and interest in ownership. Existing saves retain the terms of their original loans. Canaan Mutual has become the Forge. Its internal company ID remains unchanged. A debt-free Derelict start still has no lender.

Employees save 25% of actual pay, including recovered back wages and hazard bonuses. There is no additional charge to the company. Founders, partners and robotic units do not save a second salary. Old saves begin tracking pay on the first new payroll.

Every 91 days the bank can review a new applicant with at least 180 paid days. Captains, first officers, employees seeking command and people with suitable command and discipline ratings can apply. The bank considers up to three outstanding applications and supports up to twelve active owner-operators. People may apply in flight. Acceptance requires a free posting at port and a fit replacement watch. A departing fleet captain needs a named successor.

* **Invest at launch** to put up 25% of the required equity. The employee pays the rest from personal savings. Both parties’ cash goes towards the deposit and operating reserve.
* **Let them go independently** if they can cover the full contribution. With no intervention, an eligible employee can leave after 28 days’ notice once funded and free. A new signed employment term postpones departure.
* **Invest later** under Company accounts. The owner issues new shares. Your cash goes into the firm and buys 25%. A stake cannot be purchased twice.

The employee leaves your payroll and remains in Former crew under the same identity. They cannot be rehired while running their business. A failed founder can look for work again. The firm has one used Kestrel or Mule from separate repossession lots, a named ship, a home port and paid support hands. Support hands are modelled as an operating cost. This release does not add these businesses to faction diplomacy, settlement ownership or the general route auctions.

## Financing and freight

The Forge has a 1,200,000 GT startup fund. A 10% deposit secures a two-year note at 8% APR, with the first payment due after 14 days. The remaining 11,000 GT belongs to the business as working capital. Used hull prices reflect age, condition and design. The operator pays berth fees, wages, fuel, maintenance and weekly debt service. Every 28 days it can distribute 70% of realised surplus above the reserve. The owner’s portion goes back into personal savings. An equity contribution cannot be booked as profit.

Three missed payments or a deep operating deficit can cost the owner the hull. A sale or repossession pays the bank first. Equity can be wiped out. The fund absorbs any remaining shortfall.

The desk offers regional freight based on stock imbalances. Cargo leaves the source at booking and arrives only on delivery. The client reserves payment from the same finite regional fund used by public work. An open offer lasts three days.

| Choice | Consequence |
|---|---|
| Hire | Pay 79% of the quoted total up front. A delivery earns the full client fee. A loss costs the upfront fee. Your own ship is free. |
| Underbid and launch | Offer 6% less and fly the freight yourself through the normal voyage, hold, crew, contract and safety systems. |
| Let them take it | The operator covers its costs and keeps the payment. You receive only your share of any later distribution. |
| Wait | At expiry they try to take the work directly. Insufficient cash, a closed lane or missing stock can prevent departure. |

Independent runs resolve with a saved manifest and a repeatable roll using captain skill, hull condition and route risk. There is no tactical interception screen for these carriers. The Forge currently communicates instantly. [Dispatches](DISPATCHES.md) proposes a way to make distance matter without requiring the player to approve time-sensitive work remotely.

## Verification

All 1,007 tests passed with `node tools/run-tests.mjs`. The ten XZ cases cover savings, loan conservation, funding, repeat actions, eligibility, ownership, successful and lost freight, competing for a real load, an exhausted buyer, distributions, failure and migration. Offline Chrome at 390 and 1280 pixels used prepared saves to back a founder, hire or underbid, buy shares after launch and verify reloads. The phone and desktop screenshots above come from those fixtures.

In the final browser fixture, Mara Voss had 43,750 GT saved. She bought a used Kestrel for 79,500 GT, borrowed 71,550 GT and opened Voss Packet Service. The player supplied 4,737 GT. A shipment of 60 parts paid 6,074 GT against a 4,798 GT fee. At 76% odds, expected brokerage net was −182 GT. A profitable success can still be a poor bet.

### Three-year Normal Derelict runs

Use BOT_LONG_CAMPAIGN=1, BOT_ACADEMY=1 and BOT_FAMILY=1. Run `node tools/run-bot.mjs 1095 3 careful normal derelict` with BOT_FORGE=1 for active backing and repeat with 2 seeds per partner and BOT_FORGE unset for autonomous starts. The active run preceded the final personal credit for owner distributions. The later passive run and full test suite include that accounting change.

| Player policy | Careers completed | Founded | Closed | Still operating | Delivered | Lost |
|---|---:|---:|---:|---:|---:|---:|
| Back eligible founders and selectively hire | 9/9 | 66 | 34 | 32 | 2,107 | 465 |
| No investment or subcontracting | 6/6 | 48 | 31 | 17 | 995 | 262 |

Active runs invested 301,697 GT and received 500,909 GT in distributions and closure proceeds across nine careers. Four portfolios had yet to recover their investment in cash. The bot booked 1,243 subcontracts with 466,994 GT net through the cutoff, including fees on outstanding runs. Its minimum 82% delivery odds selected favourable offers. These totals exclude the player's other payroll, financing and replacement hiring.

**Balance concern.** Turnover remains high. An early version opened 75 firms and closed 50 in nine runs. Requiring physical docking on the quarterly filing day reduced that to only six startups. Filing from space and completing the purchase at port restored opportunities. The two policy samples differ in size and behaviour, so they cannot establish how much backing changes survival. A useful follow-up is to compare competing bids, seating a successor, accepting a new employment term and losing an experienced hand from the same save.
