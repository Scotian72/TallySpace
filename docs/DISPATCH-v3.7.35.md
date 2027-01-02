# Coordinated processing dispatch · v3.7.35

Open **HQ → Processing dispatch** with a second ship in service. Assign a ship under **Fleet → Standing orders → Processing and standby**. Keep three fit crew aboard and allow independent or sector freight. The shared manifest works over ship communications without a shore lease. It handles processing captains only. The staffed office retains its separate contract approval rules.

| Setting | Captain behaviour |
|---|---|
| Independent | Each ship checks the market separately. Existing saves start here. |
| Shared bids | Compare incoming cargo, planned production, remaining buyer demand and the regional freight budget. Give paid batches priority, followed by specialist ships and then flexible processors. |
| Shared + local jobs | When no qualifying batch is available, a free captain can take ordinary freight or an emergency delivery in the region. The job must cover the empty return to the processor and clear the ship’s minimum. |

Changing modes clears forecasts, preserves paid materials and leaves voyages underway. The shared desk works once per watch. It sees your flagship’s processed deliveries in flight. It cannot predict a future manual delivery that you have yet to choose. The capacity meter combines planned units with shipments in flight. Both types of repair kit fill the same parts inventory. Buyers at different ports in a region can share the same pot of freight money.

## How orders clear

- Ready paid orders go first, followed by other prepaid batches. Within the remaining priority groups the stronger daily margin goes first, with rotating ties. This is a sequence of decisions. Another combination of ships and destinations can sometimes earn more.
- Each ship checks projected demand after earlier deliveries, its expected empty-return net, fuel, hold, crew, orders and spending limits. A planned order uses real materials and pays the processor. It reserves no buyer money. HQ counts its likely bill against other forecasts.
- Loading the actual shipment reserves the posted rate once. Until arrival the units still count against demand. A successful or partial delivery adds actual units to the destination. An abandoned or failed delivery leaves no phantom stock. The next watch reads the actual world again.
- Rivals, ordinary contracts, payment failures, repairs and departures can all invalidate a forecast. An assigned ship with a paid batch waits for an eligible buyer. The owner can lower its margin, wait or forfeit. Shared dispatch does not move or discard that batch to take another job.
- Local jobs use the existing brokers. They can lose to rivals, fail, or come home empty. The return still uses the ship’s freight policy. Shared work respects holds and does not convert an approval-only captain into an autonomous one.

The standby limit is per idle stretch. The captain checks the next day of named payroll and berth after a missed watch. An uncommitted ship can leave processing and seek ordinary work. A paid batch or committed return pauses for review. Wages continue. The per-ship amount is editable beside the recent operating net. The limit does not bound total losses.

## Ninety days at Arclight Yard

[Download all 360 ship records](DISPATCH-v3.7.35.csv). Reproduce with `node tools/captain-study.mjs 20 90 --compare`.

The study used 20 seeds, three dispatch policies and two standby policies for 120 staged company runs. Every company fielded three staffed Mules with 10,000 GT daily purchasing authority, a 1,000 GT minimum empty-return margin, paid return loads permitted and a flexible product choice. The same initial setup was used for each policy within a seed. Each run lasted 90 days with continuous market changes and a reload every ten days. The test left any ship held for review waiting, even when a human might have stepped in.

| Dispatch | Standby per ship | Mean combined net, GT | Positive three-ship totals | Ships profitable | Held / released |
|---|---:|---:|---:|---:|---:|
| Independent | Uncapped | −35,261 | 0/20 | 19/60 | 0 / 0 |
| Shared bids | Uncapped | −34,383 | 2/20 | 23/60 | 0 / 0 |
| Shared + local jobs | Uncapped | +6,360 | 12/20 | 35/60 | 0 / 0 |
| Independent | 3,000 GT | +53,181 | 14/20 | 41/60 | 12 / 41 |
| Shared bids | 3,000 GT | +106,510 | 18/20 | 46/60 | 5 / 40 |
| Shared + local jobs | 3,000 GT | +89,465 | 19/20 | 42/60 | 3 / 38 |

**Read the results as ship operating cash.** The totals include purchases, repairs, wages, berth, income from return or local jobs and ordinary work after leaving processing. They exclude the flagship, financing, initial hull costs and the remaining value of unfinished batches and fuel. The CSV's closed net column covers completed processing assignments and cycles, including their local jobs. Ship net covers the full 90 days.

With the cap, shared bids beat independent orders in 12 matched seeds and shared plus local jobs did so in 13. The best mean result still included 40 of 60 ships leaving the assignment. The worst three-ship result under shared bids with the cap was −18,466 GT. The strongest practical conclusion is to give surplus ships an exit. Coordination cannot create demand for three permanent processors at one yard.

For a first trial, choose **Shared + local jobs** and **3,000 GT per wait**. Choose **Shared bids** to keep captains focused on processing until released. Keep an eye on held cargo and reassess the mix after 28 days. These are staged operating trials at one yard. They do not measure a fresh career’s chance of success.

## Verification

The full suite passed 945 checks. After the offline recovery change, all 46 focused save, office, processing, mining and dispatch checks passed, including a new check for a stale primary from the same writer. The two files in the offline ZIP matched the build by hash.

Offline Chrome at widths of 390 and 1280 pixels showed three processing ships, 77,559 GT of forecast payments against 90,000 GT, and 60 parts and 45 food planned for New Canaan. I changed the first captain’s standby cap to 6,000 GT, reloaded and verified the new amount and all three planned loads. I also changed modes during production, checked departures and opened ship orders from HQ.

A rapid reload initially showed the previous day. An offline tab can now recover a newer copy when the saved writer matches the delayed primary. A valid primary written by a different tab keeps priority. Ten further immediate phone-width reloads restored the expected day and orders, including one with only the tab copy available at reload. Download remains the portable backup.
