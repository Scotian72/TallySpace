# TallySpace v2.1 Audit

A critical pass over the whole program (engine, saves, UI, balance, tooling),
done before anyone plays v2.0 in earnest. Each finding has a triage level and a
status. **Fixed** means changed in v2.1 (or v2.2, where marked) and, where possible, pinned by a test in
`tools/run-tests.mjs` (the `A1`–`A21` tests, plus `S`, `R` and `F` tests for v2.2). **Partly** means improved but not
finished. **Open** means found but not done yet; the reason is given.

| Level | Meaning |
|---|---|
| **P0** | Critical: corrupts a save, loses the player's game, crashes, or wins/loses the game by accident |
| **P1** | High: an exploit or broken rule that changes how the game is played, or a large imbalance |
| **P2** | Medium: a wrong or missing rule, a misleading screen, a smaller imbalance, a leak |
| **P3** | Low: polish, accessibility, dead code, docs, content depth |

## How the audit was done

- Read every engine, data, UI and tooling file.
- Probe scripts (kept out of the repo) played 4-year careers with the bot and recorded crew levels,
  effective skill, wages, morale, loyalty, save size, log sizes and job mix. They also fed hostile
  saves to the loader and tried each suspected exploit directly.
- Browser pass (Playwright) for the UI fixes: shore leave once a day, payment validation, locks
  in transit, dialog stability, Escape, reload/resume, two-tab detection. No console errors.

**What the probes found before the fixes (v2.0, careful bot, 4 years):**

| Measure | v2.0 | v2.1 |
|---|---|---|
| Crew levels | 9–20, no cap | capped at 10, reached around day 360–660 |
| Best effective skill | 142–157 (above the 100 scale) | 100 max |
| Highest crew wage | 623 GT/day (5% compounding per level) | 352 GT/day (4% of hiring wage per level, flat) |
| Average morale | 96–100 for every crew | 73–91 for a well-run ship |
| Loyalty | 100 for everyone | still high on a well-run ship; natural growth stops at 90 |
| `payLoanExtra(NaN)` | **won the game** and set cash to NaN | rejected |
| Transit events on the arrival day | 24 of 161 (15%) | 0 |
| Hostile saves that loaded | 7 of 8 | 0 (rejected or safely repaired) |

Balance after the fixes (careful bot, 730 days, 6 runs per ship). On Normal, 16 of 18 runs
paid the ship off, with the payoff grade usually B and occasionally A. On Easy, 18 of 18 paid
off. On Hard, 13 of 18 paid off and 5 runs were lost. Reckless play still loses more often
and scores lower.

---

## P0 — Critical (15 found, 15 fixed, 0 open)

| # | Area | Finding | Status |
|---|---|---|---|
| 1 | Loan | `payLoanExtra(NaN)` slipped past every check: cash and balance became NaN, `NaN > 0.5` is false, so the game declared the loan **paid off** on day 1. | **Fixed** — amount must be a finite number above 0 (A1) |
| 2 | Loan | Zero, negative, string and infinite payment amounts gave misleading messages or odd results. | **Fixed** (A1) |
| 3 | Save | A save with no ships loaded and crashed (`crewCount` of undefined). | **Fixed** — rejected with a message (A2) |
| 4 | Save | A non-numeric cash value loaded and spread NaN through every number. | **Fixed** (A2) |
| 5 | Save | A ship at an unknown location loaded, then crashed on the next day tick. | **Fixed** (A2) |
| 6 | Save | A negative or non-integer day loaded and broke loan and quarter timing. | **Fixed** (A2) |
| 7 | Save | A save with no crew loaded as an empty company. | **Fixed** (A2) |
| 8 | Save | A voyage to a system that doesn't exist loaded, then crashed on arrival. | **Fixed** (A2) |
| 9 | Save | An invalid loan balance loaded as NaN. | **Fixed** (A2) |
| 10 | Save | `__proto__` / `constructor` keys in a save reached `Object.assign`, which can swap a crew member's prototype (methods vanish, the game crashes). | **Fixed** — keys are stripped while parsing (A3) |
| 11 | Save | A save with no founder (or two) broke the "founder retakes command / never quits" rules. | **Fixed** — repaired to exactly one founder (A3) |
| 12 | Save | Out-of-range morale, fatigue, loyalty, skills and compartments loaded as-is. | **Fixed** — clamped on load (A3) |
| 13 | Save | A contract with no voyage could never resolve. | **Fixed** — cleared on load, listed as a repair |
| 14 | Data loss | **Import** silently replaced the game in progress. | **Fixed** — asks first, says which day each game is on |
| 15 | Data loss | The same company open in two tabs: each tab's autosave overwrote the other. | **Fixed** — saves carry a tab id; the other tab stops and offers a reload |

