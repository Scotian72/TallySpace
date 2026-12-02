# TallySpace Roadmap

Where the game stands after v1.1.0, what to build next and in what order, which existing games to study for each piece, and the visual assets needed.

---

## 1. Where things stand (v1.1.0)

**Solid now**
- The core loop works end to end: contract → voyage → payout → refit → next contract.
- Saves round-trip exactly (including the RNG), with autosave and import/export.
- The engine runs headless. `npm test` (18 regression tests) and `npm run bot` (balance runs) both work without a browser.
- Balance baseline from 15 one-year bot runs: careful play grows $26k → $54k–$233k with no debt. Reckless contract picking goes bankrupt.

**Known gaps** (in priority order)
1. **No fail state.** Debt can grow forever, and a ship below 20% hull with no cash is soft-locked.
2. **Daily fuel use is dead code.** `Ship.consumeFuel` is never called, so the fuel effects of operation mode and captain skill do nothing.
3. **Freighter is underpowered.** The Iron Ledger carries 6 crew of wages but earns the same as the cutter. `cargoCapacity` is unused.
4. **Filler crew are named "Crew 3", "Crew 4".** The captain's wage is $0, which exempts them from pay pressure.
5. **Contract types are cosmetic.** Freight, Survey, Escort and the rest play identically.
6. **Unused fields:** `crewDeaths`, `moduleSlots`, `officerSlots`, `calculateDailyRevenue`, and the "injury report" message.
7. Text-only UI, with no map or ship visuals.

---

## 2. Plan

Each phase is small enough to ship in one sitting. It ends with `npm test` and `npm run bot` passing and a balance check.

### Phase 2 — Stakes & economy (next)
| Item | Design | Realistic model |
|---|---|---|
| Bankruptcy & loans | When cash goes below 0, a **bank line of credit** opens automatically (limit grows with reputation, ~1.5%/week interest). Exceeding the limit for 14 days means the bank repossesses the ship: **game over** screen with a career summary. | Real small-carrier financing: credit line + repossession |
| Daily fuel burn | Call `consumeFuel` only while in transit, so mode and captain matter. Docked ships use station power. | Fuel is a per-voyage cost, not an idle cost |
| Cargo matters | Freight/Salvage payouts × `(0.8 + cargoCapacity/300)`, shown in the briefing | Bigger hold, bigger load |
| Captain salary | Captain takes a profit share (e.g. 5% of payouts) instead of $0 | Owner-operator draws |
| Docking fees | A small per-day fee while docked, varying by station | Port fees push you to keep moving |
| Named crew | `CrewGenerator` builds the starting deckhands, so everyone has a name and history | |

### Phase 3 — Visuals (see §4 for the asset list)
- An SVG **sector map** generated from `systems.js`, with lanes, security colouring, your ship marker and contract routes.
- An SVG **ship schematic** for each hull (FTL-style rooms coloured by compartment condition), replacing the bar list.
- An **icon set** for resources, contract types, log categories and modes.
- **Crew avatars**: procedural layered SVG by species, role and archetype.

### Phase 4 — Story that builds over time
This is where the TallyLax "seasons" approach and multi-book plot threads fit.
- **Event cards with choices** (FTL / Banner Saga style). Example: "Pirate beacon detected: Divert (+1 day, safe) / Run silent (Nav check) / Fight (risk hull)". Data-driven in `src/data/events.js`.
- **Crew relationships and arcs.** Pairs build trust or friction (the species friction system becomes per-person). A few authored arcs unlock over time: a companion's past catches up with them, a debt collector from the Corporate Defector's old firm.
- **Injuries and the medical bay.** Failed missions can injure crew (uses the medical bay compartment). Death is possible but rare, and it is recorded (`crewDeaths`).
- **Reputation per system/faction.** Unlocks better contracts and credit, and closes doors if you fail jobs.
- **Career log / "season" recap** every 90 days: earnings, best mission, who joined and who left. It's the hook for a later "Book 2" campaign that carries a captain forward.

### Phase 5 — Growth
- **Ship upgrades** in `moduleSlots` (cargo pods, better engines, a medical bay upgrade).
- **Officer slots** with real roles (navigator, chief engineer, quartermaster) that apply bonuses.
- **A second ship** (`company.fleet` is already an array), with captains assigned per ship.

