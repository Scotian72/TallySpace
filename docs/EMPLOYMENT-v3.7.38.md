# Crew pay and competing employers · v3.7.38

[Marrow Line offer](pay38/offer-390.png) · [Signed agreement](pay38/contract-390.png) · [Approaching a rival employee](pay38/poach-390.png) · [Desktop pay screen](pay38/offer-1280.png) · [Desktop transfer](pay38/poach-1280.png)

## Keeping a crew member

Open **Crew → View profile → Pay**, or select **Review pay** on an outside offer. The new queue under **Crew → Contracts & recruitment** also lists raise requests and people in their last 90 days. Owners keep their existing arrangements. The regular ship and HQ office rosters support individual terms, including captains. Temporary recovery parties, planetary postings and bulk hands have their own rules.

- Enter a whole number of Galactic Tallies per day and choose one to five years. The offer takes effect if accepted. A rejected offer leaves the existing agreement intact and puts their counter in the form. You can sign it, alter the term or walk away.
- The crew member considers current pay, market value, open requests, outside offers, greed, morale, loyalty and company reputation. A longer commitment may reduce the minimum they accept. You cannot cut current daily pay through a renewal.
- One year is 365 game days. A new agreement replaces the old one immediately and cannot shorten it. Renegotiate in the final two years. Otherwise pay continues month to month on expiry. Older saves start on these rolling terms. Promotions, normal raises and company pay floors can still increase actual payroll. The quote shows base wages over the term, paid daily.
- A signed term prevents outside bids. It cannot prevent resignation over working conditions, arrears, safety or retirement. The usual three days of severance increase by three days per remaining year, rounded up to a whole day. An immediate layoff after signing for five years costs 18 days of pay. Voluntary transfers to a competitor carry no dismissal payment.

## Rival hiring

Every 84 days, active carriers can approach one fit employee on rolling terms, with at least 90 days of service. Their current region, competing pay, attitude, recent raise and employer funds matter. Recruiting uses a separate deterministic draw. An existing outside bid prevents another simultaneous one.

The Bridge flags the offer and long watches stop for a new offer or the final warning. A bid has a 14-day response window. Sign new terms, release the employee or let the deadline pass. The crew member waits until a port handoff. A carrier must still have funds for seven days of signing pay and 1,800 GT in reserve. A failed funding check cancels the move. Watch former crew records for their new office. A willing employee can be recruited back after 28 days, subject to docking and signing costs.

## Recruiting from another company

Under **Crew → Contracts & recruitment → Recruit from other companies**, search for a name, role, port or company. Dock a ship with room at the relevant office. Choose the ship, offer daily pay and set the term. Some profitable competitors put a premium on retaining their employees. A higher company reputation helps.

A successful offer pays the former employer five days of the old wage and the recruit three days as a bonus. The new wage starts on the normal payroll. The former employer's slot stays vacant for 90 days. The transfer updates the carrier's real route account. Failed offers cost nothing.

This version models one recruitable senior position per active carrier. Incumbents are generated from the career seed and last replacement date. Regular rival operating costs cover normal staffing in aggregate. Only specific hiring payments and releases use individual cash entries at rival companies. There is no simulation of every rival's full payroll, or of a production penalty for an empty position.

## Verification

- A prepared Chrome save at 390 px showed Marrow Line offering Mara Voss 250 GT/day. A 90 GT bid drew a five-year counter of 234 GT/day, which was accepted and survived reload. With the same setup at 1280 px, releasing Mara transferred her to Marrow Line at port. The transfer stayed in her service record.
- In both browser widths, searching for Keelbridge Freight found Noor Gallant. A low offer drew a counter. Signing at 400 GT/day for three years cost 2,464 GT upfront, including 1,540 GT paid to Keelbridge and a 924 GT signing bonus. The vacancy disappeared from the hiring list.
- In a separate two-ship scenario Nell Okafor left for Marrow Line and Hollis Thibodeau took command. The player recruited Zara Greaves to the remote ship and reloaded her agreement at 323 GT/day for three years.
- The first broad run exposed early departures that interrupted the apprenticeship and station supply tests. Moving eligibility to 90 days of service and spacing reviews 84 days apart fixed both without changing those tests. The XN suite checks terms, pay, early and late renewal, handoff, identity, withdrawal, poaching, save migration, severance, protected service and trust.
- Separate copies of a Classic fixture exercised all 69 listed carrier positions. Each generated a distinct recruit, charged the release and bonus once, credited the correct carrier, saved the term and removed the opening.
- All 975 automated checks passed. The offline ZIP contents matched the browser build.

### First-year balance

[All 18 matched pairs](pay38/comparison.csv) used fresh Normal Derelict starts, six per friend specialty. Set `BOT_LONG_CAMPAIGN=1` and `BOT_ACADEMY=1` and run `node tools/run-bot.mjs 365 6 careful normal derelict`. Repeat with `BOT_RELEASE_OFFERS=1`. The careful policy offers a three-year contract to an experienced or posted employee when a month of wages fits above the cash reserve. The release policy lets the employee go.

| Policy | Completed | Offers retained | Joined a rival | Successful missions | Average closing cash |
|---|---:|---:|---:|---:|---:|
| Retain when affordable | 18 | 16 | 0 | 1,691 | 614,035 GT |
| Release | 18 | 0 | 16 | 1,650 | 594,338 GT |

Retention finished ahead in seven pairs, behind in five and level in six. The median difference was zero. Two large wins accounted for more than the entire 19,697 GT mean advantage. Crew changes affect later job choices, hiring and investment, so closing cash cannot isolate the value of an individual worker.

Three further careful careers ran for 2,190 days each with the same settings and one run per specialty. All recovered the Kittiwake and finished with no ship losses, nine retentions in total and just one fixed term still active at the end across all three. Closing balances ranged from 4,833,852 to 6,785,687 GT. None of these samples measures human difficulty. Cash-rich companies could keep every targeted employee. A useful next test would stress retention during a liquidity crisis.
