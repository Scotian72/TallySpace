# Dispatches, courier work and privateering · v3.7.42

For the later live carrier and vault system see [v3.7.43 counterintelligence](COUNTERINTELLIGENCE.md). The original civilian cache activity below remains separate.

## Fly the first bag

From **Bridge → Paid mail → HQ**, choose **Load** beside the destination. Either use **Fly mail only** or choose **Find a matching job**. You can also load a matching bag directly from a contract card before accepting the job. Check the destination, deadline, available fuel and expected costs. A payroll day, detour or tough encounter can make a dedicated run a loss.

One sealed bag per week rides on the flagship for free in terms of cargo space. The originating regional board reserves the posted fee. The fee is 500 GT plus 420 GT per baseline flight day plus 9 GT per missing point of destination security. Two days of slack are included. Arrival on the deadline counts. Docking on time credits the company once, including after a reload, and earns one reputation. Losing the carrying hull or missing the deadline refunds the board and costs two reputation. The quoted fee is gross. The existing voyage accounts pay for fuel, crew, repairs and finance.

![Phone dispatch office with a delayed order](dispatch42/phone.png)

## Command on a delay

Derelict careers use the new rules, including saves from earlier versions. Classic saves retain their former rules unless you permanently opt in at HQ. The dispatch office shows current radio time, pending orders, local pickup and leg ETAs, recent messages, and the times of transmission and receipt.

* Working bridges at the same port or on a matching flight leg can communicate live. Seven pairs of ports share a star. New Canaan to Arclight takes 12 minutes one way. Select **Receive next signal** twice to hear the reply at 00:24, or let the daily simulation advance. Minutes are game time.
* For other stars the simulation finds an open route. A company ship departing on the right hop can take the bag. Otherwise, allow one day for scheduled pickup plus lane time per jump. A bag aboard your vessel follows the vessel to its actual arrival. Mail waits for contact, reroutes at stops, or expires after 21 days. An order is addressed to the current command. A new captain can reject stale instructions. A newer instruction supersedes an outstanding instruction in the same category.
* Single-ship orders, group movements, authority, jobs, itineraries and rescue dispatches are checked at execution time. A captain outside live contact resolves urgent fleet calls using the existing recommendation rules. Manual tactical control requires live contact. A local patrol can respond on its own authority before you learn of a distress call. Waiting for approval or a courier can cost the opportunity. Pods, fuel distress, civilian calls and combat distress use the communications clock.
* Buy up to eight jump drones at 6,800 GT each. Send one with a waiting order at your dock, or permit automatic launches for your own interstellar distress traffic. A drone skips scheduled pickup and takes half the flight days rounded up per hop. New Canaan to Vesta Ring takes three days by scheduled cutter, two on a ship departing immediately, or one by drone. A drone does not accelerate local radio. Fleet inventory is pooled.

## Intercept a dispatch

Each week at a staffed port, check **Privateer warrants & illicit intelligence**. Standing of at least 40 and heat below 30 qualify you for a funded warrant. A successful legal intercept pays 3,200 GT from the regional board. Missing earns nothing. Sensors and weapons affect the odds.

Instead, taking a civilian dispatch risks identification even on a failed attempt. The manifest can point to a cache valid for seven days. Travel there to try to take the valuables before the lead expires. A raid launches another witness drone. Pay 1,200 GT to try to stop a witness at the scene before the next day. Failure or letting it escape adds 22 heat and costs five reputation and eight points with the local faction where applicable. Flagship piracy contracts can also trigger a witness. Existing piracy consequences still apply.

## What remains abstract

The seven shared systems use fixed light times, independent of chart artwork. Scheduled cutters are simulated as timed legs. Ordinary financial accounts, price quotes, many operational reports and some administrative controls remain current. Intercepts use generated targets and temporary caches backed by regional funds. This changed for company orders, reports and freight in v3.7.43. Personal base inventories, autonomous paid courier routes and local branch budgets remain future work.

## Verification


* Run `node tools/run-tests.mjs --suites=XY` for the 17 communications tests. The full `node tools/run-tests.mjs` run passed 1,024 of 1,024 checks.
* Offline Chrome at 390 and 1280 pixels. A fresh long Derelict career with seed 421 took the Shoestring from Hollow Drift to Arclight, docked on day 3 and earned 1,655 GT. The board showed five matching job cards. A prepared two-ship fixture tested the delayed resume order, acknowledgement, drone purchase, emergency policy, paid bag and witness interception. [Desktop dispatch office](dispatch42/desktop.png)
* A staged patrol heard a local call in 12 minutes on day 33, rescued the civilian on day 35 and got confirmation back to the flagship on day 39. The moving patrol in a separate case missed its rescue window. A fuel call opened on day 3 near Kejik and reached HQ on day 6 by cutter or day 4 by emergency drone. A tender could respond in both cases.
* [Nine matched starts, 18 careers](dispatch42/careers.csv). Set `BOT_LONG_CAMPAIGN=1` and `BOT_ACADEMY=1`, then run `node tools/run-bot.mjs 365 3 careful normal derelict` with and without `BOT_MAIL=1`. The mail bot took available bags on matching work. All 18 completed the year. The courier runs delivered 356 bags and missed 85, earning 559,249 GT in fees. Six of nine finished ahead. Across all nine pairs the mean year-end cash difference was +34,119 GT, with a range of −311,647 to +392,808 GT. Careers diverge as budgets and choices change. Cash differences include other work and capital purchases. They cannot isolate profit on a bag or establish that dedicated courier-only play is solvent.