### Phase 6 — Quality & delivery
- GitHub Action running `npm test` and a short bot run on every PR.
- PWA manifest and offline cache, so it can be installed on a phone or tablet.
- Accessibility pass: keyboard focus, colour-blind-safe status colours, reduced motion.

---

## 3. Games to study (and what to borrow)

| Game | Why it's relevant | Borrow |
|---|---|---|
| **Star Traders: Frontiers** | The closest match: a crew-driven space career with contracts, reputation and a ship you nurse along | Crew job roles, contact/reputation system, how it presents contract risk |
| **Starsector** | The best fuel/supplies/upkeep economy in the genre | Supplies as a daily cost, "combat readiness" as a fatigue analogue, the bar/contract board UI |
| **FTL: Faster Than Light** | Ship rooms/compartments and jump-to-jump events | Ship schematic visuals, short event cards with 2–3 choices, tension per jump |
| **Out There** | Resource triangle (fuel / oxygen / hull) on a phone-sized UI | Minimal resource HUD, very readable star map |
| **Ostranauts** | A grounded, realistic take: debt, ship maintenance, crew needs | Loan/debt pressure, maintenance as a constant drain, realistic system wear |
| **The Banner Saga** | Caravan morale and supplies, plus story choices that carry forward | Morale as a resource that decisions spend, consequences across chapters |
| **RimWorld** | A "storyteller" that paces events from colony state | An event director that pushes harder when you're rich and eases off when you're struggling |
| **Football Manager / Out of the Park Baseball** | Management-sim UX you already know from the TallyLax work | Inbox-style news, "continue until something happens", staff/crew attribute cards, season reviews |

Common thread: **readable numbers, a few meaningful choices per day, and consequences that carry forward.** TallySpace already has the numbers. Phases 2 and 4 add the consequences.

---

## 4. Design assets needed

Style: flat vector on the current dark navy UI (`#020617` / `#0f172a`), cyan accent `#38bdf8`, status colours green / amber / red. Everything as **SVG** so it stays sharp and tiny. Most of it can be generated in code, so no artist is required for v1.

| # | Asset | Count | Format / size | How to make it |
|---|---|---|---|---|
| 1 | Logo / wordmark + favicon | 1 + 1 | SVG; favicon 32 & 180 px PNG | Hand-made SVG |
| 2 | Sector map | 1 (data-driven) | Inline SVG, responsive | **Code**: add `x,y` to each system in `systems.js` and draw nodes and lanes |
| 3 | System icons/badges | 6 (one per system) | SVG 48 px | Code or hand-made: station silhouette + security ring |
| 4 | Ship side profiles | 3 (freighter, corvette, cutter) | SVG ~320×120 | Hand-made or commissioned; used on new-game and command screens |
| 5 | Ship schematics (rooms) | 3 | SVG ~480×200, 11 rooms each with an `id` per compartment | Hand-made outline; code colours each room by condition |
| 6 | Resource icons | 8: cash, fuel, hull, morale, fatigue, loyalty, crew, day | SVG 20 px, single colour | Icon set (e.g. Lucide/Tabler, MIT) or hand-made |
| 7 | Contract-type icons | 6: Freight, Passenger, Survey, Escort, Salvage Lead, Emergency Delivery | SVG 24 px | Same icon set |
| 8 | Compartment icons | 11 | SVG 16 px | Same icon set |
| 9 | Operation-mode icons | 3: LOW / NORMAL / HIGH | SVG 16 px | Gauge glyphs |
| 10 | Crew avatars | Procedural: 6 species × role colour × archetype accessory | SVG 64 px, layered | **Code**: base head shape per species + uniform colour per role + accessory per archetype |
| 11 | Captain archetype portraits | 6 | SVG/PNG 160 px | Commission or AI-assisted (check licence) |
| 12 | Event card art (Phase 4) | ~10 to start | PNG/WebP 600×300 | Commission or AI-assisted; reused across events |
| 13 | Station backdrops | 6 | WebP 1200×300, under 80 KB | Optional polish |
| 14 | UI sounds (optional) | 5: click, payout, alert, launch, arrive | OGG under 20 KB | Free libraries (e.g. Kenney, CC0) |

**Minimum set to look like a real game:** items 2, 5, 6, 7 and 10. All of them can be produced in code from the existing data, so that's the recommended Phase 3 scope.
