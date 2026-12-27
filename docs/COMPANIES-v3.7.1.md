# Company accounts and specialist work · v3.7.1

## Playing this build

**Regions → Company registry** opens the financial profile of each charted firm. Look for firms deferring repairs, placing orders or selling equipment. Accepted contracts have already set the fee aside. A firm that stops posting can still pay for work in progress.

**Mining.** Compare the refinery till and the named premium in **Market → Regional industry**. A buyer can contribute 36 GT per ore, with a weekly quota of 180 units and a protected operating reserve of 16,000 GT. It only bids below 50 ore in the bin and 12 kits on the rack. The refinery pays its ordinary ore price and reserves smelting costs. The buyer pays the premium on the units it still wants when you deliver. The chart and final settlement identify the sponsor. Move before the buyer fills up.

**Contracts → Specialist and regional commissions.** In tiered play after the skiff, compare the same Mining or Piracy job under standard and success-only terms. The latter offers a fixed fee for full delivery. A partial result, failure or abandonment pays zero. The crew, fuel, supplies, damage and criminal consequences are still yours. One booking closes both quotes. The desk reserves the whole fee. When it cannot, consider standard terms or a different job.

**Salvage.** The Recovery cooperative has a buyer for suitable scrap or a wreck lead when regional firms can afford it. A successful recovery reduces wear at the buyer. Registered recovered hulls also cost less to refit. A failed search or a low resale price can still leave you out of pocket.

**Piracy.** Off-book commissions can identify a target firm. Success takes money from that firm and adds wear. When the target is broke, the next quote loses that premium. The broker honors its existing commitment. A raiding fleet's fence pays more when liquid. Ignoring a Patrol warning risks the entire post.

**Ship.** Repair the cargo and engineering bays together, or the weapons bay separately. This also fixes a missing sensor quote on the Ship screen. Targeted work uses time and actual repair invoices.

## What the economy models

- 72 registered carriers draw on existing route accounts. They bear maintenance costs, and overdue equipment can suspend bidding. Their route earnings, reviews, branch investments, changes of business and closures stay in the existing competition system.
- The other 46 firms now have separate operating accounts. Every week they collect seasonal customer receipts and pay overhead. A backlog reduces sales. Maintenance comes due at 70% wear. At 95% the firm suspends postings. A local fitting costs 690 GT and consumes a real kit. Outside service costs 1,120 GT where local supply is unavailable or wear is critical.
- A healthy operator can invest 24,500 GT after three profitable weekly reviews and a strong demand signal. New equipment takes 28 days, or 27 with three local kits. Expansion adds sales capacity and overhead. A cash squeeze can force a sale for 9,800 GT. These units represent business capacity. The game tracks them in aggregate.
- Regional specialist desks still underwrite commissions and cover any gap if a partner's circumstances change before settlement. A named partner reimburses part of the desk's cost on success. No second player payment is made. Repeat work can qualify for higher rates, subject to the same budget.
- This economy remains open. Seasonal customers, outside workshops, public desks, the fence and some regional funding are aggregate sources or sinks. Large balances in local divisions are distributed. Non-carrier businesses can contract and suspend work. They do not permanently disappear.
- Save format 3 still works. Legacy named grant balances migrate once. Earlier anonymous board and carrier accounts remain separate.

## Fresh Normal Derelict careers

[Annual and terminal snapshots](COMPANY-CAREERS-v3.7.1.csv). Three worlds, eight policies per world, long pacing, careful automated captain. The archetype and friend differed by world. No granted starting rigs, cash, claims or fleets. The captain continued past the loan payoff. Each run stopped at bankruptcy or 7,300 elapsed days. Daily invariants and final cash, plant and business save/reload checks were required.

**15 of 24 captains reached year 20.** Fourteen finished with positive cash. One was overdrawn by 5,697 GT. The remaining nine went bankrupt. Each column below is one world. Values are Galactic Tallies on day 7,301 or the day bankruptcy ended the career.

| Flagship policy | 100001 | 103531 | 107061 |
|---|---:|---:|---:|
| Mixed | 5,645,630 | 1,968,722 | 10,907,062 |
| Recovery | 1,269,458 | 3,749,555 | 9,292,849 |
| Extraction mix | 7,054,639 | 2,132,446 | 5,527,704 |
| Standard miner | Lost day 1,202 | Lost day 1,675 | Lost day 2,515 |
| Comparing miner | 1,026,485 | Lost day 3,298 | 1,528,785 |
| Outlaw | −5,697 | Lost day 2,275 | Lost day 2,509 |
| Runner | 89,303 | Lost day 2,062 | 1,023,295 |
| Raider | Lost day 2,639 | 75,113 | Lost day 2,340 |

