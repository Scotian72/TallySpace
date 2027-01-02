# Ship’s companies and colony charters · v3.7.6

## Start aboard

Open Ship for your flagship or the ship’s card in Fleet. Named bunks still belong to officers, pilots, specialists and other individual recruits. A large ship also has shared quarters. A maintenance and mess team and a flight deck team can each sign on as a group at a staffed port. You pay two days of wages to sign them, then daily pay even in port. Existing large ships resume without these new teams. Check them before advancing.

| Hull | Maintenance and mess | Deck | Regular support pay per day | Food and water per day, each |
| --- | ---: | ---: | ---: | ---: |
| Light carrier | 42 | 10 | 498 GT | 2 |
| Cruiser | 64 | 12 | 720 GT | 3 |
| Charter | 104 | 8 | 1,032 GT | 4 |
| Line ship | 144 | 12 | 1,440 GT | 5 |
| Fleet carrier | 216 | 24 | 2,232 GT | 7 |

The watch terms apply per ship. Relief costs more and restores morale faster. Long rotations save payroll and steadily lower morale. A shortage of maintenance hands, hungry watches or poor morale can reduce success by up to 18 percentage points before the normal odds limits and triple the wear roll. You can still limp home. Resignations happen at staffed ports at 25% morale or below. Contract pay is billed to company cash, including overdraft, and booked as operating expense. The named crew’s personal wage arrears remain separate.

Load up to 14 days of provisions and six parts from local inventory. Automatic orders are optional and spend up to 3,000 GT per docked day when less than three days of either supply remain, aiming for seven. Stock and cash can run out. Named crew keep their existing voyage lockers. The shipyard comparison assumes full support at regular rates and estimates food and water at departure prices. Actual resupply prices vary.

After 21 paid, provisioned watch days with a captain and at least 60% morale, the captain recommends an individual. Review the person's wages and skills. Promotion uses a named bunk, removes one service hand and starts ordinary career progression. Passing starts another review period. Until nominated, the hands are group counts. They have no individual biographies, injuries or family trees.

## Flight deck

Order a Flint for 39,000 GT and five days, or a Gull for 34,500 GT and seven days. Each order reserves a rack and can build concurrently. The host can leave. Collection happens on the daily tick docked at the ordering yard. Pending orders block voluntary sale or trade of the carrier. Orders are tied to the ship and have no cancellation or insurance coverage.

Supplied deck hands can restore up to 12 points of one damaged system per day on one berthed craft, using one part. They repair to the craft's original specification. They cannot replace a lost craft, restore a destroyed system, or rearm it. Fleet carriers also need a fit named deck technician. Service teams on smaller large hulls handle repairs under their own supervision. The [Deadlock ship guide](https://steamcommunity.com/sharedfiles/filedetails/?id=1260056071) informed the focus on keeping craft in service between sorties. Costs, crew numbers and rules here are TallySpace design choices.

## Station labour and colony policy

Kiln Anchorage opens with 72 workers and grows to 120 with the private yard. Missed upkeep loses workers. Below 80% staffing, pay arrears and sign replacements before using station services. Frontier stations start with 48 workers under the existing operating contract. The shop needs at least 36. Life support continues while you resolve a labour shortage. Restore morale above 30% and pay signing costs to fill vacancies.

On the Bridge open the selected outpost’s Colony charter. Invitations only is the default. Closing immigration stops new bookings and preserves flights already booked. Open settlement allows up to three independent arrivals weekly, subject to spare housing after reservations, approval of 65% or higher, stable living conditions, three days of food and water, medicine and a working depot. Below 31% approval residents start leaving. A caretaker remains. Fewer residents also mean fewer people available for surface production.

Choose exemption, 10% or 30% payroll tax. Only resident orbital workers contribute, capped by staffing and population. Withholding reduces the actual orbital bill. Guaranteed leave raises cost and morale. Extended shifts do the reverse. These rules apply separately per site.

## What was tested

All 726 automated tests passed. Run `node tools/run-tests.mjs --suites=SCX,FD,CAP` for focused scenarios. SCX covers timing and remote collection, supplies, deck repairs, promotions on both kinds of ship, bad save data, attrition, settlement, loss and recovery of station labour, and automatic order limits.

Three controlled 35-day runs began with the same 16 residents, 48 station staff and open settlement. Orbital and surface stock were replenished by the test every day to isolate policy effects. The factory was paused in the fixture. The staff check blocked a restart under the harsh rules.

| Rules | Final population | Staff | Approval | Weekly orbital bill at end |
| --- | ---: | ---: | ---: | ---: |
| No tax, standard hours | 31 | 48 | 100% | 1,100 GT |
| 10% tax, guaranteed leave | 31 | 48 | 100% | 1,192 GT |
| 30% tax, extended shifts | 7 | 30 | 0% | 763 GT |

The cheaper bill includes lost jobs. The scenarios isolate policy costs and cannot establish colony profitability. Both moderate cases hit 100% approval, so a longer test through shortages is needed to judge the value of relief.

Three 45-day prepared Mothlight runs each launched one screen, scout and rescue. No craft were lost in those nine missions. The fixture started with a funded carrier and no loan and completed no ordinary contracts. Closing cash was 363,340 to 375,347 GT. This exercise checks operations only. Three fresh Normal Derelict runs reached day 366 with 73,957 GT (engineer), 93,326 GT (pilot) and 41,584 GT (security). Those runs tested the opening, not the path to a capital ship.

Offline Chrome checks used prepared saves at 1280 and 390 pixels. Signed and supplied both departments, ordered a Flint, reloaded the order, promoted a hand and changed all three charter rules. The first browser pass caught an overlapping Bridge and Ship panel method name. The new panel has a distinct method and the tests were repeated. No physical phone test.
