# TallySpace v3.7.51 · Who owns the docks?

Start on the skiff at **Hollow Drift → Market → Criminal networks**. Anja Quill wants a sealed inspection roster taken to Arclight. In the opening test, she reserved 4,951 GT for it. Rafi Serrat offered 6,651 GT for the same case. I took Rafi’s offer and flew back. Anja sent the picket *Blue Hour* to meet me.

[The offer](networks51/office51.png) · [The handover](networks51/choice51.png) · [The pursuit](networks51/hunt51.png)

## Know your employer

| Leader | Organisation | Ships | Preferred rival |
|---|---|---|---|
| Anja Quill | Splice Union | Blue Hour, Sideband, Quiet Wire | Cinder House |
| Rafi Serrat | Cinder House | Red Anvil, Slag Rain, Rivet | Low Tide |
| Mara Venn | Low Tide | Salt Widow, Tidepool, Low Lantern | Splice Union |

[Open Splice Union’s roster](networks51/fleet51.png). Every ship has a frame, station, strength, condition and readiness date. Ships on a raid or a hunt leave a gap at home. A group pays 330 GT per available ship each week, 470 for routine repairs and 7,800 to restore a disabled ship after its waiting period. The same funds cover fence purchases, courier fees and attacks. The 18,000 GT limit remains. Daily replenishment depends on territory, from 160 GT with one desk up to 420 GT. The previous fixed 300 GT applies at three desks.

Each boss considers an attack every 56 days. The schedules are staggered. An attack costs 1,900 GT and gives the defender seven days to react. Rivals prefer their enemies and player holdings. Computer-controlled rivals leave each other's last safe house alone. A player can take it and displace the organisation. Taking a brokerage changes who buys stolen modules and offers new deals at that port. Previous suppliers remain responsible for their earlier consignments. Station government and colony ownership are separate.

## A job you can betray

- A dispatch takes one cargo unit. Acceptance reserves payment from the employer. You choose the flight and can carry other work if there is space. The deadline, destination, risk and outbound estimate appear before you sign. No job is mandatory.
- At the destination, open **Market** to finish the handover. Honour the deal for two trust and four heat. Better trust raises future fees. The quoted offer is fixed once you take the case.
- A solvent rival may pay 1,700 GT more to buy the leak. This earns two trust with the buyer, costs five with the employer and adds 12 heat. It cancels the employer’s current attack, if any. A spare ship and 1,200 GT let the boss hunt your flagship on approaches touching their territory for 14 days. Avoid those routes, escape or fight. The case cannot be sold twice.
- Customs can seize the case. Seizure costs 1,300 GT, ten heat and lost standing. Abandonment, loss and expiry also forfeit the fee and cost two trust. A [paid inspector](UNDERGROUND.md) can help on the named landing. The regular Patrol still checks warrants.

## Take and hold territory

1. At an eligible port, open an outlaw post for 18,500 GT. Allow six days for construction and 280 GT daily rent. Dock at the target desk with a fit flagship.
2. A challenge costs 3,500 GT, 16 heat, six local standing and five trust. It counts toward a raid warrant. An unguarded brokerage falls immediately. Otherwise fight its guard under normal ship combat rules. Force surrender or drive it off to win. A failed challenge locks out another attempt there for seven days.
3. Choose full collection, quiet collection or hired guards in Market. Each desk pays 1,050 GT in weekly wages. Full collection adds two heat. Quiet collection pays 60% without added heat. Guards add 1,000 GT in weekly costs and 35 defence once paid. Receipts come from the existing outlaw post balance. Unpaid wages or closing the post can lose holdings at settlement.
4. Watch the Bridge for challenges. Keep up to three ready ships at the threatened port. A remote defence resolves automatically with possible damage. Move ships away if a different job is worth more. You can also surrender the desk.

[After a win](networks51/control51.png) · [After a loss](networks51/loss51.png)

## What the tests say

### Courier runs

I used the same 100 Normal Derelict seeds for each row. Each captain accepted, saved and reloaded, flew to Arclight, attempted the handover and returned directly to Hollow Drift. The bot tried to flee fights and topped off fuel after returning. The two higher-trust rows stage trust only. The first fee schedule lost 1,176 GT on average for honouring the deal. The revised schedule increases the base fee and rewards repeat business.

| Choice | Starting trust | Paid | Pursuits | Mean change in cash | Mean final heat |
|---|---:|---:|---:|---:|---:|
| Honour | 0 | 81 | 0 | +39 GT | 4 |
| Leak | 0 | 81 | 81 | +1,269 GT | 11 |
| Honour | 2 | 81 | 0 | +606 GT | 4 |
| Honour | 4 | 81 | 0 | +1,173 GT | 4 |

All 400 ships returned. Betrayal still paid best on this one trip. The comparison includes events and refuelling but excludes later repairs, lost access and the cost of rebuilding trust. This is a forgiving escape outcome. Longer criminal careers and repeated pursuit remain balance questions. [Courier data](networks51/couriers.json)

### Holding Hollow Drift

For 100 matched seeds I staged the same incoming Cinder House attack with the flagship elsewhere. Only the guard policy and stationing of the two crewed Wardens varied. The test isolated one settlement and one attack.

| Ships stationed | Extra hired guards | Held out of 100 | Mean weekly desk receipts less desk wages |
|---|---|---:|---:|
| None | No | 9 | 1,328 GT |
| None | Yes | 20 | 328 GT |
| One | No | 39 | 1,978 GT |
| Two | No | 90 | 1,978 GT |
| Two | Yes | 93 | 978 GT |

The extra guards helped most at an empty port. A second Warden provided a much larger improvement in this scenario. The figures exclude ship payroll, post rent, repair, relocation and other work the Wardens could have taken. [Defence data](networks51/guards.json)

### Rival activity over 20 years

Twenty isolated simulations ran the weekly territory and ship rules through day 7,300 without player intervention. The first schedule averaged 468.8 ownership changes across ten ports. Slower attacks and territory-dependent income reduced that to 248.9. All runs still saw changes in the final year, and every run saw at least one organisation recover from a one-port position. In 18 of 20 runs a network fell below 1,000 GT at some point. These trials omit the rest of the career economy. The networks use a simplified operating budget and abstract fleet movements between ports. They do not simulate full individual crew careers. [Territory data](networks51/territory.json)

Offline Chrome checks included both handover choices on fresh saves, a return interception after reloading the outbound order, and both combat outcomes from prepared saves with open outlaw posts. The views used 320, 390 and 1280 CSS pixels on a computer.

### Reproduce

```sh
node tools/run-tests.mjs
node tools/run-tests.mjs --suites=NW,UW,BM,CB,DK
node tools/run-networks.mjs 100
node tools/run-defence-watch.mjs
node tools/run-territory.mjs
```
