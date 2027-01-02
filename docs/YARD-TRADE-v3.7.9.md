# Ship sales and settlement growth · v3.7.9

## How to play

1. Open **Shipyard → Company design office** once a company yard is running. Research hull architecture and save a hull drawing. On **Build**, select the drawing and fittings. Prospective buyers favour freight capacity, passenger service, probes or drone support. Offers can change while you build.
2. Choose an available slip. Start construction and keep the site healthy. Each order consumes cash and materials on acceptance. Research occupies the main slip. An unfinished order can be cancelled for half the unused labour charge. A finished hull occupies its slip until handover.
3. At completion, add the ship to your fleet or open **Review sale**. Compare cash now, weekly target, credit risk and margin. The sale transfers one ship and leaves the drawings in your library. You can sell even at your fleet limit.
4. **Sales** reports actual collections, unpaid balances, write-offs, lifetime direct cash margin and the latest sale per customer. A frontier site's ledger also records collections as sales and construction charges as capital. Count the receipts once. Margin excludes the value of frontier inventory, transport, research, expansion and site overhead. Kiln includes market materials purchased on order.
5. **Expand** adds slipways and connects to frontier development. Survey an unclaimed site, file, supply and assemble an outpost, plan a station, build habitats and book arriving settlers. Select the settlement before giving construction orders. The Bridge has its supply, defence and district controls. The active yard and selected settlement can be in different systems.

| Expansion | Direct cost | Metals / parts | Work days | Operating requirement |
| --- | ---: | ---: | ---: | --- |
| Assembly annex | 96,000 GT | 16 / 10 | 32 | Same source as the main yard. Frontier stations need 42 orbital workers. Kiln buys materials locally. |
| Colony works | 72,000 GT | 12 / 9 | 40 | Frontier only. Requires the annex, 42 orbital workers and a healthy colony with 36 residents. Uses surface stock. |

Starting housing accommodates 34. Add housing and bring in settlers to reach 36. Losing residents pauses the colony works independently. The first two slips remain subject to their own requirements. A station falling below 55% integrity stops frontier construction.

## What a sale changes

A customer needs a compatible use, a price within its tier ceiling and enough available cash to cover at least 12% up front while retaining 16,000 GT. Large premium designs may find no bidders. Offers are checked again on transfer. There are no binding preorders. Each buyer can purchase again after five years if its previous credit account has closed.

The balance is due in 52 weekly instalments. Only money collected from the buyer's real account reaches the player. Six successive short payments, closure or 104 weeks outstanding writes off the remainder. The buyer keeps the ship. A scheduled freight rival gets a hull on the first purchase, 6% lower freight cost and 3% lower open bids. Other operating companies cut base overhead by 15%. Buyers operate at company scale. Individual sold ships do not have independent map paths.

## Trials

From the same staged Lark orbital yard on day 116, Shoal cost 261,240 GT in direct charges. Six firms offered 305,775 GT. The simulation replenished the player's station stores daily in the credit trials. Customers paid from their normal accounts.

| Buyer | Result | Collected | Direct margin |
| --- | --- | ---: | ---: |
| Tongue Furnace Haulage | Default | 164,744 | −96,496 |
| Soften Steel Freight | Default | 253,218 | −8,022 |
| Halvorsen Consortium | Paid | 305,775 | +44,535 |
| Windlass Freight | Paid | 305,775 | +44,535 |
| Fens Tow Association | Paid | 305,775 | +44,535 |
| Ninefold Relay Office | Paid | 305,775 | +44,535 |

These are alternatives from one sale, not an average default rate. In a separate automated frontier trial, six 390-day runs with 1,000,000 GT starting capital produced three personal launches and no sales. With 2,000,000 GT all six commissioned a ship and expanded, and five sold a second ship. Collections by day 390 of the trial ranged from 162,684 to 253,680 GT on those five sales. Those receipts alone do not establish profitability. Both sets start with staged frontier fleets.

To repeat, set BOT_TERRITORY=cinder-veil and BOT_YARD=1 and run `node tools/run-bot.mjs 390 2 careful normal classic`. Set BOT_YARD_CAPITAL=2000000 for the second set. Run `node tools/run-tests.mjs --suites=YST,DOX,ASX` for yard, credit and profile regression tests.

Offline Chrome at desktop and phone widths covered six prepared saves. Sold Shoal to Tongue Furnace, reloaded the balance and checked a weekly instalment while North Star advanced seven days in the annex. Also started a third slip, inspected three concurrent orders, began a habitat build and filed at a second site. A separate interrupted build test resumed after repairs to a twice-raided station.

Full regression run with `node tools/run-tests.mjs` passed 744 of 744 checks.
