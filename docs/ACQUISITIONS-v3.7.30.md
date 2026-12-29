# Buying a struggling settlement · TallySpace v3.7.30

[100 fresh careers and faction accounts](ACQUISITIONS-v3.7.30.csv) · [Previous audit](TERRITORY-v3.7.29.md)

## What you can do

**Regions → Factions.** A power with several settlements can lose a town after three hardship periods or put its newest holding at risk after three periods of overextension. A new site or operator gets six protected periods. A live review lasts 28 days. Deliver relief to the existing operator, put money in escrow, withdraw before closing or leave it to the other bidders.

- Rent an HQ. Keep at least 35 standing with the seller, clear wage claims and default, and leave 50,000 Galactic Tallies above the cash reserve after bidding. A rented office is enough. The company can have one open bid or one managed concession alongside its own registered projects.
- Compare the healthy-period estimate with the cash you can tie up. It assumes today's staffing, population, credit cut and depot prices, one paid convoy and no shortage. It excludes hiring, arrears and cargo losses. A distressed site can earn zero even when that estimate is positive.
- Bid 78,000, 117,000 or 156,000 GT. Bid scores start at 10, 19 or 28. Each full ten points of standing adds one point, as does each secondary ship up to four. The final score uses the closing roster and standing. A tied rival wins. Losing, withdrawing, losing eligibility or seeing the town recover or close returns the money. Escrow leaves available cash immediately. Only a winning bid becomes an expense.
- The seller receives the price and keeps its back wages. You inherit the population, staff, stores, health, morale and hardship. The registry and travel rules stay in place. No instant shipyard, free docking or claim on neighbouring sites.
- HQ starts at 14,000 GT per 28 days. Drop to 8,000 GT, suspend funding, or relinquish the rights. Local convoys cost 1,500 GT plus actual purchases from the previous sponsor's home depot. Losses consume both cargo and money. HQ protects the cash reserve. Bring food, water, medicine or parts on the flagship to top up to four periods. This is an inventory transfer at cost. The ship keeps its voyage expenses.
- A town closes at zero health, no remaining staff or seven periods of hardship. Any unpaid local wages become company claims. The filing remains available to other operators. The management limit prevents a single office from collecting every distressed site.

**Mining operations.** Prices include a refinery inventory adjustment from −10 to +32 GT per unit before credit cuts. Premiums and refinery processing reserves still limit what the buyer can pay. HQ estimates the sale date for each of two trips, accounts for earlier loads and includes scheduled service for the miner and its assigned escort. The price can still change at delivery.

At 25% of the original deposit or less, try a ten-day follow-up core survey. Four attempts cost 2,400, 3,300, 4,200 and 5,100 GT. A dry result spends the fee. Otherwise the core adds 50–90% of the original field. The seed, field and attempt fix the result. Orders can still switch buyers and take local work. Inspect ore margin, outside work and standby together before keeping a ship assigned.

**Finances.** After two years from acquisition or overhaul, an active owned hull costs 500 GT plus 220 per minimum crew slot every 28 days. Add 140 per further full year, up to 14 increments. Laying up the hull suspends the charge. The fixed forecast includes service. The separate settlement cap is a variable operating allowance.

At 5,000 GT in wage claims aged 28 days or more, workers file for closure. Clear all claims within 42 days. Once per notice, pay at least a quarter of current arrears through the extension option for 28 extra days. Any final cash goes to workers first. The bank's overdraft deadline continues independently. Scheduled time advances pause for new deadlines. A legacy save starts with a full notice period.

## How we tested

Every run started from day one of a new Normal Derelict game with tiered hulls and long pacing. Ten policies each used ten variants. Seeds start at 3,730,001 and increase by 1,223. A career ends at 7,300 elapsed days or a terminal outcome. The bot can buy other ships and use supporting activities. The skiff policy skips the wreck and can still expand. The mining policy combines flagship recovery work with a second ship at Ember. Mixed, freight and survey policies can bid through a company office once cash exceeds 350,000 GT. They use the default concession budget and automatic convoys. The first two mining careers by seed skip cores. Others request them above 50,000 GT cash. Careers 7, 17 and 27 were rerun after correcting the forecast. Only one result per seed counts.

The CSV uses elapsed days for run length and game days for milestones. Blank entries mean the event or activity was absent. The last balance includes the whole company. Spending on a ship, the value of unsold assets and profit from operating that ship are separate questions. The seeds differ from v3.7.29. Rates describe this set of automated choices and do not isolate the effect of an individual change.

```sh
node tools/run-tests.mjs
node tools/power-careers.mjs 9 7300 ../audit30
node tools/power-summary.mjs ../audit30 ../audit30.csv
```

Use an empty output folder for a new build. Reusing a folder resumes completed IDs.

## Results

Across 596,786 simulated days, **74 companies reached year 20 and 26 went bankrupt**. Seven of the 81 that reached year ten went bankrupt later. Eleven failed after holding at least a million GT. In v3.7.29, 91 reached the horizon and all nine bankruptcies came before the first downturn.

| Policy | Reached 20 years out of 10 | Failed after year ten | Median closing cash among survivors, GT |
|---|---:|---:|---:|
| Mixed | 9 | 0 | 4,603,730 |
| Skip wreck | 9 | 0 | 25,694,455 |
| Survey | 10 | 0 | 4,198,522 |
| Recovery | 10 | 0 | 10,949,080 |
| Outlaw | 7 | 0 | 155,709 |
| Freight and frontier | 3 | 5 | 673,034 |
| Security | 10 | 0 | 8,863,758 |
| Mining and recovery | 10 | 0 | 14,459,361 |
| Rapid expansion | 4 | 2 | 3,635,273 |
| Reckless | 2 | 0 | 9,847,471 |

