# TallySpace v3.6.68 fleet growth and ship design audit

## What a company can do now

- Rent an office before chartering, hire shore staff directly, and authorize named ships or formations for dispatch. The desk checks the owner’s odds, margin and reserve settings. Captain authority and spending limits still apply. An authorized contract agent chooses the highest affordable winning rate for one nominated earned route and checks the freighter’s return costs before bidding.
- Build at Kiln Anchorage. Tern supplies metals, Bellows parts, and Pipeside food. Charfield exports ore to Furnace Nine. The construction ship buys from the market and physically delivers. A completed station can house the company office and cover company docking. The finished yard can order and refit designed ships, replenish stores, and turn four units of salvaged tech into two parts and one metal.
- Choose seven hull frames, eight structural slots and 39 structural component choices across those slots. Each frame also has three to five utility upgrade slots. The seven base holds range from 70 to 380 units, and the seven frames supply 17 to 35 points of base power. Components alter capacity, crew, mobility, fuel use, power, job suitability and battle abilities.

| Structural slot | Options | Design trade-off |
| --- | ---: | --- |
| Reactor | 4 | Output, fuel and cargo. An auxiliary bank supplies seven extra power for 28,000 GT and takes 12 cargo spaces. The private Kiln plant supplies ten extra power for 41,000 GT. |
| Drive | 4 | Fuel burn, transit speed and specialist performance. |
| Hold | 6 | Freight room, cabins, medical cargo or specialist handling. |
| Armour | 5 | Mass, mobility and protection against different damage. Reactive plates need operating power. |
| Sensors | 6 | Survey, navigation and specialist detection. |
| Hardpoints | 5 | Simpler mounts, light and heavy guns, guided missiles or a rail battery. Light mounts limit which weapons fit. |
| Mission bay | 5 | Empty bay, field lab, drone stores, jammer or survey rack. |
| Quarters | 4 | Berths and recovery versus space for other work. |

A probe rack costs 18,000 GT and takes ten spaces. A rack carries four probes, or six on a long-range tender. It uses one probe per eligible fix, and the yard charges 180 GT per replacement. Custom orders have a 10% deposit and 14–35 days of build time by frame. Refit quotes begin at 2,500 GT labour plus the new component cost and a partial trade allowance. A refit keeps the hull, name, crew, and compatible cargo and stores. A refitted rack starts empty. New hulls fitted at the yard ship with their initial load.

## One career through four ships

Normal Derelict, seed 1001, careful autoplay seed 5001 for the opening. The continuation used displayed contracts and public game actions from the same save. Ships, construction lots, rents, wages, fuel and supplies were paid from that career. Figures below reflect the tested career and seed.

| Day | Milestone | Result |
| ---: | --- | --- |
| 153 | Company proved its first regular route | Kittiwake and the retained Shoestring eventually reached 421,232 GT by day 331. |
| 335 | Third hull purchased | Far Errand cost 141,000 GT. |
| 354–361 | Rented shore operation | Hana Eskildsen and Vance Mahoney took logistics and dispatch. Far Errand delivered its first 32 metals. |
| 444 | Moved headquarters into the station | 57,986 GT recorded project spend and 113,877 GT cash on hand after the move. |
| 518 | Opened the private yard | 140,147 GT recorded project spend and 118,690 GT remaining. |
| 539 | Commissioned the light Kiln Watch | 208,000 GT, 20,800 GT deposit, 187,200 GT financed. Two local hires brought it to minimum crew. |

The first attempt to buy a fourth hull before the station let cash fall to about 22,600 GT during repositioning and repairs. The later purchase started from the working yard with 104,162 GT in operating cash on delivery. Two 35-day branches of that checkpoint compared holding the ship with letting the dispatcher find local work.

| Fourth ship policy | Completed jobs | Ship income | Ship operating costs | Ship operating net | Company cash change |
| --- | --- | ---: | ---: | ---: | ---: |
| Hold | 0 | 0 GT | 17,325 GT | −17,325 GT | −17,657 GT |
| Dispatch local work | 3 full, 2 partial | 37,237 GT | 22,390 GT | +14,847 GT | +19,602 GT |

The ship ledger covers the 35-day measurement and excludes principal, purchase and signing at commissioning. Both branches paid the same loan schedule and ended with 180,536 GT outstanding. The operating result gives an estimate of the fourth ship’s near-term contribution. The company result also includes the work of the other ships.

