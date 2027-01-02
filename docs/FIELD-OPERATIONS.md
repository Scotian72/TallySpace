# Convoy intelligence · v3.7.44

**v3.7.45 update** — [Pursue](CONVOY-BOARDING.md) adds ship combat and boarding to these contacts. The immediate Board option below is now called Quick raid.

Open **HQ → Recon & raids** or use the Bridge mail shortcut and select **Recon & raids**. Derelict starts include dispatches. In older Classic saves, enable delayed communications at HQ first.

[Phone view after a captain’s raid](field44/watch.png) · [Desktop view after leading an attack](field44/lead.png)

## Try a first interception

1. Dock at Arclight early in a fortnight. Check for ore from Hollow Drift. Other approaches include Ember Wells to Tern Kilns and Pale Reef to Halvorsen Deep. A carrier needs money, an open lane and actual stock. Some windows will be empty.
2. Spend 240 GT to identify a load. Look at the escort and clearance day. Reach either end of the lane **before** that day with space in the flagship hold.
3. Spend 650 GT to shadow or board. Shadow uses sensors and takes up to half. Failure costs up to three hull points. Boarding uses weapons and tries for the entire cargo, risking nine hull points. Both launch a witness drone. Interfering with a settlement supply run also costs eight points of faction standing. Each convoy allows one attempt.
4. Check the hold and the witness deadline. The odds include the ship, captain, escort and fit Signals officer. These are tactical choices with simulated resolution. There is no separate turn-by-turn fight.

## Delegate a watch

Start with a docked flagship and an independent ship in live contact. The scout needs a fit captain, minimum crew, at least 45 sensors and 40 hull. Send it to the current port or an open neighbouring port. Travel, fuel and wages follow ordinary fleet rules.

* One 12-day watch can run at a time. Scans and raids share a 1,800 GT ceiling. Travel and wages are extra. The scout holds position afterwards.
* Observation is the default. Authorize one boarding attempt at 65% or 35% minimum odds. The captain selects the first eligible convoy. Whether the attempt succeeds or fails, the captain reverts to observation. The company gains 14 heat and loses three reputation.
* You can authorize after a report, order a hold on fire or end the watch. Dispatch time matters. Earlier instructions still apply until delivery. A replacement captain cannot inherit the authorization.
* Collect prizes from the locker at the interception port with the flagship. You can take part of a prize and return for the rest. Lockers and operational totals can update before a remote report arrives.

## Protect your own freight

Appoint a crew member to Signals, hire locally or sign a specialist. One specialist can sign per 28-day period. Signing costs three days of pay and requires a bunk. This replaces the current Signals assignment. Scanning and raiding train the officer. The better of the flagship and transporting ship’s active Signals scores reduces the chance of a leak by half that score, capped at 45%.

Check **Counterintelligence** for copies. Sealing costs 1,650 GT for 28 days. A guard costs 850 GT for one known threat and has an 80% chance of stopping it. A guard cannot stop independent piracy.

* Loaded mining legs are checked at midpoint. Hired escorts, your own escorts and sector patrols use their existing combat rules. A leaked manifest and an ordinary pirate roll on the same crossing resolve as one encounter.
* Frontier freight can be targeted on owned ships or hired carriers. Ship defences and carrier protection matter. Only surviving units count toward receipts and inventories. The inbound reservation clears on delivery.
* Supplemental rival convoys purchase stock each fortnight and clear after six days. Surviving ore reaches refinery market shelves. Rival relief supplies reach a short settlement’s stores. These runs supplement existing monthly settlement logistics. The Windlass chain has its own timetable. Seizing its ore fails that batch even if the hold cannot accommodate all of it.
* Delegated raids cover these convoy contacts. The earlier [vault and ordinary freight operations](COUNTERINTELLIGENCE.md) remain separate.

## Verification

The full suite passed 1,053 checks including 13 ZQ cases. Run `node tools/run-tests.mjs --suites=ZQ` for the focused checks. These include authority changes in transit, save compatibility, named crew, a failed intercept, collection at the correct port, partial theft and shipment accounting.

**Browser.** Offline Chrome at 390 and 1,280 pixels. Fresh Derelict saves used different seeds. One day-two boarding took 24 ore and the other cost nine hull. Both generated witnesses. Prepared two-ship saves exercised hiring and remote orders. One captain deposited 24 ore at Arclight. The other returned empty. Both spent 890 GT on the scan and attempt.

**First crossing.** Run `node tools/test-convoys.mjs` for the [100 crossing records](field44/convoys.csv). Each policy used the same 25 seeds in prepared mining companies. Each set loaded 3,450 ore at Ember Wells. The test reloads in flight and counts through first delivery at Tern.

| Policy | Copies | Ore lost in targeted encounters | All ore lost | Ore delivered |
| --- | ---: | ---: | ---: | ---: |
| Unprotected | 8 | 421 | 734 | 2,716 |
| Guard each copy | 8 | 54 | 474 | 2,976 |
| Own escort | 0 | 0 | 0 | 3,450 |
| Seal before loading | 0 | 0 | 420 | 3,030 |

Targeted losses are included in total losses. Some of those crossings would also have faced ordinary piracy. The escort result measures cargo safety in this sample. It excludes the opportunity cost of taking the escort off other work and does not guarantee safe passage.

**Colony fixtures.** In both six-unit metals tests, delivered units plus stolen units equalled six and the destination matched the receipt. Guarding the owned run delivered all six. A separate rival relief run delivered 12 food to Veil Basin after a reload. A forced successful seizure left the settlement with zero.

**First year.** All 18 fresh Normal Derelict careers reached day 366. The nine careful reconnaissance runs identified 31 loads for 7,440 GT in scans and ended with median cash of 667,360 GT. Controls had a median of 593,558 GT. Reconnaissance finished ahead in four of nine pairs. The bot did not authorize piracy and the careers diverged, so this does not establish a profit advantage. [Paired balances](field44/careers.csv).

To repeat, enable BOT_LONG_CAMPAIGN, BOT_ACADEMY, BOT_MAIL and BOT_SECURITY with value 1. Run `node tools/run-bot.mjs 365 3 careful normal derelict` once with BOT_RECON=1 and once with BOT_RECON=0.
