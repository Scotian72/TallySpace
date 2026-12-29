# Parts on the way · v3.7.25

In **Contracts**, an ordinary job bound for a faction buyer can show a separate order for twelve parts. The offer includes the deadline, arrival estimate, quantity aboard, cost to top up and margin after cargo cost. The one-off purchase uses current market prices. It checks the main contract's cargo reservation, treasury, departure costs, cash reserve and wages. It does not launch the ship or commit you to either job.

Take the main contract separately. On arrival **Market** and **Contracts** show what the parts cost and how a tender compares with a local sale when available. Deliver explicitly. Arrive late and you still own the parts. The buyer may have paid somebody else. Every other 28-day round an industrial ally with stock below target gets priority to post a funded request, even before you own a yard. Other rounds retain the ordinary rotation.

## A real accounting error

One expansion run in the long career audit stopped on day 373. The ship earned 1,765 GT carrying a load on the way to its assigned route. The previous service account included the money as scheduled receipts before the first scheduled departure. The audit correctly detected a mismatch with zero completed freight.

The service account now separates the two income streams and includes both once in operating margin. On older complete ledgers, loading subtracts completed freight and any outstanding scheduled advance to recover the incidental income. Incomplete ledgers do not invent a historical split. Company cash never changes during migration.

- Reloading the actual day-373 save preserved 533,223 GT. It showed 0 GT scheduled freight, 1,765 GT positioning income, 24,476 GT operating costs and a −22,711 GT margin. All checks passed on that save.
- Replaying the same start with the ledger fix reached day 7,301 with 6,179,594 GT and no audit flags. The original stopped run is retained in the audit. This retest isolates the accounting change from the later test-player adjustment.

## Checks

- In offline Chrome at 320, 390 and 1,360 pixels, a prepared Union offer was paired with an actual survey to Arclight. The ship spent 1,414 GT at New Canaan, arrived on day five, and delivered twelve parts for 2,600 GT. The cargo added **1,186 GT** before shared voyage expenses. The restored save had no parts left, one delivery and the correct payment.
- Ten matched fresh first-year runs with the updated test player included five tenders from existing cargo. Eight finished the year. Freight and reckless play still went bankrupt. No audit flags. Four ended with more cash, one with less and five unchanged. These are small, path-dependent samples.
- A separate experiment let the bot buy extra parts on matching trips. Six of ten first-year careers completed 19 tenders for 44,254 GT in receipts and 15,072 GT over cargo cost. Two of those six ended with less cash than the comparison run. For this reason the game leaves the additional purchase to the player. The regular test player only sells existing stock when it covers cost and matches or beats a valid local bid.
- The full suite passed 854 of 854 checks. Run **node tools/run-tests.mjs --suites=PI,SR,BL** for the 35 targeted checks, including old live and completed accounts, expired tenders, reserves for return fuel and stale quotes.

## Who settles the frontier

**node tools/faction-frontier.mjs 100** uses 100 seeds at five different Cinder Veil discovery dates. Each test advances 260 industrial periods and lets all local claims lapse. The simulation sets each hub's parts stock to normal before each period to isolate financial competition. It skips daily flight events, real market drift and player settlement choices.

| Approximate year charted | Union first | Halvorsen first | Freeholds first | Breakwater first | Keel first | Occupied sites at end across 100 trials |
|---|---:|---:|---:|---:|---:|---:|
| 0 | 43 | 56 | 0 | 1 | 0 | 378 |
| 1 | 30 | 67 | 2 | 1 | 0 | 374 |
| 5 | 21 | 58 | 14 | 7 | 0 | 357 |
| 10 | 11 | 63 | 20 | 6 | 0 | 326 |
| 15 | 7 | 52 | 33 | 7 | 1 | 320 |

Later discovery gives the Freeholds a larger role. The smallest operator still won first claim just once across 500 scenarios. Orthean and Tessaran contact was not established in these scenarios. Only three settlements were abandoned across the experiment. The remaining balance question is whether maintenance, real disruptions and regional specialisation should matter more after construction.