## Growth through the five-fleet charter

The staged test compares six policies at each size using the same starting hull lineup and a size-adjusted operating reserve. Purchases and staffing happen before cash measurement. The regional policy pays to reposition to five hubs. Cash change includes ordinary company outflows during the observation window. It is a measure of operations after acquisition.

| Hulls | Policy | Average company cash change |
| ---: | --- | ---: |
| 2 | Independent | +283 GT |
| 2 | Dispatch desk | −3,933 GT |
| 3 | Independent | −15,646 GT |
| 3 | Dispatcher with a working local formation | +19,147 GT |
| 4 | Two-ship groups plus an independent captain | +42,417 GT |
| 5 | Two-ship groups plus independent captains | −44,156 GT |
| 5 | Dispatch desk | +24,629 GT |
| 10 | Two-ship groups plus independent captains | +184,074 GT |
| 10 | Distributed bases | −97,068 GT |
| 24 | Large convoys | +398,190 GT |
| 25 | Large convoys | +293,661 GT |
| 25 | Mixed duties | +275,064 GT |
| 25 | Distributed bases | −251,040 GT |

The 342 scenarios covered every size from two to 25 hulls. All ran to the time limit with no recorded invariant failures. Group assignment, solo work, convoy sharing, patrol, survey, dockside reinforcements and delegated work use the live order rules. Three seeds at sizes 2–10 ran 45 days. Two seeds at sizes 11–25 ran 35 days. The results describe this mix of freighters, light specialists and escorts on the Cinder Belt workload.

Run the checks with Node.

```sh
node tools/run-tests.mjs
node tools/run-bot.mjs 365 6 careful normal derelict
node tools/run-fleet-growth.mjs 2 10 45 3
node tools/run-fleet-growth.mjs 11 25 35 2
```

## Audit findings

**Crew and fleet ownership.** One capable captain in a hull that already has paid work is a credible first step. Payroll makes idle escorts and premature delegation expensive. A two-ship convoy is easier to keep working in the tested region than several expensive hulls in one formation. A fifth hull can worsen the budget even when activity rises. Use contracts per ship-day and cost per completed delivery to decide where a refinery, charter or patrol can support another hull.

**Economy.** Construction materials, procurement, wages, loan service and station upkeep draw from the same company cash. Regular route quotes need the empty return, escrow and hired cover to reflect the real margin. Small firms can still be priced out. A multi-sector fleet needs a reliable local revenue source at each base. The distributed policy was especially sensitive to transit tolls, long repositioning and thinner job boards.

**Ship design and combat.** The side profile and stat preview give a readable picture of mass, layout and fittings. The design panel is still a long form, and the player has to infer which paid jobs justify a fit. Reactors, propulsion, armour, sensor condition and separate missile/drone stores give battles useful stakes. Fleet engagements still depend heavily on abstract rating and encounter rolls. The design screen should show whether the proposed hull can meet an actual job’s fit requirements, what it costs per leg, and how a damaged reactor changes its options.

**Supplies and retirement.** Fuel is already universal. Uncharted expeditions use food, water and a return reserve. The new probes, missile volleys and drones consume stores. Universal provisions for serviced voyages, gun ammunition and decoy cartridges need a second logistics pass. Older used hulls pick up more wear, and condition, depreciation and jumps reduce resale value. Selling or trading the ship is the current retirement path. Long-term lay-up and stripping an owned hull are separate features for a future maintenance pass.

**World and expansion.** The working atlas has 135 approaches in 24 regions. Kiln Anchorage proves the path from site lease to orbital infrastructure. Survey discoveries and local corridors currently use authored sites and persisted fixes. The next colony loop needs a generated candidate that commits its seed, survey data, roads to market, actual stock and rival claims. Give inhabited bases stock and work budgets for food, medicine, water, components and fuel. Tie production, unmet reserves and territorial disputes to the same shipping and reputation loop before lifting fleet caps.

## Browser and save checks

A browser session resumed the fresh day-354 checkpoint, verified the dispatcher and logistics officer, and saved new odds and margin settings. At day 518 the private yard rejected a 25-point draw on a 24-point reactor, accepted the 34-point Kiln plant, and saved the 37,500 GT deposit and delivery date of the custom ship Roundhouse. The repeat used a 390-pixel viewport and confirmed the order, balance and ready date after reloading with no browser console errors. This caught a save-validation bug that had treated the player yard as an invalid order location.
