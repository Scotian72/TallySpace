# Company security and raids · v3.7.43

For v3.7.44 mining and settlement shipments, Signals officers, scouting orders and player-led raids see [Field operations](FIELD-OPERATIONS.md).

Open **HQ → Dispatch office → Counterintelligence**. The Bridge mail shortcut also opens dispatches. Derelict saves have delayed communications enabled. Classic saves can enable them permanently at HQ.

## A warning from your office

Your order still travels to its intended captain if a rival copies it. The copy includes the filing office and a ceiling on the cash exposed when you sent it. Ordinary orders and reports get one check per packet, even across reloads. Radio and jump drones reduce the odds. Distress beacons and rescue messages are exempt.

* **Protect a shipment.** Active flagship and auxiliary Freight and Emergency Delivery jobs carry a waybill. Rivals who copy it can ambush that specific hull and load on arrival. A protected demand haul is harder to identify. A healthy weapons bay improves the defence. A hit can reduce a success to a partial delivery or a partial delivery to failure. A sponsor may buy back goods from unused board escrow. Abandoning a job closes its lead.
* **Protect cash.** The vault exposes 12% of positive operating cash up to 12,000 GT. This is a share of your cash balance. You cannot spend it twice. An attacker cannot take more than the original disclosure or the current exposure. You have two days from a detected copy to act. Being present at the vault improves its defence. Moving the vault to another staffed port where you are docked costs 1,200 GT and invalidates the previous location.
* **Buy cover.** A 1,650 GT service seals new dispatches for 28 days, cutting the chance of a leak by roughly 80%. It cannot erase a stolen copy. A one-time 850 GT local detail has an 80% chance of stopping one threat. If it loses contact, ordinary defences still apply. A failed detail cannot be purchased again on the same threat.
* **Check the ledger.** The incident log records copies, raids and responses. Sponsor buybacks come from client reserves. Guard and service fees come from your operating cash. An attacking business pays 500 GT to mount a raid and must still have the funds when it strikes.

![A copied fleet order on a 390-pixel phone screen](raids43/warning.png)

## Go after a rival

At either end of a live route, pay 500 GT to try to copy an unexpired dispatch. This uses the weekly intercept slot shared with privateering. The chance depends on sensor condition, escorts and prior raids. Copying launches a witness drone even on failure. Stop the drone or let it expose you before the next action. A successful copy gives you one choice of target.

1. **Ambush at the destination** before the posted day. A branch remittance was taken out of a firm's working capital. If you take it, the firm never gets the money back. For an active industrial shipment, you need free cargo space. The existing booking settles as lost, the buyer gets zero stock, and whatever fits in your hold can be traded. Cargo you cannot carry is lost.
2. **Raid the home vault** by the date shown. Even after the shipment has cleared, the address can remain useful. A carrier pays from its actual route account, which may be nearly empty after dispatch. The displayed amount is an upper bound.
3. **Walk away.** Discard a lead or let it expire. A raid costs a further 500 GT, consumes the lead, triggers a second witness and increases that company's security for 21 days. Even a successful vault raid can lose money.

![A live Marrow Line manifest and vault estimate](raids43/manifest.png)

## Scope

Non-carrier businesses send funded branch remittances along connected lanes for part of each week. Industrial carriers expose active, non-diverted demand bookings with a registered carrier account. The older off-book civilian cache activity is separate. The system does not cover every mining convoy, colony run, special mission or private paid mail bag. Each company has a single vault address. Raids are resolved by simulation using equipment, security, finances and location. There is no separate boarding or tactical combat scene for these actions.

## Playtests

At 390 and 1280 pixels in offline Chrome, a prepared two-ship save received a copied order. Hiring guards and sealing the desk cost 2,500 GT together. Both screens completed a live Marrow Line interception. The player took 40 parts, Vesta received zero and the route posted a 2,149 GT carrier loss. Two further staged arrivals at Arclight exercised both vault outcomes. One paid 734 GT gross, below the combined 1,000 GT copying and raid fees even before witness and travel costs. The other failed. These were staged scenarios, separate from the fresh career runs.

The full `node tools/run-tests.mjs` run passed 1,040 of 1,040 checks. Run `node tools/run-tests.mjs --suites=ZV` for 16 focused checks. The suite covers save migration, invalid entries, copied orders, guarded and unguarded freight, one-time settlement, expiry, relocation, paid guard failure and a remote freighter.

### Fresh careers

Run `node tools/run-bot.mjs 365 3 careful normal derelict` with `BOT_LONG_CAMPAIGN=1`, `BOT_ACADEMY=1` and `BOT_MAIL=1`. Compare `BOT_SECURITY=0` with `BOT_SECURITY=1`. The cautious bot seals dispatches above 16,000 GT and hires guards on a warning with at least 3,500 GT available.

| Nine careers per policy | Standard | Seal and guard |
| --- | ---: | ---: |
| Completed the year | 9 | 9 |
| Copies detected | 226 | 75 |
| Shipments downgraded | 130 | 16 |
| Vault losses | 38,938 GT | 12,000 GT |
| Security spending | 0 GT | 243,600 GT |
| Combined ending cash | 4,305,004 GT | 4,618,459 GT |

[Career results](raids43/careers.csv). Five of nine protected starts finished ahead in cash. Spending averaged 27,067 GT per protected career. The largest benefit was avoiding cargo losses. Vault savings alone would not have covered that bill. The two policies produce different hiring, contracts and purchases, so cash differences cannot isolate the return on security.

### What to spend on one order

Run `node tools/run-security.mjs` to isolate one order to Vesta Ring across 100 identical starting seeds per policy. Each company has two ships and the full 12,000 GT vault exposure. The fixture advances the security clock two days without simulating travel, wages or market activity. [All 600 trials](raids43/order-sweep.csv).

| Policy | Copies | Vault hits | Fees plus theft over 100 orders |
| --- | ---: | ---: | ---: |
| Standard | 12 | 6 | 72,000 GT |
| Seal | 6 | 2 | 189,000 GT |
| Guard on warning | 12 | 1 | 22,200 GT |
| Seal and guard | 6 | 0 | 170,100 GT |
| Move on warning | 12 | 0 | 14,400 GT |
| Jump drone | 7 | 3 | 716,000 GT |

For occasional orders, guard on warning. The moving test assumes a second dock is available immediately and excludes the voyage to get there. Each sealing trial pays for all 28 days but sends just one order. Sealing makes more sense with several ships sending repeated messages. A drone's main benefit is delivery speed. The one-order test gives it no credit for saving a rescue or a time-sensitive job.
