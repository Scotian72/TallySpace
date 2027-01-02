# Exploring a system · v3.7.73

Choose **Bridge → Region map → System** at your current stop. Select **Planet**, **Moon** or **Belt** in the illustration. You can inspect other systems from afar. Flights launch only where your flagship is present. These are local round trips, so you return to the same chart location. Uncharted regions still require discovery.

| Order | Cost | Result |
| --- | --- | --- |
| Crew survey | 1 day, 3 fuel at a planet or 2 elsewhere | The best available researcher/navigator maps a deposit. Sensors must be at least 55%. |
| Launch probe | 1 day, 1 fuel, 1 probe | Requires powered equipment and sensors at 35%. Finds 3 more units than an equivalent crew survey. |
| Collect | 1 day and 1 fuel | Recover up to 12 units into free hold space. The report tracks depletion. |
| Place instruments | 2 fuel and 1 part | Certify a frontier candidate using the existing expedition system. |
| File claim | 6,500 GT with operating reserve protected | Register a project. Open Frontier outposts to arrange construction. |

Regular daily expenses and events still apply. The flight checks fuel and days of supplies for the frontier return trip before you leave. Daily frontier consumption still draws water from the hold. A local bid is the current market price per unit, before costs. It can change by the time you collect or sell. The log reopens old reports without moving your ship.

There are **169 chart locations** with **507 survey targets**. Each seeded deposit yields water or ore, with the survey lead contributing 70% research and 30% navigation to the skill score. Only the first survey earns experience. For sustained extraction use the separate industrial claims under Belt. Filing a frontier claim still uses the 18 existing sites across seven regions. Six are linked to planets, eight to moons and four to belts. There is one building site per registered approach. A belt claim represents a staging site for the existing outpost, orbital station and colony chain. Settled ports offer resource flights only. The previous expedition survey option still works.

**Try Silt Basin** in Cinder Veil after opening the crossing through Survey leads. Survey the planet and check who is approaching. A paid, staffed outpost there makes one water per day and uses one, with 30 metals needed for construction. Compare it with a drier approach or a productive moon before committing. Rivals can file first.

## Verification

The five test shards passed 261 checks each, 1,305 in total.

- Run `node tools/run-tests.mjs --suites=ORBS,ORBT` for the nine focused tests. These include local launch and sensor restrictions, probe consumption, depleting a deposit in stages, a full hold, invalid reports, save compatibility, return reserves, claims and losing the site to a rival.
- In offline Chrome at 390, 1280 and 1480 pixels, a fresh Normal Derelict skiff (seed 123) surveyed all three Hollow Drift bodies. It collected 12 ore on day 4, reached day 5 with 36 fuel from 44, then reloaded with 13 ore remaining. A separate prepared expedition at Silt Basin placed instruments, paid the filing fee, reloaded the project and opened Frontier outposts. This checks the handoff to construction, not a full fresh career through colonization.
- Run `node tools/run-bot.mjs 90 3 careful normal derelict` with and without `BOT_BODIES=1`. Across nine starts per group, all reached day 91. The survey-first policy mapped 121 bodies and recovered 456 units. Average closing cash was 16,870 GT versus 32,270 GT without that policy. One survey run ended at −634 GT. These are closing balances, not profits attributable to individual deposits. The exploratory bot tries all three bodies and a belt pickup at eligible stops. The extra days change subsequent opportunities. It does not optimize resale or value long-term settlement sites.

## Save and art

`BodySurveys.js` derives geology from campaign seed, stop ID and body type without using simulation draws. The optional v3 save field `bodySurveys` stores day, lead, method, skill and recovered quantity keyed by location and body. Existing instruments, rival timers, filing fees and construction stay in the territory and outpost records. `BodySurveyPanel.js` presents the reports and `WorldArt.js` draws the pixel landscapes offline. No new factions, species or political histories have been assigned.
