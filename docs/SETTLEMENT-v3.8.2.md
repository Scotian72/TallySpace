# TallySpace v3.8.2 · Building below the station

## Deciding when to settle

An orbital station can stay a business indefinitely. In a new long campaign, filing a surface plan starts material orders. Signing the construction contract requires year 21 (day 7,301), 180 supplied orbital operating days, working docks, at least 24 orbital staff, current wages, the initial shipment and the deposit plus 28 days of projected operating bills. Freight, breakdowns and losses can exceed this minimum by millions. Existing filings, commissioned colonies and compact games keep their old terms.

Start with a flagship, two or three haulers, one guard and five or six earners. On the Bridge, open **Territory, stations and colonies**. Compare the site's operating result before capital with the recent net from auxiliary ships away from outpost duty. The two figures can overlap when you change assignments. They omit the flagship's earnings and are not a company cash forecast.

Each of five staffed, flight-capable earning ships can defer seven of the 36 payments. The yard checks at least 56 days of history, up to the last 90, averaging at least 250 GT net per day. Small craft, laid-up ships, disabled salvage ships and ships assigned to any outpost do not qualify. The price stays at **864,000 GT**, plus supplies, transport, defence, operating costs and the 4,800 GT landing flight. With five qualifying earners the deposit falls from 864,000 to 24,000 GT. No minimum hull count applies.

## A working supply line

- Each section consumes 48 metals, 28 parts, 16 food, 16 water and 4 medicine. The landing party keeps 12 food, 12 water and 4 medicine in reserve. A full build uses 4,032 delivered units before those reserves, orbital consumption and shuttle fuel.
- Each section takes 28 working days. Landing pads and power, water works and shelters, and final commissioning each take 12 sections. The earliest possible landing is day 8,313 in year 23. Missed shipments, damaged docks, unpaid orbital bills, staffing problems and an unguarded raid warning delay work.
- Prepayments are used first. Each remaining section automatically costs 24,000 GT at the start of work. A missing load, wage arrears or a payment that would breach your selected cash reserve holds the next instalment. Pause work and payments from the Bridge. The station, ship crews and existing freight orders keep running.
- Relief shifts cost an additional 7 GT per worker per week. Restore station morale above 30 and hire back lost workers. The contractors' grow room saves one food per operating day for an extra water and an extra part on weekly service days while stocks allow. It stays after completion. Pausing construction shuts it down until work resumes.
- At the landing, consider guaranteed leave, local production first and pausing the quarry while residents settle. Monitor departures and station uptime alongside health.

## Fleet trials

Each main trial started with 5,000,000 Galactic Tallies, an established Veil Sluice station and a stocked orbital warehouse, 90 days before the licence date. These are controlled late-game scenarios. They skip acquiring the ships, growing a company from the skiff and qualifying the station. The simulated economy starts from a prepared state. The flagship stays docked. No cash or inventory is injected during the run.

A Warden guards the site where fleet size permits. Kestrels supply the station or take civilian work with a 100 GT projected minimum net. Captains can spend up to 20,000 GT per day. The factory stays off. The operator pays for relief shifts, attempts repairs below 76 integrity, recruits when below 36 workers and uses the three landing policies above. The test stops at failure, 180 days after founding or day 2,300 of the trial. All six main successes retained the original 16 residents at 100 health. The ending cash includes all simulated work and costs. It excludes the original purchase of the ships and station.

| Seed | Ships | Supply / guard / earning | Landing day in trial | End cash (GT) |
|---|---:|---|---:|---:|
| 2197 | 4 | 3 / 0 / 0 | Failed day 887 | −16,147 |
| 2197 | 7 | 3 / 1 / 2 | Failed day 887 | −22,950 |
| 2197 | 10 | 3 / 1 / 5 | 1,490 | 21,054 |
| 2197 | 10 | 2 / 1 / 6 | 1,832 | 2,526,628 |
| 2197 | 12 | 3 / 1 / 7 | 1,482 | 1,532,053 |
| 2197 | 14 | 3 / 1 / 9 | 1,482 | 4,896,257 |
| 6241 | 7 | 3 / 1 / 2 | Failed day 999 | −20,478 |
| 6241 | 10 | 3 / 1 / 5 | 1,475 | 960,054 |
| 6241 | 12 | 3 / 1 / 7 | 1,486 | 4,023,669 |

The two-supplier run kept 2,505,574 GT more and landed 342 days later. Its station was offline for 648 days compared with 418. The extra earning ship had more time to work. Changing the starting mix also changes available crew, markets and random events. This comparison does not establish an optimal ratio. Every main success finished below its opening cash. Further testing should measure whether post-founding exports and station fees can replenish reserves.

Three additional seed 2197 checks used three suppliers. A 10-ship fleet with 1.5 million GT failed on day 308. A four-ship operation with 12 million GT landed on day 1,219 and retained 4,325,067 GT. Without a guard it fed fewer mouths but took the risk of undefended raids. At five million GT the ten-ship company that left settlement policies at their defaults retained just six people and 9,544 GT after 180 days despite a health score of 100. This is a small sample on one ice-bearing site. It does not establish a fresh-career success rate.

## Reproduction

Run `node tools/settlement-trials.mjs 10 2197 5000000 2300`. Arguments are total ships, seed, starting GT and day limit. Set environment variable `SUPPLY=2` for the slower configuration, or `UNMANAGED=1` to leave the three landing policies untouched. The optional fifth argument saves test fixtures before signing and during construction. A non-empty final invariant check sets a failing exit code.

Run `node tools/run-tests.mjs --suites=ZG,LY` for construction and pacing regressions. Browser checks used an imported offer and a partially built habitat in the offline build at 390 and 1,280 pixels.