**The risk is concentrated.** All seven late failures came from aggressive expansion or freight and frontier development. Six of 16 companies that opened a station subsequently failed. Survey, recovery, security and mining all went ten for ten. Skipping the story wreck is surprisingly lucrative when the captain can buy other hulls. These results make a case for testing fleet downsizing and the skiff economy before raising costs across the board again. The reckless median reflects just two survivors.

### Insolvency

- Ten overdraft closures, one prolonged overdraft in lender default and 15 final wage judgments. Twenty-nine firms received 38 petitions. Eight petitioned firms reached the horizon with all claims paid. Expansion career 8 received its first notice on day 3,789 and finished with 7,436,409 GT.
- Freight careers 5 and 15 earned no contract income over their last 14 days. On day 5,572 their service bills were 12,180 and 11,740 GT. Both closed at the end of the bank's seven-day grace period on day 5,578. Freight career 85 once held 6,592,608 GT, received a final petition on day 6,985 and closed on day 7,027.
- Mixed career 80 ended day 7,301 at −155 GT with 41,590 GT owed and a wage judgment due day 7,317. A separate replay with a longer horizon closed on day 7,317 with 52,689 GT in unpaid wages. The official 20-year table counts it as a survivor.
- The previously stranded v3.7.29 freight career 35 carried 584,420 GT in arrears. On upgrade its first notice opened on day 7,302. Waiting resulted in bank closure on day 7,314. Selling the Shoestring for 4,228 GT first resulted in the same closure date.

### What the miner actually made

| Career | Additional ore found | Units sold | Ore after direct costs and setup, GT | Other jobs after standby, GT | Combined, GT |
|---|---:|---:|---:|---:|---:|
| 7 | 0 | 1,170 | 49,163 | −945,012 | −895,849 |
| 17 | 0 | 1,172 | 33,663 | 2,220,369 | 2,254,032 |
| 27 | 1,752 | 2,914 | 116,560 | −3,517,463 | −3,400,903 |
| 37 | 3,420 | 4,557 | 174,582 | 7,216,140 | 7,390,722 |
| 47 | 2,604 | 3,750 | 112,043 | 105,448 | 217,491 |
| 57 | 3,144 | 4,311 | 161,903 | 7,765,168 | 7,927,071 |
| 67 | 2,616 | 3,796 | 114,119 | 4,786,211 | 4,900,330 |
| 77 | 2,424 | 3,559 | 18,830 | −293,126 | −274,296 |
| 87 | 1,608 | 2,774 | 86,254 | −5,570,208 | −5,483,954 |
| 97 | 2,496 | 3,667 | 27,038 | 3,873,423 | 3,900,461 |

All ten ore ledgers were positive, with **99,149 GT median ore margin** over the life of the claim. The eight that drilled had a median of 113,081 GT. These figures exclude hull acquisition, unassigned time, shared patrols and company overhead. Four assignments lost money once other contracts and standby were included. The flagship was doing recovery work in parallel. The high company balance overstates what a dedicated mine can support. A practical next change is an explicit captain order to retire the assignment after a player-selected period of losses.

### Is buying a town worthwhile?

Nineteen companies placed 24 bids and won 19. Two concessions closed. Seventeen were still on the books at the end of their runs, including two whose parent companies failed. Six of the seventeen earned an operating surplus. **None of those seventeen recouped its purchase price.** Median time under management was 1,672 days and median operating result was −7,337 GT. Together they cost 1,950,000 GT to buy and lost another 235,039 GT operating. The two already closed sites are outside these figures.

The strongest operating result was career 42 at Shadow Hearth. It generated 39,350 GT over 1,868 days after operations, leaving 77,650 GT of the 117,000 GT purchase unrecovered. These operators all used automatic convoys. Manual deliveries were verified separately. A buyer needs a way to compare convoy charges with regular fleet deliveries. Acquisitions currently make a difficult rescue project and a poor passive investment.

### Rival balance

There were 599 openings, 84 closures under rival management, 28 transfers between rivals and 19 awards to the player. That leaves 496 populated rival towns. In 82 worlds at least one power ran two populated towns together. In 47 it ran three. At least six of the seven industrial fleets stayed active at every monthly observation.

| Power | Openings | Closures | Acquired | Ceded | Ending towns |
|---|---:|---:|---:|---:|---:|
| Consortium | 195 | 33 | 9 | 21 | 150 |
| Freeholds | 163 | 17 | 6 | 14 | 138 |
| Breakwater | 84 | 10 | 8 | 8 | 74 |
| Union | 78 | 14 | 2 | 1 | 65 |
| Tessaran | 39 | 2 | 2 | 3 | 36 |
| Keel Syndic | 33 | 7 | 1 | 0 | 27 |
| Orthean | 7 | 1 | 0 | 0 | 6 |

The Consortium and Freeholds still account for 58% of rival towns. Only one rival closure occurred during the 2,808 downturn periods across 21,248 monthly observations. The data does not support attributing most closures directly to a downturn.

### Verification

- 903 automated checks passed. Reconciliation covered company cash, faction treasuries, openings, transfers and closures. All 100 final saves and 100 v3.7.29 saves passed reload checks.
- Offline Chrome tests used prepared positions at widths of 320, 390 and 1,280 pixels. Bid, reload, withdrawal and refund passed at all three. A phone-width test also commissioned a core, changed a town budget, moved four food units at 200 GT book cost and bought an extension.
- Rapid file reloads occasionally returned empty local storage. A same-tab backup now covers this case for offline files when all persistent slots are empty. A 20-reload escrow test passed, including five deliberate storage losses in the isolated browser. Download a copy before moving computers or closing the tab.
