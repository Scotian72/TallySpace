# Finding work after a buyer leaves · v3.7.58

**A displaced ship can earn its way back.** In one fresh career Juniper took 17 new jobs after Arclight switched to Vesta. In another, Shoestring spent 82 days short of a fit crew member. Checking the cost of waiting was as important as comparing offers.

## Give the captain orders

Open **Market → Commercial relations → Assign a captain**. Under **If the buyer switches carriers**, choose one of three orders.

- **Ask me first** is the default. HQ checks local work. Open the HQ decision and review today’s best eligible offer. Launching books only that job. If you pass, the captain checks again next day.
- **Book within limits** permits successive local contracts until the former agreement expires. The ship looks for work at each new port. An approval-only Fleet order still requires your decision.
- **Hold position** releases the original assignment to a hold when the buyer leaves. Choosing Hold during an active replacement search pauses booking. A load already underway continues.

You can also assign an available ship after losing a manually worked agreement. If the original captain is still bringing back return freight, the search waits for that leg. The game supports one active supply or replacement assignment. You can fly ordinary loads yourself while the captain works. Release the captain to sign another exclusive agreement. At expiry the ship holds at its last port.

![Standing orders and limits](recovery58/limits390x58.png)

Set a minimum estimated one-way net and success percentage. The more restrictive of Fleet risk and your stated odds applies. The existing cash floor, arrears, HQ reserves, per-departure limit, Fleet daily limit and 28-day repair allowance still apply. Repairs can cost money on days without a launch. Hold or release the ship if you want it to stop seeking work. Payroll and berth costs continue.

The local search covers freight and emergency deliveries. Optionally include passengers, surveys and scouting. The captain skips the lost buyer, illegal work, unsuitable jobs, crew objections and contracts that would run past the end date. A quote accounts for the risk of partial or failed payment, wages underway, fuel consumed, provisions and tolls. Idle time, damage, delays and future repositioning can still erase the expected margin. **Must cover an empty return** screens the estimate for a trip back but does not order one.

![Survey offer at the desk](recovery58/search390x58.png)

## Paired test from fresh saves

Run `node tools/run-route-recovery.mjs`. The script uses the same opening as [the negotiation trials](RENEGOTIATION.md). It starts 30 Normal compact Derelict careers with tiered hulls, runs 80 days, earns the Arclight agreement where possible, and staffs the original skiff with Juniper and a hand. No grants or edited balances. Eleven careers qualified. Six kept the buyer after the maximum request. Five actually lost the route. Each of those five saves ran seven ways, including a control that never asked for a change.

Every branch finished five days after the original term. Other automated fleet dispatch was disabled so the comparison ship retained its assignment or hold. Figures below are the change in ship income less operating costs and the cost of replacing the starting fuel shortfall at the ship’s final port. This includes days at berth before and after jobs. It excludes the flagship, company overhead, acquisition price, the qualifying deliveries and any future trip home. All 35 results reproduced.

| Order | 50100 | 50102 | 50105 | 50117 | 50121 | Combined GT |
|---|---:|---:|---:|---:|---:|---:|
| Keep original agreement | +3,491 | −18,413 | −2,448 | −8,434 | +3,388 | −22,416 |
| Lose and hold | −23,750 | −22,968 | −18,624 | −7,924 | −18,513 | −91,779 |
| Freight and urgent, 65% | −12,647 | −25,363 | −20,556 | −8,902 | −9,643 | −77,111 |
| Add civilian work, 65% | **+5,083** | −25,363 | −20,556 | −8,902 | −3,921 | −53,659 |
| Add civilian work, 55% | −6,657 | −8,014 | −23,111 | −8,902 | −3,648 | −50,332 |
| Civilian, 80% and 500 GT minimum | −24,670 | −25,363 | −20,512 | −8,902 | −19,236 | −98,683 |
| Civilian, 65% and cover empty return | −24,670 | −25,363 | −20,512 | −8,902 | −19,236 | −98,683 |

Except where stated, the minimum net was zero and every job needed a positive expected one-way margin. All active captains had 5,000 GT per departure, a 5,000 GT floor and a 3,000 GT repair budget every 28 days with a 60% repair threshold.

**What the comparison tells us**

- At 65% with civilian work, Juniper in 50100 took eight emergency deliveries, four surveys, three scouting jobs, one freight job and one passenger job. Sixteen succeeded and one failed. Income was 44,336 GT. Costs through day 198 were 34,153 GT plus 5,100 GT to restore the tank. The day 192 screenshot shows 6,775 GT remaining before six more days of crew and berth charges.
- In 50102, 65% produced no work. Lowering the floor to 55% gave seven full payments, three partials and one failure, reducing the loss by 14,954 GT versus holding. The same change in 50105 led to four failures and a worse outcome.
- In 50117 cash initially fell below reserve. The captain then had only one fit crew member. Changing the minimum odds could not solve that problem. HQ reports the staffing shortage and waits for the player to intervene.
- Neither strict policy launched a job. Authorized maintenance made waiting more expensive than a plain hold. Across these five losses, the broader 55% policy reduced the combined loss by 41,447 GT versus holding. Only one tested recovery was profitable. This is a small sample of a single starting ship and lane.

![Juniper’s results before the term ended](recovery58/earn390x58.png)

## Browser and regression checks

Offline Chrome at 390 pixels required explicit approval for a five-day survey from Hollow Drift. At 320 and 1280 pixels the authorized captain booked it on the next watch. Each run went through HQ, reloaded in transit and arrived at Kejik Gate on day 108. The 61% job failed. The 748 GT advance was counted once, and the assignment showed a loss of 2,334 GT after replacing fuel. A separate fresh-career save verified the profitable run above.

![The failed survey and the cost of the fuel already aboard](recovery58/result390x58.png)

The full suite passed 1,222 checks. After refining the skipped-offer messages, the targeted suite and 35 careers were repeated. Run `node tools/run-tests.mjs --suites=RPLC,BIDN,RCVY,RVA,CDY,CAZ` for 68 targeted checks covering budgets, authority, stale quotes, release, funding, save restoration, rival awards and supply service.
