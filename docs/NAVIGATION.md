# Reading the Bridge charts · v3.7.75

Start on **Bridge → Region map**. Selecting a spot previews a trip. The ship stays where it is until you confirm travel or give orders. **My ship** returns to your sector, **Find** searches the charts and **Route** opens the destination search.

| View | What to look for | What you can do |
| --- | --- | --- |
| Atlas | The cyan ring identifies your region. Lines show gate connections. Dashed purple crossings need a transit licence. | Select a region or use the menu. Swipe horizontally on narrow screens. Unconfirmed regions still need contact or survey work. |
| Sector | Rings show security. Higher scores are safer. Teal marks freight activity and gold dots trace your course. | Select a stop, compare prices, preview hazards and fuel, or open **View system**. Expand **Symbols, security and fuel prices** for a key and side-by-side list. |
| System | The name above the illustration identifies the place being inspected. The ship line above it always identifies your real location or journey. | Use the location menu to switch stops. **Back to sector** returns to the chart. Pin a stop for later or use existing travel and fleet controls. |

## Inside a system

- **Station** lists local industries and port services. At a suitable dock, walk the deck, review contracts, trade or visit the yard. Remote viewing does not permit remote purchases.
- **Ships** lists company vessels here and on approach or departure. Cyan is the flagship. Gold marks other company ships. Positions are schematic and update as voyage days pass. Up to six markers are drawn, with every matching vessel on the list.
- **Planet**, **Moon** and **Belt** open [local surveys](BODY-SURVEYS.md). Only labelled bodies accept flight orders. **Survey log** reopens reports from every visited region.
- **Belt** also links registered ore fields to their refineries. Industrial-scale mining uses its existing claims.
- **Survey flora** appears on the Planet marker at charted settlement approaches and on the associated site marker. This is a separate expedition. Review the [field guide](SETTLEMENT-ECOLOGY.md) in the colony’s Flora layer.
- **Independent deep survey** sends a second ship to search the selected body. Check **Expeditions** under the map to recall a team or review and [sell or study discoveries](DEEP-SURVEYS.md).
- **Lanes** lists confirmed neighbouring locations and restrictions. Opening a neighbour changes the view. All travel costs and plans still originate from the actual ship.

## Implementation and checks

`SystemChart.js` reads game state. `WorldArt.js` generates stable pixel art keyed by location, separately from gameplay randomness. The optional bodySurveys field stores flight reports. The existing gate, survey, fleet, docking, market and mining systems remain authoritative.

Run `node tools/run-tests.mjs --suites=ORBT` to check deterministic scenery, visibility, live ship positions, remote access and field links. All 1,299 checks passed in the full suite. Browser checks at 390 and 1,480 CSS pixels covered the map key, chart selection, lane browsing, pinning, station access, returning to the Bridge, plotting and departing for Arclight, and restoring the voyage from an offline save.
