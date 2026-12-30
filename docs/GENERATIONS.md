# Generations and Legacies · v3.7.61

![Twin origin on a phone](legacy61/twin61.png)
![Adult graduate and partner, phone layout](legacy61/family390-61.png)

## Two signatures on the skiff

The opening offers brother, sister, parent, cousin, aunt, uncle, twin, childhood best friend, long-time friend, business partner or mutual business interests. These are individual backstories. They set age, loyalty, skill adjustments, a starting trait and the timing of a request. You still choose the co-founder's specialty. Older saves keep their existing attributes and start with the childhood friend history.

The Bridge flags the command request. Open **Crew → Generations & Legacies**. The co-founder works for equity and has no salary while a partner. They cannot be dismissed like an employee. Options include the following.

- Give them the actual flagship chair. You can also appoint them to another ship through the usual fleet controls. Their effective Command affects outcomes. The first five scored contracts are reviewed once. Four or five full successes give the watch four morale. Two or more outright failures cost eight. Removing the captain early costs 18 loyalty.
- Spend 1,800 GT on coaching for four Command points and a year to reconsider. You can fund this once.
- Decline for a loyalty loss of 18 for family or 12 for others. If the request goes unanswered for more than 90 days, the loss is 24. You can still promote them later.
- Relieve them and bring them aboard the docked flagship for a buyout. A forced split costs half the cash on hand, rounded down, plus 2,500 GT for each additional ship, with a 5,000 GT floor. An agreed separation costs another 3,500 GT and preserves the possibility of a return as a paid employee. Check both quotes first. Forced removal bars their return and can cost the goodwill of their relatives. A later agreement does not erase earlier disputes.

This uses a cash settlement rule. It does not appraise the whole company or implement dividends, inheritance of shares or a playable successor.

## The next generation

A household is anchored to one named parent. A child inherits their species, portrait colours, a trait where one is eligible and an aptitude in their strongest core skill. The portrait has a separate seed for individual features. Potential mixes the parent's potential and a new draw. New adults have their own occupation, other traits and wage. Skills, rank and ownership do not transfer wholesale.

At a staffed port, the player can choose to welcome a child for 1,800 GT before age 65. Other eligible crew aged 21–46 have an annual chance after at least 180 days of service. Each parent has at most two children, at least three years apart. Household draws use a separate deterministic seed. Service headcounts do not generate children. Uploaded old saves begin with an empty register. There are no retroactive births.

Dependants stay ashore. From 12 through 17 a scholarship costs 1,800 GT and adds five skill points and 14 starting loyalty, subject to caps. At 18, the adult may decline a berth. A family dispute can change the willingness and loyalty of applicants, even children born later. Parent, sibling and founding-family connections also enter the ordinary relationship and employment checks.

A willing applicant takes local offers through day 180 after graduation. Bring a ship with a free bunk to the listed port and pay the signing cost. Other firms can offer work after the window, or immediately if the applicant refuses. Route carriers get the first chance. Regional businesses with active units, reserve cash and vacancies can also pay the signing fee. Unplaced graduates retry after 21 days. The register follows the person after a hire, transfer or subsequent departure. A graduate on your roster can have children in turn.

## Trial design

Fresh Normal Derelict games, long calendar, 18,250 days from day 1, with earlier closure allowed. The test player handles live events, contracts and finance. The runner checks end-save reload, family data, faction treasury reconciliation and game invariants. A result from the simulator is evidence about that policy and seed. It does not predict human win rates.

The first three completed careers exposed a hiring gap. Of 31 adult children, 30 had no employer after their local offer window and one was still taking offers. Those local route operators could no longer hire. The regional employer fallback raised outside placements to 30 in the same three runs. The remaining applicant was inside their local window. The budget regression checks that the employer loses three days of pay at signing.

[Individual child records](legacy61/families.csv) cover the runs below. Count repeated seeds as branches of a career. Signed counts entries into our company through the graduate hiring record, even if the person later left. Outside counts initial graduate records with another employer at the end. Descendants counts children whose own parent first appeared in the register. GT is closing cash, not cumulative profit.

