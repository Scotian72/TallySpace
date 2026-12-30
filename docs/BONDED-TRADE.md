# TallySpace v3.7.49 · The Night desk

At Hollow Drift, open **Market → Night desk → Salvage**. Look up Kejik Gate and compare the bid with papers against the price of getting caught. In a fresh skiff I loaded 18 rebuilt guidance boards, fled a pirate encounter on the second attempt and sold the lot for 3,744 Galactic Tallies on day three. The 1,754 GT margin left about 350 GT after the quoted outbound costs, before repairs or a return. The Kittiwake's clock keeps running.

[Opening quote](drydock49/skiff49390.png) · [Sale in port](drydock49/delivered49.png) · [Ordinary exchange](drydock49/exchange390.png) · [Night desk](drydock49/black49.png)

![Two new hulls, five local brokers and their equipment](drydock49/brokers49.png)

## What fits in the hold

| Sealed lot | Units | Full bid through | Choice |
|---|---:|---:|---|
| Unstamped trauma packs | 12 | Day of loading + 8 | Get a release seal or run unfiled |
| Bonded orchard spirits | 10 | +12 | Pay excise or risk confiscation |
| Rebuilt guidance boards | 18 | +10 | Certify rebuilt electronics or carry them off the books |
| Unregistered coil assemblies | 8 | +7 | Missing serials make legal clearance impossible |

Use the **Bonded exchange** at ordinary trading ports. Ten ports with underground brokers have the **Night desk** instead. An offer depends on stock and available hold space. A lot comes from station inventory. Take one on the flagship at a time, with seven days between purchases at the same source. You can fly another job with the remaining capacity. HQ does not buy sealed lots on your behalf.

- Pay duty when loading or at a later trading port. Clearance protects that shipment at future inspections. Other contraband is still liable. After leaving the source, you can also unpack cleared goods into the ordinary hold and give up the broker premium.
- Unfiled sales add 3 heat. Prohibited sales add 10. A seizure costs the goods, a fine, local standing and 9 or 20 heat respectively. A wanted captain can face a separate Patrol fine even with papers. Checkpoints and pirates can take cargo en route.
- The Bridge shows the cargo and premium window. Open Market at arrival to approve a sale. Late bids pay 58% of the current full bid. You can keep flying if the price disappoints. Risk follows each landing.
- Each buyer starts with 15,000 GT, replenishing 450 per day up to that ceiling. This is a local cash pool separate from rival company budgets. Deliveries increase local supply. Reserved industrial markets stay on their existing terms.
- **Shared trip** shows what an intact shipment adds when travel is covered. The other estimates charge one outbound leg. **Risk average** weights successful delivery against seizure. It cannot anticipate events, battle damage, detours, price movement or a return trip. **Settled lots** records paid deliveries, write-offs and port seizure fines separately from ordinary sales and voyage expenses.

## Hulls, fittings and people

| Addition | Benefit | Cost or limit |
|---|---|---|
| T2 Nightjar courier at Penny Ferry | 4 percentage points less seizure risk | 48 base cargo, 16 days for the frame |
| T3 Lamplighter dispensary at Arclight | Half medical duty | Five minimum crew, 26 days for the frame |
| Customs vault | 40% off duty | 12 cargo capacity and 2 power |
| Baffled lockers | 9 points less seizure risk | 24 cargo capacity and 4 power |
| Registry punch | 10% off duty and +3 command | 3,250 GT, kit slot |
| Dockside loupe | 5% off broker purchases and +4 engineering | 4,800 GT, kit slot |
| Cargo rigger suit | 8% lower injury multiplier and 9% lower fatigue multiplier | 4,350 GT, suit slot |

Both hold fittings require power and at least 50% bay condition. A Black Market Runner on the active crew cuts seizure risk by another four points. Undeclared lots have a 3% minimum risk and prohibited ones 7%. The negotiator affects bids. Negotiation and handling can give crew practice. Brokers keep a consistent face at each port. Watch portraits show job details, workspaces and gear.

[19 frames and deck craft](drydock49/keels49.png) · [64 component choices](drydock49/systems49.png) · [Watch portraits](drydock49/people49.png) · [15 personal items and 10 cargo icons](drydock49/locker49.png)

## What happened in 600 one-way tests

Each row uses the same 60 seeds, 49100–49159. The skiffs start from fresh Normal Derelict saves at Hollow Drift with no added resources. The corvette tests stage a ship and 30,000 GT at the origin to isolate the effect of the route and heat. Each test saves and reloads after loading, takes the first available event option and tries to flee combat. All arrived. Some arrived empty.

