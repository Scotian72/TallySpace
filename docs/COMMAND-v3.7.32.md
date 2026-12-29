# Command and colony shifts · v3.7.32

## Playing the ten changes

1. **Money.** The original skiff after loss of the wreck now shows its 600 GT daily support bill in the burn rate, cash plan and contract margins. Losing a settlement return shipment cancels the order, releases the reservation to the original buyer and pays the player zero. A pre-update cargo without a verified buyer cannot be refunded safely.
2. **Captain limits.** HQ → Delegate jobs sets the minimum odds and the most a captain may spend per departure or repair. Payroll continues separately. Choose Ask me, Handle routine or Find other work. Passing optional offers is a separate choice.
3. **Time.** Give an order for 7, 30 or 90 days. After dealing with an interruption, resume from HQ with only the original days left. The review shows receipts, expenses and actual cash movement. A watch never promises to finish a voyage by the review date.
4. **Fleet and HQ.** Fleet rows show ship, captain, condition, orders and quarter net. Expand a formation or hull when you want to change orders. HQ shows operating accounts, with a warning marker for ships reporting issues. A crew decision opens the correct account.
5. **Phone.** The Bridge has jumps to the region map and active colony. Fleet has a ship search shortcut. Larger touch targets cover job selection, recovery, finances, the yard and the market.
6. **People.** In long careers, personal goals pay out on the first, fifth and twentieth successful assignment in the preferred specialty. A lead earns 45 XP and four loyalty points. Other fit participants earn 15 XP and one point. Existing service counts carry over. Routine work can build a friendship between compatible colleagues. High-risk jobs alone stop at eight affinity. Going beyond that requires sharing a dangerous incident on a high-risk job or personal support in a debrief.
7. **Civilian work.** After recovering the Kittiwake in a tiered career, a rotating civilian posting uses an existing board opening. There is no extra purse. The rotation covers emergency delivery, survey, salvage, prospecting, passenger service and scrapping. Salvage and relief have their own watch orders.
8. **Combat.** The warning under the battle scene identifies which hull is exposed on a named tactic, the incoming weapon, hit odds, damage range and possible breakup. Compare the alternative and check each tactic before committing. Failed escapes include the extra ten points of exposure up to the hit cap. Shots still depend on surviving to fire.
9. **Regions.** On a known chart, open Port specialties for local work, current fuel, security, standing and the civilian rotation. Select a port to preview travel. The rotation is a forecast for the next opening, not a reserved job.
10. **Colonies.** Bridge → Colony map and shifts → Jobs shows staffing, cuts, idle works and faults. Select a completed workplace to preview who gains and loses workers and the electricity needed. First shift is a persistent priority for one workplace per colony. Homes and drinking water keep their priority. A factory still needs materials and storage.

## What the tests found

[Career records](COMMAND-v3.7.32.csv) · [Paired watch records](WATCHES-v3.7.32.csv)

Two cohorts of 100 fresh Normal Derelict careers ran to 365 elapsed days or bankruptcy. Each profile used ten variants per cohort. The agents follow policies and can fall back on other income. Cash includes starting money, loans and purchases. It is not profit. Reaching a horizon is not victory.

| Starting policy | Finished year | Reached three hulls | Median ending GT across all starts |
|---|---:|---:|---:|
| Mixed | 20/20 | 13 | 964,029 |
| Ignore wreck | 2/20 | 0 | −9,875 |
| Survey | 20/20 | 0 | 479,758 |
| Salvage | 20/20 | 0 | 603,267 |
| Outlaw | 19/20 | 0 | 56,478 |
| Freight | 20/20 | 16 | 612,924 |
| Security | 18/20 | 0 | 441,732 |
| Mining | 20/20 | 0 | 397,431 |
| Expansion | 20/20 | 20 | 585,969 |
| Reckless | 3/20 | 0 | −5,384 |

Of 200 starts, 176 recovered the derelict. 162 finished the year and 158 finished with nonnegative cash and no unpaid wages. Both surviving skiff-only companies had negative cash and owed wages. The 38 early failures were bankruptcies. The policies differ in whether they even try to expand, so a zero in the third column does not show an inability to expand. No simulation invariant failures were recorded.

