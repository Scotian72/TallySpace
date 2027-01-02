# Settlement ecology · v3.7.75

## Before founding a colony

Open **Bridge → Region map → System → Planet** at a charted settlement approach. The same botanical order appears on the linked moon or belt when that is the approach to the site. Only the 18 registered settlement approaches have ecosystems. A completed ordinary resource scan or deep survey does not block botany.

Stage a crewed ship at the frontier departure port. **Survey flora** shows its lead observer, projected duration, cash due immediately and estimated total cost. Reserve enough tank space for the return route. The team must deliver its samples. A recall, lost ship or withdrawal yields no field guide. Survey costs appear in the existing expedition ledger. These reports provide information and improved harvests, with no automatic cash award.

The campaign seed and each site's water and mineral profile determine the climate and four native species. A delivered survey identifies two species with a skill below 40, three at 40–64, and four at 65 or above. The actual lead at the end of fieldwork determines the result. Each report includes at least one safe and one hazardous plant. The team identifies the same plants whether the colony exists yet or is founded later. Each identified species yields one extra unit per harvest on that world.

## Managing the surface

Use **Frontier outposts → District map → Flora** and select a plot. The town map also shows the plants. An exclamation mark on the Flora layer identifies an imminent hazard. The field guide lists known plants, and the plot panel gives the next growth day. Existing saves get native stands on vacant land. There is no retroactive damage.

| Climate | Growth interval |
| --- | ---: |
| Glacial marsh | 5 days |
| Brine flats | 6 days |
| Wind-scoured scrub | 7 days |
| Basalt steppe | 8 days |

A shoot grows through two stages to maturity. Each cycle, mature wild stands can seed adjacent plots. Growth favours suitable terrain. A maximum of two new stands can spread per cycle, up to 48% of the open plots rounded down. New tracts can contain additional stands. The landing hub stays clear. Roads interrupt spread, and building a road or district removes existing vegetation. At 60 pollution or above plants decline instead, including contained crops.

| Field order | Cost and effect |
| --- | --- |
| Identify | 460 GT to identify that species locally, without the team harvest bonus. |
| Harvest | Transfer up to the available storage capacity and restart growth. A full store leaves the mature stand intact. |
| Contain | 280 GT and 1 part for a permanent fence around the stand. Stops spread and hazards, preserves regrowth. |
| Clear | 115 GT to remove the stand. Neighbouring plants may recolonize the land. |
| Plant | 720 GT and 1 part to start an enclosed crop of a known native species on suitable vacant land. |

| Plant | Base harvest | Risk near buildings |
| --- | --- | --- |
| Amber Bloom | 2 medicine | None |
| Saltgrass | 6 food | None |
| Snowcap | 5 food | None |
| Deepvine | 6 water | Drains 1 water |
| Glassleaf | 2 parts | Spoils 1 food |
| Lantern Moss | 2 medicine | Requires 1 medicine |
| Copper Lace | 2 parts | Costs 1 part |
| Ironroot | 3 metals | Damages habitat by 2. A staffed workshop can spend 1 metal if more than two are in stock. |

Risks apply to mature, unfenced plants next to buildings or the landing hub. Each type of risk strikes at most once per growth cycle. If supplies are unavailable the colony loses 2 health instead. Habitat integrity respects the existing 30% floor. The surface forecast simulates plant growth and losses on a separate copy. Harvesting and planting remain player orders.

## Verification

- Run `node tools/run-tests.mjs --suites=FLOR,DSUR`. Seven ecology tests cover distribution, surveys and reloads, spread, contamination, hazards, fences, harvesting, planting, road clearance, old saves, new land and all 18 return routes.
- In the matched range test, the standard Mule had tank capacity for 9 of 18 quotes. With Extended Tanks, all 18 were feasible and all 18 teams returned on seed 2197. Each scenario starts with a prepared frontier crossing and a staged crew. The upgrade was fitted at Arclight before staging. A bug in this trial let captains discharge crew in the wilderness. Discharges now wait for a proper berth.
- In a prepared Lark Sluice colony with a workshop at A4, the initial six stands grew to eleven. Across 25 days with replenished supplies, an exposed Deepvine at B4 caused five water losses. Fencing B4 prevented all five. Other plants could still spread. In the survey trial, the ship returned on day 65 with four identifications at a cost of 29,587 GT including fuel. A B4 harvest added seven water.
- Offline Chrome at 390 and 1480 pixels verified dispatch and field controls. The post-expedition browser stage used a separate save advanced by the game engine. Fencing, harvesting and reloading preserved the plot and its next growth stage.
- With `BOT_TERRITORY=cinder-veil` and `BOT_COLONY=1`, run `node tools/run-bot.mjs 180 3 careful normal classic`. Seven of nine funded trials reported flora harvests of 76–153 units. One company went bankrupt. These are prepared games with different ships. This is not a measurement of botanical survey payback.
