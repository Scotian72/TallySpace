# Tactical plot · v3.7.11

## The convoy exercise

Select **Plot tactical battle** in a flagship fight. The sixth offline practice save opens directly on the map. Try these orders before committing a round.

1. Choose Charter 04 and order it to hold. Ternwatch still protects Charter 01.
2. Select Ternwatch and tap the upper right of the map. Charter 01 is exposed because Ternwatch can no longer reach the screen zone. Choose **Auto helm** to restore the intercept.
3. Launch Flint 1 on an intercept. Select the flagship, tap a destination and choose **Target their drive**. Check both the firing sector and the incoming weapon. Choose **Execute round**.
4. Use **Replay** to watch that movement again. Change course or hand over with **Watch captain**. The next waypoint stays in place for one turn. **Resolve fight** uses the captain for the remaining rounds.

Plotting is optional. Entering the map puts the helm under manual control and commits the rest of that fight to tactical movement, including delegated turns. Quick orders outside the plot retain the earlier range model. Remote ships continue fighting on game days. A hostile group shares a single track, hull and weapons pool.

## Reading the board

The map uses local units with the origin at the upper left. Select a hull by number or roster button. Tap to plot, or enter X and Y. **Move whole formation** offsets every able hull by the same requested displacement. Ships with different drives and loads can fall behind. **Reset courses** clears waypoints and restores tracking without cancelling escort assignments.

- A solid ship is its present position. The next-position arrow shows its projected location and facing. The ring surrounds the point the ship would reach by coasting. Acceleration and braking use the same thrust budget. A damaged drive can take several rounds to stop. Disabled escorts coast. The map boundary limits travel.
- The firing sector depends on the mount and available ammunition. Each ship has its own range. Up to 250 units counts as close. Tracking aims at the hostile group within the ship’s turn limit. **Face course** turns toward the burn instead. Guns outside their arc hold fire. Drone attacks can still launch.
- The gold zone lies between the threatened hull and the projected enemy position. An eligible escort ordered to screen must reach it before firing. The healthiest eligible screen intercepts. Lateral movement reduces hit probability by up to 14 percentage points.
- Shots are committed before damage. A disabling hit cannot stop the enemy’s outgoing volley. Successful negotiation or escape avoids the exchange. If both flagships are disabled, your crew must stand down. Fuel, sortie exposure, injuries, missiles, drones and repairs use the existing combat rules. Ship movement uses an abstract thrust allowance. It does not deduct interstellar travel fuel.
- The latest exchange can be replayed until the next turn or reload. Playback is visual only and respects reduced motion. Positions, velocities, bearings, selected ship, one-turn waypoints, orders and the active wing survive a save. Older saves open in quick orders.

## Verification

The full test run passed 763 of 763 checks. The focused run passed all 38 checks after the replay and display changes. Use `node tools/run-tests.mjs --suites=TPX,CMDX,FB,BCD,RB` for the focused tests. Run `node tools/combat-trials.mjs --plot` for the 250 tactical encounters or omit the flag for the quick-order comparison.

Seeded Normal corvette, 83 hull against threat 53 raiders, seeds 1 through 25 for each policy. Wins include surrenders. The repeated close command is a fixed benchmark.

| Orders | Wins | Escapes | Draws | Defeats | Mean hull lost |
| --- | ---: | ---: | ---: | ---: | ---: |
| Always close | 24 | 0 | 0 | 1 | 35.96 |
| Suppress guns | 20 | 0 | 5 | 0 | 21.08 |
| Seek surrender | 20 | 0 | 4 | 1 | 21.04 |
| Press attack | 20 | 4 | 1 | 0 | 33.84 |
| Disengage | 0 | 25 | 0 | 0 | 3.80 |

With 44 hull against threat 85, seeds 26 through 50, all four captain policies invoked the 45% withdrawal limit and escaped 23 times, losing twice. Repeatedly closing lost all 25. These staged encounters measure the cost of aggression under specific conditions.

Chrome with networking disabled, using prepared saves at 1180 and 390 pixels wide:

- Imported the tactical practice save directly, shifted the whole formation, checked another ship’s offset, reset courses and launched and recalled a fighter.
- Verified an exposed freighter, restored its screen, launched a Flint and reloaded a queued course. The fighter hit the drive. Replayed the round, watched the captain, took over, then delegated the rest. The raiders broke off in round four and Flint 1 returned.
- Plotted the rescue approach on the narrow screen. The cutter surrendered in round five. The selected boarding party recovered the captives and reached the custody decision.
- A damaged corvette failed to break contact and lost in round six. Narrow-screen testing used desktop Chrome.