In the three mixed careers, firms paid for 7,903 to 8,308 service visits per world. Local kits covered 4,900 to 5,419 of them. The network expanded 92 to 142 times and sold off equipment 23 to 76 times. Most firms expanded early. The 20-year outlaw and raider runs showed no equipment sales, so contraction is still uncommon in some markets.

**Mining terms made a difference.** In world 100001 the comparing miner finished with one ship, accepting 720 success-only jobs among 791 mining contracts. The standard miner went bankrupt in the fourth year. The extraction mix relied heavily on salvage, with 1,513 to 1,625 recovery jobs and only 105 to 184 mining jobs per career.

**Piracy remains precarious.** The surviving raider took 216 piracy jobs and 1,366 smuggling jobs. The two successful runners took only two or three raids each. These runs do not establish that a captain can live on piracy alone.

The policy controls flagship job selection. Regular incidental trading, crew decisions and autonomous ships can still contribute. Figures show terminal cash after spending. They exclude asset value and do not measure lifetime profit. The three matched seeds cannot estimate a human player's odds.

- **Mixed** uses the board and the specialist desks. **Recovery** allows salvage, scrapping and mining. The job counts show whether the captain actually mined.
- **Extraction mix** earns a rig, works a Carrow claim, then prefers paid mining with recovery work available. It takes many salvage jobs.
- **Standard miner** and **Comparing miner** build capital first, then accept only mining contracts on the flagship after the first ore sale. Both limit hiring. Comparing miners also consider the higher-risk fee.
- **Outlaw** prioritizes raids when heat is low. **Runner** limits hiring and avoids piracy unless the chance is at least 70% and heat is below 10. **Raider** limits hiring and compares both terms. All three may smuggle. The runner and raider differ in risk selection, so their results do not isolate the effect of the fixed fee.
- In the CSV, job-type counts and fullOnly are accepted flagship jobs. The delivered column counts successful missions. The people column counts the flagship crew. Company purchases, investments and service figures sum the entire network. Years count completed 365-day periods.

## Separate fleet tests

[42 mining cases](COMPANY-MINING-v3.7.1.csv) compare the same 21 setups over two horizons. Prepared companies had finite claims and paid ordinary operating costs. The flagship remained idle. Mine net includes setup, operating bills and cover. Company cash also includes the rest of the business after setup.

| Cinder Belt result | 56 days | 180 days |
|---|---:|---:|
| Positive mining ledger | 14/21 | 6/21 |
| Whole company gained cash | 3/21 | 0/21 |
| Company lost before horizon | 0/21 | 7/21 |
| Two miners and one patrol at Tern | +4,421 to +7,871 GT | −93,635 to −48,924 GT |

At 180 days one miner using hired protection earned 34,846 to 60,016 GT after direct expenses across the three seeds. The previous build had two positive mining ledgers in the same 21 long tests. High throughput exhausts premiums and fills the racks. One profitable claim cannot necessarily pay for an idle flagship and an escort. The 56-day test stops before reassignment.

[48 fleet cases](COMPANY-FLEETS-v3.7.1.csv) compare 12 matched seeds per policy. These begin with prepared fleets and include a mid-run save and reload.

| Policy | Positive company cash change | Median cash change | Operational finding |
|---|---:|---:|---|
| 30-day salvage desk, paid escort side work | 3/12 | −20,834 GT | Strongest month +17,378 GT |
| 30-day salvage desk, escort waits | 2/12 | −27,114 GT | Strongest month +14,161 GT |
| 90-day outlaw post, suspend on warning | 1/12 | −148,848 GT | 3 positive post ledgers, no impoundments |
| 90-day outlaw post, ignore warnings | 0/12 | −156,927 GT | Patrol closed all 12 posts |

In world 1852 the cautious post grossed 308,997 GT over five raids and kept 103,287 GT after direct costs. The entire company gained just 10,413 GT. Ignoring warnings in the same world cost the company 121,848 GT and the post closed after two raids.

The salvage cases start after office setup. The raid cases include the lockup conversion. Fleet and ship purchases predate both tests. Post net subtracts post and assigned fleet costs. Whole-company changes include the idle flagship and wider payroll. The next priority is to forecast the break-even dispatch rate and let captains stand down or seek paid work before a slow month drains the company.

## Reproduce

For each world index 0, 1 and 2 run the three career commands below, replacing the first argument. Runs print JSON records with annual checkpoints. The other commands run once each.

```sh
node tools/run-industry.mjs 0 recovery mining outlaw mixed
node tools/run-industry.mjs 0 driller runner
node tools/run-industry.mjs 0 prospector raider
node tools/run-industry-pressure.mjs 56
node tools/run-industry-pressure.mjs 180
node tools/run-company-month.mjs
node tools/run-tests.mjs
```
