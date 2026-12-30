# Dispatches and local radio

Design proposal after v3.7.41. The published game still uses its existing live contact checks. This document describes a possible next release.

## What a captain sees

> **Vesta Ring • received day 422 • sent day 420**
>
> Voss Packet Service lost its engine on approach. The crew is safe aboard a tug. Local repair quote 3,200 GT. My limit was 2,000. I sold the spare cargo and authorised the repair to keep our berth. — Mara

The player can review the decision, send money, change the captain's spending limit or dispatch help. They cannot rewind the last two days to prevent the repair. The message dates should be as visible as the hull condition.

## Separate geography from signal quality

The current Reach chart groups stations into a region. Each port is a node in `src/data/systems.js`. The screen positions are drawing coordinates. They cannot tell us whether two objects orbit the same star or how many light seconds separate them. The live command check in `FleetAuthority.radioBlocker` currently requires functioning bridges in the same charted sector outside gate transit. The Forge still uses current market information.

Give every star a stable identifier, each object a parent star, and local positions or orbit ranges in physical units. Preserve existing port IDs and save references. The first pilot system could have New Canaan Station, its planet, a moon, an inner shipyard and a distant belt. Do not assume all the stations in a region share a star. Review each existing lane before assigning it an interstellar or local travel rule.

| Link | What reaches the player |
|---|---|
| Same ship or station | Conversation, immediate orders and local records |
| Nearby formation | Direct radio. A commander can coordinate the ships locally. |
| Same star, different orbits | Timestamped radio or optical messages. The minimum one-way delay is the distance divided by light speed. |
| Different stars | No operational live link. A base queues sealed mail for the next ship making a crossing. The captain can also exchange mail with a passing vessel. |
| Blockade or isolated frontier | Dispatches wait, reroute or go missing. A paid fast courier or a covert runner becomes valuable. |

Earth to the Moon is about 1.3 seconds each way. Earth to Mars takes roughly 3–23 minutes each way. A conversation at maximum separation involves about 46 minutes of waiting for one reply. A continuous transmission increases the information in flight. It cannot make the first bit arrive sooner. [NASA lunar communication latency](https://science.nasa.gov/wp-content/uploads/2023/05/188_fed0ad8278e728107533d509b24dc68b_SmithsimmonsDrew.pdf#page=2) · [NASA Mars communication delays](https://www.nasa.gov/podcasts/houston-we-have-a-podcast/chapea-2-audio-log-3/)

## Try it on one lane first

Treat New Canaan and Vesta Ring as separate stars for a prototype. Their current chart gives a baseline flight of two days. With a ship ready on both ends, a report filed on day 420 reaches HQ on day 422 and an answer returns on day 424. Turnaround, lane closures and missed sailings stretch the wait. Daily mail traffic gives daily updates that are still two days old.

A Forge tender expires in three days. A Vesta contract cannot wait four days for remote permission. The local agent needs an advance mandate. For example, allow up to 5,000 GT per shipment, at least 85% estimated delivery odds, positive expected margin and a fixed local escrow balance. Let the player pre-position funds at the local branch. Reconcile receipts once using unique shipment IDs. A delayed statement should never let HQ spend money already committed locally.

## Keep the decisions playable

1. Start with report age and courier ETAs on the Bridge. Keep a clear distinction between what the company knows and the current simulation. Never present stale prices as a guaranteed quote.
2. Give every outgoing order a send time, destination, delivery estimate, expiry and acknowledgement. Superseded instructions must not execute out of order. Save mail aboard the carrier across reloads.
3. Let a captain act under the last acknowledged orders. Define rescue priorities, acceptable losses, spending and withdrawal limits. A nearby patrol can answer a distress signal before distant HQ knows it exists.
4. Keep the campaign's day clock. Use simulated seconds or minutes inside tactical contacts. Resolve quiet local exchanges within a watch. Never require players to spend real minutes waiting for a viewscreen.
5. Test a missed bid, a courier destroyed in transit, a blocked gate, a duplicate bank receipt, a recall that arrives too late, and a rescue coordinated locally. Compare player workload and solvency with the current system before extending the rules to every region.
