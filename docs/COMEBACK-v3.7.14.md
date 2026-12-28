# A captain ashore · v3.7.14

## The decision at Blackline

On day 22 the Kittiwake broke up. A berthed Shoestring took command. On day 23 the Shoestring was destroyed too. The founder reached Blackline with **5,155 GT**, no loan, credit 65 and distress signals for seven people. Six signals were due to expire on day 27 and one on day 28. A five-day posting would run through those deadlines. Renting immediately left much less operating cash.

This was a fresh Normal Derelict game with the long calendar, an ex-navy founder and navigator Ari North. The game seed was 372324 and the reckless mixed-work bot seed was 872324. No money or inventory was added. To replay from the repository, run `node tools/test-comeback.mjs`.

### Chrome offline playthrough

I replayed the last combat round at 390 px and used a save from the same loss for comparisons at 1280 px. All three branches could hire a second hand, reload and launch CT-19 to Kejik Gate. Cash in the table is company cash before hiring. The launch advance is excluded.

| Choice | Day | Cash left | New loan | First hire |
|---|---:|---:|---:|---:|
| Rent immediately | 23 | 1,555 GT | 0 | 167 GT |
| Work one Vesta posting, then finance | 28 | 2,580 GT | 21,600 GT | 159 GT |
| Work eight postings, then pay cash | 63 | 1,095 GT | 0 | 106 GT |

Vesta Farm Cooperative paid 450 GT a day plus 800 GT on time for Blackline to Hollow Drift and back. Five days cost 225 GT for room and meals. That left a gain of 2,825 GT before any other bills. Taking a local pilot raised the quoted chance from 85% to 98% and reduced the successful payout from 3,050 to 2,650 GT. Both postings survived reload. On a separate rental return, the 1,200 GT bond went back once, taking cash from 1,388 to 2,588 GT after the first hire. All three optional saves loaded through the opening screen’s Import control at 390 px.

## What carries forward

- The escape skiff and eligible reserves still have priority. Losing or surrendering the final hull opens the port employment office. A destroyed hull has no equity, duties or launch controls. A v3.7.13 save ended by destruction or surrender can reopen with a surviving founder.
- Relief command is a calendar simulation. Choose a voyage, judge the deadline and decide whether to share the bonus with a pilot. The employer provides the ship and crew. You cannot steer the employer’s hull directly. Command skill, reputation and lane security affect the offer. A late run costs the bonus and two reputation. The employer reserves the pay at signing and recovers any unearned bonus. A local dock shift earns 180 GT before the 45 GT living cost.
- Salary goes to personal savings. Transfer it to company cash for payroll or debt settlement. The broker spends savings first. Old loans, missed payments, wage claims, the economy and rescue clocks continue. Ashore, living expenses replace berth fees and the company gets a pause on overdraft interest and closure. Ordinary bankruptcy can still end a career after returning to command.
- Rent costs 2,400 GT for 14 days plus a 1,200 GT bond. Each missing point below 66 hull takes 40 GT from the refund, down to zero. Destruction forfeits the bond. Unload, remove fittings and finish duties before returning. Hired crew leave payroll and unpaid claims follow you. The bank cannot seize the broker’s hull. At expiry, finish the current voyage, then renew, return or buy. Applying the bond to purchase costs another 25,800 GT.
- Financing needs 5,400 GT down, credit of at least 55, no active default and no outstanding crew claims. The quote includes previous principal and preserves an existing due date. The Blackline loan cost 857 GT weekly at 12% APR. Outright purchase costs 27,000 GT.

## One year after the same loss

Five careful bots started from the same Blackline save with different subsequent random seeds. Each worked two postings before financing. A first pass found the bot buying repairs before hiring the required second person, leaving all five idle. The revised bot budgets a replacement skiff like other emergency commands.

| Seed | Successful jobs | Cash (GT) | Remaining company loan (GT) | Default | Port holds |
|---|---:|---:|---:|---|---:|
| 1 | 77 | −7,335 | 105,247 | Yes | 2 |
| 2 | 84 | 27,208 | 49,167 | No | 0 |
| 3 | 1 | −25,675 | 24,437 | Yes | 1 |
| 4 | 103 | 38,797 | 61,669 | No | 0 |
| 5 | 102 | 46,171 | 32,867 | No | 0 |

These balances include later borrowing. A positive bank balance alone does not prove a profit. Seed 3 was trapped after a single success. The next balance pass should examine the bot’s response when an impounded owner cannot afford release. These are five branches of one loss, too few to estimate a player’s odds.

## Regression checks

- `node tools/run-tests.mjs` passed all 785 checks.
- `node tools/run-tests.mjs --suites=RCV,LOSS` passed 22 checks covering succession, legacy saves, damage, renewal, purchase, wages, loan dates, pilot pay and the fresh loss.
- `node tools/run-bot.mjs 365 6 careful normal derelict` and its reckless counterpart ran six careers each for engineer, pilot and security partners. All 18 careful careers lasted a year. Seven of 18 reckless companies went bankrupt. Both sweeps exited cleanly. These are separate opening tests from the five Blackline comparisons.
