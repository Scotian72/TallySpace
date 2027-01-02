# Company tugs in TallySpace v3.6.95

## Outfit and dispatch

Fit a **Recovery Winch** in the mission bay. It gives a tow rating of 2 on an ordinary hull and 3 on a Recovery Tractor, heavy frame, or bulk frame. A **Heavy Recovery Rig** from Hooklight adds another point, at the cost of more reactor output and cargo space. Hooklight’s **Shoal Tractor** preset comes with a winch. Staff the auxiliary with a captain and enough fit crew.

Open **Bridge → Tug dispatch** and quote a job. The quote shows the pickup window, destination, estimated time, fuel, wages, fees and the risk of losing the tow if intercepted. Pick an armed, crewed company escort docked alongside the tug, book hired cover, or send the tug alone.

- **Paid tows.** Arclight Recovery Desk, Canaan Dock Mutual and Hooklight Refit post jobs from finite recovery funds. A desk reserves the fee at dispatch and pays after delivery. An unsuccessful tow releases the reserved fee back to the desk.
- **Intact recovery.** Bring the wreck to a suitable berth. Lawful repair yards handle salvage claims, and shadow berths handle seized property. A delivered prize still needs the original title decision and fee.
- **Strip a wreck.** Parts and metal go to the delivery berth. Dock the flagship there to collect as much as its hold fits.

Recovery ships use charted local lanes and stay at the delivery berth. A loaded tow adds one day to each leg. If the pirates break it, the crew sails the current leg without the casualty. Fuel costs use purchases and the opening and closing stocks. The ledger includes wages for both ships, berth fees, cover, provisions, paid repairs and an allowance for combat damage. Purchase and financing costs sit outside the per-job figures.

## Browser playtest

| Run | Outcome | Operating net |
| --- | --- | --- |
| Arclight tow, unescorted | Raiders cut the tow, damaged the tug by 18 hull points, and the sponsor paid nothing. | −11,024 GT |
| Same Arclight job and starting save, hired escort | Paid 2,406 GT for cover. The tow arrived on day 10 and the sponsor paid 15,500 GT. | +5,710 GT |
| Arclight tow, company escort | Watch Bell fought off the interception and took four hull damage. The flagship hauled medical cargo to Vesta while the tow completed on day 13. | −3,838 GT |
| Raider wreck recovery | Latchkey delivered the hull to Arclight for title processing while the flagship stayed at New Canaan. | −820 GT before title |

The browser also confirmed a shipyard deposit and delivery date after installing a winch on a new medium-frame order. All 572 automated tests passed, including escort travel after reload, a wreck reservation, hull delivery, and collection of salvaged materials.
