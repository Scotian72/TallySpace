# TallySpace game audit

Reviewed v3.6.14 and the v3.6.15 route changes. The historical review covers older builds. [v2.1 audit](AUDIT.md)

## Verdict

TallySpace’s strongest identity is running a small shipping company under pressure. Work feels consequential when the player can see a route, make a decision based on fuel, payroll and reputation, and later find out who flew the load and what arrived. Cinder Belt and the Vesta parts run are the best examples. The game has grown a broader atlas and more fleet controls faster than it has grown reasons to use them in an ordinary career.

The biggest risk is repetition in the middle of the game. The opening has stakes and a destination. A captain who pays off the loan or rescues the Kittiwake then has many systems available, but the route from that milestone to running a distinctive business still depends on knowing which systems to seek out. Adding more sectors, contract names, or hulls will do less for that problem than connecting the systems already built.

## What is in the build

| System | Verified scope |
| --- | --- |
| Atlas | 10 regions, 58 stations, 13 shipyards, 97 connected lanes including 12 gates, and 109 named lane areas |
| Factions | Five defined factions. Union 13 starting stations, Consortium 8, Freeholds 28, Orthean Directorate 4 and Tessaran Exchange 5. Dry Beacon begins under Freehold control. |
| Work | 13 procedural contract types and 65 authored event definitions in the main event registry. Contract listings generate and expire during a career. |
| Economy | Nine trade goods. Four recurring managed freight lanes have finite buyer, supplier and carrier accounts. Cinder, Arclight and first contact use their own contract rules. |
| Companies | Up to five chartered fleets of five ships, with support for individual dispatch, crew wages, captain authority, local work and fuel relief. |
| Long-term play | Payoff and rescue both lead to free play. A player-owned HQ, stock exchange, construction yard and colony are still roadmap systems. |

Counts come from the game data. Event totals count definitions, and generated job counts vary by port, day and reputation. The atlas totals include the two contact regions that are initially unverified. [Systems](../src/data/systems.js) · [Named areas](../src/data/sectors.js) · [Contract types](../src/data/rules.js) · [Factions](../src/data/factions.js) · [Vision](VISION.md)

## Strengths

- **The Derelict opening has a story and a practical problem at the same time.** The orbit deadline gives repairs a purpose and makes time away from the wreck a decision. The Classic loan teaches a different pressure. Both starts establish a clear early goal.
- **Some choices visibly change the world.** Passing freight can put a named competitor on the chart. Goods are debited at pickup, some or all can be lost, and actual arrivals refill stock. Several faction and character decisions persist past a single encounter. This is the game’s clearest advantage over a contract board that only pays and refreshes.
- **Crew can change how a ship makes a living.** Posts, fatigue, injuries, pay requests, captain temperament and fuel calls give management some texture. The Kittiwake’s small craft use real crew and fuel. These features support the grounded tone when they affect a decision.
- **The regression suite protects connected systems.** It covers old saves, lost cargo, ship recovery, fleet dispatch, accounting and settlement after reload. The bot makes multi-month rule checks practical. Browser checks add evidence that the controls are usable.

## Weaknesses and priorities

| Priority | Finding | What would improve it |
| --- | --- | --- |
| High | **The middle game gives access to systems faster than it gives the player a reason to use them.** On the baseline, the median careful bot worked in one region. Four of 18 Normal Classic careers proved a regular route within one year. This measures the bot’s incentives, and human exploration may differ. | Give the loan and rescue openings a clear path into the second ship, the first standing contract and the first choice of company specialty. Give each step a visible cost, benefit and risk. |
| High | **The economy is fragmented.** The four managed lanes share goods and real operating accounts. The ordinary board generates mission pay from formulas. Cinder freight, Arclight schedules and first-contact relief use separate systems. A successful company can still earn most of its money outside the limited cash model. | Extend funded procurement where it creates decisions. Start by linking one regular route to a nearby supplier, alternate carrier and sustained downstream demand. Compare operating margin over several terms, including downtime. |
| High | **Winning a supply lane adds repeated flagship work.** First call is useful, but a legitimate track record takes return trips and waiting for funded cargo. Arclight and the Cinder ore route support second-ship automation through separate controls. | Let the player put a qualified second ship on a won supply lane from the chart. Show why it waits, what it earned net of costs, and what the broker counted toward renewal. |
| High | **Companies rarely act as businesses across multiple markets.** Carrier finances are meaningful on their own lanes. Marrow’s Vesta office, Arclight bidding and general Reach rivalry have different representations. Closing a route office does not by itself redistribute ships, employees or working capital across the company. | Give each company a shared set of books and ships only once two or three routes need to compete for the same assets. Make closure leave discoverable ships, staff and customers. |
| Medium | **The world clock is selective.** Dry Beacon and Mooring Nine react after their charts are confirmed. Leaving an active request unanswered has consequences. Spending years away from an undiscovered frontier never starts those particular stories. | Let major territorial developments start independently of the player. Use delayed intelligence to preserve discovery, and offer a later response to an event that already happened. |
| Medium | **Contract variety is wider than the set of decisions inside contracts.** Most ordinary jobs still begin as a single-leg booking and settle with a final outcome roll. Combat has approach choices, but many distant fleet jobs resolve through similar incident and delivery checks. | Give surveying, salvage, escort and passenger work different objectives that can be understood and acted on while under way. Let stronger crew and better equipment improve how a player handles a problem as well as the final percentage. |
| Medium | **Management information is spread across too many places.** The Bridge, Atlas, Fleet, Contracts, Market and Finances each have valuable details. A player checking one carrier's condition, cash and next departure has to assemble the answer across screens. | Add one company operations view for what needs attention. Include bids closing soon, idle ships, blocked orders, overdue pay and next departures. Keep maps for geographic decisions. |
| Medium | **The tools can pass while the game still needs balance and usability work.** A bot that consistently buys the best expected jobs tells us whether a strategy can survive. It gives little evidence about whether a new person understands what to do or whether the third shipment feels fresh. | Keep the invariant sweeps and add short uncoached playtests of both starts, first ship purchase, first route bid, and first bad financial month. Track how long each takes and where people stop. |
| Medium | **Module boundaries are fragile.** Loading the event data as a standalone ES module reproduced an initialization error in the event engine. The normal browser and test entry points initialize successfully. This matters as the game gets more independent simulation tools. | Break the data-to-engine cycle and add a smoke test that imports each public data module independently. |

