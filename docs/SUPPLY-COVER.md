# Keeping a supply agreement through repairs · v3.7.56

## Play it

From **Market → Commercial relations**, select the assigned captain and open **Cover one pickup**. The HQ decision queue also links here during yard work. Check the deadline and the earliest day the ship could collect. The estimate allows time to leave the yard, fly back and load. A delay, cash shortage or crew refusal can still cost you the window.

At an operating yard, book an overhaul within the repair allowance, daily spending limit and cash floor. Increase and save the limits first if necessary. An overhaul takes real yard time. The original captain stays in command and crew remain on payroll.

![Arclight overhaul, timing and carrier quotes](cover56/choice56.png)

- **Wait** if the regular ship can make it. A funded order left uncollected costs trust and a strike. Two strikes end exclusivity. A window the buyer cannot fund can be waived.
- **Send your own relief ship** with a fit captain, adequate crew and cargo space, freight authority and no conflicting assignment. It must be at the source. It shares the route limits, can take a paid return, and can either hold or resume independent work after the round trip.
- **Hire a carrier** from the offers in that region. The fee is fixed on booking. Stock is priced at pickup. The company pays both when the lot actually leaves. Carrier capacity, cash, operating status, supplies and budgets are rechecked. If the job fails the buyer is refunded and you lose the stock and fee. The carrier's trip is simulated with an ETA and a loss roll. You cannot command its ship.
- **Cancel before loading** to keep the original assignment without paying for the lot. Wages and any yard work already ordered still cost money. After loading the shipment must clear. The original captain resumes after cover and repairs.

## What happened in Chrome

The same Arclight agreement produced very different results on different saves. Vesta Farm Cooperative delivered for **+1,571 GT** in seed 50108 and lost **3,756 GT** worth of stock and freight in 50102. Long Harbor delivered and returned for **−2,820 GT** in 50200. Hollow Courage completed its run for **−1,481 GT** in 50108. These are one-pickup figures before the regular ship's costs.

![A paid delivery](cover56/delivered56.png)
![A lost shipment](cover56/failed56.png)
![Long Harbor returned to independent work](cover56/relief56.png)

## Does keeping the agreement pay?

On this route, the strongest reason to buy cover was to avoid a strike. Paying the yard bill and maintaining two staffed ships made a profitable term difficult. While recovering from the overhaul, consider the freight jobs the spare ship could do elsewhere. An expensive spare crew can consume more than the order pays.

Run `node tools/run-supply-cover.mjs` to reproduce the experiment. The test starts 24 Normal compact Derelict careers with tiered ships. Ten openings run for 380 days and fourteen for 300. The second stage uses those saves without assigning money, spawning ships or editing damage. The test player leaves any existing Arclight service, dispatches the spare, flies two qualifying lots and signs the exclusive agreement. Seven careers met all requirements for both repair dates. Seventeen lacked the spare ship, positioning, direct travel or trial order required by this script.

Each eligible career branches at opening and two days later. Five policies per timing give 70 runs across 14 matched scenarios. The operator orders the same overhaul in every branch. Limits are 8,000 GT per departure, a 5,000 GT floor and 95,000 GT authorized for repairs per 28 days, with a 50% trigger for ordinary repairs. The high authorization allows the chosen overhaul. Only the actual bill is charged. There is one relief decision per run. Hiring selects the cheapest available bid. The flagship keeps working separately.

### Assignment accounts across all 14 scenarios

| First pickup policy | Orders delivered | Missed orders | Positive terms | Median assignment net |
|---|---:|---:|---:|---:|
| Wait for the yard | 48 | 10 | 0/14 | −13,505 GT |
| Own relief | 56 | 1 | 0/14 | −18,070 GT |
| Hire | 58 | 3 | 2/14 | −11,099 GT |

Twelve of the fourteen booked company ships delivered. Eleven of twelve dispatched contractors delivered, one lost its cargo. Two scenarios closed their pickup windows without dispatching either type of cover. A contractor's individual pickup could pay while the term still lost money. Hiring beat waiting on the assignment ledger in six comparisons, owned relief in two.

The table below includes stock, payroll and berth charges during duty, actual repairs and overhaul, fuel purchases, starting fuel consumed, outside fees and other posted operating charges. Costs on the relief ship are included while committed. Loans, opportunity costs and unrelated work are excluded. Each of the seven careers contributes two repair timings.

| Seed | Repair start | Yard days | Overhaul GT | Wait GT | Own GT | Hire GT |
|---|---:|---:|---:|---:|---:|---:|
| 50100 | 414 | 3 | 3698 | -5326 | -2172 | 1814 |
| 50100 | 416 | 3 | 3698 | -4277 | -6718 | -7835 |
| 50102 | 411 | 3 | 4703 | -7044 | -26801 | -11019 |
| 50102 | 413 | 3 | 4687 | -16619 | -24246 | -11179 |
| 50108 | 411 | 3 | 3519 | -4144 | -4769 | -4840 |
| 50108 | 413 | 3 | 3519 | -5535 | -6418 | -3939 |
| 50200 | 332 | 5 | 12959 | -10250 | -16072 | -10742 |
| 50200 | 334 | 5 | 13050 | -12759 | -12723 | 1135 |
| 50205 | 330 | 4 | 8671 | -22570 | -27113 | -25881 |
| 50205 | 332 | 4 | 8671 | -21807 | -29982 | -27050 |
| 50207 | 334 | 4 | 9250 | -14250 | -17959 | -21677 |
| 50207 | 336 | 4 | 9250 | -18396 | -24181 | -16595 |
| 50210 | 333 | 4 | 7477 | -16575 | -25260 | -15161 |
| 50210 | 335 | 4 | 7435 | -14712 | -18181 | -19223 |

### Both ships through the same cutoff

When free, the spare ship can earn independently. After the term the experiment issues hold orders and allows 18 further days for settlement. This second measurement includes both ships' operating accounts, idle days, fuel shortfalls and any outside contract result. It excludes flagship earnings and financing. Contract opportunities and damage can diverge across branches. The two comparisons with an outstanding voyage in any branch at cutoff are omitted here, leaving 12 fully settled comparisons.

| Policy | Positive results | Median two-ship net |
|---|---:|---:|
| End agreement, hold regular ship | 2/12 | −18,475 GT |
| End agreement, seek independent work | 7/12 | +4,093 GT |
| Wait for repairs | 7/12 | +4,376 GT |
| Send own relief, then resume work | 6/12 | −1,731 GT |
| Hire and keep spare earning | 4/12 | −19,060 GT |

Waiting beat ending the agreement for independent work in eight of twelve settled comparisons. The sample covers Hollow Drift → Arclight only. One unusually good or bad independent job can dominate the outcome. No policy is guaranteed to pay.

## Checks

`node tools/run-tests.mjs --suites=RCVY,RVA,CDY,CAZ` covers authority, deadlines, reservations, yard costs, release, saved shipments, failed carriers and resumption. Offline Chrome checks used simulated 320, 390 and 1,280 pixel widths, including saving and reloading both kinds of voyage after launch.