| Policy | Business | Seed | Last day | Company | Children | Adults | Signed | Outside | Descendants | GT |
|---|---|---:|---:|---|---:|---:|---:|---:|---:|---:|
| Control | survey | 3762447 | 18251 | Operating | 14 | 10 | 0 | 9 | 0 | 13727953 |
| Control | recovery | 3763670 | 18251 | Operating | 19 | 10 | 0 | 10 | 0 | 28890366 |
| Control | security | 3767339 | 18251 | Operating | 17 | 11 | 0 | 11 | 0 | 19620429 |
| Selective | survey | 3762447 | 18251 | Operating | 16 | 9 | 1 | 8 | 0 | 14604293 |
| Selective | recovery | 3763670 | 18251 | Operating | 18 | 12 | 1 | 11 | 0 | 27323225 |
| Selective | security | 3767339 | 18251 | Operating | 22 | 12 | 1 | 10 | 0 | 22267225 |
| Support | recovery | 3775900 | 13184 | bankrupt | 25 | 14 | 13 | 1 | 0 | 0 |
| Support | miner | 3780792 | 14613 | bankrupt | 22 | 13 | 11 | 2 | 2 | 0 |

The control and selective runs start with the same mutual-interest partner and allow the command request to expire. The selective player signs at most one willing graduate when a berth is available locally and cash exceeds 250,000 GT. Before each first hire, the paired registers matched on birth dates, names and seeds. All six careers reached 50 years. The change in closing cash was +876,340 GT for survey, −1,567,141 GT for recovery and +2,646,796 GT for security. These are whole-career differences. Hiring changes later opportunities and random draws, so the differences are not a direct return on a single salary.

- In survey, Bodhi Gallant's child Reese joined Blue Escrow Exchange in the control. In the other run Reese signed on day 6,974, founded Gallant Packet Service on day 7,245 and still traded at day 18,251 with zero debt.
- In recovery, Ulla Brannock signed on day 6,936. Brannock Haulage opened on day 7,309 and closed on day 7,372.
- In security, Fenn Boudreau signed on day 6,959. Boudreau Packet Service opened on day 7,222 and closed on day 7,754. In the control the original co-founder Ari North reached level 10. Ari's children Esme and Wren joined Vesta Farm Cooperative and Arclight Refit Cooperative respectively.

All three selected graduates founded firms quickly. Check startup eligibility and savings before treating this as representative. A parent with just one eligible trait passes it to every child. Occupations and additional traits still vary. These are promising areas to rebalance.

The support runs coupled training, leave decisions, scholarships, family referrals and repeated recruitment. Both businesses closed. Two grandchildren appeared in the mining run, Zeke Ibarra and Cleo Brannock. The company closed while both were dependants. The early test comparing selective hiring also activated the older family-referral bot. Two of those businesses closed before a child was old enough to hire. That confounded batch is excluded from the comparison.

## Reproduction

Run `node tools/run-tests.mjs`. The GL suite covers family-specific cases. The full suite can also be partitioned by running each of `--shard=1/5` through `--shard=5/5`. Each test belongs to exactly one partition.

From PowerShell in a fresh shell, choose new result directories each time. Existing completed IDs are skipped.

```powershell
$env:CAREER_SEED_BASE='3760001'
$env:FAMILY_ORIGIN='venture'
node tools/power-careers.mjs 3 18250 ../legacy-control 2 3 6
$env:FAMILY_POLICY='selective'
node tools/power-careers.mjs 3 18250 ../legacy-selective 2 3 6
$env:FAMILY_ORIGIN='childhood'
$env:FAMILY_POLICY='support'
node tools/power-careers.mjs 2 18250 ../legacy-support 13 17
```

All 1,267 automated tests passed across five shards. Browser checks used a fresh twin setup and a prepared graduate save at 390 and 1280 pixels. Both widths tested the Bridge link and actually signed an adult graduate. The mobile session forced a split. The desktop session negotiated a buyout. The 50-year runs used the engine directly.

## Limits

A child has one tracked parent. No second-parent matching, marriage simulation, public population genealogy, succession or automatic co-founder retirement is included. Applicants placed elsewhere have an employer and a funded signing cost. Their individual daily shifts at that company are abstracted. The buyout formula is sensitive to when you spend cash. The first five job results also reflect mission difficulty. They are a record of what happened under a captain, not a measurement of the captain's skill in isolation.
