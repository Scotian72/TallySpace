# Crew replacements and paid returns · v3.7.59

**A paid trip home can save a thin route. A permanent hire can also turn it into a loss.** On the Shoestring, Quill Arsenault signed for 122 GT and earned 122 GT a day. Five paid returns brought in 12,560 GT. That left just **92 GT** after costs and replacing the fuel used. The same captain hiring and looking for freight on arrival lost 1,133 GT.

## Set a captain's limits

Open **Market → Commercial relations** and select your supply captain. Existing saves keep automatic hiring and advance booking off until authorized.

- **Hiring per 28 days** covers the signing bonus plus 28 days of wages for each new hand. The bonus is paid on signing and payroll continues daily, even after the agreement ends. The limit measures commitments, so wages are never debited twice. Zero prevents new hires. Captains may fill permanent vacancies up to minimum crew, subject to fleet staffing orders, spending limits and cash reserves.
- On a **regular supply lane**, choose **Reserve first** to secure the plant's output before collecting supplies. Waiting can cost you a pickup. **Seek at arrival** keeps the outbound job moving.
- After losing a buyer, choose **Prefer pairs** to allow a profitable one-way fallback or **Require a pair** to wait for a profitable round trip. You can require the outbound job to cover an empty return too. **Wait for a qualifying job before hiring** checks a candidate crew against live replacement work before committing to payroll.
- The public buyer sets aside payment and the far port holds 8–24 units of actual stock. The captain earns 900 GT plus 130 GT per unit only on timely delivery. Cancelling before collection releases stock and payment. After collection a late arrival delivers the goods but forfeits the fee. A failed outward contract can still leave a valid return.

![Captain limits](pairs59/limits390x59.png)
![A prospective round trip](pairs59/bid390x59.png)

## Fresh careers

Run `node tools/run-paired-freight.mjs` for per-seed JSON. Thirty Normal Derelict careers (50100–50129) used the automated player for the opening 80 days, then attempted two Hollow Drift–Arclight deliveries, an exclusive agreement and a crewed skiff. Seventeen lacked the recovered ship with berthed skiff at the checkpoint, one could not load and one lacked a direct lane. Eleven qualified. No cash, skill or ship grants.

Each qualifying save ran four regular-lane strategies. Asking for the largest bundle of concessions lost five buyers. Those five saves also ran eight replacement strategies. **84 comparisons** reached five days beyond the original agreement term. These are branches of the same openings. They do not estimate success across all possible careers.

The captain had a 5,000 GT leg limit, 5,000 GT cash floor, 3,000 GT repair allowance with a 60% trigger, and 7,500 GT for hiring when enabled. Replacement work allowed civilian jobs at 65% or better unless stated otherwise. The automated player left this ship's orders alone.

**Net GT** is skiff income less recorded operating costs, including wages, signing, repairs and idle time, less the value of depleted fuel at the finishing port. Return fees are already included. Figures exclude the qualifying trips, any further repositioning, financing and other company costs. In the vacancy test the transferred hand remains on the flagship's payroll.

### Regular lane

| Strategy | Profitable out of 11 | Hires | Prebooked returns paid | Combined net GT |
|---|---:|---:|---:|---:|
| Seek at arrival | 2 | 0 | — | −40,908 |
| Reserve first | 2 | 0 | 40/40 | −61,067 |
| Transfer a hand off, hire, seek at arrival | 0 | 8 | — | −63,771 |
| Transfer a hand off, hire, reserve first | 1 | 8 | 32/32 | −62,068 |

Seed 50100 kept its original crew and delivered six times under both policies. Reserving first raised net from **3,491 to 6,774 GT** (47,824 income less 36,370 costs and 4,680 fuel). Seed 50122 was the sole profitable replacement-hire run, earning **39,680 − 34,908 − 4,680 = 92 GT**. Other captains sometimes had no viable return when it was time to load.

### After the buyer left

| Replacement policy | Hires | Prebooked returns paid | Combined net GT across five |
|---|---:|---:|---:|
| Stay idle | 0 | — | −91,779 |
| One way | 0 | — | −53,659 |
| One way, hire immediately | 1 | — | −57,815 |
| Prefer pairs | 0 | 7/7 | −61,010 |
| Prefer pairs, hire immediately | 1 | 8/8 | −68,197 |
| Require pairs, hire immediately | 1 | 3/3 | −96,561 |
| Prefer pairs, hire immediately, 55% minimum | 1 | 14/14 | −53,262 |
| Prefer pairs, hire for a qualifying job | 1 | 8/8 | −63,947 |

Only 50117 needed a hire in this group. Waiting for a qualifying job saved 4,250 GT compared with hiring immediately (−11,839 versus −16,089 GT), but staying idle cost only 7,924 GT. In 50100 the captain booked three returns worth 8,160 GT and finished 534 GT ahead. One-way work made 5,083 GT in the same window. Even fully paid returns can displace better work.

## Browser checks

The offline build at 320, 390 and 1280 pixels showed a Kejik Gate–New Canaan survey with nine units of medicine booked home. The reservation survived reload. On the 390-pixel run the survey failed, but the delivery still earned **2,070 GT**. In a second career Juniper Vale hired Saoirse Sato for a 136 GT bonus and 136 GT per day, committing 3,944 GT of the 7,500 GT limit. Setting that limit to zero prevented the hire. The booking and hiring settings persisted on reload.

![Replacement hire](pairs59/crew390x59.png)
![Return after a failed survey](pairs59/return390x59.png)
