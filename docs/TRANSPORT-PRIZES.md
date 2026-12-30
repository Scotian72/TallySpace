# Escort combat and captured transports · v3.7.46

[Phone fight](capture46/escort.png) · [Boarding under escort fire](capture46/screen.png) · [Prize crew order](capture46/crew.png)

## Take a transport

1. Identify a convoy at **HQ → Recon & raids** and choose **Pursue**. An escort has its own hull, guns, drive, two guided shots and orders. It screens the loaded ship, makes attack runs and responds if the hauler stops. Screening reduces the chance of hitting the hauler by 13 points.
2. Select **Target escort** or **Target hauler** before firing. A cutter with no guns, no more than 35 drive or no more than 12 hull can no longer block you. It can also accept a surrender demand or withdraw. Stop the transport separately. Its crew can run while you fight the escort. Both contacts share the eight-round engagement and range. The tactical plot still uses one enemy course.
3. Choose a boarding team. A successful crossing takes what fits in your hold. Only the personal combat path can recover the transport. Quick raids and remote scouts remain cargo operations.
4. Recover the hull on the result screen or in **HQ → Recon & raids** before leaving or advancing the day. You can leave the hull and keep the cargo. A hull below 18 cannot be recovered. Settle any existing prize before boarding another one.
5. Choose a berth. The list includes local storage, reachable shadow brokers and a reachable company office on the charted side of the gates. No gate crossing is booked. A storage berth cannot issue an off-book title.
6. **Fly home** requires at least 35 hull and one fit pilot with Navigation 35. A drive below 20 needs Engineering 45, one extra day and 900 GT for a field patch. One person can cover both jobs. Flight costs 160 GT per day. **Hire tow** costs 1,800 GT plus 425 GT per route day and adds one day. You can send your people on a tow or use the tug crew.
7. Detach at most two crew, leaving one fit hand on the flagship. Watch for a warning if this leaves you below flight minimum. Those people remain on payroll, record a posting and rejoin the original ship when it has room at the berth. An idle company ship can also pick them up from **Crew → Requests**. Their delivery is a timed trip. You cannot steer the prize separately during it.
8. Check **Bridge → Wrecks and prizes**. The surviving untransferred load goes into a local prize locker on arrival. The Windlass production batch still closes on seizure. An off-book title costs 11,600 GT plus 40 GT per hull point. Commissioning brings the damaged heavy transport into the fleet, with a regional warrant. Licensed brokers refuse to buy it. Repair and staff the ship before putting it to work.

## What repeated attacks change

A convoy witness that gets through identifies the attacking ship by its original registry. A report adds 22 heat and costs five reputation, five local standing before scaling and eight standing with the local faction where applicable. Attacking a relief convoy also costs eight with its owner. Identified remote attacks add a mark against that captain's hull. Shooting down a witness prevents that report.

* At two marks on a ship in the region, newly booked supplementary mining and settlement relief shipments without protection budget 1,200 GT for a cutter. Poor firms may send less or miss a shipment.
* At three marks the region posts a warrant. After six days patrols can intercept the ship at staffed approaches with security of at least 45. The first fine is 11,700 GT. The warrant expires after 60 days without a new report. This is a ship warrant, separate from the funded betrayal bounties on organized pirate protection fleets.
* Reports, standing and patrols do not constitute a single alignment meter. A colony does not inherit all its owner's warrants. A naval siege or blockade against the player's station remains future work.

## Browser checks

Prepared two-ship companies used real Arclight ore stock, with the carrier scaled to two operating units to ensure an escort. Tested in offline Chrome, with reloads during combat, delivery and after commissioning.

| Scenario | Outcome |
| --- | --- |
| 390 px, seed 11 | Targeted the escort first. Toma Rell flew the 90 hull, 31 drive transport to Blackline for 320 GT. The flagship followed on the map. He rejoined on day four. The off-book title cost 15,200 GT. |
| 1,280 px, seed 2 | Stopped the hauler in round two. The escort fired both missiles before the boarding window opened in round five. A contracted tug delivered the 85 hull, 11 drive prize to Hollow Drift on day three for 2,225 GT. The title cost 15,000 GT. |

The two hulls and routes differed. These figures are playthrough costs, not a controlled price comparison. Both ships entered the fleet with their own warrant. ZT9 separately checks a fresh Derelict partner on prize duty and return.

## Combat and career tests

[200 encounters](capture46/encounters.csv) used the same carrier setup with seeds 1–100, drive fire, recommended stun team and no forced hits. Each run starts with either the escort or hauler selected. When the hauler stops the game automatically targets the remaining escort.

| First target | Reached boarding | Seized cargo | Average hull lost |
| --- | ---: | ---: | ---: |
| Escort | 80 | 45 | 14.98 |
| Hauler | 74 | 50 | 18.50 |

The small difference in successful boardings is not enough to establish a winning policy. The first target did affect exposure. The crew column tests the remaining crew's ability to bring back a prize, before expenses and berth availability.

All 1,073 checks passed in the corrected build. Nine fresh one-year Normal Derelict careers with BOT_PURSUIT enabled all reached day 366 and secured 572 units in 24 successful raids out of 31 attempts. They took other work as well. The bot tests cargo raids, while the browser and ZT tests check commissioning.

Run `node tools/run-tests.mjs --suites=ZT,ZP,RCV` for focused checks. The first full regression run caught an extra knockout check in fights without escorts. Scoping it to the cutter's volley restored the ship-loss and salaried recovery path.

## Can the colony sustain itself?

We extended the CL4 fixture on Lark Sluice in Cinder Veil. Construction and early stocking were staged. Its 40 residents had two farms, two water plants, a clinic, a workshop and housing. We enabled local production first, paused imports and ran the simulation with no active supply fleet. The surface, orbital stores, staffing and company cash are separate constraints.

* With the ordinary fixture's 22,276 GT, the company failed after 83 days. The surface still reported 100 health, but only 12 residents remained.
* With a 2 million GT starting cushion and no surplus trade, the orbital pantry ran out of food by day 42. All 40 residents still had full health then. By day 90 only 14 remained.
* With the same cushion and a trade agreement, local surplus reached orbit. On day 90 all 40 settlers were healthy and the station was online. Orbital fuel was down to the three-unit shuttle reserve. By day 120 the station was offline and residents had shortages. Only one resident remained by day 365.
* Responding to local incidents and repairing orbital damage improved some health snapshots. A separate diagnostic added free fuel whenever stocks fell below six. None of these branches sustained the settlement for the full year.

[Baseline records](capture46/isolation.csv) · [Local intervention](capture46/interventions.csv) · [Station repair and fuel experiments](capture46/repairs.csv)

This is one layout and seed. It demonstrates temporary independence, not a universal survival limit. A useful next step is a reserve policy that protects food, parts and shuttle fuel before exporting, plus production of fuel from local inputs and safe-passage agreements with suppliers.
