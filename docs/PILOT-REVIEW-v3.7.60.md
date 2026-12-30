# TallySpace v3.7.60 · The cost of keeping a second ship busy

**Recommendation.** Play the Derelict start. When you have the Kittiwake and can staff the Shoestring, keep the original hand aboard if possible. Try **Market → Exclusive supplier → Fill spare space**. Review your limits and then assign the captain. If the buyer leaves, start with **Ask me first**. A funded job can still leave an expensive ship at the wrong port.

[250 improvements](CHANGES-v3.7.60.md) · [Orders by seed](pilot60/orders.csv) · [First-year runs](pilot60/first-year.csv) · [Long careers](pilot60/twenty-years.csv) · [Settlement follow-up](pilot60/settlements.csv)

## What changed for the player

- **Bridge.** Find a known route by name, cargo or stop. All 30 existing regions have authored pilot notes covering 78 legs and 80 distinct stops. New routes follow real connections. They introduce no extra star systems. Test the cost of a price decline and longer layovers without booking a ship or exposing unseen market data.
- **Market.** Price a precise quantity, check the cash needed for fixed expenses, compare the profit on a sale with the original cost and find customers. The reserve only applies to this purchase ticket. Other market controls continue to work.
- **Captains.** When the outbound buyer leaves, compare up to four local offers, see the first reason each rejected bid failed and choose a different quote. A departure uses the normal board, order checks and real travel clock. A funded pair puts money and stock aside for the trip home.
- **Public depots.** A customer buys a commodity from a neighbouring producer. Its public budget must cover the cargo and the fee. At least 65% of normal producer stock stays behind. Full delivery adds the whole load, partial delivery adds half rounded down, and failure adds nothing. The ship earns freight and never owns the goods.
- **Crew.** Compare two people across postings, including duty readiness, 28 days of pay, morale, fatigue, terms and 13 watches. Find former colleagues by role, name, company or port. Local hiring previews use the captain’s actual list. A signing bonus and 28 days of wages count toward the allowance. Only the bonus is paid at hiring.
- **Station.** The surface report now puts migration next to health, gives the next weekly review date and warns about a depleted settlement, unavailable services, approval and immigration policy. No automatic policy change or free supply was added.

## Freight experiment

A deterministic opening attempted 500 fresh Normal Derelict starts, seeds 50100–50599. After 80 days of ordinary play the script tried to qualify by delivering two lots, signing Arclight Refit, unberthing the skiff, appointing the partner and transferring enough fit crew. **185 qualified.** The fixed itinerary skipped 230 without the required recovered ship and berthed skiff, 38 blocked at the berth, inventory, cash or agreement check, 23 with no direct lane, 11 in a posting, six short of fuel, four short of fit crew, two under repair and one on strike. These are limitations of that scripted opening. They are not 315 lost games.

Each qualifying checkpoint was replayed under nine orders. For a second comparison the owner asked for the strongest concessions. The buyer stayed in 115 cases and walked in 70. Those 70 checkpoints each supplied eleven more comparisons. **2,435 completed assignment trials** share these 500 seeds. The first 30 seeds were repeated on a later build. All 154 comparable net results and the 19 exclusions matched. Some comparison batches started before the visual and treasury work finished.

The unit here is one ship over **94–99 days**, to five days beyond the agreement horizon. The measure is income less operating costs recorded by the ship and the cost of replacing fuel consumed from the opening tank at the final port. It includes wages, berths, hiring and repairs. It excludes the opening qualification runs, other ships, financing and any later trip back to the home port. A transferred hand stays on company payroll. This is an operating contribution in Galactic Tallies, not a change in company wealth.

### Keeping the agreement

| Order in the CSV | Profitable / 185 | Mean GT | Median GT | Paid / reserved returns |
|---|---:|---:|---:|---:|
| keep · seek returns on arrival | 42 | −4,032 | −3,960 | No advance booking |
| secure · insist on a return | 31 | −5,525 | −5,372 | 751 / 753 |
| adapt · reserve if available | 42 | −4,234 | −4,602 | 588 / 592 |
| mixed · add ordinary spare cargo | 45 | −3,997 | −4,496 | 584 / 588 |
| **local · prefer depot extras** | **94** | **419** | **375** | **578 / 581** |
| rotateSecure · vacancy plus strict return | 25 | −5,805 | −5,786 | 732 / 732 |
| rotateAdapt · vacancy plus flexible return | 36 | −4,741 | −4,825 | 576 / 576 |
| rotateMixed · vacancy plus ordinary extras | 34 | −4,522 | −4,337 | 577 / 578 |
| rotateLocal · vacancy plus depot extras | 84 | −1,100 | −1,066 | 559 / 560 |

