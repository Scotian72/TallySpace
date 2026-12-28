# v3.7.17 • The Bridge and battle damage

Start a Derelict career or continue an existing save. The Bridge shows your ship above a port-specific horizon. Hull integrity is the number on the ship window. The ship profile still gives you the complete system breakdown. Choose Regions to switch between profiles, ports, factions, news and companies.

## Reading the fight

The left side shows the friendly ship under fire in the last exchange. If an escort intercepted the salvo, its name and hull appear there and the flagship keeps a separate hull meter below. The right side depicts the lead hostile hull. For groups, the existing combat model resolves the opposing force as one contact.

Choose a tactic or let the captain handle the round. Incoming and outgoing impact effects depend on actual damage. The readout shows hull points lost in the last exchange and any system hit on the friendly ship. A simultaneous volley on the tactical plot can still land after the firing ship has been disabled. Watch captain runs one round at a time. Resolve fight goes to the result and shows the last exchange.

Scars reflect current integrity. Light damage leaves dark marks. Deeper damage exposes hot metal and critical damage vents sparks. Repairing the hull removes marks. Marks are illustrative and do not indicate the location of a particular subsystem. Use the damage report for that. A destroyed ship breaks apart and its loss report stays with the ship that fought, even after a change of command.

## Artwork and saves

- The opening uses the original Tessel illustration in assets/Tessel.png. The offline builder embeds it. Ship profiles, skies and portraits are generated locally.
- The 17 yard frames retain their individual outlines and fitted equipment. The starter skiff has a dedicated sprite. Flints and Gulls use top views.
- Crew keep their existing appearance seeds. The 32-pixel portraits cover humans, five nonhuman species and androids. Duty, equipment, morale, injuries and age can change the portrait. Procedural generation uses no campaign random draws. People can share features.
- The latest exchange is temporary. Reloading restores real hull and system values without replaying the hit. No save migration or balance change is required. Reduced motion suppresses combat animation.

## Verification

The full Node suite passed 797 of 797 tests. After further portrait variation, 49 targeted checks passed. The PIX tests cover portraits, damage thresholds, repairs, misses, last exchanges and a carrier screening a freighter.

Chrome checks used fresh starts and imported fixtures. The offline build opened at 320, 390, 768 and 1366 pixels. Founder identities persisted. A day-366 save opened on the Kittiwake. A seeded close-range exchange reduced the friendly hull from 83 to 72 and the raiders from 100 to 75. The drive also lost seven points. Another encounter destroyed the last skiff and left the founder alive ashore. A formation test with reduced motion showed the carrier screening a freighter. The web build also handled watching the captain, taking back control and resolving a fight.

One 320-pixel browser run with injected test storage displayed the starting values on reload. Two repeats at that size and five more reloads through the game's Import flow across three widths restored the correct post-hit values. Cause unconfirmed. These are desktop Chrome viewport tests, not physical-device tests.
