# Industrial powers · v3.7.24

In **Regions → Factions** you can see who needs machine parts and what each known power has to spend. The seven governments and coalitions each operate a commercial fleet. These accounts are separate from private carriers and their existing freight contracts.

## From a parts delivery to a shipyard customer

1. Take twelve machine parts to the named home port in your flagship. Deliver from the Factions panel before the deadline. The monthly offer locks at 2,200 to 3,600 GT according to local shortages. Delivery adds the parts to that market, records the cost of your cargo and earns standing. On expiry a rival can spend its own inventory to fill the order and collect the money.
2. At 65 standing, choose one industrial ally. Signing alone costs nothing. To stop buying, pause the order. Ending an alliance preserves the shipment already paid for. Standing below 45 or a suspended supplier fleet ends the pact on the daily check.
3. Order a single delivery or repeat to one destination every 28 days. Suppliers keep operating stock and may have to delay. Orders check payroll claims, company cash reserves and the receiving rack. At 75 standing prices improve. The Kiln yard takes metal and parts. Open orbital stations also take food. A metal lot takes 24 ore out of a mining fleet, spends six days in transit and three in refining, then delivers twelve metals. A station feeds stock into its stores as room opens. Set a yard reserve to protect metals for building.
4. Your partner can bid for a finished design with enough funds and at least 55 standing. Cargo buyers require 110 capacity. Survey and patrol buyers require probes. Factions pay in full, keep 50,000 GT in reserve and wait 112 days between purchases. Each sale adds one ship to their competitive fleet. After your third sale, other known powers with sufficient standing can bid too. The partner pays more. Include prepaid materials and station costs when reading the margin at the slip.

## Expansion and defence

Each 28-day round allocates 16 to 22 commercial jobs across fleets. These are aggregate local service orders with recurring civilian demand. They do not reserve jobs on the public contract board. Winners consume stock and earn payment. Every operator pays for production, payroll and offices. A funded operator can invest in offices and ships. Losses force retrenchment or suspension.

After you chart a frontier, a rival can claim a site you leave open. A profitable faction can invest 156,000 GT and 24 inventory there. Construction takes 84 days. Established settlements depend on supplies and funding. Neither an investment nor a successful attack takes your title.

A local neighbour below 20 standing needs at least two ships and 68,500 GT to risk an attack. It spends 18,500 GT up front. The attack uses an existing raid window and carries seven days of warning. A successful watch costs the attacker a hull. A breach damages the station and can disrupt surface work. A 12,500 GT ceasefire pays the attacker to withdraw for 180 days. Other raiders remain active.

## Evidence

The ten rows below compare matched fresh Normal Derelict careers over five years against v3.7.23. Each row uses its own bot policy and start. These are final cash balances in GT, not profits or player win rates. The same two operators went bankrupt in each build. All ten initial comparisons were identical until deliveries affected depot stock. Seven balances then changed. Small price differences can change later choices, so a balance difference cannot be attributed to a single sale.

| Policy | Last day | v3.7.23 | v3.7.24 | Change | Audit flags |
|---|---:|---:|---:|---:|---:|
| mixed | 1826 | 6547975 | 6234537 | -313438 | 0 |
| skiff | 1826 | 72919 | 72919 | 0 | 0 |
| survey | 1826 | 2030687 | 2014640 | -16047 | 0 |
| recovery | 1826 | 2900885 | 2929740 | 28855 | 0 |
| outlaw | 1826 | 805838 | 838659 | 32821 | 0 |
| freight | 229 | -8686 | -8686 | 0 | 0 |
| security | 1826 | 1412374 | 1413208 | 834 | 0 |
| miner | 1826 | 6724372 | 6724421 | 49 | 0 |
| expansion | 1826 | 3444392 | 3594193 | 149801 | 0 |
| reckless | 258 | -8398 | -8398 | 0 | 0 |

Four careers ended with enough standing for an alliance. None of these ten actually signed or reached a frontier settlement. The industrial and combat checks below exercise later situations separately.

### Controlled economic and tactical checks

Run **node tools/faction-trials.mjs 100**. Each pair advances 260 industrial periods with a single conceded site and a prepared yard. The treatment signs with Halvorsen and consumes up to one lot per round. This isolates the industrial economy. It skips flight, normal market drift, contracts and day-to-day operating bills for the player.

- Early tuning let deliveries consume the inventory needed to win profitable work. Halvorsen remained active in 52 of 100 supply trials. Holding back working stock and protecting payroll brought that to 100 of 100. In the final test it remained active in all controls too.
- Supply delivered 289,320 of a possible 312,000 metals across all runs (92.7%). Halvorsen finished at seven ships in 41 supply runs and 47 controls. The Keel Syndic remained active in 95 supply runs and 97 controls.
- The Union held 76 of 100 first settlements and Halvorsen 24 in each arm. The test offers one immediate concession, favouring the two wealthy starters. Later races, ordinary frontier discovery and the smaller powers need further measurement.
- **node tools/run-tests.mjs --suites=PI** passed twelve tests including delayed refining, actual material consumption, rerouting cash to a rival, transaction validation, hostile breach, repelled raid, truce, shortage pricing and reloads. The full suite passed 848 of 848.
- In offline Chrome at 320, 390 and 1,360 pixels, prepared saves exercised signing, booking the 1,541 GT ore shipment to Lark and buying a ceasefire. Reconstructed saves retained the shipment and truce. No horizontal page overflow was observed. The battle outcomes and hull sales were covered by engine tests.

### Boundaries

Commercial ships are counted in each treasury and compete in monthly auctions. They do not each fly an individual path on the galaxy map. Shipbuilding status unlocks more customers. It does not confer sovereign territory or a government. Rival settlements have a population, upkeep and production income. They do not use the player's full street grid.