See [market accounts](../src/engine/DemandAccounts.js), [carrier competition](../src/engine/CarrierCompetition.js), [Arclight scheduling](../src/engine/ServiceRoutes.js), [ordinary contract generation](../src/engine/ContractBoard.js) and [first contact](../src/engine/Contacts.js).

## Measured baseline

These were fresh v3.6.14 starts with six seeds per starter hull or Derelict friend specialty. Each policy used 18 careers. No company fleet or bid record was seeded. Counts reflect the specified horizon, so a career still active at the end can pay off later.

| Policy | Horizon | Outcome | Median regions visited | Median completed jobs |
| --- | ---: | --- | ---: | ---: |
| Classic, careful, Normal | 365 days | 15 paid off, 0 lost | 1 | 80 |
| Classic, careful, Hard | 365 days | 9 paid off, 4 lost | 1 | 64 |
| Classic, reckless, Normal | 365 days | 0 paid off, 12 lost | 1 | 17 |
| Derelict, careful, Normal | 150 days | 17 rescued, 0 company losses | 1 | 27 |

No invariant failures were recorded across 72 baseline careers. Among Normal Classic payoffs, the median payoff was day 267. Two Normal Classic and two Hard Classic careers had a flagship crew member reach level 10 within a year. This sample gives little support to the old claim that almost every crew hits the cap early. It leaves questions about growth for specific roles and longer careers.

## Bid changes made for this audit

The old first-call system let two successful deliveries, general reputation and a discount on the player’s own relief quote beat a working carrier. The number the player discounted could still be higher than the incumbent’s actual fee.

The supply brokers now compare the same freight service. With a healthy incumbent, six on-time loads and an 85% minimum recent reliability qualify a challenger to bid. A matched price requires a 15-percentage-point reliability gain. A bid 12% below the incumbent fee must meet or beat the incumbent’s reliability. Missed funded pickups, weak service records and operating distress can open an early review and lower the qualification to four on-time loads and 80%. A vacancy takes three and 75%. A broker must be able to fund cargo and the winning fee.

Arclight now uses a record of actual freight and emergency jobs between its two ports. A healthy incumbent takes four on-time trial deliveries and at least 80% reliability to challenge. The usual standard offer is reserved for a qualified renewal or weaker competition. Discount terms or a credible faster sailing can win a takeover.

The first stricter version produced zero proven regular routes in 18 careful Normal careers after a year. Random corridor listings made qualification harder to pursue than the rule alone suggested. The final build lets the captain request trial freight from either corridor port. The broker reassigns an existing listing and allows another request after five days. This makes the proof accessible without guaranteeing a safe or profitable run.

With trial requests available, 10 of 18 careful Normal and 7 of 18 careful Hard careers recorded at least one qualifying delivery. None proved a regular route within a year. Normal and Hard loan payoffs stayed at 15 and 9. The opener still works in this sample, and the default path from loan payoff to a working route remains too weak. In a separate set of 24 prequalified Vesta careers, all won their discounted bid and 10 still held the route at the end of the 92-day run. Those fixtures test bidding and retention after qualification.

Chrome covered both openings, a healthy carrier rejecting a matched offer, a troubled carrier losing an agreement at a matched rate and an Arclight discount bid. A Vesta offer fell from a reference fee of 6,136 GT to 5,399 GT and kept that rate through reload and acceptance at phone width.

Existing active terms keep their prior pricing rules. A legacy score without delivery outcomes starts a fresh record for future supply bids. New supply awards lock the rate per full load.

## Recommended next milestone

Make one entire career progression leg work in the browser from a fresh save. Pay off the first ship or rescue the Kittiwake, buy and crew a second hull, build a corridor record, win or wait out a rival, then run the route for two accounting periods. The player should be able to explain what the route earned after fuel, payroll, empty legs and late fees, and decide whether to add a third ship. This would make TallySpace’s existing scale feel earned.
