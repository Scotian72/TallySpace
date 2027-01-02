# Independent breakaway fleets · v3.7.70

Go to **Crew → The Forge** and open an independent company. Each ship shows a captain, condition, operating result, payroll and berth costs, last job and next booking. Expand **Watch & accounts** to see the people aboard, strengths, work history and repairs. At your current port the Bridge flags bids as they open.

[Phone screenshot](breakaways/phone.png) · [Annual observations from the full careers](breakaways/careers.csv) · [Controlled market trials](breakaways/markets.csv)

## What the rival does

The ex-partner commands the first ship. Followers with command experience lead other watches. If the company lacks a captain it recruits one, and pays for relief hands to meet minimum crew. Named staff keep their personnel records, practise skills and can retire. The division preview includes estimated additional captain wages. Recovered v3.7.69 saves clear unsigned convoy bids and finish an already funded voyage once.

Every vessel has a separate hold, fuel capacity, maintenance schedule, crew, expense record and booking clock. A short-range ship cannot borrow a sister ship's fuel capacity. After a delivery, the return journey still takes time. A ship below 60% condition must pay for repairs and spend two days in the yard. Other ships can keep working.

| Work | Crew advantage | Constraint |
|---|---|---|
| Freight | Logistics | Available stock, market imbalance and cargo space |
| Emergency delivery | Piloting | Short routes to a port at least 20 units short |
| Survey | Research | Working sensors |
| Escort | Gunnery | Armed hull, sufficient lane risk and higher damage on failure |
| Passenger | Hospitality | Functional life support |
| Salvage lead | Salvage | At least ten units of cargo capacity |

Captains compare expected daily earnings after travel, likely damage and payroll. Negotiation affects rates, navigation affects fuel and reliability, engineering reduces repair cost. The best specialist aboard influences success and earns practice. Cargo physically leaves the origin at acceptance and arrives on delivery. Other work uses a weekly selection of local service tenders. The regional budget has to cover the job.

The player can **underbid by 6%**, **hire for 79% of the fee** or **let the rival take the offer**. Waiting two days also gives the rival a chance to launch. You can lose the hiring fee. The rival's direct-run forecast and your subcontract margin use different costs.

## When a firm expands

Every 182 days, the firm checks its last half-year. Every ship must have covered its own expenses and total operating earnings must clear 16,000 GT for the period. Retained earnings must cover a real used listing. The buyer protects an operating reserve and an estimated 60 days of payroll. A purchased ship disappears from the shared yard, hires a captain and spends seven days fitting out. These operators stop **buying** at five ships. Starting with more titles is allowed.

Firms distribute 4% of available surplus every 28 days while building reserves. At five ships they return to 70%. Purchases are recorded separately from operating expenses and reduce distributable earnings. Costs continue between jobs. A company can exhaust its cash, lose its ships and release employees. Buying the firm brings existing titles and hull damage across once, after its voyages settle and ships return.

## Full careers

Run `node tools/test-breakaways.mjs 123 contest`. The test player recovers the Kittiwake from a fresh Normal Derelict start. To compare the same decision, the harness then stages a yard meeting at New Canaan with 520,000 GT and the specified additional ships. Research is set to 85 except in the heavy freighter scenario. The player retains the transferred ship's crew in the solo Pathfinder comparisons. The other policies vary allegiances and retention. Each year is saved and loaded again. Runs end at 7,300 days or player defeat. A surviving rival at an early stop is an incomplete observation.

| Seed and policy | Observed days | Rival hulls | Jobs won by player | Rival operating result (GT) | End of observation |
|---|---:|---:|---:|---:|---|
| 123 contest | 7,300 | 1 → 3 | 83 | +1,290,261 | Both still trading |
| 123 passive | 5,870 | 1 → 5 | 0 | +1,195,699 | Player lost, rival active |
| 123 heavy | 6,211 | 1 | 16 | −345,813 | Rival closed after 1,451 days, player later bankrupt |
| 123 pair | 647 | 2 | 55 | −14,041 | Player bankrupt, rival active |
| 123 mixed | 6,115 | 2 → 5 | 56 | +932,681 | Player bankrupt, rival active |
| 142 contest | 5,173 | 1 → 5 | 11 | +401,922 | Player bankrupt, rival active |
| 142 passive | 7,300 | 1 → 5 | 0 | +398,612 | Rival closed after 7,250 days, player active |

In the contested 123 career the player finished with **1,948,653 GT** and the rival with **448,846 GT**. The rival completed 2,060 jobs and failed 645. The player won 83 tenders, meaning they secured the contract, independent of whether they ultimately delivered. At the end of year two, the contested rival had two ships versus three when left alone.

In the passive 142 career, the rival earned 398,612 GT from operations, spent 392,500 GT on ships and distributed 334,591 GT. Starting cash of 321,786 GT left a 6,693 GT deficit before liquidation. The firm failed 50 days short of the target. In the matching contested career the player failed first. Different work changes travel and future opportunities, so the trials do not isolate the effect of bidding on survival.

## Controlled long-run market results

`node tools/test-breakaway-markets.mjs` crosses six seeds with two starting hulls and two initial research scores. All 24 operators start from one transferred ship with the owner and relief hands. The player retains the named crew, avoids competition and supplies no further capital. Daily market drift, real Forge accounts, stock, ship purchases and annual save reloads run for 20 years or until closure. This benchmark isolates the market and Forge. It omits the rest of the player's career, political events and other daily systems.

| Starting hull | Research | Open after 20 years | Bought ships | Lead ship survey attempts across six trials | Mean operating net (GT) |
|---|---:|---:|---:|---:|---:|
| Pathfinder | 30 | 6/6 | 6/6 | 698 | 1,145,105 |
| Pathfinder | 85 | 5/6 | 6/6 | 2,485 | 1,139,937 |
| Mule | 30 | 6/6 | 0/6 | 198 | 57,947 |
| Mule | 85 | 6/6 | 4/6 | 3,681 | 501,875 |

**23 of 24** stayed open, **16 of 24** expanded. Research changed what the captain chose. In the Mule sample, the higher score increased mean earnings considerably. On the Pathfinder, it shifted work towards surveys without raising average net. The averages include one company that closed early. The starting reserves can keep a money-losing company alive for years.

## What still needs work

* The Pathfinder grew in every controlled trial. Bulk freight rarely pays for a large crew as well as a lean ship taking service work. Check freight rates per unit and opportunities for a paid return shipment before making expansion cheaper.
* Independent ships still operate out of a single home yard. They compete for Forge tenders and regional funds. They cannot yet displace an incumbent on an exclusive supply agreement, relocate to another region or sell a persistent loss-maker.
* A larger company can expand into weaker work. A useful next test is whether trimming unproductive ships or suspending distributions keeps an otherwise healthy business afloat. Player losses also cut five full-career comparisons short. Treat those as unresolved rival outcomes.
* These are seeded economic tests. The staged cash, hulls, loyalty and skills make them unsuitable as a general estimate of difficulty or survival in ordinary play.

## Verification

The full suite passed 1,288 checks over five shards. `node tools/run-tests.mjs --suites=BV,OJ,XZ` covers independent bookings, skill-based decisions, budgets, stock, repair downtime, growth, mergers, crew and older saves. In Chrome at 390 and 1,280 pixels, a prepared two-ship operator took a direct escort job while the player hired its other ship for freight. Both jobs survived a reload with one brokerage charge. The same checks passed offline.