Preferring shortages in spare space beat ordinary extras on **144** seeds, tied on 13 and lost on 28. The average improvement was 4,416 GT. The ship delivered 5,070 units across 456 depot deliveries. With that policy the worst result was −16,353 GT and the best was +15,425 GT. Each vacancy policy allowed 7,500 GT of hiring commitments per 28 days and recorded 172 hires in 185 trials. Replacing an existing hand is a consequential choice.

On seed 50131 the original crew earned 47,704 GT, spent 36,396 and used 4,680 of tank value, leaving **6,628 GT**. On 50102 the same policy earned 21,593 against 26,360 in costs and 4,680 of fuel, leaving **−9,447 GT**.

### After losing the buyer

| Order in the CSV | Profitable / 70 | Mean GT | Median GT |
|---|---:|---:|---:|
| idle · stay put | 0 | −21,796 | −22,395 |
| civil · one-way civilian options | 5 | −14,501 | −16,279 |
| both · prefer pairs and hire immediately | 15 | −11,278 | −12,107.5 |
| wait · prefer pairs and hire against work | 15 | −11,132 | −11,925 |
| best · rank by daily net and hire against work | 13 | −12,585 | −14,240.5 |
| cover7 · cover signing plus seven days of pay | 13 | −12,529 | −14,240.5 |
| cover14 · cover signing plus fourteen days | 13 | −12,529 | −14,240.5 |
| floor · require at least 100 GT per day | 3 | −16,345 | −17,442.5 |
| depot · daily ranking with public depot work | 14 | −9,484 | −9,889.5 |
| move3 · consider moving after three days | 12 | −9,671 | −10,231 |
| move · consider moving after seven days | 15 | −9,127 | −9,571.5 |

The depot search reduced losses versus idle in 63 of 70 cases. It still lost money in 56. **Keep empty relocation optional.** Allowing up to 7,500 GT after seven unsuccessful days changed only four careers. Seed 50201 went from −18,541 to +7,017. Seed 50180 went from −19,020 to −28,133. An offer seen before a move can disappear en route. The three-day policy worsened seven cases and helped two.

## First year and long campaign

The first-year runs used the same 25 Normal long-campaign starts per choice (78001–78025), the dockside engineer and an engineer friend. Each entered the game from a fresh save, recovered the Kittiwake and ran for up to 365 days. The careful player restricts contract selection. It can still trade, travel, take port work and attempt rescues. Healthy means reaching day 366 with nonnegative cash, no overdue wages or loan default and enough fit crew. The medians include losses. Cash is a balance, not profit.

| Approach | Healthy / 25 | Median ending cash, GT |
|---|---:|---:|
| Public board | 25 | 426,580 |
| Mixed | 25 | 890,946 |
| Survey | 25 | 442,543 |
| Recovery | 25 | 602,938 |
| Outlaw | 22 | 49,451 |
| Smuggling with selective raids | 21 | 56,423 |
| Mixed excluding bounties | 25 | 760,000 |
| Civilian only | 25 | 743,816 |

All seven early losses were bankruptcies. Survey and recovery were independent careers here. The survey pilots completed mostly scouting and survey assignments. The recovery group used scrapping and salvage leads. The civilian player still took 1,947 freight jobs across 25 starts. Legal mixed work is probably too forgiving once a player knows the boards. Different starting crews, less informed play and a larger set of locations need testing before cutting rates.

### Twenty years

The first long run exposed a treasury discrepancy in 14 end checks. Settlement convoys deducted stock costs and escort charges from working cash without recording them as spending. Mutual defence payments changed cash without recording receipts. Both are now recorded at the time of the transaction. An intercepted load remains an expense. Company ore shipments also record their operating expense. The faction profile discloses any historical difference, preserving the actual money in existing saves.

In the rerun, all **140 faction accounts** balanced against opening cash, receipts and outlays. The twenty end saves passed the runner’s checks. Workers started code at different points in the hour. Use the final balance check on each result, not differences between runs as proof of a single change’s effect.

