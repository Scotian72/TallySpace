# Captain processing and apprenticeships · v3.7.34

## How to set up a ship

1. Open **Fleet → Standing orders** for a free ship at Arclight Yard. Use three or more fit crew and a captain allowed to take freight independently or in the sector. A ship that finished its map itinerary can take the new assignment at its destination.
2. Set the daily spending limit, freight on the way home, minimum net after returning empty and standby limit. Try 10,000 GT daily spending, 1,000 GT minimum net and 3,000 GT per idle stretch. The standby cap starts off. It only applies when you opt in.
3. Under **Processing and standby**, choose **Best margin per day** or specialize in ore, metals or food. The captain uses local stock, the strongest available production lead and the same recipes as a manual order. A captain has a separate order from the flagship.
4. The captain checks the full round trip against the minimum before paying, then checks the market again before launching. The calculation never relies on finding a paying return. The buyer pays from the shared regional account. The ship can fail, make a partial delivery or bring the full batch. Other ships can exhaust the buyer's demand or funds while a processor is working.
5. A return job must fit the actual trip home, the hold, the crew and your risk and authority orders. The captain checks the existing freight broker, with no additional detour or search spend. A booked load can pay less than quoted or fail. The ship still comes home if no eligible job materializes and return travel is possible.
6. **Stop after return** finishes the trip and holds the ship. A paid batch at home needs an explicit forfeit to discard it. When demand falls, consider waiting or lowering the minimum first. **Back to work** retries a held assignment.

A captain's daily spending limit covers inputs, processing fees and ordinary departure purchases. Payroll and berth charges still accrue. The standby limit counts consecutive idle checks on a managed solo mine or processing order. After a missed watch, the captain checks if another day of named wages and berth would exceed the allowance. A free ship falls back to ordinary captain orders. A paid batch or return obligation pauses and appears in HQ. Active drilling, convoys and loaded miners stay committed. This is an exit rule for idle assignments. It cannot guarantee a maximum loss or cancel payroll.

The ship ledger measures receipts and payments since the order started or the previous homecoming. It includes idle costs, wages, repairs and fuel actually purchased. It excludes prior hiring, hull purchase and financing. Remaining fuel and unfinished batches receive no resale credit. A closed assignment can include a period of waiting with no launch. Use the current run alongside the closed total.

## Training and relief

Select a training lead and a subject in Fleet. A stronger fit specialist with effective skill of at least 65 can teach if both have fatigue below 70. A trainee can shadow a job even when the captain's minimum odds prevent handing over the lead. Command, navigation, engineering and tactical work use the relevant contract skill. Completed mining shifts and processed shipments also count for engineering.

A full result grants six practice points and 12 base XP. A partial grants three and six. Veteran modifiers and personal skill ceilings apply. Failed jobs give no apprenticeship bonus. Progress stays on the person. The report identifies the instructor and learner. A rested second specialist who saves an otherwise failed risk roll receives 15 base XP and a named job memory. A routine partial result earns no rescue credit.

## Ninety-day trial

[Raw records for the 60 runs](CAPTAINS-v3.7.34-ROUTES.csv) · `node tools/captain-study.mjs 20 90`

Twenty staged two-ship companies each tried three policies. Each started from the same save within a seed with a staffed Mule at Arclight Yard, a 10,000 GT daily limit and 1,000 GT minimum net. Markets ran continuously for 90 days, with a save and reload every ten days. The flagship did not take paid work. The table measures the assigned ship. Company cash and outstanding credit can be very different.

| Policy | Paid bookings / return legs | Mean ship net GT | Mean closed processing net GT |
|---|---:|---:|---:|
| Always return empty | 0/173 | 82,642 | 79,293 |
| Seek return freight | 103/172 | 87,471 | 86,538 |
| Seek freight and cap waits at 3,000 GT | 96/163 | 84,317 | 82,066 |

Return freight improved the ship result in 17 of 20 matched trials without a standby cap. The extra 4,829 GT per ship includes downstream changes in wear, crew and subsequent work. Recorded return receipts totalled 92,517 GT in that group. Two capped ships left processing for other work. All three groups produced positive ship results in every seed. A profitable yard with a single operator is a favourable case.

## Pressure and competition

[Pressure records](CAPTAINS-v3.7.34-PRESSURE.csv) · `node tools/captain-study.mjs 5 90 --stress`

Each row covers five seeds. At Arclight three captains share a port, while the other ports each have one assigned ship. The comparison includes ordinary income after automatic release. Ships in the same company share markets and are not independent samples.

| Port | Standby limit | Mean net per ship GT | Positive | Released | Held at end |
|---|---:|---:|---:|---:|---:|
| Arclight Yard | None | −11,491 | 5/15 | 0 | 0 |
| Arclight Yard | 3,000 | +16,284 | 9/15 | 10 | 3 |
| Lantern Vault | None | +942 | 2/5 | 0 | 0 |
| Lantern Vault | 3,000 | +28,471 | 4/5 | 3 | 0 |
| Dry Beacon | None | −73,644 | 0/5 | 0 | 0 |
| Dry Beacon | 3,000 | +29,513 | 4/5 | 5 | 0 |

Dry Beacon had no closed processing income without a cap. All five capped ships returned to ordinary work. Shared Arclight demand is a warning against sending every ship to the location that earned the most in a solo test. The screen flags other company ships using the same processor. Captains do not reserve future buyer demand.

## One year from an established company

[Late-career comparison](CAPTAINS-v3.7.34-LATE.csv) · `node tools/captain-study.mjs --resume ../QA-Factions/long33/7-end.save 365`

I reused the day-10,951 mining save from the [previous study](PROCESSING-v3.7.33.md). The first fleet ship was at Bellows. The five branches used the same starting state. The command above expects that local end save, not a new game. This is one company and its results do not establish a career ranking.

| Order | Ship net GT over 365 days | What happened |
|---|---:|---|
| Keep flexible mining | +63,679 | Remained assigned, including side work |
| Flexible mining with standby limit | +104,470 | Released to ordinary work on day 139 of the test |
| Ordinary assignments immediately | +96,560 | Left mining at the start |
| Switch to processing | −504,665 | Still assigned after a year |
| Processing with standby limit | +94,747 | Closed processing at a 2,706 GT loss on day two and took ordinary work |

The largest gain came from knowing when to leave a poor assignment. A per-wait budget still permits repeated short waits. A rolling budget and coordinated bids across a fleet would be useful next.

## Release checks

All 938 automated tests passed. The Normal Derelict first-year sweeps used three seeds with each of engineer, pilot and security starts. All nine careful runs reached day 366. Four of nine reckless runs did, with five bankruptcies. These runs test the opening separately from the staged captain trials.

```sh
node tools/run-tests.mjs
node tools/run-bot.mjs 365 3 careful normal derelict
node tools/run-bot.mjs 365 3 reckless normal derelict
```

## Offline browser check

At 390 and 1280 pixels, selected a trainee, assigned command study, set limits, ordered the captain to process, reloaded during production, and stopped the ship after its return. The first trip paid 27,704 GT including 1,508 GT for bringing 40 units of medical supplies back. It cost 14,792 GT for a 12,912 GT ship margin. Gale Wójcik learned command from Kofi Farrow. A click handler initially misread the stop button as a dropdown. Both widths passed after that fix.
