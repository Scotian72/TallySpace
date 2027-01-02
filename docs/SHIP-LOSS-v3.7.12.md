# TallySpace v3.7.12 · Losing a ship

## Decide when to break contact

An enemy hit that leaves a ship at 13–25% hull disables it. At 12% or lower the hull breaks apart. The old 15% safety floor for fleet combat is gone. These thresholds apply to incoming fire in ship combat, including delegated encounters. Ordinary wear, damage events and tow encounters use their existing rules. A disabled ship can survive. A destroyed hull cannot return to the roster after repair.

A berthed Survey Launch with at least 20% hull can get the founder and a partner out. Otherwise an idle reserve at a settled port needs a free berth, at least 20% hull and no conflicting duties or hold. Command moves to the reserve at its existing port. If neither escape is available, the career ends, even if other ships are deployed. The founder does not die in this version. A closed company retains its score with an F grade. The destroyed flagship has no resale value.

The active contract fails and carried trade cargo is lost. Flight-deck craft still on the lost hull do not become reserve ships. Named crew outside the evacuation party face an individual fatality roll of 19% if fit or 34% if unfit. Injured survivors go into the existing pod system. **Bridge → Crew emergencies** lists the names and deadlines. A signal lasts up to five days. Other carriers and pirates can get there sooner.

- In port, allow two hold units per survivor and one day’s fuel for pickup. Rescued crew go to Former crew at that port. A survivor can be rehired if you have room.
- In transit, fly the marked lane, respond with another eligible ship or send a suitable rescue craft. Getting everyone back is a separate decision from replacing a lost hull.
- HQ schedules interrupt on a loss. The hull, cargo and pod outcomes persist through a save and reload.

## What changed after the audit

**Contracts.** Ready jobs show expected cash after an empty return and another week of fixed bills, plus a failure estimate. These use the existing tank, estimated refuelling, return tolls, payroll, scheduled debt and arrears. No new receipts, unexpected delays, extra stores or repairs are assumed. The outward job margin remains separate. After recovery, regional ports can fund short freight jobs in rotating five-day windows. The hunter commission multiplier on tiered starts rose from 0.87 to 0.97.

**HQ.** Compare recent cash movement, unpaid wages and minimum staffing. Settlement accounts compare delivered sales and operating costs with the gross sale available on a sample 48-unit return. Quotes respect buyer funds, resident reserves and cargo already booked. Reading the quote makes no reservation. Crew and ship lists are searchable. The daily rate and condition are visible on collapsed crew cards. Routine experience slows for veterans in long careers. Shore courses retain their value.

**Flagship delegation.** In HQ, open Delegate flagship jobs. Choose freight, survey or security for up to 30 days. A captain looks locally for legal work with at least 70% success odds and 250 GT expected daily margin. The dispatch screen protects the greater of the HQ reserve or seven days of payroll at booking. Autonomy can buy fuel. A watch can stop early at a decision, a loss, hull below 60%, arrears or no eligible work. A voyage already underway can continue beyond the watch. This is a booking check. Subsequent emergencies can still break the budget.

**Frontier.** Survey leads show sensor and observer requirements. A distress diversion now quotes the remaining fuel through staging for a supplier. A captain recommends relaying a call that would strand the ship. The player can still divert. A stranded supplier at an unserviced stop requests fuel, including a paid tender option. The old Shoestring save showed a four-unit deficit at Pivot and a 2,664 GT tender. The ship returned to Slag Hook in the replay.

## Test record

Run `node tools/run-tests.mjs` for the full suite, `node tools/run-tests.mjs --suites=LOSS` for the eight new checks and `node tools/run-loss-trials.mjs` for paired encounters.

**771/771 automated checks passed.** The loss cases include the last ship, skiff evacuation, a reserve handover, remote withdrawal, port fuel after reload, a paid contract in transit, delegated work and read-only settlement accounts.

Each row below uses the same 100 seeds. The Kittiwake begins at 26% hull against threat 95 raiders, with a berthed launch. Surviving pods were picked up immediately after reload. These are deliberately severe fights.

| Repeated order | Hull lost | Disabled intact | Other results | Immediate deaths | Pods recovered |
|---|---:|---:|---|---:|---:|
| Close | 91 | 0 | 7 victories, 2 hostile surrenders | 104 | 442 |
| Run | 15 | 10 | 75 escapes | 16 | 74 |

In offline Chrome, seed 50 escaped by running. Closing three times destroyed the Kittiwake. The founders escaped, one crew member died and five survived in pods. The signal remained after reload and local pickup closed the case. In a separate engine replay, ignoring the same pods led to a 10,400 GT ransom on day 3. After the offer expired, day 22 showed three dead overall, one released and two still missing.

Browser checks covered 390 and 1,300 pixel widths, the last-ship ending, a fuel tender, crew filtering, the returning cash estimate, a delegated security job stopping for a day 3 decision, settlement statements, and importing both practice saves. No live player save was used.

### Balance checks

Fresh Normal long-campaign Derelict starts using the previous audit's automated choices. Five-year trials reuse a subset of starts. Runs stop at insolvency or another terminal outcome. These measure the tested strategies only.

| Policy | Reached one year | Reached five years |
|---|---:|---:|
| Mixed | 10/10 | untested |
| Freight only | 10/10 | 4/4 |
| Security only | 10/10 | 1/4 |
| Mining | untested | 1/1 |
| Expansion | untested | 1/1 |
| Reckless | 1/10 | 0/2 |

No invariant failures in the 52 recorded runs. One reckless captain lost both hulls in 22 days. The three failed security companies had only two fit people left against a minimum of six. This sample cannot establish normal combat mortality or long-term parity. A new 100-career, 20-year survey remains outstanding.

In four prepared two-colony stresses over 56 days, baseline health finished at 100 at both sites, with operating losses of 62,223 and 80,623 GT. Losing a return raised the losses to 64,611 and 83,115 GT. Removing free buyer funds produced the same result as baseline, so this fixture does not establish resilience to buyer exhaustion. The downturn ended with both sites at 61 health and company cash at −3,137 GT. The statements expose the shortfall. They do not guarantee profitable settlements.

### Remaining priorities

1. Intervene before a security company drops below minimum staff. Trial short relief contracts, downsizing and temporary crew against the same failing seeds.
2. Test early orbital industry against real external service demand and costs. Track which buyer funds each extra trip. Add rivalry over early service concessions.
3. Test wider expedition and late-company choices over decades, including patrol and carrier losses, and measure how often delegated captains actually need the owner.