| Starting ship and route | Cargo | Paid | Mean before travel | Mean after outbound estimate |
|---|---|---:|---:|---:|
| Skiff to Blackline Expanse | Cleared trauma packs | 60 | +1,334 | −70 |
| Same | Unfiled trauma packs | 55 | +1,543 | +139 |
| Same | Prohibited coils | 50 | +1,299 | −105 |
| Skiff to Kejik Gate | Prohibited coils | 37 | +260 | −1,144 |
| Same | Cleared guidance boards | 60 | +1,981 | +577 |
| Corvette from New Canaan to Arclight | Cleared trauma packs | 60 | +1,118 | −318 |
| Same | Unfiled trauma packs | 51 | +1,147 | −289 |
| Corvette from Blackline Expanse to Hollow Drift | Prohibited coils | 45 | +3,671 | +914 |
| Same with 55 starting heat | Prohibited coils | 31 | +1,093 | −1,664 |
| Corvette from Blackline Expanse to Kejik Gate | Prohibited coils | 35 | +949 | −1,808 |

Figures are GT per attempt, including lost purchases and fines. After-travel figures subtract estimated outbound fuel, wages, tolls and provisions. Wallet changes also reflect events and fuel already in the tank. These results do not predict long-term cash flow.

On the Blackline to Hollow Drift run in offline Chrome, [one case sold](drydock49/outcome49101.png) for 8,670 GT at a 6,706 GT margin. [Another was seized](drydock49/outcome49104.png) for a loss of 4,621 GT including a 2,736 GT fine. Both amounts exclude travel.

[Fresh skiff results](drydock49/opening.json) · [Staged corvette results](drydock49/trials.json)

## Should I carry it alongside a contract?

**Yes, if you have the room and the destination has a buyer.** For each of 60 fresh Derelict saves I flew the same opening contract twice, once alone and once with cleared trauma packs. I picked the first eligible freight job or the first other eligible contract with a broker destination. Only seven pairs used freight. All 60 loaded runs sold their medicine. After topping off both fuel tanks, the loaded skiff had more cash in **58 of 60 pairs**, averaging **540 GT extra** across all pairs. This comparison excludes subsequent trips and any outstanding damage. [Paired results](drydock49/paired.json)

## What if I just keep doing it?

I sent 30 fresh skiffs per policy back and forth between Hollow Drift and Blackline Expanse for up to six legs. They waited for the next offer and refuelled at each end. No paid contract covered travel. A failed voyage, an interruption requiring a new decision, unsold stock or a cash shortage stopped that trial.

| Policy | Finished six legs | Paid / arrived | Mean first → last quoted seizure risk | Mean cash change | Finished with more cash than at start¹ |
|---|---:|---:|---:|---:|---:|
| Cleared medicine | 27/30 | 171/171 | 0 → 0% | −2,324 GT | 3/30 |
| Unfiled medicine | 24/30 | 139/167 | 7 → 17% | −3,664 GT | 9/30 |
| Prohibited coils | 14/30 | 87/156 | 19 → 50% | −7,783 GT | 6/30 |

¹ Cash is measured at the last step of each trial, including early stops. These are wallet changes including events. Any remaining cargo, damage or unpaid obligations are outside the cash figure. The last quote can be for an earlier leg when a run ends early. [Stop reasons and heat](drydock49/shuttle.json)

**Balance concern.** All three policies lost money on average when used as a dedicated shuttle. The weekly supply limit, falling local bids and finite cash matter even for legal operators. The next useful comparison is a captain who can change markets or wait for paid work. These tests do not establish whether a specialist smuggler can support a company over a full year.

## Reproduce the tests

```sh
node tools/run-tests.mjs
node tools/run-bonded.mjs 60 --opening
node tools/run-bonded.mjs 60
node tools/run-bonded.mjs 60 --paired
node tools/run-bonded.mjs 30 --shuttle
```

All 1,112 automated checks passed, including 12 covering sealed shipments. The offline Chrome checks covered the Night desk, a sale and a seizure at 390 CSS pixels, a declared sale at 320, 390 and 1280, and the manual's 19 frames in four lighting modes at each width. These were browser viewports on a computer. Physical phone play remains unverified. The offline archive contains the game, illustrated manual and instructions. Their file hashes matched the originals after compression.