**Five longer replays** used the same first-cohort seeds with a 30-year ceiling. Mixed failed on day 1,232. Skiff-only failed on day 184. Reckless failed on day 102. Freight opened a station on day 2,198, operated four ships and failed on day 5,606 with 104,836 GT in unpaid wages. Mining finished day 10,951 with 26,911,956 GT, two ships and no arrears. Its tracked mine contributed only 28,963 GT net. Other activities mattered much more. None established a colony. Late-game balance remains uncertain. These five replays do not establish a career ranking.

**Crew follow-up.** The opening cohorts still had 4,786 of 8,301 recorded pairs at maximum affinity in companies reaching day 366. After those runs I changed the last four points to require personal support or a shared dangerous event. A matched replay of IDs 0–9 in the first cohort reduced maximum bonds from 224 to 85 out of 383 pairs. Both runs had 286 friendships and identical ending accounts. The full suite passed 920 tests before this final adjustment. The 128 targeted checks passed again afterwards.

**Delegation.** From 21 older snapshots, sample up to five eligible watches at least seven days apart. Fork each snapshot before dispatch. Ask me and Find other work with automatic passing both get a 90-day ceiling. Of 105 pairs, 98 started with freight and seven with survey. The median rose from two to six days, total elapsed days from 236 to 815 and maximum from 12 to 30. Delegation went further in 80 cases and tied in 25. Raiders stopped 37 delegated watches. None ran uninterrupted for 90 days. Cash deltas cover different periods and cannot be compared as equal-duration profit.

**UI and failure tests.** Offline Chrome at 390 and 1,366 pixels covered 46 screen observations and eight more with 25 ships in five formations. No page exceeded viewport width. At 390 pixels the large Fleet page went from 123,093 to 4,184 pixels and HQ from 17,387 to 8,929, with details closed. The mature Bridge can still run past 13,000 pixels and a few small targets remain. These are emulated viewports. The browser tests used staged fleet, battle and colony states. A separate security watch stopped for raiders on day 3. Paying them, reloading and resuming kept day 8 as the deadline. The next interruption came on day 7. In the colony test, four settlers supplied two workers. Reassigning them to A3 staffed the clinic and left A2's farm unstaffed. Reload and restore were checked in the engine.

## Reproduce

```powershell
node tools/run-tests.mjs
node tools/run-bot.mjs 110 3 careful normal derelict
node tools/power-careers.mjs 6 365 ../QA-Factions/start32
node tools/power-careers.mjs 3 10950 ../QA-Factions/long32 0 5 7 1 9
$env:CAREER_SEED_BASE='3832001'
node tools/power-careers.mjs 6 365 ../QA-Factions/start32b
Remove-Item Env:CAREER_SEED_BASE
```

Use empty output directories for new runs. The runner resumes existing results. For the watch comparison, pass end-save filenames to `node tools/compare-watches.mjs`. The original local snapshots came from rescue31 IDs 1, 11 through 91 by tens and verified31 IDs 0, 10, 15, 30, 35, 40, 50, 55, 60, 80, 85. Those saves are not bundled.

## Design references

- [X4 Foundations global orders](https://wiki.egosoft.com/X4%20Foundations%20Wiki/Manual%20and%20Guides/Objects%20in%20the%20Game%20Universe/Orders%2C%20Behaviours%20and%20Assignments/Global%20Orders/Blacklists/?xpage=print) informed the separation between standing limits and an individual captain’s assignment.
- [SimCity utility maps](https://akamai.cdn.ea.com/eadownloads/u/f/manuals/GAME-SIMCITY/SimCity_2013.pdf#page=9) suggested displaying service coverage geographically. TallySpace shows who will lose a shift before power and labour move.
- [Into the Breach](https://subsetgames.com/itb.html) makes threats readable before committing. The combat strip shows conditional exposure to enemy fire and its consequences for the screened hull.
- [Star Traders Frontiers](https://store.steampowered.com/app/335620/Star_Traders_Frontiers/) connects specialist crew and careers. A personal goal here can make giving an inexperienced crew member the lead worth the risk.
