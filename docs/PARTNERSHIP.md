# Ownership and succession · v3.7.62–69

Open **Crew → Ownership & succession**. You can run a partnership indefinitely. No split or retirement is required. The Bridge flags unanswered votes, missed instalments and ships in danger of defection.

[Phone screenshot of a settlement](partnership69/quote390.png) · [Crew choices and retention offers](partnership69/loyalty390.png)

## Starting terms

| Agreement | Your shares | Change to opening cash | Trade-off |
|---|---:|---:|---|
| Equal | 50% | 0 | A tied vote can freeze expansion. |
| Managing | 60% | −3,000 GT | You control the vote. Objections build pressure faster. |
| Partner finances launch | 40% | +4,500 GT | The majority partner can declare a dividend and take the chair during a dispute. |
| Salaried co-founder | 80% | 0 | You owe 85 GT per day, payable weekly. |

An older active partnership starts equal. A past buyout stays settled. Classic starts without a co-founder retain sole ownership. Shares are company rights. A friendship, a watch posting and a shareholder vote are separate decisions.

## Surviving a disagreement

Every 28 days the board reviews wage claims, mission failures, secured debt, piracy, withheld dividends and command grievances. Once tension reaches 40 with an active grievance, a petition can open for 28 days. Mediation costs 1,500 GT and buys 90 days of peace. Overruling the partner or letting the vote lapse risks a walkout. At 50% or more they can freeze new fleet purchases for 28 days. Above 50%, a fit co-founder aboard an idle docked flagship can also take command. Registry arbitration costs 4,500 GT and freezes transfers for 14 days. Its ruling permits a compulsory purchase even against a majority owner.

A distribution draws at most a quarter of the last 28 days' realised surplus and protects seven days of forecast expenses plus 5,000 GT. The owners receive personal savings in proportion to their shares. The player can contribute savings back to the business. Salary and settlement instalments appear in the cash forecast.

## Comparing offers

Dock at a staffed port, relieve the co-founder of command and bring them aboard the flagship. A partner already commanding a secondary ship can leave aboard it when you include that ship in a division. Finish active work and settle wages. Fleet divisions require an operating yard and available Forge licence. Bring the selected ships alongside, off assignments and out of formations. Clear flight decks and disputed titles. A lender can refuse a release if the remaining ships lack collateral.

The appraisal uses yard resale values, inventory at cost, estimated property value, active stakes, existing debt and pay claims. It is an estimate. Future earnings, goodwill on existing routes and projected colony production do not count. An exit claim has a 5,000 GT floor. A friendly cash exit adds 3,500 GT. Ask for a 5% or 15% concession and they may counter. Preview again after a roster, cash or day change. Unsigned offers lapse on reload.

* **Buy ten percentage points** to change the vote while keeping both founders. A silent investor retains dividends and steps back from future votes.
* **Cash, Forge financing or a seller note** cover full buyouts. The bank can finance 75% subject to underwriting. A note defers 70% for 26 weeks with 8% interest. After three consecutive misses the Forge adds the unpaid balance plus a 15% collection charge to secured debt.
* **Divide the fleet** to give a new company the selected ships and the balance in working cash. It needs at least 11,000 GT. **Keep the flagship and leave** passes every other ship and the old name to the partner. Clear existing property, loans, leases and investment commitments first. Your character keeps the flagship, remaining cash and existing career history.
* **Compulsory buyout** risks family fallout and a disputed title. A captain needs a fit, supportive watch to take a hull. You get a seven-day warning. Replace the captain, secure the title for 2,500 GT or pay retention bonuses. A successful defection opens the existing ship recovery process.

## People and companies

The roster shows separate scores for each founder, the company, the current captain and the ship. Service, relationships, mentoring, family and working conditions affect choices. Crew may resign, follow a captain, move back to the flagship or stay at their posts. Contracts, duties and fitness restrict moves. Retention covers the split for 90 days. The preview lists shortages, available cash and estimated named payroll. You can sign understaffed.

