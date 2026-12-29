# Freight on the way | v3.7.23

A captain can take a small consignment when the ship is already going to the delivery port. The captain can accept a fee too small to justify sending the ship there on a trip of its own.

## Giving orders

In **HQ** or **Fleet**, open a ship's orders and choose **Freight on the way**.

- **Match work focus** is the default, including for older saves. The captain can take a load if the work focus permits Freight.
- **Allow outside focus** lets a specialist carry one without changing their main job preference.
- **Fly empty** skips these offers. Requiring approval also prevents automatic bookings. Changing the order leaves a load already aboard intact.

This applies to independent map dispatches, travel to another market to find work, positioning for a scheduled service, returning to Ember Wells and returning for an earned freight pickup. It does not divert emergency responders, send a formation off course, fill an occupied hold, or book a public job in an uncharted system. The flagship remains under player control.

The existing leg must launch on its own fuel, stores and spending authority. The broker can offer one consignment of 8–40 units, subject to capacity, competition, permissions, crew safety, ship condition, risk orders and buyer funding. There is no paid search fee or captain's advance. Normal funded board rules apply. A partial delivery pays 55%. Failure pays nothing and may cause injury or damage. The captain weighs expected receipts against failure risk without charging the same fuel or payroll a second time.

The ship's status and reports show the load, destination and fee. The orders show lifetime receipts for these loads before travel costs. The ship and active route account for the same income. The company gets paid once. A return consignment never counts as another main tender delivered. Crew can remember the job. Traffic, damage and changes in demand still matter.

## Matched tests

Run `node tools/positioning-trials.mjs` for both comparisons. The trials use prepared ships and captains to hold starting conditions constant. Run `node tools/run-tests.mjs --suites=BL,DF,CS,CW,RX` for targeted regressions.

### New Canaan to Arclight Yard

In 100 matched dispatches on each policy, the captains found 53 loads. They completed 39, partially delivered 10 and failed 4. The other 47 trips flew empty. All 100 arrival dates matched after a mid-flight save and reload. Both groups took 203 travel days in total against 200 planned. The same 540,970 GT left the ship accounts at departure in each group.

| Across 100 trips | Empty | Freight allowed |
|---|---:|---:|
| Additional receipts | 0 GT | 41,667 GT |
| Net cash change after ship expenses | −693,602 GT | −651,935 GT |
| Operating result with fuel adjustment | −386,640 GT | −344,973 GT |

Fuel remaining in the tank is valued at its departure price for the operating figure. The fee covered part of the cost of going where the owner wanted. It did not turn these trips into a profitable standalone route.

### Vesta standing contract

150 matched pairs ran for up to 30 days or until the assignment ended. The scenario starts with a discount bid, staffed ship and an open shortage. No one guarantees renewal.

| Across 150 assignments | Empty | Freight allowed |
|---|---:|---:|
| Days assigned | 3,947 | 3,918 |
| Extra loads booked | 0 | 216 |
| Receipts from those loads | 0 GT | 305,503 GT |
| Route cash change | −1,522,460 GT | −1,193,849 GT |
| Operating result with fuel adjustment | −1,979,090 GT | −1,651,781 GT |
| Main cargo units delivered | 13,500 | 13,420 |
| Missed pickups | 3 | 3 |
| Main deliveries on time / late | 281 / 14 | 279 / 13 |
| Active at day 30 | 93 | 91 |

The freight policy improved cash in 105 pairs, hurt it in 18 and tied in 27. Aggregate operating losses fell by 327,309 GT. Assignment lengths, subsequent work and crew outcomes can diverge once a side contract is taken. Comparing no-load outcomes caught a problem where checking a dock changed unrelated random rolls. The final version uses separate rolls for the consignment. The discount Vesta bid still needs a stronger price or a cheaper hull to justify sustained use.

The offline Chrome test used a prepared two-ship save at widths of 320, 390 and 1360 pixels. HQ and Fleet controls agreed, the captain collected 1,456 GT on arrival, and the ship held at the ordered destination.
