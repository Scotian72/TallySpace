# TallySpace v3.7.53 · Commercial relations

## First run

Open **Market → Commercial relations** on the starting skiff. Two buyers are within reach from Hollow Drift. Arclight Refit Cooperative wants 12 salvage and Vesta Farm Cooperative wants 22 water. Select **Buy & load**, plot the destination with the port button, fly there, then use **Deliver** in the same panel. Ordinary market sales do not satisfy a reserved order. You can sell or lose the goods and replace them before the deadline.

[Opening quote](accords53/order53.png) · [Arclight receipt](accords53/receipt53.png) · [Disputed shipment](accords53/claim53.png) · [Treaty budget](accords53/treaty53.png)

The first Arclight shipment in fresh Normal Derelict seed 50100 cost 1,171 GT. The cooperative reserved 4,237 GT from its operating account. Delivering on day 3 put three parts on the local market and reduced wear on the plant. The 3,066 GT cargo margin included no allowance for fuel. Pricing the 18 fuel units burned at the departure price of 78 GT and allowing 50 GT for a day at berth gave an estimated 1,612 GT outbound margin. An immediate empty return and refuelling to the starting level left **258 GT** on the whole trip. Loading a return cargo means taking its market risk as well.

## Agreements that can fail

- Ten one-hop lanes use existing ports, firms and stock. The directory hides uncharted contact regions. Each order has a 14-day collection cycle. The customer keeps 5,000 GT in working cash and reserves the rest of the bill on loading.
- Pass while the order is open and a funded competitor can buy stock, pay 900 GT operating costs and take the job. They receive payment on arrival. The plant gets the same output either way. Only one substitute load can be tracked at a time.
- Build two trust through successful deliveries to qualify for an exclusive 84-day term at 35 faction standing. Six seven-day collection windows pay a 28% premium. Keep doing ordinary contracts. Exclusive supply limits only the special orders on this panel. The player flies them on the flagship.
- A missed window lets the rival try to fill the order. A failed delivery refunds the buyer and leaves the remaining cargo in your hold. Two strikes end exclusivity. An unfunded or suspended buyer, missing source stock, insufficient standing or a closed lane at the window check waives the strike.
- Each delivery earns influence with the buyer’s governing faction, capped at 12. A competitor can spend 900 GT on a false claim against an exclusive shipment. Wait for it to clear, pay 1,200 GT or spend one influence on appeal.
- Three influence and 50 standing unlock a 28-day embargo on the competing company. It blocks new board work and substitute orders and cuts that company’s simulated local sales by 45%. Existing freight continues. The target’s government loses four standing with you, even when it is also the sponsor.
- Sabotage costs 1,800 GT. Success forces a maintenance shutdown until repairs. Exposure costs eight standing, up to two influence and adds 12 heat. There is a 28-day cooldown.

## Mutual defence

An industrial ally with 55 or higher standing and a fleet can sign an 84-day defence treaty. Choose manual control or a cumulative automatic cap of 2,600 or 5,200 GT. The daily check uses the existing orbital station guard bids. A local allied settlement, a spare ship, launch funds, stores, a timely arrival and sufficient player reserves are all required. A guard can still be lost. Patrol contributions of 1,500 GT fall outside the launch cap and always need your approval. Ignoring a call costs six standing and ends mutual defence. The industrial agreement has its own standing requirements.

## Fresh-save comparison

Run `node tools/run-accords.mjs 12`. Each policy starts from the same 12 new skiffs, seeds 50100–50111. The player attempts eight actual round trips, refuels at Hollow Drift and waits between orders without doing other paid work. Exclusive policies sign after two deliveries. All use the normal game clock, escape combat when possible, pick the first available event answer and reload after loading each shipment. The return-cargo policies try to buy 12 parts at Arclight above a 5,000 GT cash threshold. The maintenance policy also books up to 3,600 GT of hull patches under 40% integrity while protecting 5,000 GT.

| Policy | First trip mean | Eight trips completed | Mean cash change among finishers | Finished ahead |
|---|---:|---:|---:|---:|
| Single orders, empty return | +144 GT | 3/12 | −8,425 GT | 0/12 |
| Exclusive, wait out claims | +144 GT | 3/12 | −1,274 GT | 1/12 |
| Exclusive, appeal | +144 GT | 3/12 | −1,303 GT | 2/12 |
| Appeal and carry parts back | +651 GT | 3/12 | +2,678 GT | 2/12 |
| Carry parts and patch hull | +651 GT | 10/12 | −3,794 GT | 2/12 |

The maintenance policy spent an average of 5,025 GT on repairs across the 12 attempts. One stopped skiff needed 19 fuel and had 16. The other had 938 GT against a 1,290 GT purchase. Completion and profitability differ. The cash means cover different survivors, so the difference between those means cannot measure the cost of a repair policy. A stopped run means the test player failed to finish its prescribed loop. It can still be possible to repair, borrow or do different work. These are short opening scenarios, not lifetime company earnings.

## Verification

The offline browser test used a fresh skiff at 390 and 1280 CSS pixels and passed the opening shipment to a competitor at 320. Prepared saves exercised appeals, embargoes, failed sabotage, treaty budgets and funding a patrol call. Phone checks used desktop Chrome emulation. The automated station test booked a guard from a live ally, consumed six units of stores and retained the three-day ETA and cumulative spending through reload.

All 1,168 tests passed, including 14 commercial relations checks. Run `node tools/run-tests.mjs --suites=CAZ,WD,NGD` for focused checks or `node tools/run-tests.mjs` for the full suite. Earlier saves receive an empty agreement ledger. Save format remains version 3.