| Career | Reached day 7,301 | Observation |
|---|---:|---|
| Mixed | 2/2 | Both reached four ships and stations. Cash ranged from 185,096 to 6,130,292 GT. |
| Skiff only | 0/2 | Bankrupt after 134 and 137 days. |
| Survey | 2/2 | Both stayed single-ship operations with about 4.1 million GT. |
| Recovery | 2/2 | One ship, 8.3–11.7 million GT. |
| Outlaw | 1/2 | One failed after 2,388 days. The survivor had 516,069 GT. |
| Freight | 1/2 | Both reached stations. One still went bankrupt after 5,903 days. |
| Security | 2/2 | Both finished with one ship and more than 6 million GT. |
| Miner with flexible captain | 2/2 | The two highest cash balances. The mine itself contributed little. |
| Fast expansion | 0/2 | Both failed at five ships, after 1,806 and 5,754 days. |
| Reckless | 0/2 | Bankrupt after 41 and 147 days. |

There were **12 survivors, eight bankruptcies and four station openings**. Sixteen careers saw at least one rival town. These are two examples per approach, with different seeds, crew backgrounds and trade settings. They cannot establish typical completion rates. None tested every endgame. The scripts open stations on Silt Basin, so colony results have a site bias.

**The mining label is misleading.** Ember claim ledgers showed 36,865 and 30,574 GT after direct mining costs and setup. The flexible ships ran 1,240 and 1,207 other jobs for operating contributions of 9,447,047 and 5,440,051 GT before 3,281,770 and 2,286,719 in standby costs. The flagship also worked. Calling the companies’ entire 20.7 million and 19.7 million balances mining income would lead to the wrong balance change.

### The year after the licence opens

The campaign licence unlocks on day 7,301. A twenty-year run ends before its first legal landing order. The three surviving stations continued from their own saved state for another 365 days. The continuation uses the same caretaker routine for all three, with normal supplies, weekly tender attempts, repairs, a landing when allowed and no injected money. The policy branches are controlled comparisons, not nine additional fresh starts.

| Station seed | Landing opened | Invitations only | Open immigration | Open, guaranteed leave and hiring to replace orbital vacancies |
|---|---:|---:|---:|---:|
| 3760001 | 7,305 | 1 | 1 | 1 |
| 3772231 | 7,305 | 1 | 1 | 1 |
| 3766116 | 7,306 | 1 | 5 | 12 |

Cells show residents remaining on day 7,666. All started with 16. The last station waited for orbital service before authorizing the shuttle. The invitation-only branches lost 15 people each and still reported 100 health at year-end. Open borders alone brought new settlers into under-supplied communities. Even the best case experienced 128 shortage days and 31 departures against 27 arrivals. The game currently protects the final resident from emigration. A one-person settlement should be read as a failing site. These tests did not build new neighbourhoods or optimize planetary officials. All nine company cash balances fell during this interval. A separate colony profit estimate would require isolating the other ships and the company's other bills.

## Visual and interaction review

[Deck artwork](pilot60/decks60.png) · [Cargo desk](pilot60/ticket390x60.png) · [Route stress test](pilot60/stress390x60.png) · [Captain orders](pilot60/orders390x60.png) · [Crew comparison](pilot60/crewCompare390x60.png) · [Former crew](pilot60/former390x60.png) · [Resident review](pilot60/migration390x60.png)

The 12 workplace scenes and 87 badges, pictograms and cargo tiles share a limited pixel palette, hard edges and a consistent outline. The new header and browser emblem share one additional hull design. The strongest examples are the dock, engineering and mess deck. The crew portraits and profession comparisons make the payroll decision feel personal. Some short forms still use plain web controls, and the new illustrations do not change every older scene. Small text uses readable screen fonts. The treatment could be more coherent in older combat prompts and long tables.

I checked offline Chrome at 320, 390 and 1,280 CSS pixels. These are desktop emulations. They do not verify iPhone Safari, mobile file handling, high zoom, touch typing or every branch of combat. The browser checks included the following.