## P1 — High (22 found, 20 fixed, 2 partly, 0 open)

| # | Area | Finding | Status |
|---|---|---|---|
| 16 | Events | 15% of transit events fired on the arrival day. The ship docked and the contract resolved in the same tick, so "lose a day" options cost nothing and the dialog said "en route" after docking. | **Fixed** — transit events only fire with more than one day left (A4) |
| 17 | Exploit | Fly a job in LOW mode (cheap fuel, rested crew), switch to HIGH the day before arrival, collect HIGH's +10% pay and the +8% Emergency Delivery bonus. | **Fixed** — mode is locked from launch to docking; pay and odds use the launch mode (A5) |
| 18 | Exploit | Switching mode mid-flight changed fuel burn and fatigue without changing the ETA. | **Fixed** (A5) |
| 19 | Exploit | Shore leave could be bought several times in one day to wipe fatigue and max morale. | **Fixed** — once a day, saved with the game (A6) |
| 20 | Rules | Recruits could be hired mid-lane, in deep space. | **Fixed** (A7) |
| 21 | Rules | Crew could be fired mid-lane. | **Fixed** (A7) |
| 22 | Rules | An injured crew member could be made captain (and command at 40% effectiveness). | **Fixed** (A7) |
| 23 | XP | No level cap: crew reached level 15–20 in four years. | **Fixed** — cap at level 10 (A9) |
| 24 | XP | Effective skill went past 100 (142–157 measured), making every check and contract a near-certainty. | **Fixed** — skill counts to 100 on the job; levels add +2% effectiveness each (was +3%) (A9) |
| 25 | XP | Late levels gave full skill gains even at 90+ skill. | **Fixed** — smaller gains above 75 and 85 (A9) |
| 26 | Economy | Level raises compounded 5% a level: a crew member reached 623 GT/day, 3× their hiring wage. | **Fixed** — +4% of the hiring wage per level, flat; old saves are rescaled (A9, A10) |
| 27 | Morale | Morale drifted to 100 for everyone (an upward-biased random walk plus a rested bonus), so the morale penalty and quitting never happened. | **Fixed** — morale now settles toward a resting point set by loyalty and rest (A11) |
| 28 | Loyalty | Loyalty only ever rose (events) and was 100 for every crew member by year two. | **Partly** — loyalty now follows morale and can fall; on a well-run ship it still climbs high, which is fair, but day-to-day growth stops at 90 |
| 29 | Species | Species role bonuses (avian navigation, rock-based damage control) never applied: no caller passed a role. The amphibian "off-role" bonus applied to everything. | **Fixed** — contracts, events and fuel use the skill's role (A12) |
| 30 | Crew | "Best crew for the job" was picked by raw skill, ignoring exhaustion and species. | **Fixed** — picked by effective skill |
| 31 | Money | Severance could push the company past its overdraft limit and start the bankruptcy clock. | **Fixed** — blocked with a message (A8) |
| 32 | Save | The log was 500 lines in memory but 300 in the save, so a reloaded game didn't match the one you saved. | **Fixed** — one limit (400) for both (A15) |
| 33 | Save | v2.0 saves with runaway levels and compounding wages. | **Fixed** — normalized on load (A10) |
| 34 | Score | In free play the career score grew without limit; the grade stopped meaning "how well you paid off the ship". | **Fixed** — the grade at payoff is stored and shown in Finances (A18). The running score still grows (see 35). |
| 35 | Balance | Free play snowballs: 0.4–1.1 million GT after two years, 1.3–3.3 million GT after four. Nothing late-game costs money. | **Partly (v2.3)** — fleet ships (v2.3) give free-play money a long-term use: each costs 100,000 GT or more, carries a daily payroll and pays back in about a year. Cash still grows for a careful player. Before that, the Shipyard (v2.2) was a large late-game sink: bigger hulls cost 160,000–420,000 GT, used ships trade in at 60% of a depreciating book value, and a new loan comes with them. Careful bots now spend most free-play money on one or two upgrades and earn more with them. A fleet (more than one ship at once) would close it. |
| 36 | Balance | Reputation hits 100 in every long career, so tiers stop meaning anything. | **Fixed (v2.2)** — gains are halved from reputation 60 and quartered from 80, and reputation above 50 fades by 1 every 10 days. Test R1. |
| 37 | Balance | Escort dominates contract choice (46% of jobs in 4-year runs); **Survey is almost never taken (1 job in 815)**. | **Fixed (v2.2)** — Survey pays ×1.2 with ×1.4 XP; Escort pay is ×1.18. In 2-year careful runs the job mix is Escort 37%, Freight 19%, Survey 13%, Emergency 13%, Passenger 12%, Salvage 6% (was Escort 46%, Survey under 1%). |

