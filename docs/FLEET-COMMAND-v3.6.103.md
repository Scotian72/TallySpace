# Fleet command playtest

## Orders from HQ

Open **HQ → Fleet commanders**. Choose **Ask first** to approve new fleet jobs and distress diversions yourself. **Within limits** keeps autonomous work in the assigned sector and allows eligible diversions of up to two days. **Discretion** can take local distress calls that fit the caller's deadline and can seek work across licensed sectors when the formation has orders to roam. Both policies still check the threat ceiling, departure spending cap, cash reserve, and the crew's ability to carry out the job.

The cap applies to cash needed to depart. Payroll and wear continue to accrue in service. A diversion needing more than one leg or a change to an underway course requires your approval. A formation already carrying out paid work keeps its assignment. Put a formation on patrol or have it hold at a port to make it available for distress calls. The mandate belongs to the person serving in command, so a successor begins by asking first.

For a live engagement, open **HQ → Fleet radio → Direct ship and flight orders**. A shared charted sector and working bridges give you contact outside gate transit. You can order an escort to screen a specific freighter, launch or recall a carrier's craft, or return an overridden ship to the commander. Acknowledged battle overrides last through that engagement or until you release them. A captain can carry out standing orders when contact is lost.

## Formation limits

A basic licence allows one six-point formation. A charter permits five formations of 12 points each and up to 25 registered strategic hulls. Light hulls usually cost one point, conventional frigates and freighters cost two, and the largest bulk hulls, flight tenders, and Mothlight cost three. Berthed aircraft occupy their carrier's racks. An older formation over its point limit can finish the leg already underway and must free points before it sails again.

## Browser playtest

The tests started from prepared Normal company saves with a staffed Mothlight.

| Scenario | Observed result |
| --- | --- |
| Ask first | Lantern Convoy put the request from **MV Drift Lantern** in Fleet radio for approval. |
| Within limits | The three-day diversion required approval because it exceeded the two-day limit. |
| Discretion | A **0 GT** cap held a **2,940 GT** departure. On a replay, a **5,000 GT** cap let the commander depart and rescue the stranded ship on day 57. |
| Remote fight | Sent the escort to screen the freighter and launched a Flint to intercept. Both orders survived a browser reload. The Flint spent fuel in the next round, and the escort accepted the order returning it to the commander. |
| Out of contact | From the Ferrous Shoals, the Mothlight formation fighting in the Reach reported zero of three ships in contact. Its immediate ship and wing orders were disabled. |
| Command capacity | An eight-ship formation occupied **12/12 points** and refused another scout. Replacing an existing scout worked, and the full formation survived a reload. |

The HQ controls had no horizontal overflow at 1280 or 390 pixels. Six carrier-command bot runs settled six engagements with 12 live radio orders and no invariant failures. The convoy delivered in full twice, partially once, and failed three times. Six 25-hull charter runs completed their 30-day checks without invariant failures.

The four 18-career baseline sweeps matched v3.6.102 on the tracked metrics. There were 11 careful Normal payoffs, 15 careful Hard payoffs, and 13 Derelict rescues. The reckless sweep finished with 13 open defaults, no payoffs, and no outright career losses.