- Created a day-one career, named both founders and the skiff, advanced and loaded day two at each width. Visited 16 sections from a progressed save and checked document width, visible invalid values and section navigation. Bought three units of salvage for 300 GT, sold the lot, opened Find buyers and inspected a route.
- Compared the same crew members across different postings and filtered contracts for renewal. Checked all four editable order drafts and confirmed the 4,555 departure cap, 5,550 hiring allowance and review requirement after reload. Regular-route settings fell from about 2,550 to 1,121 vertical pixels at 390 wide.
- Shipped 21 salvage on a 3,345 GT depot contract, reloaded the manifest and verified a partial delivery of 10 for 1,840 GT. A separate staged relocation check moved the ship to the Arclight berth, adjusted cash and idle days, approved the move to New Canaan and checked the pending trip and move count after reload. The profitability trials used actual campaign funds.
- Loaded two v3.7.59 saves. Saoirse Sato’s 136 GT signing bonus and 3,944 GT commitment matched the preview. A 2,070 GT medicine reservation survived reload and paid on arrival.
- Rechecked 11 sections with a four-ship day-7,301 company. At 320 pixels, long XP labels had overflowed their cards. They now wrap. Thirteen former crew entries occupied 16,722 vertical pixels. With searchable portrait summaries they occupy 1,144. Opening every record and watch row produced no measured inner overflow in the repeat check. The entire Crew screen still measures 12,336 pixels with the former crew collapsed.
- Tested the resident warning on a real day-7,666 continuation at each width. The manual includes the same art as the game, searchable chapters, 19 hulls in four lighting modes, clickable mounts and a route directory hidden behind a spoiler disclosure.

## What still needs work, in priority order

1. **Warn before settlers leave.** The new review explains risk, but seven of nine branches fell to one resident. Give HQ a forecast of the next two missed supply days, with the blocked shuttle, delayed order or unavailable staff named. Test farm and clinic construction, alternate sites and emergency relief against this baseline before changing migration rates. Decide what happens when the final household wants out.
2. **Fix the cost of losing a buyer.** Positive individual bids do not cover enough idle time. Compare keeping the route against taking a nearby assignment, changing crew or laying up the hull. Show an exit estimate before the owner negotiates. Do not guarantee work at the next port.
3. **Make the first-year benchmark harder to exploit.** Compare cautious and impatient policies on the same seeds. Add fuel shocks, employer failures and imperfect information to tests. Resist a flat legal pay cut. The automated skiff and fast expansion approaches already failed in both long trials.
4. **Explain why a company is wealthy.** Separate mine proceeds, fallback contracts, idle charges and the flagship in the long-term accounts. Test independent customers besides Arclight, especially industrial ports with expensive fuel. Check whether demand for processed products pays for transporting them.
5. **Shorten the remaining desks.** The long company’s Bridge and HQ each measured roughly 10,000 pixels at 320 wide. Split the dispatch inbox, station detail and archived reports into optional views. Run observation sessions on actual phones. A page can have zero overflow and still make critical information difficult to find.
6. **Separate simulation from presentation.** The controller still assembles thousands of lines of markup. Extract the chart, crew and dispatch views incrementally. Keep the named seed replays, old-save cases and an account reconciliation check in every release. The first green suite missed the treasury drift.

## Release checks

The final automated run passed 1,257 of 1,257 checks. These include duty spending, pairing, relocation, save recovery, shortlist and resident warnings. The offline build contains 343 game modules. The ZIP holds the game, the flight manual and a readme. All three archive entries matched the originals by SHA-256. In a separate extracted folder, a new career advanced to day two and reloaded at each tested width without any HTTP or HTTPS requests. [Founders](pilot60/freshBrowser60.png) · [Late HQ](pilot60/late-hq.png) · [Hiring preview](pilot60/shortlist390x60.png) · [Move approval](pilot60/relocate390x60.png)

## Reproduce the checks

Run from the repository root in PowerShell. Choose a new results directory for a fresh run. The power runner reuses completed files. The full captain sweep can take substantially longer than the short repeat.

```powershell
node tools/run-tests.mjs
node tools/run-captain-sweep.mjs 50100 500
node tools/run-career-paths.mjs 25 public mixed survey recovery outlaw runner no-bounty civilian
$env:CAREER_SEED_BASE='3760001'
node tools/power-careers.mjs 3 7300 ../QA-Factions/review60 0 5 7 1 2 3 4 6 8 9 10 11 12 13 14 15 16 17 18 19
node tools/run-settlement-year.mjs ../QA-Factions/review60
node tools/build-offline.mjs ../TallySpace-v3.7.60-Offline
```

Rows in the CSV files use raw in-game days and Galactic Tallies. Blank order fields can indicate an unmeasured value in an earlier batch. In the long-run file, preCheck and finalCheck count audit flags. In the settlement file, first and peak refer to residents, offline and low count sampled days with the orbital project offline or approval at most 30, and shortages counts days reported by the colony. The settlement runner switches the survivors to the documented caretaker policy. No player save or external account is needed.
