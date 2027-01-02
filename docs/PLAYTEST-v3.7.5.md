# TallySpace v3.7.5 playtest

## What to try in the first session

Start a Normal Derelict career. At Hollow Drift, open Crew and compare the founder and friend. Check the payroll and repair plan before buying anything. Choose a focus, give a fault tracer to the person doing engineering work and compare a contract under two different leads. Check the effect on the working skill and on the actual job odds. Download a save before trying a riskier plan.

Recover the Petrel or keep struggling with the skiff. On the Bridge, open Company record. In a yard, compare the Beacon and Pathfinder on exploration work, then compare the Mule and Leviathan on the same freight job. Check the return leg. Try taking a contract with a positive full payment but a negative average result. A captain can be successful on the job and still lose money.

## Build plan and scope

1. **Crew and service, v3.7.4.** Evaluate a recruit’s costs and working contribution, give credit to specialist watches and make skill and command qualifications visible.
2. **People, ships and money, v3.7.5.** Tie gear to a person. Give wrecks a real choice between a company asset and immediate cash. Show the ship’s fittings, the projected result of each kind of settlement, a delay scenario and the cost premium over a cheaper hull.
3. **Career recognition, started in v3.7.5.** The Bridge and Finances now track eight independent paths. Extend the record with retirement and succession. Compare actual company outcomes over several years including repairs, replacement, training and casualties. Improve the combat plot, regional identity and station floor plans.
4. **Offline playtest, first candidate in v3.7.5.** Test the opening, a salvage sale, company expansion and save transfers. Gather player feedback on how long it takes to find the next action, when the first regretted purchase happens, and which expeditions feel worth repeating. A production release still needs real device testing, long-run career comparisons and a final art review.

## Founder and crew

- Jobs, service watches, courses, mentoring and practice build skills. Job XP starts from 22 for success, 12 for partial and 6 for failure. Role, lead duty, job type, challenge and modifiers change that award. Each level after the first adds two percentage points to the normal effectiveness multiplier. Level 10 takes 8,585 cumulative XP. The founder draws no wage.
- Training at berth sets the founder’s next level-up skill. It can change every 14 days. Follow duties restores automatic selection. A chosen focus adds 2, 4 or 6 effective skill points before multipliers at levels 3, 5 and 8 respectively. Switching focus moves the active benefit. Earned base points stay. Training cannot break the personal skill ceiling.
- On the long calendar, routine job XP after level 3 slows to 55% at level 4, 24% at levels 5–6 and 10% at 7+. A new duty through its fifth successful completion and harder work add back part of that rate. The rate caps at 100%. Classroom XP, command credit and skill practice are separate. Compact campaigns retain their previous pace.
- One kit and one suit per person. The founder, friend and paid crew can wear items. At berth, open Company locker in Crew, then Equipment on the individual card. A fleet ship must meet the flagship. An exchange returns displaced equipment to the locker. Active gear changes the working skill or modifies fatigue gain or injury time. It cannot raise the trained base attribute used for command qualification. Return valuable kit before releasing staff.
- Six retail items cost 1,650–2,600 GT. Six rare pieces sell for 11,900–16,500 GT at a funded shipyard, drawing down the local used-hull buyer’s cash. Rare tools trade a stronger skill for a penalty in another. For example, the Kiln diagnostic iris trades four navigation points for thirteen engineering points or sells for 13,400 GT. The rescue exosuit halves normal injury duration but increases daily fatigue gain by 12%. Injury duration rounds to at least a day.
- Saved portraits keep the same identity. Role colours, clothing, goggles, visors, tool displays, suits, injury, rank, age and specialist details change the presentation.

## Chance and consequences

| Choice | What determines the outcome |
|---|---|
| Contract | Skill, leadership, readiness and risk give 12–95% full success. Up to the next 20 percentage points are partial. The rest fail. Ordinary partial results pay 55% of base. Success-only deals and warrants can pay nothing. |
| Mining and Salvage Lead | Full success can add up to 50% or 60% respectively on ordinary terms. Client funding limits still apply. |
| Prospecting | A full success on ordinary terms has a 25% strike chance for a 120% increase, subject to funding. Quotes exclude this windfall. |
| Wreck lockers | The displayed cut must succeed first. A successful cut has 32% standard, 8% rare and 60% no personal item. A failed cut costs two hull. |
| Machinery | A successful cut has 12% standard, 4% rare and 84% no personal item. More material, a day of delay and five hull at risk. Successful company tug strips use these rates. Collect at the recovery port. |
| Illegal work | Current heat and destination security can trigger a boarding fine on arrival before job settlement. Smuggling failure can add 30% of base pay as a separate fine. The contract estimate includes normal heat decay and expected fines. Security changes, extra incidents and repairs remain uncertain. |

