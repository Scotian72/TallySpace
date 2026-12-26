# HQ budgets and two-colony stress tests

Open **HQ → Colony supply → HQ logistics spending limits**. The working-cash floor protects unrestricted company funds. The rolling seven-day ceiling accounts for routine route expenses paid during the window, outstanding carrier escrow and the estimated remaining cost of company ships. A blank ceiling leaves routine spending uncapped. Setting it to zero stops new routine awards. Awarded voyages continue to settle, so delays and extra costs can exceed a previous estimate.

Fund the emergency reserve separately and allow it on individual routes. HQ can use that reserve for a forecast shortage when it cannot book a suitable routine trip in time. The per-route bid ceiling still applies. Unused emergency escrow returns to the emergency reserve.

The 21-day projection uses current stock, local production, consumption, estimated arrival at orbit, and shuttle schedules. It warns if a shipment is expected after the projected shortage, including cases where the stated orbital target looks covered by cargo committed elsewhere in the schedule. An unladen booking can slip. The card flags when coverage depends on those pickups. The projection assumes no unbooked relief or future repairs.

Before a return is authorized, the buyer details show cash remaining, reserved cash, demand per good and stock protected for the colony. The pre-award estimate shows a projected buyer deadline. The actual deadline is set when cargo loads. A late or lost shipment releases committed funds for the missing cargo, and only delivered cargo earns a sale.

## Measured career

All four branches started at day 791 of the Normal Derelict career from the [previous freight replay](FREIGHT-ACCOUNTS-v3.6.85.md). Each ran 28 days with a midpoint reload and no further owner top-ups. The existing crews and HQ continued their assignments. These are comparisons of one established career, with construction and company overhead outside the site margins.

| Case | Silt Basin operating margin | Lark Sluice operating margin | What happened |
| --- | ---: | ---: | --- |
| Control | +12,943 GT | +10,881 GT | Both orbital depots operated 28 days. Lark recorded seven days with a surface shortage. |
| Downturn | +6,374 GT | +22,490 GT | Reduced starting company cash to 72,000 GT, raised Slag Hook fuel prices for 14 days, and set an 18,000 GT floor and an 8,500 GT ceiling. Lark's depot operated 18 of 28 days and the site recorded ten shortage days. Silt's depot operated all 28 days. |
| Lost return | +22,485 GT | +22,432 GT | Added pirate pressure and replayed seed 5. Order 157 landed six units at Silt Basin, lost all eight parts on the way back, and earned and paid zero on the return. The 3,493 GT inbound expense remained on the books. A second Silt return was also lost. |
| Buyer exhaustion | −14,911 GT | −32,881 GT | Both cooperatives started with only enough cash for existing reservations. As some bookings released cash, the remaining 535 GT at Silt and 2,190 GT at Lark were both below the minimum gross needed for an outside return. The inbound trips kept spending cash. |

Both colonies finished all four windows at 100% health with zero overdue upkeep. Their freight accounts reconciled exactly. In the exhausted-buyer case, 47,792 GT of combined operating losses made both sites dependent on the rest of the company. The 28-day control cannot establish long-term self-funding.

## Reproduce and verify

Run `node tools/run-colony-stress.mjs <save.json> 28` with an established save containing two active supply agreements, a staffed logistics desk and a hired return shipment currently aboard. The script records the stress inputs, cash, site margins, shortages, overdue bills, cargo losses, and day thresholds. Add an output prefix as the third argument after the save path and day count to keep the end-state saves.

All 530 regression checks passed. The browser verified saving a cash floor and ceiling, funding the separate emergency reserve, reloading both settings, and displaying the colony shortage and buyer cash at desktop and phone widths.
