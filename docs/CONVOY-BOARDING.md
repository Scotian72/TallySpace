# Convoy pursuit and boarding · v3.7.45

[Phone pursuit](raid45/pursuit.png) · [Boarding team](raid45/team.png) · [Halvorsen relief shipment](raid45/relief.png)

In [v3.7.46](TRANSPORT-PRIZES.md) escorts fight independently and a successful boarding can also yield the transport. This page records the earlier cargo-only rules.

## Try a raid

1. Open **HQ → Recon & raids**. Early in the fortnight, Arclight often receives ore from Hollow Drift. Identify a convoy for 240 GT or use an arrived [scout report](FIELD-OPERATIONS.md).
2. Dock at either end before clearance. Leave room in the hold. Choose **Pursue** for 650 GT. This spends your one attempt. If a contact is pending, resolve it first.
3. **Hit drive** to cut the transport from 65% to 35% drive or lower. **Hit guns** weakens return fire and resistance at the airlock. **Hail** demands surrender. You have eight rounds. Even a surrender leaves the cargo secured inside the ship.
4. **Call off attack** ends the pursuit immediately, including at the airlock. The first combat order other than withdrawal launches a witness drone. Attacking relief also costs eight standing with the owning faction. Breaking off preserves damage, crew injuries and expenses. Check the Dispatch office before the next day for the drone.
5. If the transport stops, select up to three fit crew and leave at least one behind. The boarding estimate updates as you change team or weapons. A damaged hull makes the crossing dangerous. Armour, marine training, engineering and command matter. Surge and overcharge consume a cartridge. A successful overcharge kills a defender and costs three reputation.
6. The team gets one crossing. On success, only cargo that fits enters your hold. On failure, survivors withdraw and can be injured. A transporter that gets away keeps the shipment. Destroying its hull destroys the shipment. You receive no generic bounty, bonus plunder or salvage claim.

You can ask the captain to fly individual rounds or resolve the fight. **Pursue** always starts under manual control and pauses for your boarding decision. Remote reconnaissance orders, Quick raid and Shadow keep their shorter resolution. Escorts contribute to the threat, guns and boarding resistance of the encounter. They do not manoeuvre as separate enemy ships. The prize here is cargo. Taking a hull remains part of the cutter rescue and salvage systems. Windlass still loses the production batch if you seize its shipment.

## Browser verification

Offline Chrome used 390 and 1,280 pixel viewports. The first six scenarios began with fresh Normal Derelict saves, advanced a day and used the Bridge shortcut to reach HQ. The last two used a prepared, claimed settlement to exercise an established relief lane.

| Test | Observed result |
| --- | --- |
| Ore, seed 2, phone | Three hits left 29% enemy drive. Reloaded during pursuit and at the airlock. Stun team succeeded at 64% odds, transferring 24 ore. The flagship went from 66 to 62 hull. |
| Ore, seed 23, desktop | Same odds, failed crossing. All 24 ore remained aboard the transport. |
| Abort immediately | No witness or hull damage. The 890 GT for identification and pursuit stayed spent. |
| Withdraw after the first shot | Witness still active, four hull points lost. No cargo changed hands. |
| Withdraw after disabling the drive | No boarding roll, no cargo transferred and the witness remained. |
| Ore, seed 4 | Eight exchanges, escape with cargo intact. Flagship finished at 50 hull. |
| Halvorsen Consortium relief, seed 2 | Took 12 food bound for Silt. The shipment left the rival ledger. |
| Halvorsen Consortium relief, seed 8 | Boarding failed. All 12 food remained on the shipment. |

## What worked for a skiff

Each policy used the same 100 eligible day-two starts, recommended boarder and stun cartridges. Skipped starts had no usable contact or a pending encounter. Each attempt includes at most eight rounds. The injury column counts crossings with at least one boarding injury. It excludes injury from ship fire.

| Orders | Reached boarding | Took cargo | Average rounds | Average hull lost | Injured crossings |
| --- | ---: | ---: | ---: | ---: | ---: |
| Target drive every round | 85 | 52 | 5.68 | 8.15 | 31 |
| Target guns twice, then drive | 72 | 46 | 7.08 | 10.44 | 27 |
| Repeatedly demand surrender | 60 | 38 | 5.71 | 8.75 | 20 |

Drive fire performed best against the opening hauler. The starting skiff did little damage to its guns. Two volleys spent suppressing them left less time to stop the drive. These tests do not establish which tactic wins against a better escort or with a different flagship. [All 300 results](raid45/openings.csv) can be reproduced with `node tools/test-pursuit.mjs`.

## Regression checks

The corrected release passed 1,064 of 1,064 automated checks and all eight browser scenarios. Run `node tools/run-tests.mjs --suites=ZP,ZQ,CMDX,BCD` for pursuit, boarding, command and reconnaissance. The first full run exposed two broken cutter rescue outcomes. The shared boarding code now returns both the success flag and the original roll so a failed rescue can still determine captive injuries and deaths.

With BOT_LONG_CAMPAIGN, BOT_ACADEMY, BOT_SECURITY, BOT_MAIL and BOT_PURSUIT set to 1, run `node tools/run-bot.mjs 365 3 careful normal derelict`. The nine careers each reached day 366. Across 33 pursuits, they took 620 units in 26 successful raids and spent 29,370 GT identifying and pursuing targets. They also worked normal jobs. This measures activity and survival, not standalone piracy profit.
