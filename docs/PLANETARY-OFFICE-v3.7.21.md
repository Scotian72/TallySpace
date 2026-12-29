# Planetary office · v3.7.21

## Your first order

1. On the Bridge, select an inhabited outpost and open **Surface colony → Planetary office** above the land panel. New and migrated colonies begin under manual control.
2. Under **Governor**, open **Hire or promote**. Check the daily wage, signing cost and time between approvals. Choose a local candidate or a spare flagship crewmate.
3. In **Public works**, select **10k**, **One start** and **Housing**. Choose a company cash floor, then press **Delegate construction**. The governor waits for a serviced plot and resources. A standard housing order uses 6,400 Galactic Tallies, 12 metals and 6 parts. The remaining 3,600 GT stays available to that department until its next reset.
4. Check the proposal, latest approval and decisions log. Inspect the selected plot on the district map. **Take manual control** cancels future approvals. Previously funded jobs keep their progress. Pause groundworks separately if supplies are tight.

## People

Every planet offers two local candidates for each post. A local appointee charges a signing fee equal to seven days of salary and starts drawing a daily salary. A promotion has no signing fee. Salary is the greater of the post's base rate or the employee's shipboard pay plus 5 GT a day at appointment.

| Post | Skill | Effect |
| --- | --- | --- |
| Governor | Leadership | Starts at most one order every four days, three at 50 skill or two at 75 |
| Public works director | Engineering | Reduces delegated housing, solar, corridor and land fees |
| Industry director | Engineering | Reduces delegated mining and processing fees |
| Public services director | Leadership | Reduces delegated food, water, medical and clean air fees |

Directors are optional. Each five skill points save one percent of that department's delegated construction fee. Material requirements stay the same. Salary and signing fees are colony operating expenses. Fixed-cost forecasts include current officials' salaries. Future discretionary orders appear as proposals, outside the fixed-cost forecast.

Promotions transfer fit non-owner flagship crew while docked and between jobs. Resolve existing posts, notices, wage claims, training, flight duty or minimum crewing issues first. The post replaces shipboard pay and releases the berth. Crew keep their identity, equipment, experience, relationships and posting history. Promoted staff receive experience when they oversee approvals. Long careers still have retirement. A promotion or recall takes effect when ordered, without a simulated passenger flight. A returning employee needs an empty flagship berth. Bring people back and release local officials before relinquishing a claim.

## Limits

Each planet has three independent construction budgets that reset together every 28 days from settlement. A cap is permission to spend company cash at the time of an order. No cash is transferred when setting a limit. The limits range from 0 to 50,000 GT per department. Changing the cap or instruction, reloading, replacing a director or taking manual control never restores used allowance. A lower cap can halt a department immediately. The player retains manual purchasing authority.

The governor checks the higher of the local cash floor and the company's operating reserve. Directors lower the charged fee and the amount counted against the cap. Standard construction checks still apply. New buildings and corridors must leave two metals and two parts. Land fees start a separate [groundworks project](PLANET-WORKS-v3.7.20.md) with daily material draws. The governor waits during groundworks, shortages, insufficient habitat, arrears or station outages. No automatic demolition or transfer of land is authorized.

**One start** returns that department to Stop upon successful approval. **Repeat** keeps the order active across budget periods. Departments take turns, skipping blocked proposals. A fixed mandate lets you build ahead. **Local needs** allows the following responses within the same limits.

- Public works adds solar when power headroom falls below 3 MW, or housing when fewer than six beds remain after booked arrivals.
- Industry considers parts inputs, ore and existing capacity before selecting a machine works, arc smelter or shaft. Toxic air stops this automatic industrial expansion.
- Public services looks for haze, then low water, food or medicine. Scrubbers favour sites that reach the most pollution.
- New land and utility extensions always need their own instruction. A corridor adds missing services on an adjacent vacant plot. Industry avoids the landing hub and its neighbours, plus plots next to housing.

## Checks

All 820 checks passed with `node tools/run-tests.mjs`.

Run `node tools/run-tests.mjs --suites=GV` for eight scenarios. They cover old saves, payroll, internal promotion and recall, maintaining minimum crew, manual control, resetting allowances, discounted fees, two colonies acting independently, air quality, utility and tract authorization and invalid orders.

Offline Chrome was checked at widths of 320, 390 and 1360 CSS pixels. At 390, Brakka Stone moved from the flagship to governor, approved 6,400 GT of housing on A1, and retained the charge through reload. The player then hired a services director, set one-start authority, took manual control and recalled Brakka. The other widths exercised the local governor path. These tests used an established save and simulated viewports.

### 56-day comparison

The same established Lark Sluice save was run from day 44 to day 100. Each run posted Charter 01 to guard. The three delegated runs hired the same governor for 518 GT plus 74 GT per day. Caps were 10,000 GT for public works, 10,000 for services and 20,000 for industry per period. No manual resupply or construction followed. The figures below are cumulative construction fees across the test window, excluding salaries. They do not measure profit.

| Orders | Approvals | Capital spent | Final population |
| --- | --- | ---: | ---: |
| Manual, no purchases | None | 0 GT | 10 |
| One start each | Housing, farm, mine | 23,600 GT | 14 |
| Repeat | Housing, two farms, mine | 28,400 GT | 14 |
| Local needs, repeating | Mine, air scrubber, smelter | 35,600 GT | 10 |

All four ended with 100 health and no station arrears. No department exceeded its active limit. Needs-based expansion had the highest capital cost here. Its priorities do not optimize trading returns, retain residents automatically or guarantee a profitable colony.