A breakaway operator keeps the actual hull records and names. In versions through v3.7.69 the Forge simulated those hulls as one freight convoy, with named followers, paid relief hands, operating costs, finite buyer funds, cargo losses and closure. From v3.7.70, [each ship takes its own orders](BREAKAWAYS.md). Look in **Crew → The Forge** to hire it or compete. In Ownership, an alliance raises delivery odds by five points for 90 days, subject to the normal cap. Buying control gives you 60% of distributions. A merger buys the balance, clears their debt and brings home uncrewed hulls. Their people remain in the personnel network and can take other jobs. Acquisitions are limited to Forge operators.

Name a fit adult employee on the flagship as successor. After a year, retire voluntarily at port with the willing successor and a spare hand aboard. They inherit command, your shares and personal savings. The former player stays in the register. This is a living handover. It does not override death or ship-loss rules.

## Verification

The full five-shard run passed 1,281 checks. After wording changes the targeted set passed all 34 checks. Two 120-day careful Normal runs recovered the Kittiwake on days 14 and 17. Chrome also signed and reloaded a four-follower split with browser networking disabled using the standalone HTML file.

Run `node tools/run-tests.mjs --suites=OJ,GL,XZ` for ownership, family and Forge coverage. Run `node tools/run-tests.mjs` for all systems.

### Six fresh Normal starts

`node tools/test-partnership.mjs` starts six long Derelict careers. The careful test player recovered the Kittiwake in all six. Two reached a staffed port able to sign a full cash exit by day 261. The four others had a second vessel and the partner was away from the flagship at the last check. They stayed in the sample as unmatched runs. Seed 123 qualified on day 151 and seed 142 on day 205. The table compares **company cash in GT** after another 365 days in the eight matched branches. Cash excludes private savings and the market value of the stake, so it cannot measure the player's total wealth.

| Terms | Seed 123 after signing | Seed 123 after year | Seed 142 after signing | Seed 142 after year |
|---|---:|---:|---:|---:|
| Keep 50% | 235,160 | 1,165,064 | 234,485 | 1,363,975 |
| Buy 10 points | 189,833 | 1,119,737 | 188,512 | 1,318,002 |
| Cash exit | 5,029 | 827,201 | 1,124 | 650,689 |
| Seller note | 167,170 | 972,651 | 165,526 | 1,284,345 |

All eight survived and both notes were paid off. This is a small sample of solvent operators. A cash exit left almost no working capital. The small purchase preserved exactly the same cash trajectory less the price of the shares in these two runs. That suggests ownership still needs more influence on ordinary day-to-day decisions.

### Fifteen staged fleet trials

`node tools/test-partnership-fleet.mjs` uses three recovered careers, puts each at New Canaan with 500,000 GT and one additional crewed hull, then compares five decisions for 365 days. The last three policies start with an engineered relationship conflict. These are stress tests. They do not measure how often a player naturally reaches those conditions.

| Player decision | Player closing cash, seeds 123 / 129 / 142 | New firm operating result, same seeds |
|---|---|---|
| Stay together | 1,023,696 / 1,428,154 / 108,037 | No division |
| Divide on current loyalties | 866,164 / 173,273 / 531,959 | −14,536 / −3,487 / +5,611 |
| Leave the old name and full crew | 643,749 / 950,027 / 441,229 | −111,207 / −74,211 / −173,115 |
| Compulsory exit | 446,088 / 516,243 / 1,047,680 | No division |
| Pay retention bonuses and divide | 637,611 / 413,533 / 650,021 | +11,828 / +27,302 / −4,471 |

All fifteen parent companies and nine breakaways remained open for a year. Three breakaways earned more than they spent. Before the second tuning pass all nine lost money. Express freight now uses two-day offers, rewards units that actually meet a shortage and ranks jobs by expected margin per day including the return. The port still has to fund the tender. The four-person payroll remains a serious liability. The next balance test should measure whether skilled crews can earn enough through higher-value work to justify their cost.

The browser checks used Chrome at 390 and 1,280 CSS pixels. A fresh investor agreement started with 19,500 GT. Prepared two-ship saves verified fleet division, cash left, short-crew warnings, seller debt and persistence through reload. In the hostile case, four staff followed the partner. After a compulsory buyout the registry title lock cleared the warning for 2,500 GT. Automated cases cover outright failure when a new firm cannot book work, a defaulted note, a disputed theft, title protection, succession and a merger with debt.
