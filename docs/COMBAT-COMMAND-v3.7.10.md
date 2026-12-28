# Combat command · v3.7.10

## Try a handoff

Open **HQ → Combat orders**. Set ship combat to **Watch captain**, allow one craft to screen, and leave boarding on **Manual**. In a cutter rescue, watch the first exchange. Select **Take control** to stop the next round, change escort orders, and hail the cutter yourself. You can hand the fight back at any time. If the pirates surrender, select **Review boarding**. Check who can stay behind to fly your ship, choose the team and weapons, and decide whether the odds justify crossing.

| Mode | Flagship | Captors’ cutter |
| --- | --- | --- |
| Manual | Choose each tactic. Manage escorts, drones and sorties. | Pick up to three fit people, choose weapons or break off. |
| Advise me | Read the proposed tactic and its rationale. Approve one round or issue your own order. | Inspect the captain’s team, weapons, chance and injury exposure alongside your own selection. |
| Watch captain | Four seconds before each round. Take control or issue a direct order to interrupt. | Eight seconds before crossing. Take control to edit the party or break off. |
| Resolve instantly | Play the remaining rounds immediately. | Send the team immediately if it meets the requirements. |

**Resolve fight** follows the boarding order independently. With instant boarding enabled, the same click can commit both actions. Set the boarding risk floor and gear before enabling instant boarding on a live case. A below-limit team holds for you. A decision to delegate does not authorize lethal overcharge, prisoner disposition or scrapping the prize.

Combat takes place at long or close range in up to eight exchanges. Manual boarding controls the party and its approach. Once a crossing begins it resolves in one action. There is no deck-by-deck movement. Boarding here applies to disabled rescue cutters. Other surrender, prize and salvage encounters keep their existing rules.

HQ choices persist. Contact overrides expire with that encounter. Hidden browser tabs suspend the watch countdown. A reload restores the mode and begins a fresh countdown for any waiting action. Existing careers start with manual play. Save format remains v3.

Remote formations carry on by game day. In **Fleet** choose the standing combat order, the lead hull percentage to attempt withdrawal, and individual ship orders. Use Fleet radio for intervention and dispatch. The remote limit defaults to 35%. The flagship defaults to 45%. Neither threshold guarantees escape.

## Resolve and verify

Both speed settings run the same actions. `src/engine/CombatCommand.js` picks from live, enabled tactics and quotes real teams against the cutter. The flagship's best command watch advises. Boarding compares fit crews ranked by skills, marine experience and engineering. Surge is optional and can damage salvage. Previews and order changes do not roll dice. Only an actual launch spends gear or exposes crew. The browser schedules watched actions and saves after each round. The captain's log records delegated round numbers, including gaps where you took over.

The full `node tools/run-tests.mjs` run passed 755 of 755 checks, including 11 new command checks. Run `node tools/run-tests.mjs --suites=CMDX,FB,BCD,RB` for command, formation, boarding and remote regressions. Run `node tools/combat-trials.mjs` for 250 matched encounters. The script uses the Normal test corvette with seeded companions. Each order faces the same 25 raider encounters in each group. “Always close” repeatedly selects the manual close tactic. It is a deliberately rigid benchmark. The table separates enemies that ran from those that surrendered.

### 83 hull, threat 53, seeds 1–25

| Order | Enemy ran | Surrender | Escaped | Draw | Defeat | Mean hull lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Always close | 13 | 9 | 0 | 1 | 2 | 26.12 |
| Suppress guns | 1 | 14 | 1 | 9 | 0 | 17.28 |
| Seek surrender | 0 | 16 | 1 | 8 | 0 | 16.04 |
| Press attack | 13 | 5 | 3 | 3 | 1 | 23.96 |
| Disengage | 0 | 0 | 25 | 0 | 0 | 3.24 |

The initial suppression rule produced 22 draws in these 25 cases. Switching off suppression earlier and offering terms late reduced that to nine. Seeking surrender performed slightly better here. Pressing the attack won more fights outright and cost more hull.

### 44 hull, threat 85, seeds 26–50

All four captain objectives hit the 45% withdrawal limit immediately. Each escaped 23 times and lost twice, averaging 2.92 hull lost. Always closing lost all 25 fights and averaged 27.52 hull lost. These are staged fights with one hull and one enemy type. They do not measure career survival.

### Offline Chrome checks

- Desktop convoy at 1200 pixels. Approved one recommendation, watched one round, took over and reloaded. The fight stayed on round three. Fired manually, then delegated the remaining rounds. The enemy surrendered in seven rounds for 2,975 GT.
- During a watched convoy fight at 390 pixels, issued a direct gun order. The timer stopped at the next round. Changed the objective to disengage and delegated again. The convoy escaped on round three and its contract was disrupted.
- At 390 pixels, stopped a boarding countdown and sent the manually selected team. Verified custody. Separately let the timer expire and checked that the team secured the cutter.
- Ran both stages instantly, recovered three crew and chose to release the pirates. A different random state failed the crossing, injured two boarders, killed two captives and left one missing. A 64% proposal stayed on hold against a 90% minimum beyond the countdown.
- Imported a 27% hull corvette under attack. Its escape failed and the crew lost the fight. Changed a remote fleet's retreat threshold to 75% and dispatched relief in a separate distress case.
- Browser tests used prepared saves with networking disabled. Phone checks used a narrow desktop browser viewport.

## Design references for the next pass

Start with a one-turn course preview. [Deadlock’s formation projections](https://forum.slitherine.com/viewtopic.php?t=92059) suggest showing the whole convoy’s next positions and letting the player adjust an escort separately. [ΔV’s thrust model](https://store.steampowered.com/app/846030/DV_Rings_of_Saturn/) suggests showing where a loaded ship can stop on its available fuel. Use [NEBULOUS’s radar and electronic warfare](https://store.steampowered.com/app/887570/NEBULOUS_Fleet_Command/) as inspiration for uncertain contacts and jamming. For boarding, [Door Kickers](https://store.steampowered.com/app/248610/Door_Kickers/) suggests a paused route planner that shows how the party will reach the captives and get them back to the airlock.
