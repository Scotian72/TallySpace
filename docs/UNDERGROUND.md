# TallySpace v3.7.50 · Underground trade

At **Hollow Drift → Market → Splice Union**, check the Sensor Suite. On the opening skiff it costs 6,360 Galactic Tallies and takes four units of hold space. The Blackline fence offers 8,640 GT. The estimated outbound leg costs 1,404 GT. That leaves **876 GT if you get through**. Seizure loses the purchase, another 4,080 GT in fines and the trip costs. Look at the risk average before buying.

[Opening bid](underground50/fence50.png) · [Sale at Blackline](underground50/sold50.png) · [Inspectors](underground50/officer50.png) · [HQ sale review](underground50/audit50.png)

## Where to take stolen components

| Network | Ports | Preferred module |
|---|---|---|
| Splice Union | Hollow Drift, Blackline Expanse, Hooklight Yard | Sensor Suite |
| Cinder House | Ember Wells, Slag Hook, Toll Ash Pier | Armor Plating |
| Low Tide | The Pale Reef, Wren’s Edge, Drowned Flag, Scuttle Anchorage | Engine Tune |

Each group remembers your conduct independently. **Who trusts you** shows all three relationships. Buying a crate costs cash and adds 3 heat. Stock changes weekly. You can also lift a marked module from a disabled ship with a registered owner. This takes an extra day, raises heat by 13 and risks hull damage. Choosing it uses up that wreck. Legal salvage remains available on eligible wrecks.

One flagged crate can ride alongside one sealed shipment on the flagship. Your choices include the following.

- **Fence it elsewhere.** The source port refuses the crate. The receiving network pays a premium for preferred equipment. Each group shares an 18,000 GT buying fund across its ports and recovers 300 GT per day up to that limit. A sale adds 7 heat and earns one trust.
- **Keep it.** A yard can clear the serial and install the component for 34% of retail. The normal fitting, berth, conflict and capacity checks still apply. A seizure before you reach the yard costs the crate, 34% of retail, 16 heat and local standing.
- **Give it up.** Surrender frees space with no refund. Where the supplier is known, this costs two trust. It does not cancel existing heat.

The Market cash-flow statement includes purchases still aboard, sales, restitution, inspector payments, counterfeit papers and associated fines. Travel, routine Patrol fines, sealed consignments and proceeds from selling a ship are separate.

## Earning access and taking risks

Delivering an unfiled sealed lot earns trust with its supplier. Selling a stolen component earns trust with the buyer. A lost consignment hurts the supplier's trust. Trust ranges from −5 to +8. Below −2 the network will still buy but refuses to supply stolen modules. Higher trust lowers component prices and improves bids.

**At one trust**, with a crate or unfiled lot aboard, you can approach the inspector for a connected destination. The 950 GT fee is spent either way. A report adds 14 heat and costs trust and standing. Acceptance cuts the seizure chance for each flagged crate and sealed lot by up to 18 percentage points. It covers the next landing only, at the agreed port within six days. Inspections retain a minimum risk. Ordinary contraband, outstanding Patrol fines, checkpoints and pirates are separate. You must wait seven days between offers.

**At two trust**, meet an off-book fleet ship at a Night desk. False registration costs 4,500 GT or 8,500 GT with a paid registrar. Paying extra lowers rejection risk by up to 18 points. Both choices add 5 heat. Only one certificate can be active. It identifies one specific fleet entry and hull registry. The original title remains off-book.

Open **HQ → Sale and dismantling → Review sale** at a shipyard. Review is free. Confirmation triggers the audit and uses up the papers, which expire after 30 days. Rejection leaves the ship, wages and debt in place, costs 8,500 GT and adds 28 heat. The issuing ring loses three trust and local standing falls. Success adds 12 heat, earns two trust and settles the normal crew, severance and lender accounts. This is a one-use sale attempt. It does not permanently legalize a ship or allow a flagship trade-in.

## Test results

I flew the same Hollow Drift to Blackline crossing on 300 matched Normal skiff seeds per row. Each bought the sensor suite, reloaded the save, took the first available event option and attempted escape in combat. The first row starts fresh. For subsequent rows I set the listed trust and heat before purchasing to isolate their effects. The inspector column counts offers reported to authorities.

| Initial trust | Initial heat | Pay 950 GT | Reported | Sold / 300 | Mean before travel | Mean after travel estimate |
|---:|---:|---|---:|---:|---:|---:|
| 0 | 0 | No | — | 244 | −94 | −1,498 |
| 4 | 0 | No | — | 244 | +1,184 | −220 |
| 4 | 0 | Yes | 19 | 280 | +1,853 | +449 |
| 4 | 55 | No | — | 168 | −2,257 | −3,661 |
| 4 | 55 | Yes | 54 | 216 | −1,051 | −2,455 |

The figures are GT per attempt, including purchases, payoffs and fines. Estimated travel covers one outbound leg. It excludes unplanned repairs, the return and the cost of earning trust. A successful crossing can still leave you worse off after returning. This experiment covers one corridor and one component. The [raw results](underground50/trials.json) also report actual wallet changes, which include events and fuel already aboard.

The first trade in offline Chrome started with an unmodified skiff. The sensor suite sold at Blackline on day three. Staged saves then exercised both inspector outcomes and both counterfeit outcomes. On one accepted 20,774 GT sale the entire sum went to the lender. On rejection the ship stayed in the fleet. Browser checks used 320, 390 and 1280 CSS pixels on a computer. Physical phones were not tested.

### Reproduction

```sh
node tools/run-tests.mjs
node tools/run-tests.mjs --suites=UW,BM,PRZ,DK
node tools/run-underworld.mjs 300
```
