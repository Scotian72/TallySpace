# The Kittiwake’s first year

**Recovering the Petrel gave the careful test captain a better chance of ending the year able to fly and pay people.** On 12 different worlds, eight companies that rescued her met that standard, compared with five that stripped her and four that let her fall. Four of the rescue companies went bankrupt. Selling the wreck remains a viable way to start.

## First decisions

At Hollow Drift, check the cost of the four flight systems and the work party. The quoted ship wage takes effect when a worker joins the ship. Before scrapping, check who has a bunk and what severance will cost. If you launch, compare deposits and the cash left before settlement. A full tank can absorb several days of wages. Take a paying job toward the yard when you can afford the risk.

The rescue completes the prologue. A separate milestone records the first rolling 28 days after the wreck is resolved with positive recorded cash flow, positive cash, a fit minimum watch, no default and no unpaid wages at the end of the window. The date stays in Finances. This is a cash milestone. It does not measure long-term profit or guarantee survival.

## Browser playthrough

I started a fresh Normal career with a Dockside Engineer and a medic partner. I bought the insulated suit and one cartridge, sold both salvage items, bought all four required sets of parts and hired five workers.

| Day | Check | Result |
|---|---|---|
| 1–11 | Work party and berth | 14,936 GT fell to 8,746 GT in ten days, exactly the displayed 619 GT/day. The header and launch control agreed that seven people were one short. |
| 11 | Hire the eighth person and launch | 8,669 GT left, 1,043 GT/day wages and 70 GT/day berth. Seven full days docked. The watch showed eight fit, six minimum and twelve ideal. |
| 11 | Save and reload | Ari North was still the medic. The Petrel carried the insulated suit and one cartridge. |
| 14 | Fly empty to Arclight | Cash fell to 5,540 GT. The yard required reputation 58 and Union standing 55 for the Garrison, 78 and 70 for the Mothlight. |
| 14–17 | Take emergency rations back to Hollow Drift at 54% odds | The 1,398 GT advance and three days of payroll left the quoted 3,809 GT. The job succeeded and paid another 5,590 GT. Final cash was 9,399 GT. |

The job earned **2,739 GT** after pricing 16 fuel at 70 GT per unit at departure and paying 3,129 GT in wages. The full six-day outing including the unpaid trip to Arclight lost **1,638 GT** after valuing the outbound 16 fuel at 78 GT per unit. Fuel came from existing tanks. The cash estimate excludes other earnings, delays and replacing that fuel. The browser reported no console errors.

## Results from fresh saves

Run `npm test` for regression checks and `node tools/run-first-year.mjs` for all 132 careers below. The latter prints each result and a summary. It uses the long campaign, tiered hulls, Dockside Engineer and six partner specialties. Each comparison starts from a new save. The automated player has its own decision rules. These are small paired experiments, not player success probabilities.

**Open** means the player completed the test period. **Healthy** requires an open company, positive cash, enough fit flagship crew, no loan default and no unpaid wages. A current loan is allowed. **Bought** counts companies that purchased at least one auxiliary, separately from flagship trades and launching the stored skiff.

| Test | Recovered | Open | Healthy | Bought | In default at end |
|---|---:|---:|---:|---:|---:|
| Normal, careful | 24/24 | 22 | 22 | 8 | 0 |
| Normal, reckless | 24/24 | 4 | 2 | 0 | 0 |
| Normal, ignore wreck | 0/24 | 23 | 12 | 19 | 9 |
| Hard, careful, first 100 days only | 21/24 | 24 | 14 | 0 | 0 |
| Additional Normal, recover | 12/12 | 8 | 8 | 4 | 0 |
| Additional Normal, sell both salvage items and strip immediately | 0/12 | 12 | 5 | 12 | 7 |
| Additional Normal, ignore wreck | 0/12 | 11 | 4 | 11 | 6 |

Normal runs lasted 365 days or until failure. The first four groups crossed starts 3521–3524 and their paired event seeds 9123–9126 with the six specialties. The additional groups used starts 24111–24122 and events 31411–31422, rotating specialties twice. The immediate sale starts the business with 52,000 GT including opening cash. The skiff can still expand through borrowing. A company can stay open in default.

## How much did the economy change?

The audit at `81a0323` recorded 2 of 36 careful Normal recovery companies open after one year. The new build and test player together finished with 30 of 36 open and healthy. Six went bankrupt. On Hard the original test player lost the wreck on all 24 attempts. Hard remains a recovery test only.

I also crossed both versions of the careful player with both sets of game rules on the 24 matched Normal starts. For the older rules I supplied the new player's lead comparison helper, which reads that build’s actual odds. The two extra control runs are separate from the 132-career script.

| Game rules | Previous player, open | Revised player, open | Revised player, healthy | Revised player, bought |
|---|---:|---:|---:|---:|
| v3.6.106 | 2/24 | 23/24 | 22/24 | 2/24 |
| v3.6.107 | 1/24 | 22/24 | 22/24 | 8/24 |

**The decision changes explain most of the survival improvement.** Under the same revised decisions, the new rules increased auxiliary purchases and left the healthy count unchanged. Median launch cash rose from 5,418 to 10,893 GT and median daily ship wages rose from 592 to 985.5 GT. The first year is still unforgiving if you buy fuel, hire beyond minimum and travel empty before booking work. Human first attempts are the next useful test.

The careful player compares leads, accounts for tolls, prioritizes wages, delays discretionary hires and repairs when short, buys fuel for a leg and postpones unpaid positioning trips. On the first pilot seed the earlier player spent 3,900 GT on fuel, hired a ninth hand and headed empty to Arclight. The revised player took a bounty with a 2,691 GT advance. Those decisions led to different events and contracts.

## Changes and limits

- Required flight parts at Hollow Drift fell from 26,280 to 20,805 GT on Normal. A fresh Petrel uses four fuel per day and a 1.58 contract scale. Existing hulls keep their saved specifications. Older work-party saves without an original ship wage retain their recorded wage.
- The co-owner keeps a bunk and cannot be dismissed from the work party or lost to an unpaid walkout. Severance uses the temporary rate. Former workers return to their ship rate for rehiring. The Bridge, Finances and advances account for the work party.
- The boarding kit follows the flagship. Additional checks covered deploying the skiff, reberthing, reloading and deploying again without a second kit. Petrel computer restoration takes two yard days, blocks simultaneous repairs and checks the recovered registry before charging.
- The Mothlight has 24 fitting points, a 20-person minimum and a 36-person full watch. A new frame costs 820,000 GT before fittings and takes 96 days. Financing remains available to qualified companies. Isolated control panels halve combat disruption damage while bridge condition is at least 50%. Batons, knives and short swords have separate boarding risks.
- A fleet radio decision takes priority over a simultaneous port introduction. The introduction resumes after the call. The command-line player distinguishes flagship trades from auxiliary purchases.
- The automated suite passed 617 checks. The browser run covered the opening, a save and reload, the yard and one delivery. Boarding and later campaigns received automated coverage. This pass did not play through a colony or a full capital campaign by hand.
