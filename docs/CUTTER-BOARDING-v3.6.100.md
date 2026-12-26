# Boarding the surrendered cutter

When the captors’ cutter surrenders, open **Crew emergencies → Board the cutter**. Your survivors are still aboard. The boarding window lasts two days, or one day if the cutter’s hull is below 25%.

Choose one to three fit crew and leave at least one person on the flagship. The panel updates the recovery odds and the chance of injury as you change the team. Tactical skill, engineering, command, the cutter’s condition and remaining resistance all matter. Boarding requires two spare hold units per survivor for the transfer. Even a successful team can come back injured. Failure leaves the captives missing or dead. You can break off or allow the window to expire.

After an extraction, the survivors appear ashore in **Former crew**. You can release the pirates at the port or take them aboard under **Bridge → Wrecks and prizes → Custody aboard the flagship**. Each prisoner needs a secure berth and occupies two hold units. The existing custody controls handle release, lawful handover, or a voluntary job offer. If you leave the secured pirates on the cutter, a harbor shuttle releases them after the decision window.

## Browser playtest

Three runs began from the same prepared save with a verified sighting at Kejik Gate. In each run I flew there from New Canaan, fought the cutter, and selected a boarding party using the normal controls.

| Run | Observed result |
| --- | --- |
| Target weapons, demand surrender, then send Nyx Pavo and Irix Dhal | The cutter surrendered at 75% hull. The custom pair had a 77% recovery estimate and brought all three crew ashore. Nyx was injured for four days. Ulla Tran and Milo LeBlanc were taken prisoner and both appeared in the custody roster after reload. |
| Repeat the surrender and board with the recommended team | The team extracted all three captives. I released both pirates at Kejik Gate and the flagship custody roster stayed empty. |
| Close and fire, then board after surrender | The cutter was at 1% hull and one captive had already died in the fight. The boarding estimate fell to 44%. The team withdrew with nobody rescued, Irix was injured for seven days, and the two surviving captives remained missing. |

The browser caught a reload issue where a dismissed fight report resurfaced over the boarding controls. Dismissing a fight report now saves the dismissal. The boarding panel and later custody decision both survived a reload. Automated checks cover duplicate selections and orders, custody persistence and handover, failed boarding, and expired boarding and custody windows. **591 tests passed.**
