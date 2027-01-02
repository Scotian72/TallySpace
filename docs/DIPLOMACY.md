# TallySpace v3.7.52 · A price on loyalty

## Try it from the skiff

At Hollow Drift, open **Market → Criminal networks**, take Anja Quill’s dispatch and fly to Arclight. You can honour it, sell the contents or walk away. A leak can put a named ship on your trail. While docked, open **Market → Criminal diplomacy → Splice Union**. Compare the price of peace with the cost of avoiding their ports until the hunt expires.

In the offline browser test on a fresh Derelict save (seed 50100), Rafi Serrat paid 6,651 GT on day 3. *Blue Hour* began hunting through day 17. Anja wanted 4,600 GT to call it off. The 3,220 GT counteroffer had a 12% chance. Paying in full left 17,051 GT and a truce through day 23, which survived a reload. That left just 2,051 GT of the fee before voyage costs. Honouring the same case would have paid 4,951 GT and built trust. Avoiding Splice ports remained an option.

[Negotiated truce](diplomacy52/peace52.png) · [Captain’s offer](diplomacy52/offer52.png) · [Source check](diplomacy52/spy52.png) · [Allied request](diplomacy52/ally52.png)

## What the terms buy

| Agreement | Term | Effect | Trade-off |
|---|---:|---|---|
| Truce | 21 days | Ends this network’s pursuit and recalls its attacks on your brokerages. | Heat, low trust, an active hunt and an incoming raid raise the quote. A rejected counteroffer locks haggling for seven days. |
| Protection | 28 days | The signatory spares one desk and sends a real guard ship there. | It takes two days to deploy. A different desk can still be attacked and any existing pursuit continues. |
| Alliance | 42 days | Includes a network-wide truce and one guard. Requires three trust. | One ally at a time. Send 1,200 GT of reinforcements when a partner is attacked or lose two trust and the alliance. |

You can leave an agreement early at the cost of one trust and the fee. Leaking a protected dispatch or attacking a partner costs an extra two trust and six heat. None of these agreements protects against customs, bankruptcy or missed desk wages. The maximum is one pact per network and one contracted guard per desk. A hired ship leaves its previous duties, takes fire first and can be disabled. A guard contract ends if you lose the desk.

Each network has a source available for 850 GT per 28-day cycle. Use them once to divert an attack or end pursuit. A genuine tip costs one trust. Roughly one in four candidates works undercover. Acting on a bad tip costs 1,800 GT, adds 14 heat, loses three local standing and leaves the enemy in motion. Signals staff reduce the optional 900 GT identity check. Dismiss a known officer for free.

## When someone makes your captain an offer

A network attacking your brokerage may reserve cash for a captain already guarding it. The offer follows that person and command. A replacement cannot collect. Greed and arrears increase the risk. Morale, trust and loyalty reduce it. Compare the two takeover forecasts in **Market → Criminal networks**. The Bridge flags the deadline. Long advances can stop on the first warning and last actionable day. Advance again to leave it to the captain.

- **Match the offer.** Pay a personal bonus. It goes to the captain’s Forge savings, leaves arrears intact and removes the bribe for this battle. It cannot guarantee a win.
- **Move the ship or change command.** The offer lapses when the guard leaves the watch. The attacker gets the reserved money back.
- **Trust the captain.** A refusal earns loyalty. Acceptance credits their savings, reduces loyalty and removes the ship from this defence. Both decisions are recorded in service history. This bribe buys one absence. The separate naval bounty system can cost a pirate commander the ship.

Offline Chrome advanced two prepared games into day 29. Bram Sato refused 3,210 GT and Hollow Drift held. Yusuf Doucet took 4,470 GT and Cinder House took the desk. Replaying Yusuf’s case with the ten-day advance stopped on day 28. Matching the bid kept him on watch, and his Forge account showed the 4,470 GT bonus separately from wages. In separate tests a verified source diverted the attack, an unchecked officer triggered a fine, and a Low Tide alliance and its reinforcement order survived reload. The phone checks used 320 and 390 CSS pixels on desktop Chrome. The desktop check used 1280 pixels.

## 100 attacks, nine responses

Run `node tools/run-diplomacy.mjs`. The script keeps the first 100 seeded attacks in which Cinder House actually targeted Hollow Drift and funded a bribe. It replays each saved situation nine ways. One player Warden guards the desk. The test grants three Low Tide trust in every branch so all responses are available. Only the brokerage simulation advances for these seven days.

| Response | Desk held / 100 | Captains bought | Attacks reaching port | Mean immediate cost (GT) |
|---|---:|---:|---:|---:|
| Leave it to the captain | 37 | 16 | 100 | 0 |
| Match every bid | 40 | 0 | 100 | 2,972 |
| Match at 30% risk or more | 38 | 13 | 100 | 377 |
| Hire Low Tide guard | 85 | 16 | 100 | 4,200 |
| Ally with Low Tide | 85 | 16 | 100 | 2,350 |
| Pay full truce price | 100 | 0 | 0 | 4,800 |
| Counter once and accept the risk of refusal | 63 | 10 | 59 | 1,378 |
| Use source unchecked | 84 | 6 | 25 | 1,300 |
| Check first and dismiss officers | 84 | 6 | 25 | 1,750 |

Immediate costs include fines and exclude the common weekly payroll, lost receipts, reputation, later aid requests, rent and ship repairs. All 25 officers caused fines when used unchecked. Checking avoided all 25 fines. The lower immediate cost of gambling leaves a real choice when standing or heat matters. The strongest protection against this single threat was a full truce with the attacker. Paying every captain saved only three additional desks. A backup ship could still defend when the original captain took the money.

## Does a longer alliance pay?

Run `node tools/run-diplomacy.mjs --season` to play 56 days from each of six prepared positions, with and without the initial Low Tide alliance. Both sides use the normal test player. It can match offers at 30% or higher risk and answer a call for help if that leaves at least 5,000 GT. It can also send guards away on ordinary fleet work.

| Seed | Independent desk net | With alliance | Last owner, independent / allied |
|---|---:|---:|---|
| 272 | 2,656 | 306 | Cinder House / Cinder House |
| 273 | 12,275 | 9,925 | Player / Player |
| 277 | −387 | 6,502 | Low Tide / Player |
| 280 | 8,721 | 6,371 | Player / Player |
| 281 | 3,922 | 7,381 | Low Tide / Splice Union |
| 283 | 2,323 | 12,055 | Cinder House / Splice Union |

All 12 runs reached day 56 of the test without an invariant failure. The alliance raised average brokerage net from 4,918 GT to 7,090 GT. It improved three results and cost exactly its fee in the other three. By the last day the player still held two independent desks and three allied desks. This sample is small. Start-up costs, outlaw-post rent, company payroll and fleet upkeep sit outside the brokerage ledger. A profitable desk alone does not show that the entire operation can support itself.

## Reproduce the checks

The release run passed 1,154 of 1,154 tests, including 15 new diplomacy checks. Run `node tools/run-tests.mjs --suites=NGD,NW,UW,BM` to exercise diplomacy, street conflicts and underground trade. Run `node tools/run-tests.mjs` for the full suite. The new optional save fields live under `rackets.diplomacy`. Earlier saves start with no pacts, contacts or bribe offers. The save format remains version 3.
