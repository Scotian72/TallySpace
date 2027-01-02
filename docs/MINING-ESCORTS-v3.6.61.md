# V3.6.61 mining escort playthrough

Use **Bridge → Mining claims** on the sector chart. Register a surveyed claim, assign a rigged mining ship, and open **Assign a company escort**. Pick a crewed, armed ship in the same region. It rendezvouses with the miner and travels with it in both directions. Choose **Release company escort** when the convoy is docked to put the escort back on other work. Hired protection can be booked at 1,050 Galactic Tallies per loaded crossing.

## First sale at Tern Kilns

Both browser runs started from a prepared Normal day-8 save with the same ships, crews and ore field. The player surveyed and registered Ember Face, assigned Charter 01 under Gus Zeller, and took prospecting work for Tern Kilns and a survey toward Bellows. On day 16, Charter 01 left Ember Wells with 136 units of ore.

In the company escort run, pirates intercepted the convoy on day 19 while the flagship was on the Bellows survey. Captain Ada Oyelaran’s frigate Kiln Watch took 10 hull damage in the screen. The pirates got through, took 20 ore and did four hull damage to Charter 01. The miner sold the remaining 116 ore at Tern Kilns on day 21. The hired run reached the same sale day without an interception and sold all 136 ore. The runs use the same starting save and route. Fleet activities can consume different random draws, so these outcomes measure the cost of each run and give one example of a raid.

| Claim ledger through day 21 | Kiln Watch | Hired escort |
| --- | ---: | ---: |
| Escort payroll | 7,776 GT | Included in fee |
| Escort fuel bought | 1,344 GT | Included in fee |
| Escort dock fees | 335 GT | Included in fee |
| Escort repairs | 11,390 GT | Included in fee |
| Hired fee | 0 GT | 1,050 GT |
| **Total escort cost charged to claim** | **20,845 GT** | **1,050 GT** |
| Ore sales | 15,428 GT | 18,088 GT |
| **Claim net after setup and running expenses** | **−18,382 GT** | **+4,073 GT** |

Kiln Watch was a used frigate with a repair threshold of 80%. Crossing that threshold triggered work on critical systems, so the repair bill includes existing wear and cannot be attributed entirely to the hit. The ledger books fuel when purchased and assigns the owned escort’s wages and dock fees to the claim while it is on duty, including days spent waiting at the mine. An already crewed company ship still draws wages when idle. The comparison covers the first loaded leg through the sale and excludes hull purchases and refits.

The browser check used the desktop and 390 px layouts. The regression suite tests a rendezvous from another port, a save and reload during a crossing, a successful interception, and separate cost accounting.