## P2 — Medium (63 found, 51 fixed, 3 partly, 9 open)

| # | Area | Finding | Status |
|---|---|---|---|
| 38 | Save | Ship history log grew forever, and an invariant depended on its length. | **Fixed** — capped at 100; invariant uses mission stats (A15) |
| 39 | Save | The event result screen vanished on reload. | **Fixed** (A16) |
| 40 | Save | Migrated saves had no quarter baseline, so the first quarterly report was wrong. | **Fixed** (A17) |
| 41 | Save | Repairs made to a damaged save were silent. | **Fixed** — listed in the status line on load |
| 42 | Crew | The recruit pool refreshed every 5 days even in deep space, and was labelled with the station you'd left. | **Fixed** — recruits belong to a station and refresh when you dock elsewhere (A13) |
| 43 | Log | "New recruits are looking for work" was logged every 5 days (about 146 lines a year). | **Fixed** — removed; the Crew tab shows the pool |
| 44 | Events | A stowaway recruit could share a crew member's name, and events find crew by name. | **Fixed** — unique names (A14) |
| 45 | Contracts | A job could be shorter than the lane it flies (a 1-day job on a 3-day lane). | **Fixed** — never shorter than the lane (A19) |
| 46 | Traits | 16 traits did nothing: Loyal, Greedy (partly), Cynical, Idealist, Hard Drinker, Patient, Stubborn, Alert, Empathetic, Practical, Demanding, Eager, Methodical, Quiet, Sharp, Distrusted. | **Fixed** — each has a small effect (A20) |
| 47 | Traits | Loyal and Greedy used flat odds in quitting, outside the modifier system. | **Fixed** — `quitMult` trait effect |
| 48 | Species | `conflictChance`, `durability` and `adaptability` were defined but unused. | **Fixed** — they drive friction, injury length and fatigue |
| 49 | XP | A partial contract gave no experience at all. | **Fixed** — a small amount |
| 50 | XP | Survey ×1.5, Fast Learner ×1.5 and Eager ×1.25 stack, so some crew hit the cap within a year. | **Partly (v2.2)** — Survey XP lowered from ×1.5 to ×1.4 in the contract rebalance; still stacks with Fast Learner and Eager under the level cap. |
| 51 | UI | The dialog was compared with the browser's re-serialized HTML, so it was rebuilt on every render (animation replayed, focus jumped). | **Fixed** — browser-verified |
| 52 | UI | Escape didn't close result or report screens. | **Fixed** (choice events still need an answer) |
| 53 | UI | Keyboard focus could leave an open dialog. | **Fixed** — Tab stays inside |
| 54 | UI | The `N` shortcut fired with Ctrl/Cmd/Alt held and on key repeat. | **Fixed** |
| 55 | UI | The bridge shore-leave button stayed enabled in transit and after use. | **Fixed** |
| 56 | UI | The mode selector stayed enabled in transit. | **Fixed** |
| 57 | UI | Hire buttons stayed enabled in transit. | **Fixed** |
| 58 | UI | A blank or negative custom payment showed "no cash available". | **Fixed** |
| 59 | UI | "Pay spare cash" kept back two loan payments but no wages. | **Fixed** — also keeps a week of wages |
| 60 | Engine | An unknown repair scope repaired every compartment. | **Fixed** |
| 61 | Engine | Re-assigning the current captain logged a change. | **Fixed** |
| 62 | Leak | `logEvent` copied the whole 500-line log on every entry. | **Fixed** — trims in place |
| 63 | Leak | The bot built a full JSON export of the game every simulated day. | **Fixed** — only on a failure |
| 64 | Bot | Travel condition had an operator-precedence bug (`a && b \|\| c`): it could try to launch while blocked. | **Fixed** |
| 65 | Bot | `idleDays` started undefined. | **Fixed** |
| 66 | Save | Old save keys were deleted on every autosave. | **Fixed** — once per session |
| 67 | Save | The v1.0 key was listed as readable but deleted at startup before reading. | **Fixed** — moved to an obsolete-keys list |
| 68 | Save | Import read files of any size into memory. | **Fixed** — 5 MB limit |
| 69 | Tests | The invariant checker didn't look for NaN cash, stuck voyages, uncapped logs, levels over the cap, or duplicate names. | **Fixed** |
| 70 | Docs | How to Play didn't mention the keyboard shortcuts, morale, XP cap, mode lock or once-a-day shore leave. | **Fixed** |
| 71 | Data | Captain archetypes suggested command styles that don't exist (Strict, Hands-On, Diplomatic). | **Fixed** |
| 72 | Dead code | `Ship.getReadiness()`, `GameSession.selectContract()` and `src/data/ships.js` were unused. | **Fixed** — removed |
| 73 | Balance | Morale now matters, so crew efficiency is lower and repairs cost a little more than in v2.0. | **Fixed** — rebalanced and measured (careful bot still pays off 16 of 18 on Normal) |
| 74 | Balance | Early game: 1–2 of 6 careful corvette runs are repossessed before day 100. | **Open** — the corvette's escort-heavy board is swingy early; consider a safer first board at New Canaan |
| 75 | Economy | No interest on overdraft: sitting at −7,900 GT for six days costs nothing extra. | **Fixed (v2.2)** — an overdraft costs daily interest (0.04% / 0.06% / 0.09% a day on Easy / Normal / Hard), shown as fees. Test R2. |
| 76 | Economy | The founder draws no wage, so a solo founder ship has no payroll at all. | **Open** — design question (owner's draw), noted |
| 77 | Economy | Running dry mid-lane buys an emergency tender even past the overdraft limit, with no warning before launch. | **Fixed (v2.2)** — launching already needs enough fuel for the whole voyage; the launch message now warns when less than two days of spare fuel remain, so an event delay could mean a tender. Test F1. |
| 78 | Economy | Extra loan payments don't lower the weekly payment, so only the term shortens. | **Fixed (v2.2)** — the Finances tab explains that extra payments shorten the loan and keep the weekly payment the same. |
| 79 | Economy | HIGH mode: +20% speed and +10% pay against 1.5× fuel and 1.6× fatigue. Not yet measured whether it's strictly better for a careful player. | **Open** — needs a bot comparison |
| 80 | Contracts | The board's refresh timer is global, not per station. | **Open** — harmless today because boards are filtered by station |
| 81 | Contracts | No warning before accepting a job with low odds. | **Fixed (v2.2)** — accepting a job under 50% asks for confirmation. |
| 82 | Contracts | Required crew minimum ignores the ship's max crew. | **Fixed (v2.2)** — the crew requirement is capped at the ship's berths, both in the check and on the card. Test F2. |
| 83 | Events | "Operate aboard" (medical emergency) is an engineering check: there's no medical skill. | **Fixed (v2.2)** — a fit Frontier Medic aboard adds +15 to "Operate aboard"; the hint says so. |
| 84 | Events | Only 18 events; in a two-year career the same ones repeat often. | **Open** — content |
| 85 | Events | No event chains or consequences that come back later (the miners you rescued, the dealer you crossed). | **Partly (v2.4)** — fleet radio calls have follow-ups weeks later (sealed cargo traced by customs, a broker's friends, rescued miners, pirates who come back). The flagship's own events are still one-off. |
| 86 | Events | Docked events can fire on the day you planned to launch, with no way to defer. | **Open** — by design (the calendar waits), but noted |
| 87 | Crew | `resolve` is worked out once when hired and never changes, even as loyalty moves. | **Fixed (v2.2)** — resolve is recomputed daily from loyalty and discipline. |
| 88 | Crew | No pay negotiation or raises asked for; wages only move on level-ups. | **Fixed (v2.8)** — crew worth at least a quarter more than they're paid ask for a raise (greedier people ask sooner). You agree or refuse; ignoring it for 14 days counts as no. Refused three times while worth 40% more than their pay, they leave for a better offer. Fleet captains still negotiate by radio. |
| 89 | Crew | Crew have no memory of events (who you sided with in a dispute). | **Partly (v2.4, v2.7)** — fleet captains keep a record of how you treated their calls. In v2.7 the six written characters remember: their story flags carry choices forward (cover for Teo once and it shapes how his last beat goes), and every crew member keeps a service record. Ordinary crew still don't remember individual events. |
| 90 | Crew | Captain archetype stats like negotiation, tactical, salvage and discipline are set but never used. | **Open** |
| 91 | Crew | `tactical` and `resolve` base attributes on crew archetypes are unused. | **Fixed (v2.7)** — everyone now has a `tactical` skill (old saves get one worked out from command and navigation). It decides the Security Chief's effect, fleet fight checks, claim jumpers in the Shoals and Nadia Voss's story. `resolve` shapes morale loss. |
| 92 | Crew | Companions get a random species regardless of name or story. | **Open** |
| 93 | Ship | Ship value never depreciates with age or jumps. | **Fixed (v2.2)** — book value falls 4% a year from purchase (floor 50%), with jumps (floor 75%) and with average condition. Used for trade-ins and net worth. |
| 94 | Ship | Arrival incident risk uses the captain's command but not the navigator. | **Fixed (v2.2)** — arrival incident risk uses both the captain's command and the best navigator, and the mode the ship launched in. |
| 95 | Ship | Daily wear is logged every time (~65 lines a year). | **Fixed (v2.2)** — wear is added up and logged once a week. |
| 96 | Ship | Modules can't be sold or moved; nothing to buy once all are installed. | **Fixed (v2.2)** — modules can be removed and sold for half their price, and come back at half value in a trade-in. |
| 97 | UI | Every action re-renders all six tabs, not just the visible one. | **Fixed (v2.2)** — only the visible tab is rebuilt on each action. |
| 98 | UI | Refuel shows the full-tank price even when you can only afford part. | **Fixed (v2.2)** — the refuel button shows the part of a tank you can afford and its price. |
| 99 | UI | No "are you sure" when advancing 10 days with a loan payment you can't cover. | **Fixed (v2.2)** — Advance 10 asks first when a loan payment you can't cover falls in the next 10 days. |
| 100 | Saves | No checksum: a hand-edited save that passes validation loads with any numbers. | **Open** — fine for a single-player game; validation blocks the dangerous cases |

## P3 — Low (60 found, 16 fixed, 2 partly, 42 open)

| # | Area | Finding | Status |
|---|---|---|---|
| 101 | A11y | Tabs didn't set `aria-selected`. | **Fixed** |
| 102 | Career | The early-payoff bonus used a hard-coded 728 days. | **Fixed** — uses the loan term |
| 103 | Docs | No list of keyboard shortcuts. | **Fixed** — in How to Play |
| 104 | Styles | No `kbd` style for the shortcut help. | **Fixed** |
| 105 | A11y | Tab panels have no `role="tabpanel"` or `aria-controls`. | **Fixed (v2.2)** — tabs have ids, aria-controls and aria-selected; panels have role="tabpanel" and aria-labelledby. |
| 106 | A11y | Arrow keys don't move between tabs. | **Fixed (v2.2)** — arrow keys, Home and End move between tabs; only the active tab is in the Tab order. |
| 107 | A11y | Contract odds use colour plus a number; badges for type rely on colour. | **Open** |
| 108 | A11y | The sector map has no text list of lanes for screen readers. | **Open** |
| 109 | A11y | Status messages replace each other; there's no message history outside the log. | **Open** |
| 110 | A11y | No reduced-motion handling for modal and progress animations. | **Fixed (v2.2)** — animations are turned off under prefers-reduced-motion. |
| 111 | UI | No light theme. | **Open** |
| 112 | UI | Save file name doesn't include the company name. | **Fixed (v2.2)** — downloaded saves are named after the company and day. |
| 113 | UI | No in-game undo for the last action (even a misclick on "Let go"). | **Open** — confirm dialog covers the worst case |
| 114 | UI | No sorting or filtering on the contract board. | **Open** |
| 115 | UI | Captain's log has no search or filter by type. | **Open** |
| 116 | UI | No chart of cash or loan balance over time. | **Open** |
| 117 | UI | No tooltip explaining how success odds are built. | **Open** |
| 118 | UI | The crew card doesn't show XP progress to the next level. | **Fixed (v2.2)** — crew cards show an XP bar to the next level. |
| 119 | UI | Level cap isn't shown on the crew card. | **Fixed (v2.2)** — crew cards show "max" at level 10. |
| 120 | UI | Quarterly report has no comparison with the previous quarter. | **Open** |
| 121 | UI | The victory screen doesn't show the voyage that made the final payment. | **Open** |
| 122 | UI | No settings screen (auto-advance speed, confirmations). | **Open** |
| 123 | UI | Dev Tools tab is visible to players. | **Open** — harmless (sandbox, fixed seed), could hide behind a setting |
| 124 | UI | The 10-day button label doesn't say it stops early for events. | **Open** |
| 125 | UI | No sound or haptic cue for events on mobile. | **Open** |
| 126 | UI | Long system names wrap awkwardly on the smallest phones. | **Open** |
| 127 | Content | Contract descriptions use a small flavour list per type. | **Open** |
| 128 | Content | Station descriptions don't change as your reputation grows. | **Open** |
| 129 | Content | No named rival company or recurring characters. | **Fixed (v2.5)** — Marrow Line Haulage and its owner Dessa Marrow compete for your work, appear in six events, grow or shrink with your results, and can be bought out, hired or outlasted (tests RE3–RE5). Fleet captains (v2.4) are recurring characters too. |
| 130 | Content | Crew backstories are one line and never develop. | **Partly (v2.7)** — six written characters (Juno, Teo, Mira, Nadia, Pip and Old Hask) have stories that move on in beats while they serve aboard, with choices that change them. Ordinary crew keep a one-line history plus a service record. |
| 131 | Content | No crew milestones (first level-up, 100th jump) in the log. | **Fixed (v2.7)** — a service record on every crew card: rank-ups in a post, levels 5 and 10, potential revealed after 30 days, and 100/365/730 days with the company (the long ones go in the log). |
| 132 | Content | No ending variations beyond win/repossessed/bankrupt. | **Open** |
| 133 | Systems | No cargo market or trade goods: income is only from contracts. | **Open** |
| 134 | Systems | No second ship or fleet; `company.fleet` is always one ship. | **Fixed (v2.3)** — up to three fleet ships run by hired captains, with standing orders, crew transfers, financing on the company loan and sale at a yard (tests FL1–FL11). Before that, v2.2 had: you can now buy used ships, design and order new ones, and trade in the old one (one ship at a time). A fleet of several ships is still open. |
| 135 | Systems | No ship insurance as a choice against failure damage. | **Open** |
| 136 | Systems | No training: skills only grow through XP. | **Fixed (v2.7)** — mentoring: a Seasoned or Veteran officer teaches the crew member weakest in their skill (3 XP a day, more for high potential), and that XP grows the officer's skill, not the learner's usual one. Officers themselves grow in their post's skill. |
| 137 | Systems | No time-of-year or lane conditions (storms, blockades). | **Fixed (v2.5)** — seven station and lane conditions (pirate surges, patrol sweeps, fuel shortages, booms, customs crackdowns, ion storms, blockades) plus drifting security (tests RE1, RE2, RE6, RE7). No seasons. |
| 138 | Systems | Reputation is one number; no per-faction or per-station standing. | **Fixed (v2.5)** — each station has its own standing that moves pay and the number of jobs posted, and makes you a preferred carrier at 70+ (test RE3). Factions are still to come. |
| 139 | Systems | No contract deadlines with late penalties; a delay never costs pay. | **Open** |
| 140 | Engine | `exportReport()` includes every system and the full log; large for a debug file. | **Open** |
| 141 | Engine | `computeStatus()` and the HUD status overlap with `buildAlerts()`. | **Open** |
| 142 | Engine | `selectedContractId` is saved but no longer used. | **Open** — kept for save compatibility |
| 143 | Engine | Captain archetype and starter ship data use a compressed one-line style unlike other data files. | **Open** |
| 144 | Engine | `Company.hireCandidate` and `GameSession.hireCrew` both check cash. | **Open** |
| 145 | Engine | Event `delay` on a docked event silently does nothing (only `idle` grounds you). | **Open** — no current event does this, but nothing stops it |
| 146 | Engine | Event checks re-roll odds at resolve time; identical today because the calendar is paused, but fragile. | **Open** |
| 147 | Engine | One RNG stream drives everything, so adding any new random call shifts every later result for a seed. | **Open** — fine for saves (state is saved), awkward for balance comparisons |
| 148 | Tests | No UI tests in the test suite; browser checks are ad hoc scripts. | **Open** |
| 149 | Tests | No test that a full 4-year career keeps the save under a size budget. | **Open** — measured at about 54 KB |
| 150 | Tests | The balance test uses one seed range; a regression could hide in another. | **Open** |
| 151 | Tests | No property test that random action sequences keep every invariant. | **Open** |
| 152 | Tooling | `run-bot.mjs` has no CSV/JSON output for tracking balance across versions. | **Open** |
| 153 | Tooling | No lint or format step. | **Open** |
| 154 | Tooling | No CI workflow to run `npm test` on pull requests. | **Open** |
| 155 | Docs | No changelog file; versions are only described in PRs. | **Open** |
| 156 | Docs | `docs/ROADMAP.md` doesn't link to this audit's open items. | **Open** |
| 157 | Docs | README doesn't explain the save format or migration rules. | **Open** |
| 158 | Docs | No contributor notes on where balance numbers live (`src/data/rules.js`). | **Open** |
| 159 | PWA | No offline support or install manifest for phones. | **Open** |
| 160 | Art | Ship side profiles, archetype portraits, event art, station backdrops and sounds from the asset list are still missing. | **Partly (v2.2)** — ships now have procedural side profiles that change with frame, drive, hold, armour, sensors, hardpoints and condition. Portraits for archetypes, event art, station backdrops and sound are still open. |

---

## Totals

| Level | Found | Fixed | Partly | Open |
|---|---|---|---|---|
| P0 | 15 | 15 | 0 | 0 |
| P1 | 22 | 20 | 2 | 0 |
| P2 | 63 | 51 | 3 | 9 |
| P3 | 60 | 16 | 2 | 42 |
| **All** | **160** | **102** | **7** | **51** |

Every P0 is fixed. Of the P1s, reputation saturation and the contract-type mix were fixed in v2.2 together with a
bot balance pass; free-play money is partly answered by the Shipyard (bigger ships are a real cost) and fully only
by a fleet.

## Suggested next pass

1. **Event chains for your own ship, and a named rival (#85, #129).** Fleet calls now have follow-ups; the flagship's events should too.
2. **Recurring characters and crew memory (#89, #130).** These give a career the kind of continuity a series of books has.
3. **Early-game swing (#74):** a few heavy-freighter starts are still repossessed before day 120.
4. **Accessibility leftovers (#107, #108, #109).**
