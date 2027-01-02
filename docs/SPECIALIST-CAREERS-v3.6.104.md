# Specialist careers in v3.6.104

Select **Canaan Mutual → Starting career**. Each profession suggests a starter hull, port, background and two crew candidates. You can customize the setup and switch careers during play by choosing work from another desk. Existing saves can also take commissions.

| Start | Default port | Regular commissions |
|---|---|---|
| Bounty hunter | Halvorsen Deep, The Shoals | Local and armed bounty hunts |
| Salvager | Bond Gate, Breakwater March | Cleared scrap claims and riskier wreck leads |
| Surveyor | Penny Ferry Terminal, The Pilgrim Chain | Navigation sweeps and field surveys |

In **Contracts → Specialist and regional commissions**, review the fee, estimated expenses, crew requirements and risk before committing. Listings rotate every four days. Each sector account replenishes daily to a cap and reserves the maximum payout at acceptance. Settlement returns any unearned balance. Jobs still require a working hull, crew, supplies and legal access. Partial results cut payouts. Failures damage the ship and harm reputation.

## Atlas and work coverage

There are **30 map sectors** and **169 destinations**. The 23 settled sectors contain 137 inhabited destinations, including 25 ports with shipyards. Seven uncharted expedition sectors contain 32 survey destinations. The atlas has 279 lane connections including 43 gate links, and 300 named lane landmarks.

All 13 job types are represented in each settled sector. Bounty, salvage and survey desks operate at connected local ports. Other work types use designated ports shown in the directory, including off-book desks. Local pay, risk and travel requirements keep the sectors distinct.

## Fresh-save results

Each bot started through the same Classic setup as the browser, with 26,000 GT on Normal and the standard secured bank loan. The bot took only its specialty commissions. It earned nothing from freight, market trading or fleet income. The table uses **six careful Normal seeds per career over 90 game days**.

| Start | Current on loan and payroll with cash above the starting balance | Median cash after expenses and scheduled loan payments | Full / Partial / Failed jobs |
|---|---:|---:|---:|
| Bounty hunter | 6/6 | 169,695 GT | 149 / 29 / 8 |
| Salvager | 6/6 | 165,864 GT | 144 / 25 / 5 |
| Surveyor | 4/6 | 134,393 GT | 110 / 19 / 9 |

Two careful surveyors finished in default with back wages. Three of six reckless Normal bounty hunters and all six reckless Hard bounty hunters defaulted. The salvage and survey stress runs also lost jobs. Across all 54 runs, none ended the campaign within the test window. Cash in the table is operating cash after expenses and installments. Loan principal was still outstanding.

In three separate fresh Chrome saves, the first Bounty Hunt paid 10,391 GT, the first Scrapping job paid 8,877 GT, and the first Scouting job paid 9,032 GT and logged a fix at Ferry Crossing. The salvage captain cleared a Patrol inspection en route. The Contracts directory was usable in a narrow Chrome viewport.

Run `npm test` for the engine regression suite. The focused tests check starting work, escrow across reload, refunds, and regional coverage. Reproduce the economy runs with:

```text
node tools/run-specialist.mjs 90 6 careful normal
node tools/run-specialist.mjs 90 6 reckless normal
node tools/run-specialist.mjs 120 6 reckless hard
```
