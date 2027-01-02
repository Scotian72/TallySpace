# TallySpace v3.9.3 · Who’s in the captain’s chair?

![The eight founder portraits in the offline game](founders-v3.9.3.png)

Open **Choose from the illustrated roster** when creating either founder. You can still customize the actual crew portrait in the booth. In **Intel → Species → Mubb**, open Pimi Rook’s frame to see how a six-inch engineer operates it.

[Full roster](../assets/ClusterPortraits.png) · [Pimi in the workshop](../assets/PimiWorkshop.png) · [Phone screenshot](mubb-phone-v3.9.3.png) · [All 480 runs](species-careers-v3.9.3.csv)

## What changes the offer

A contract lead handles the job. In tiered careers the captain now shares their influence between command and preparation. The job card names the captain and shows the relevant rating. For instance, a 70 in geology adds two percentage points to a mining attempt before rounding and the 12–95% limits. At 30 the same captain would subtract two. A fit captain can gain practice on the job. The eight species keep their existing 20% allocations.

| Captain prepares | Skill |
|---|---|
| Freight, passenger, emergency delivery | Logistics, diplomacy, medicine respectively |
| Survey, scouting | Research, signals |
| Prospecting and mining | Geology |
| Salvage lead, scrapping | Rescue, fabrication |
| Escort and piracy | Piloting |
| Bounty hunt, smuggling | Boarding, negotiation |

Eligible specialist offers also adjust by up to 3% with the preparation rating. The client reserves money at acceptance, including possible extra payouts. The job keeps its price if the captain changes or gets injured. Skiffs and partner offers skip this price adjustment. A founder from any background can train for any of these roles.

## First-year results

Each row uses the same 20 Derelict openings and eight founder species. Only the last row represents the shipped rules. A finish means the career lasted 365 days without ending. Mean operating margin includes early failures and excludes loan payments. The CSV also records cash, debt and arrears.

| Rules | Finished | Mean margin in GT | Flagships lost | Mean founder XP |
|---|---:|---:|---:|---:|
| v3.9.2 | 135/160 | 371,909 | 15 | 1,605 |
| Preparation odds pass | 128/160 | 366,310 | 8 | 1,596 |
| v3.9.3 | 128/160 | 375,488 | 8 | 1,605 |

| Founder | Finished | Mean margin in GT | Median margin in GT, rounded | Mean XP |
|---|---:|---:|---:|---:|
| Human | 16/20 | 387,442 | 423,835 | 1,612 |
| Svryns | 16/20 | 381,683 | 423,812 | 1,607 |
| Xeyvox | 16/20 | 361,683 | 423,812 | 1,609 |
| Brai'le | 16/20 | 379,440 | 423,812 | 1,602 |
| Tikah | 16/20 | 382,024 | 423,812 | 1,607 |
| Proti | 16/20 | 382,024 | 423,812 | 1,607 |
| Tendu | 16/20 | 377,708 | 406,359 | 1,605 |
| Mubb | 16/20 | 351,899 | 420,736 | 1,594 |

Humans earned the highest average. The Mubb average was about 9% lower, with a much smaller gap in medians. Seed 39217 bankrupted the Mubb miner alone. Seed 39218 bankrupted everyone except the Mubb on recovery duty. These two starts make a poor basis for a permanent change to engineering. Tikah and Proti produced identical margins across the 20 openings. Run targeted mining and medical assignments before claiming those roles are equally valuable.

| Work preference | Finished | Mean margin in GT |
|---|---:|---:|
| Mixed | 24/32 | 674,339 |
| Survey | 24/32 | 305,645 |
| Mining | 31/32 | 501,849 |
| Recovery | 25/32 | 368,044 |
| Outlaw | 24/32 | 27,561 |

All 120 careful runs finished. Only eight of 40 reckless runs finished. All 32 early endings were bankruptcies. The extreme difference between the two policies deserves another pass. Work preferences allow fallback jobs. Each preference has just four seeds, so the figures mix the effects of starting conditions, decisions and chance.

## Repeat the comparison

Run `node tools/species-careers.mjs 0 1 20 365 39200` from the repository root. The arguments specify worker index, worker count, number of openings, days and first seed. Each worker writes JSON lines. The CSV records the preceding builds as well as this version.

For each seed the runner copies the same fresh Normal, long-pace, tiered opening before the first day. It changes the founder’s species and portrait while holding the trained marks, partner, equipment, initial region and bot seed fixed. Different choices and rolls can diverge after play begins. Each work preference gets three careful and one reckless opening. Every final run recovered the Kittiwake. This sample cannot establish long-term parity, retirement outcomes or the value of skipping recovery.