A cut consumes that wreck even if the recovery fails. Each site uses an independent seeded equipment roll. Viewing the quote or reloading the same wreck does not redraw it. In 10,000 synthetic site IDs, 827 locker rolls and 410 machinery rolls produced rare gear. These figures exclude failed cuts. Stripping registered hulls still attracts heat.

## What the company record measures

Full contracts, including eligible fleet settlements, count in their own discipline. Public rescues count toward security, successful cuts and tows toward salvage, and filed crossings toward survey. Claim sales convert every 48 ore to one mining point, protection collections every 3,000 GT to one shadow point, and on-time frontier deliveries every 24 units to one frontier point. Partial quantities carry forward. Contract failures do not earn a point. Jobs can overlap across a career without selecting a class.

First calls needs three points. Established needs twelve over at least 90 days. Legacy needs 36 over at least 365 days. A later qualifying action must cross the time threshold. The record grants recognition only. It does not create cash or block another job. Existing saves begin recording these achievements from upgrade. The original financial score and the internal opening-win flag remain for compatibility.

## Shipyard and freight audit

Run `node tools/yard-audit.mjs 3 --compact` for the original matched comparison. At 400,000 GT the Leviathan led 9 of 12 profitable bounty offers before the pricing change. On the same offers afterward, Breakwater led 12 of 13 and Flag Picket led one. The Leviathan still led 24 freight quotes, with Mule leading 20. Ordinary specialist pay for designed ships now values fitted sensors, laboratories, probes, scouting berths, batteries, support bays and endurance. The tiered Petrel has a design and therefore earns the fitted specialist rate. Its basic sensors and light weapons matter. Ships without a design, including the original skiff, and fixed sponsor terms retain their own rates.

Run `node tools/yard-audit.mjs 10` for the tiered funding and clearance pass. The harness uses prepared post-rescue states with 60 reputation, local recruits and generated boards at 25 yards. It checks local presets against the same jobs. Of 11,200 candidate quotes, 1,792 hit a funding blocker. At a 250,000 GT purchase limit, 326 of 1,050 offers had a positive best daily margin. At 400,000 GT that rose to 510, and only 315 of those best fits remained positive with two extra days of payroll and docking and 25% dearer fuel. One million GT did not improve that count. The Beacon still led all 137 profitable survey comparisons. The Pathfinder led 39 of 40 scouting comparisons. These are indicative hire and empty-return quotes. They do not simulate a fight, a repeatable contract, a completed purchase or an insured capital fleet.

Run `node tools/run-mill-freight.mjs 12` for 72 staged freight attempts. Six company assignments were unavailable. The other 30 landed all contracted cargo but 20 arrived at a station already out of food. The pantry warning flagged all 20 in this controlled test with no further food shipments. Landing estimates matched 29 of 30 company jobs and 36 of 36 hired jobs. Median recorded costs were 23,219 GT aboard company ships versus 2,965 GT with an outside carrier. Company costs include existing payroll. The station made 80 parts across awarded company runs and 848 across outside runs. **The private mill route is still a poor choice in this scenario.** The new warning uses current orbital food and full operating demand. It cannot predict additional shipments or local production. A follow-up needs comparable routes, backhauls, deadlines and fixed versus incremental cost.

## First-year results


Run `node tools/field-trials.mjs 10`. These are 80 fresh Normal Derelict starts on the long calendar. The same ten world and bot seeds run with four contract filters and two starting decisions. The founder has a dockside engineering background and the friend is an engineer. In each pair one founder buys a kit and selects its discipline on day one. The other uses normal duty training without a purchase. Incidental trade, travel, rescues and fleet work remain possible. The recovery filter includes mining, Scrapping and Salvage Lead. This compares policies, not isolated item effects. Different decisions change later RNG consumption.

