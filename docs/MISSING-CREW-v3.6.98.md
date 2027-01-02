# Missing crew search

Open **Crew emergencies** on the Bridge or at HQ after pirate ransom talks end. Send a fleet directly to the last known port, or pay a local investigator to try to confirm where the crew went. The investigator's fee is charged up front and the report can come back empty. A verified sighting improves the recovery estimate and stays usable for 12 days. A failed direct attempt can only be followed by another fleet attempt if the investigator finds a usable lead.

Use a gathered fleet with fit crews, a commander, an open route and room for the survivors. Standard fuel, stores and travel costs still apply. The card shows the estimated chance, ETA and deadline. Fleet command, navigation skill, combat readiness, local security and the age of the trail affect the recovery. You can call off a search and ships already underway finish their current passage.

If the fleet succeeds, the survivors go ashore at the recovery port and can be contacted through **Crew → Former crew**. A failed recovery can damage the lead ship and can confirm a crew death. Unresolved crew remain on the case. Older saves retain searchable identities for then-active cases that still have personnel data. A crew member archived by an older build without personnel data stays on record as missing.

## Browser playtest

Both runs started from the same prepared save on day 3. Pirates held Watch Bell’s three survivors and demanded 7,200 GT. Lantern Wing had two auxiliaries stationed in Hollow Drift. The flagship stayed at New Canaan. All decisions and day advances after loading were made through the game UI.

| Decision | Observed result |
| --- | --- |
| Refuse the ransom, then hire an investigator | Paid 4,590 GT. The investigator’s 42% chance produced a verified lead at Kejik Gate on day 9. The lead was valid through day 21. |
| Dispatch Lantern Wing on the lead | The card quoted 89% recovery odds. The fleet recovered Anouk Boudreau, Kit Ibarra and Tobin Boudreau at Kejik Gate on day 13, after a reload during travel. All three appeared in Former crew with portraits and their new port. |
| Reload the starting save and dispatch immediately after refusing ransom | The card quoted 49% recovery odds. Lantern Wing reached Blackline on day 7 and withdrew with 9 points of hull damage. All three crew remained missing. |
| Hire an investigator after the failed attempt | The investigator reported no lead on day 13. The 4,590 GT fee was spent and the case stayed unresolved. |

Automated coverage includes duplicate-order rejection, save reloads while the investigator or fleet is working, keeping the identities of unresolved crew, a cold lead, and the prior ransom and pod rescue outcomes. **584 tests passed.**
