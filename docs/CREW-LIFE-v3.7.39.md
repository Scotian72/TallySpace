# Crew life · v3.7.39

[Family introduction](life39/family-390.png) · [Serving together](life39/together-390.png) · [Friendship offer](life39/friend-offer-390.png) · [After a relative leaves](life39/kin-390.png) · [Desktop offer](life39/kin-offer-1280.png) · [Desktop introduction](life39/family-1280.png)

Open **Crew → View profile → Life**. The same page is available from individual ship cards. Select a colleague to see their ambitions, or open **Pay** to negotiate. An outside offer shows the person who recommended the employee. Refer to [Employment](EMPLOYMENT-v3.7.38.md) for costs, deadlines and severance.

### A crew member's priorities

| Ambition | How to support it |
|---|---|
| Earn a command | Make them captain or first officer. |
| Work in my specialty | Give them the post named on Life. This uses their talent. |
| Keep learning | Enroll them in a course or help them pass an elective within 120 days. |
| Stay close to home | Visit their home port at least once every 42 days. |
| Teach the next watch | Pair a mentor with an apprentice or appoint them as an HQ instructor. |
| Choose meaningful work | Complete their preferred type of work at least once every 56 days. |

Ambitions follow the employee across ships. The current posting, home visits, appointments, course activity and successful jobs determine whether the ambition is being met. Every 28 days after 90 days of service, the game reviews paid ship and HQ office staff. Someone with a good fit gains one morale point. An unsettled employee loses one. The effect also adjusts salary bargaining and the chance of entertaining competitor offers. A homebody missing home can prefer a carrier based there. Someone missing their favourite work can favour companies that offer it.

### Families and friendships

The starting partner and many generated crew can introduce one sibling or cousin. Written story characters retain their existing biographies. The relative has a separate portrait, profession, salary, ambition and service record. Bring a ship with a free berth to the indicated port. The sign-on payment is two days of pay. The introduction stays linked through renames, transfers and employment changes. Nobody receives a replacement relative if the original disappears.

A shared watch with family or a friend helps retention. Being in the same company still matters when working apart. The game counts the strongest positive connection to avoid making a large crew impossible to recruit away. Serious disagreements can strain even family bonds. The relationship history on Overview records the jobs and incidents that shaped a friendship or rivalry.

### When somebody leaves

A former employee who joins an active carrier can recommend one close contact. On weekly checks from seven to 35 days after placement, candidates need enough service, a suitable wage and an employer with funds. Ties, morale, loyalty, current work and pay affect the choice. A signed contract protects employees. A successful referral cannot immediately start a chain through the whole ship.

The usual 14-day window applies. Sign new terms to retain them, release them or wait. People leave at port. If the sponsor returns, loses that job or retires before the transfer, their invitation lapses. The rival must still have money when the new hire disembarks. A later reunion is possible through **Former crew**, subject to willingness, the outside employment period, docking and cost.

This first pass models an adult family connection and work relationships. It does not simulate entire households, dependents, family leave, or multiple generations. Temporary recovery workers, planetary officials and bulk staffing have separate systems.

### Testing

- In offline Chrome at 390 and 1280 pixels, a fresh Normal Derelict setup with seed 39039 introduced Hollis Halloran, Juniper Vale's cousin. Hiring the gate technician cost 396 GT upfront and 198 GT/day. After reloading, both profiles linked back to each other. A mobile post selector that extended beyond the page after hiring now shrinks with its card.
- Two prepared scenarios used the normal job relationship and employment logic. Mara Voss left for Marrow Line. After seven days the carrier invited either her cousin Zeke Hennigar or friend Cleo Fitzgerald, who had worked three successful surveys with her. On the phone-width runs both followed Mara. On desktop three-year offers retained Zeke at 353 GT/day and Cleo at 135 GT/day.
- The XK tests also check the effect of signed terms, an unfunded employer, family conflict, a sponsor coming back, time away from home, training, save repair and renaming.
- A broad regression test caught an extra field being added on reload to a new hand who had yet to stand a first watch. Explicit migration now applies only to older versions. Four simulated v3.7.38 saves covering a starting skiff, a Classic crew, a five-ship fleet and an office retained biographies on a second load without changing cash or the random stream. The final offline archive matched the files tested in Chrome.

### First-year balance

[Per-career CSV](life39/careers.csv) covers 54 fresh Normal Derelict starts. Each policy used the same 18 seeds and starting specialties. Run `node tools/run-bot.mjs 365 6 careful normal derelict` with `BOT_LONG_CAMPAIGN=1` and `BOT_ACADEMY=1`. Use the following settings for the other two flags.

| Policy | Family hire flag | Release offers flag | Missions won | Referred transfers | Mean cash at day 366 |
|---|---|---|---:|---:|---:|
| Control | 0 | 0 | 1,677 | 0 | 613,356 GT |
| Hire and try to retain | 1 | 0 | 1,640 | 0 | 563,420 GT |
| Hire and release | 1 | 1 | 1,631 | 3 | 537,083 GT |

The family hire flag is `BOT_FAMILY`. The release flag is `BOT_RELEASE_OFFERS`. The first two policies counter for experienced or posted employees when the company can afford the new salary. The third releases staff who are offered outside work. Its 22 release decisions led to 20 actual rival transfers by year end, including three confirmed moves following a contact out of four referrals. The number of referrals is small, so these runs do not establish a stable referral rate.

Hiring the relative and trying to retain staff finished ahead of the control in eight pairs and behind in ten. Compared with hiring the relative and releasing employees, retaining staff finished ahead ten times, tied twice and fell behind six times. Closing cash reflects different voyages, jobs, hiring, payroll and asset purchases. It does not measure profit attributable to a single person. All 54 runs recovered the Kittiwake and finished the year. These are careful test players and survival remains high.

The career batches preceded the final legacy-only migration adjustment. The browser check and the full test suite were repeated on the release build. All 983 automated checks passed. Separate retention and rehire checks reunited both Cleo and Zeke with Mara, preserving the family or friendship link after reload.