| Job filter | Day-one decision | Healthy at day 366 | Median cash GT | Median net worth GT | Median founder level |
|---|---|---:|---:|---:|---:|
| Mixed | Hold cash | 10/10 | 587,509 | 799,897 | 6 |
| Mixed | Command and slate | 10/10 | 569,282 | 849,015 | 6 |
| Survey | Hold cash | 10/10 | 451,755 | 673,377 | 6 |
| Survey | Navigation and sextant | 10/10 | 411,670 | 630,783 | 6 |
| Recovery | Hold cash | 10/10 | 629,833 | 842,783 | 6 |
| Recovery | Engineering and tracer | 10/10 | 596,072 | 817,591 | 6 |
| Outlaw | Hold cash | 8/10 | 59,052 | 258,406 | 6 |
| Outlaw | Tactics and visor | 8/10 | 59,531 | 261,951 | 6 |

Healthy means nonnegative cash, no unpaid wages or default and enough fit crew at day 366. Values are rounded to whole GT and include early losses at their stopping day. These are balances, not profits. Net worth uses the existing ship resale calculation and excludes personal kit value. Every career was reloaded at the end. The bot reported zero invariant violations.

- All 80 recovered the Petrel. All four bankruptcies were outlaws, on days 213, 272, 292 and 293. Starting gear plus focus finished ahead on cash in 22 of the 40 pairs. This is a small matched sample, not a player win rate. The opening and three non-outlaw filters were forgiving for this bot.
- An earlier run before veteran pacing had median founder levels of 7–8. The final pass reached 6. Check years two through five before slowing it further.
- Before the bot considered destination fines, 18 of 20 outlaw games survived and median fines were 174,652 and 180,173 GT. With fine-aware scoring, median fines fell to 142,424 and 154,233 GT but only 16 survived. Lower fines alone did not solve the outlaw business problem. Investigate whether holding out for a better job costs more payroll than a low-margin crossing.
- For a controlled skill check, use the staged New Canaan wreck, seed 18. A successful locker cut provided an iris. With the founder leading at risk 50, equipping it took engineering from 52 to 65 and navigation from 52 to 48. Scrapping odds rose from 56% to 62%, while Survey fell from 56% to 54%. These are same-actor forecasts. Selling it instead returned 13,400 GT to the player, drawn from the yard.

A separate compact-calendar comparison used `node tools/run-bot.mjs 365 3 careful normal derelict` and the same command with `reckless`. These use public work and three friend specialties. Eight of nine careful and two of nine reckless companies survived. All 18 recovered the ship. A previous development pass had nine careful and five reckless survivors. The final compact runs were harder. The careful loss was a security-friend start on day 258. Recheck that cohort with more seeds before drawing conclusions about its viability.

## Checks and portability

- `node tools/run-tests.mjs` passed 718 of 718 tests. The new EQ cases include training, finite buyer funds, remote exchange, custody, save restoration, failed recovery, specialist pay, career timing, identity and fine forecasts.
- Generate the desktop build using `node tools/build-offline.mjs ../TallySpace-Offline`. The script packages local modules with browser-native imports. The local playtest ZIP also includes two optional prepared scenarios and one day-366 bot career. Generated game files and test saves stay outside the repository.
- Chrome with networking disabled opened the new campaign, equipped the friend, exported a save and imported it into a second profile. At 1280 and 390 CSS pixels, the staged wreck yielded a rare item, the locker sold it, and training and personal gear survived a reload. A separate real import survived 12 successive reloads. A previous harness that injected an old save on page initialization once showed an old state after reload. Replacing injection with the game’s actual file importer did not reproduce that result. Download a backup before moving the file or importing. Browser storage can be tied to the exact file location.
- Verified the ZIP by extracting and hashing all five files. The extracted game also showed both Patrol and smuggling fines in a staged high-heat job. This was desktop Chrome on Windows, including phone-width emulation. Physical phone installation, a second machine and other browser engines remain untested.
- Browser bounds checks covered 1,054 frame/component drawings, including combinations that a yard would refuse. None extended outside its view box. There are still strong similarities between ships on a shared frame. The visual scope here is the hull fittings, crew portraits, company badges, risk display and comparison layout.

Local Node microbenchmarks used the median of five warmed batches, comparing a New Canaan yard quote and a three-miner save. The quote went from 2.131 ms to 0.898 ms. Save snapshot plus JSON serialization went from 3.585 ms to 2.548 ms. Component lookups reuse catalogue rows, and the market snapshot now copies each mutable station row directly. These figures exclude rendering and browser storage writes and can vary with machine load.
