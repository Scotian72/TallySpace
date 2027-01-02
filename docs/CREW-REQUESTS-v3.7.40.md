# Crew requests · v3.7.40

[Phone layout](requests40/requests40-390.png) · [Desktop layout](requests40/requests40-1280.png) · [Ambitions and relatives](CREW-LIFE-v3.7.39.md) · [Pay and rival employers](EMPLOYMENT-v3.7.38.md)

Open **Crew → Requests** or follow the alert above the active screen. The shortest deadline comes first. **Life & past decisions** opens the employee's file. An unanswered request does not block the calendar. A deadline can interrupt a long order so you can decide whether to keep going.

## Making a decision

Once every 28 days, the company considers one new routine request from eligible employees. An employee waits at least 112 days after a routine response before asking again, and at least 180 days before repeating that kind of request. Founders and partners do not petition themselves. A ship's captain can object to danger but must hand over command before seeking routine changes.

| Request | What approval does |
|---|---|
| Transfer | Move to another posting to join a close friend or relative, or leave a difficult pairing. Both sides must be at the same port. The old post opens up. A crew member moving to a ship with no captain may take command. |
| Promotion | Take a vacant post based on talent, ambition and ability. A qualified employee who wants command can ask for a captain's berth. Approval never displaces an incumbent. Normal posting and transfer controls also count. |
| Family leave | Start seven days of paid leave at home. The person leaves the ship, frees their bunk and stops providing skills. They return to their original ship at home when it has room and is off contract. If it sails away, send another free ship there to collect them. Pay continues at the departure rate until pickup. Their old officer post is restored only if unoccupied. |
| Danger objection | Pause before committing to a dangerous contract. The company has four days to respond. Work can expire while you consider it. An objection doesn't reserve the job. |

Routine replies are due before the displayed day. **Approve** adds five loyalty and morale. **Decline** costs three. **Wait** adds 14 days once. Ignoring the request costs five. You can let the deadline pass, even if you cannot bring two ships together in time.

## When someone objects

Personal risk tolerance, fatigue, recent bad runs and hull damage all matter. A fleet assigned a specific type of work has a higher tolerance for jobs within its focus. One spokesperson brings the concern forward. Existing outright refusals and promises of civilian work still take priority.

* **Safer duty** adds six loyalty and morale. The employee will only accept civilian work for seven days. No reply also triggers seven days of safer duty, with the normal penalty for ignoring someone.
* **Hazard pay** costs twice the spokesperson's daily rate, with a minimum of 120 Galactic Tallies. It adds two loyalty and morale.
* **Insist** costs eight loyalty and morale. That employee will reject another override for 60 days.

Hazard pay and orders cover the same ship for comparable or lower contract risk for seven days while the employee remains aboard. The player must retry a flagship job. Remote captains can reconsider work under their orders. This review applies to flagship contract acceptance and jobs launched through the regular fleet departure process. Special operations such as boarding, rescue and mining have their own checks.

The Life page keeps the last 12 decisions per person. Morale and loyalty affect salary negotiations, rival offers and willingness to stay. People keep their record on transfer, departure and rehire. Family leave uses a separate saved roster. Employees can still retire or give notice for unpaid wages while away. Earlier saves load with no invented requests.

## Testing

* All 997 checks passed with `node tools/run-tests.mjs`. Run `node tools/run-tests.mjs --suites=XQ` for 14 request checks. These cover command, transfers, ordinary posting controls, leave, wages, safety choices, expired decisions, remote launches and save recovery. The full suite also checks the earlier crew, company and economy systems.
* In the seeded construction test OD3, unanswered promotions changed crew morale. The last 16 food were paid for and docked at Kiln Anchorage on day 146 and unloaded on day 147. The test permits one extra unloading day only for a paid shipment already docked at the site. Full delivery is still required before starting construction.
* Offline Chrome at 390 and 1280 pixels used prepared saves. Selecting a risky survey opened a review. The phone run backed the crew and the desktop run paid hazard pay. Both started family leave, reloaded, deferred a promotion and moved an employee to join a friend. The phone run declined the promotion and the desktop run granted it.

### Fresh careers

Run `node tools/run-bot.mjs 365 3 careful normal derelict` and repeat with `reckless`. Set BOT_LONG_CAMPAIGN, BOT_ACADEMY and BOT_FAMILY to 1 for both runs. Each batch starts three games apiece with engineering, pilot and security partners.

| Policy | Reached day 366 | Bankrupt | Approved | Declined | Extended | Safer duty | Hazard pay | Insisted |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Careful | 9/9 | 0 | 72 | 14 | 94 | 0 | 79 | 0 |
| Reckless | 2/9 | 7 | 23 | 0 | 6 | 3 | 29 | 17 |

Counts are actions, so an extension and the eventual decision can both count. All careful companies had cleared their loans by year end. One reckless survivor still owed 36,827 GT and had a negative balance. These are seeded autoplay outcomes, not player success rates or a controlled experiment on the effect of an individual response. The careful policy paid every time it answered a safety objection. Testing alternatives to that policy would help assess whether hazard pay is too easy to afford.

## What former employees can own

Crew can take command and move to existing competitors. Personal savings, independent ship purchases and new employee-founded companies are future work. A sensible first step would let an experienced employee finance a used hull, hire a watch and compete for the same contracts. Expansion into settlements would require capital, supplies and staffing. Faction status would need its own conditions and diplomacy.
