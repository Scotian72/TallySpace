# Planetary works · v3.7.20

Open the selected outpost's **Surface colony** after the first settlers land. **Planet claimed** sits immediately above the district map. Existing colonies keep their districts and utility lines. They start with 24 open plots and clear air. Each planet has its own construction project, utilities, seams and pollution history.

Your claim covers the world. The filing race still applies before a claim is registered. The three payments below cover surveying and opening ground within your claim. Raids can damage the orbital station, interrupt a project and consume supplies. They cannot award a tract to another settlement. Formal recognition as a faction and interplanetary diplomacy remain future work.

## Expanding south

| Tract | Rows | Fee in Galactic Tallies | Workdays | Metals | Parts | Total plots |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Copper Terrace | G–H | 16,500 | 6 | 18 | 6 | 32 |
| Meltwater Flats | I–J | 28,500 | 9 | 27 | 9 | 40 |
| South Escarpment | K–L | 44,000 | 12 | 36 | 12 | 48 |

The company pays once, up front, subject to its cash reserve. Crews draw 3 metals and 1 part per working day after household bills. They leave at least 2 of each. A pause holds progress without refunding the fee. Shortages, habitat below 65%, an offline depot, station integrity below 55% and landing strip repairs stop work. Extend the [surface networks](COLONY-GRID-v3.7.19.md) across the new boundary once a tract opens.

**Fleet** shows construction cargo in orbit and inbound. Assign a staffed ship to supply the depot, post an armed guard or recall either. Orders still require travel, stores, fuel and an available captain. Construction increases the shuttle's target for metals and parts under local-first rules. Pausing imports still takes precedence. A breach during construction suspends work until three days after the attack. Repair costs 900 GT and five orbital parts for up to 24 points of integrity. Check the watch before a raid. An assigned ship can still be in transit or short on fuel.

## Industry and air

| Building | Construction | Production | Pollution per batch on site / next door |
| --- | --- | --- | --- |
| Arc smelter | 15,400 GT · 13 metals · 9 parts · 7 days | 3 workers and 5 MW turn 6 ore and 2 water into 6 metals every 2 days | 16 / 8 |
| Machine works | 14,600 GT · 12 metals · 8 parts · 6 days | 2 workers and 3 MW turn 3 metals into 6 parts every 2 days | 5 / 3 |
| Air scrubber | 7,800 GT · 8 metals · 6 parts · 4 days | 1 worker and 2 MW spend 1 spare water on a cleaning day | Removes 8 / 8 |

The mills wait for space for a full batch. A smelter holds up to 12 ore for processing. Pause it to release that reservation. Shaft mines add 14 / 7 pollution per lift, workshops 6 / 3 and foundries 18 / 9. Only real output produces emissions. The four neighbouring plots share the plume. A tile clears one point daily before production and filtration. Closing or clearing a plant leaves existing pollution in place.

Use **Air** to find the source. Haze at 30 stops neighbourhood growth. Toxic air at 60 on completed housing or the A1 landing hub costs two health per day colony-wide and affects approval. Overlapping filters can clean the same tile. They need live utilities and spare water above daily household demand. Keep heavy industrial neighbours away from homes even with clean air.

## Verification

- Full suite passed 812 of 812 checks with `node tools/run-tests.mjs`.
- Run `node tools/run-tests.mjs --suites=LW,UG,CL` for construction, mining, utilities and the colony economy. LW1–6 cover duplicate payments, all three expansions, save restoration and detached forecasts, a breach, material reserves, production, health, cleanup, new-tract utility connections, persistent extraction and a successful armed watch.
- Offline Chrome with networking disabled, at 320, 390 and 1360 CSS pixels. At 390, purchased land, advanced a shift, assigned a supplier, paused and reloaded, resumed and ordered a smelter. A staged industrial town exercised the air overlay, production controls and guard assignment. A separate replay repaired the breached station from 70% to 94% for 900 GT and checked that insufficient orbital parts block repairs.
- Browser and simulation checks used established saves. No new career or physical handset was used. The industrial screenshots use prepared districts and pollution levels to illustrate all colours.

## One ship, three orders

Replay of an older Lark Sluice colony save from day 44 through day 99. Each run funded the next tract as soon as possible. Other arrangements in the save continued. No manual restocking or station repairs during the comparison. These figures describe three branches of one save.

| Order for Charter 01 | Copper Terrace opened | Meltwater Flats opened | Day 99 | Breaches |
| --- | ---: | ---: | --- | ---: |
| Unassigned | 58 | — | 8/9 workdays on the second tract | 2 |
| Supply | 67 | — | 5/9 workdays on the second tract | 2 |
| Guard | 59 | 74 | 3/12 workdays on the third tract | 1 |

Charter 01 held against Red Winch Recovery on day 59. Bent Rail Salvage broke through on day 82. Both unguarded stations needed repairs by the end. The guarded station still needed provisions. All three retained their claim. In separate supplied tests all 48 plots opened, and a shaft on G1 produced 12 ore on its first lift.
