# Freight, disposals and exclusive renewals · v3.7.71

## How to play

**Crew → The Forge** lists independent captains and their offers. Beat a local bid, broker the outbound job or leave it to the carrier. The carrier owns any homeward job, including after you broker the outward shipment. Its accounts distinguish freight income from the sale of a hull.

**Market → Commercial relations** shows the current challenger when one is eligible. Deliver on time to build up to eight trust. A higher rate and a fuel allowance bring more income today but weaken your position at expiry. Even a lower bid cannot displace perfect service at base rates. An uncontested expiry leaves you free to sign again. An award to a breakaway closes that lane to you temporarily. Take other work and return when it reopens.

**Assigned captains** can book up to 48 units of public return freight if there is enough demand, stock, space and money. Units 1–24 keep the original rate of 130 GT per unit plus a 900 GT booking fee. Additional units earn 65 GT apiece. The maximum fee is 5,580 GT. Existing reservations keep their agreed prices.

## What the simulation charges

- A breakaway can book a large replenishment order between a producer and a consumer. The ship needs 100 capacity, the source needs 220 units and the customer must be within 32 units above normal stock or lower. Leave at least 120 units at the supplier. Logistics determines how close the order can come to 140 units. Public freight fees rise for units above 60. The bulk counter counts deliveries over 70.
- Where an active industrial route connects those endpoints for that commodity, the customer pays the supplier 70% of the base price rounded up per unit at loading. Keep the customer's local purchasing reserve. The same purchase applies to an underbid by the player. The public grant covers the freight bill separately.
- A breakaway pays round-trip fuel up front. The forecast discounts possible return income. At the far port the ship checks stock, buyer need, condition and the regional freight fund again. It cannot bring the same commodity back or take more than 35% of normal supply from a fully stocked source. Loading holds the fee and removes the goods. A failed trip loses the cargo and releases the fee. A successful landing delivers actual stock and credits the operator once.
- Every 182 days each ship reviews its own income after payroll, fuel and repairs. Two consecutive negative periods can send one auxiliary to a local yard for breaking. The founder keeps the lead ship. A committed ship finishes its work first. Named workers leave payroll and remain on the personnel register. Acquisition spending and yard proceeds are separate from operating profit. Sold hull value comes out of equity. Expansion pauses for two years after a sale.
- A local breakaway needs at least four wins, at least two wins per failure, enough cash, a suitable vessel and a profitable round trip. Alliances protect the player from that operator's bid. A challenger offers 94% of the basic exclusive price. Its reliability percentage plus up to eight points of experience must beat 80 plus four per trust, less 12 per strike, half the negotiated percentage increase and three for a fuel rider. A tie protects the incumbent. This comparison runs at expiry. A lost negotiation or two strikes can also give a rival the remaining pickups.
- An award assigns one ship. Its schedule accounts for repositioning, collection and return. The buyer prepays at dispatch, the carrier buys the input and pays operating costs. The plant receives output on arrival. A missed collection earns nothing. Dispatched exclusive loads currently have deterministic arrival. The regular independent jobs and paid returns can fail en route. An award has no separate combat encounter.

## Reproduce

Run `node tools/run-tests.mjs --suites=BX,BV,PAIR,CAZ` or the full suite with `node tools/run-tests.mjs`. Long tests run for 7,300 days or until a career ends. Market and full career scripts save and restore annually.

| Command | Scope |
|---|---|
| `node tools/test-breakaway-markets.mjs` | [24 market comparisons](freight71/markets.csv) with the same starting conditions and market drift as v3.7.70. Scheduled production and consumption are off. |
| `node tools/test-breakaway-markets.mjs --demand 123` | [Four industrial comparisons](freight71/demand.csv) with daily industrial demand, production, tenders and competing carriers. |
| `node tools/test-exclusive-rivals.mjs` | [Renewal comparisons](freight71/exclusive.csv) with the player's service record staged at each review. Arclight starts with 3 million GT to isolate carrier availability and execution. |
| `node tools/test-breakaways.mjs 123 contest` | [Full simulation](freight71/careers.csv) with a bot recovering the Kittiwake before a staged yard meeting, 520,000 GT and additional hulls. Also run 123 heavy, 123 mixed and 142 passive. |

## Results

1,296 checks passed across five shards. Offline Chrome at 390 and 1,280 pixels showed the projected Arclight challenger, the award after expiry, and separate dispatches surviving reload. The Bridge now separates encounter descriptions from odds bars and keeps jump names inside the chart. Both widths loaded all 27 gallery captures.

### Twenty-year comparisons

- **Market drift alone** — All 24 controlled companies stayed open, up from 23 in v3.7.70. Sixteen grew in each version. The new operators bought 108 hulls and sold 72, collected 5,579,440 GT on 6,587 paid returns and lost 3,347 return consignments. Three firms had negative cumulative operating income. The six low-research Mules averaged a 5,300 GT loss. This comparison freezes the industrial stock cycle and produced only six bulk deliveries.
- **Industrial demand on** — In seed 123 the low-research Mule company went from 32,338 GT net with the industrial clock off to 2,839,157 GT with it on. The latter included 32 bulk deliveries, 691 paid returns worth 462,156 GT and six purchases against three disposals. The corresponding Pathfinder company made 4,941,016 GT. This is whole-company operating income, before hull purchases, sales and distributions. A single seed cannot establish parity. In an earlier build where carriers took goods without reimbursing the parts producer, the same Mule company made only 160,835 GT with demand active.
- **Arclight** — Two reliable incumbents faced 160 qualified challenges across 172 staged expiries and lost none. Two exposed incumbents with one strike, low trust and a 20% uplift faced 85 qualified challenges across 87 expiries and lost all 85. The winning ships completed 505 lots for 2,574,490 GT. These are deliberate extremes. The exercise skips the player's own freight legs and restores the service record at review. It measures competitive renewal and fulfilment, not the frequency of losing a naturally earned contract.

### Full bot careers

| Seed and policy | Player outcome | Breakaway outcome at stop | Rival operating net | Paid returns | Hulls sold |
|---|---|---|---:|---:|---:|
| 123 contest | Bankrupt day 7,378, 65 days short | 4 ships | 3,495,328 GT | 596 | 6 |
| 123 heavy | Completed 20 years with 2,566,942 GT | Closed day 3,695 | −345,490 GT | 195 | 0 |
| 123 mixed | Bankrupt day 5,796 | 4 ships | 2,679,939 GT | 484 | 4 |
| 142 passive | Bankrupt day 4,520 | 5 ships | 2,122,063 GT | 354 | 3 |

The automated player did not sign exclusive agreements in those careers. The separate Arclight trials cover that feature. These four outcomes do not estimate human bankruptcy odds. A rival closing can coincide with player survival. The trials do not establish that underbidding caused that outcome.

### Remaining balance risks

The test player still goes from a large cash cushion to bankruptcy late in a career. Track its largest commitments before treating its bidding strategy as a recommendation. Profitable rivals also recycle many secondhand ships. Compare expected utilisation against the price of the next hull before letting them expand. Broaden the industrial-demand sample across regions before raising bulk rates again.
