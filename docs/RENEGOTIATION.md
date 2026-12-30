# Renegotiating supply agreements · v3.7.57

**Ask for time when you know you will be late.** A raise helped some ships but even a successful negotiation could leave the buyer short of cash later. If the route is doing well, check what the buyer can afford and where the ship would work if the buyer switched carriers.

## At the desk

1. Earn an exclusive supply agreement with two successful deliveries and at least 35 faction standing. Sign at either endpoint. From a trading port open **Market → Commercial relations → Renegotiate supply terms**.
2. Compare the cash coverage and chances for the remaining pickups. Trust, standing, the flagship negotiator or captain, strikes, buyer finances and an available rival influence the reply. Coverage leaves the buyer 5,000 Galactic Tallies (GT) in reserve and ignores future sales and expenses.
3. Send one proposal per pickup or close the panel to keep the terms. Finish a shipment or clear a relief booking first. Reloading keeps the same buyer disposition. Refusal alone costs no strike. A buyer can instead award the remaining pickups to a funded, eligible competitor. Another buyer is still open to you.
4. Check **Order ledger** for extra money actually received, missed loads and the new carrier’s deliveries. Reassign a displaced captain in Fleet. A ship on hold still costs money.

![Compare the remaining pickups, buyer cash and risk](terms57/asks1280x57.png)

| Clause | What changes |
|---|---|
| Rate | +10% or +20% of the original exclusive price, rounded once. Moving to +20% replaces +10%. |
| Fuel | Two units per lane day priced at the loading port when cargo is reserved. The calculation uses a minimum two-day lane and caps the price at 200 GT per unit and the total at 12% of the original exclusive price. This pays an allowance independent of ship size. |
| Flexible pickup | Eleven days instead of seven. Every lot still opens 14 days after the previous one. The original term and in-flight delivery deadlines stay fixed. |
| Package | Request both clauses with either raise. Individual concessions can also be negotiated over successive pickups. |

The same tariff applies to personal, delegated, relief and hired deliveries. The buyer reserves the full amount at pickup. A failed shipment returns that amount to the buyer. If the buyer switches, the competitor pays for cargo and transit, removes stock and earns the ordinary freight rate only on arrival. The existing simulation resolves one rival shipment at a time. An award does not guarantee that every pickup can be funded or served.

## Fresh starts

Run `node tools/run-renegotiation.mjs`. The script starts 30 Normal, compact, tiered Derelict careers (seeds 50100–50129). After 80 days of automatic play it attempts two Hollow Drift → Arclight deliveries, signs the exclusive, unberths Shoestring, promotes Juniper Vale and fills the minimum crew. It grants no cash, ship, standing or repairs. **11 careers qualified.** In 17 there was no recovered Kittiwake with its skiff berthed when checked. One lacked a direct lane and one failed a berth, stock or funds check. These are limits of the opening strategy, not a survival rate.

Each qualifying save ran six ways until five days after the agreement expired. The ship could search for return freight with a 5,000 GT departure limit, 3,000 GT repair allowance and 5,000 GT reserve. The flagship continued working. Fleet reassignment was disabled so a displaced skiff remained on payroll. Net is the change in that ship’s lifetime income less operating costs and the replacement value of depleted starting fuel. It excludes the earlier qualifying trips, capital purchase, loan payments and other company business. All 66 branches reached the comparison date.

| Opening ask | Accepted | Refused, retained | Lost | Extra pay received | Total net, 11 ships | Profitable ships |
|---|---:|---:|---:|---:|---:|---:|
| Keep terms | — | — | — | 0 | −41,388 GT | 2 |
| More time | 6 | 4 | 1 | 0 | −63,289 GT | 1 |
| Fuel | 6 | 4 | 1 | 10,296 GT | −64,314 GT | 1 |
| +10% | 6 | 3 | 2 | 17,344 GT | −67,903 GT | 2 |
| +20% | 3 | 5 | 3 | 17,360 GT | −63,260 GT | 1 |
| +20%, fuel and time | 1 | 5 | 5 | 5,588 GT | −112,097 GT | 0 |

**Automatic renegotiation performed poorly here.** The route itself also needs care. Only two of eleven skiffs made money on unchanged terms. A selective rule suggested by this sample asked for 10% only if acceptance was possible, loss risk was at most 5%, and unchanged cash coverage could fund at least three lots. It proposed five times and gained just 204 GT across all eleven compared with keeping terms. That is a retrospective comparison on one lane, not a reliable profit strategy.

- In 50100, six completed lots with a 10% raise took net from **+3,491 to +6,743 GT**. The largest package lost the agreement and the idle ship cost **23,750 GT**. In offline Chrome, Vesta took the load on day 109 and delivered 12 salvage on day 111 for 4,237 GT.
- In 50119, the 10% raise produced **+1,840 GT** versus **−1,022 GT** at the original rate.
- In 50126, the same raise was accepted, but the skiff delivered four lots instead of six. Return income fell from 10,100 to 5,570 GT. Net fell from **−5,584 to −10,275 GT**.

### What if the captain starts late?

Four additional branches kept the flagship working until the final standard pickup day. Assigning the skiff that day meant its first dispatch check fell on day eight. Measured from assignment until the eve of the next pickup, after replacing fuel, each standard window produced a strike. Both extended windows earned a paid return.

| Seed | Standard window | Eleven days | Return revenue included |
|---|---:|---:|---:|
| 50100 | −1,750 GT | +4,568 GT | 3,500 GT |
| 50119 | −1,183 GT | +3,158 GT | 2,590 GT |

![Accepted terms on a phone](terms57/accepted390x57.png)
![Rival pickup and receipt in the ledger](terms57/receipt390x57.png)

## Verification

All 1,211 automated tests passed. The paired run reproduced all 66 results. Run `node tools/run-tests.mjs --suites=BIDN,RCVY,RVA,CDY,CAZ` for negotiations, relief, duty and agreement checks. Offline Chrome used saves from the fresh runs at 320, 390 and 1280 pixels. Accepted, refused and lost decisions survived reload. The phone test advanced the clock until Vesta delivered.
