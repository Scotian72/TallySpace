# Asset profiles · v3.7.8

Open **Assets** or choose **Ship profile** on the Bridge. At phone width, look under **Menu & saves**. Choose an asset by name and registry or use the arrows to compare the same section across ships. Links in Ship, Fleet, HQ, the flight deck, mining, Crew and the design office open the relevant profile.

## Reading a ship

- **Overview** shows the vessel, captain, assignment, crew readiness, fuel, capacity, combat rating and individual compartment condition. A carrier links to the craft in its racks.
- **Equipment** shows weapons, armour, damage modifiers, ammunition, utility modules and supplies. An armour response of 68% means that armour type multiplies the incoming damage by 0.68 before the rest of the combat calculation. A compromised reactor can disable powered plating. Designed ships include the fitted components, named custom parts and power budget. The flagship also has a cargo manifest.
- **Crew** shows portraits, duties, skills, kit, fatigue, pay and arrears. Large hulls show the service and deck watches separately. A pilot in a carried craft is still on the parent ship’s payroll.
- **Record** shows hull age, damage, missions, repairs, log and book value. The operating account covers up to 28 days. It excludes purchase and financing. An embarked craft has no separate current operating account.

## Company property

HQ offices, company bases, frontier sites, colonies, shipyards, mining claims, outlaw posts and robot units use the same directory. Stations link to their colony and yard. The lifetime balance on station and colony pages covers the same site. Count it once. The directory also shows a pending salvage title or an open recovery case. A missing ship shows the known clue, never its undisclosed destination.

The directory reads the current session. No new simulation orders, save fields, time costs or bot rules are introduced. A launch switches the vessel from a rack to its own fleet entry. The registry follows the hull through recovery. Selling it removes it from the list. The selected page resets when a new career or save loads.

## Checks

Run `node tools/run-tests.mjs --suites=ASX` for the six profile tests. They cover the starting skiff, escaped names, a damaged and renamed Gull, 25 ships, support watches, a colony and yard reload, claims, office leases, robot sale and missing ship information. The 25-ship check compares the serialized game before and after inspecting every ship section, excluding the save timestamp.

The offline HTML ran in Chrome with networking disabled. A new 360-pixel career showed both founders on Lark. Five prepared saves at 1,280 and 390 pixels covered the Kittiwake, a mining patrol, carrier watches, a colony and a working station with a yard. In the Kittiwake save a Gull launched, appeared in HQ and Fleet, and returned to the rack. The directory held four hulls throughout. The yard link worked in both directions. Late-game checks used staged careers.

At 360 pixels a second browser pass checked the last ship of a 25-hull roster, wrapped from the last to first and back with Equipment selected, then opened a robot, an office and a missing-ship case in separate fixtures.

Full regression run with `node tools/run-tests.mjs` passed 739 of 739 checks.
