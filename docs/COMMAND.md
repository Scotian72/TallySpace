# v3.8.0 · Command deck

[Playtest and balance report](COMMAND-TESTS.md)

The default Bridge opens on the watch. Keep using the tabs for refuelling, hiring or taking work. Walking is optional. A conversation never signs a job.

## In the game

These are screenshots at 390 pixels wide, taken across several careers and practice saves. Tap an image for a closer look.

| First cockpit | A private conversation |
|---|---|
| ![Skiff at Hollow Drift](command38/Departure.png) | ![Talk with Ari](command38/FirstTalk.png) |
| **Kittiwake** | **Engineering** |
| ![The bridge watch](command38/Kittiwake.png) | ![Engine room roster](command38/Engineering.png) |
| **A visiting captain** | **A delayed request** |
| ![Meeting at Arclight HQ](command38/Office.png) | ![Message received twelve minutes after transmission](command38/Concern.png) |
| **A carrier's flight line** | **Governor and visitors** |
| ![Berthed Flint](command38/Flint.png) | ![Council at Silt](command38/Governor.png) |

## Where to go

| Place | What to try |
|---|---|
| Cockpit | Talk to your co-founder. Compare the parts shortfall with the cost of keeping the repair party paid. A short job includes the empty run home. The time estimate conservatively assumes no repairs while you are away. |
| Repair party | Dock at Hollow Drift while Kittiwake is still adrift and assign a repair hand. Meet them aboard. |
| Bridge | Choose a name, numbered marker or Find someone. Use arrows after focusing the deck and Enter beside a person or terminal. On a phone, expand the finder for the cutaway. Gold marks your location. |
| Engineering and Mess | Find engineers and quartermasters near the machinery. Security, rescue and medical crew use the mess. Injured crew rest there. Crew away studying or flying are absent. |
| Flight line | Inspect a berthed Flint or Gull, check crew and fuel, locate a pilot and jump to the flight deck for orders. |
| Company office | Visit the leased port to meet office staff. Captains and fleet commanders can visit while their ships are alongside. |
| Council | Dock at your orbital station and hire or promote an official. Ask about the last weekly resident review, stocks, budget or operating result. |
| Visit ship | Tour an accessible company ship at the same port. It leaves the list when it departs. An impounded ship cannot host a visit. |
| Station directory | Walk to a named local contact. The Deck tab is still available for exploring the port. |

## What a conversation can change

**Your watch** uses the speaker’s actual posting and circumstances. **Talk contracts** looks for a profitable legal public offer at the local desk. Expected outbound earnings, available cash before settlement and cash after returning are different figures. **Any leads?** can point to a company, a gate licence, a body survey or a contact. Where a local contact is on duty, follow the introduction straight to the station. A good scout can suggest another job without revealing whether the site holds anything valuable.

**How are you?** gives one private conversation per day and a fourteen-day interval per person. Staying to listen adds one morale and one point of rapport within their caps. Cutting the talk short costs one of each. You can simply end the talk. **Your plans** draws on personal ambitions, family ties and the founding agreement. **News from home** can recall a visit, a child growing up or a scholarship. Follow the conversation to the family register. A captain can also answer from another ship. Their letter records what they said at that time.

**Last job** uses the last assignment the person actually served on. You can back them and pay for relief, hear them out or dismiss a concern while the debrief is open. This is the same decision on the deck, in the Crew file and at HQ. Paying once closes it. Pressure and repeated dismissals can lead to refusals or departure.

## Who knows what and when

Open **Console** on the skiff or **Quarters** on a larger ship. Use **Receive next signal** if a transmission is due today. The clock moves in minutes for radio traffic. Advancing the calendar also processes mail. You can spend the whole career using the regular menus.

- A local exchange can be immediate. In a working radio link between New Canaan and Arclight, allow 12 minutes each way. A question at midnight can reach the captain at 00:12. The response can reach the owner at 00:24. The numbers in the reply are those the captain saw at 00:12. Ask **How are you?** for a personal letter from a captain instead. They remember your earlier conversations. Correspondence alone cannot increase morale.
- Between systems, messages travel on departing ships, scheduled post or messenger drones where available. A captain writing under way may have to wait for a working bridge at port. A change of destination can make a report follow you. A change of command can invalidate an order. Orders and undeliverable packets expire after 21 days. A signed letter on a long route gets the scheduled journey plus seven days for forwarding, with a minimum of 21 days and a hard limit of 90 days from writing. A forwarding address never resets that clock. The letter can arrive long after a request lapses.
- A captain working on approval can see local postings before you. A delegated dispatch desk can act within its limits. Your approval must reach the ship in time. No offer is held for an absent player. Choose **Answer the crew** on an open debrief. The estimate uses the scheduled journey and assumes the ships stay put. A late debrief cannot buy relief retroactively. You can step the radio through an outgoing order as well as an incoming reply.
- Opening a letter preserves the original date, sender, route and text. Mail that travelled at least a day shows its full time in transit. **Window closed before delivery** means the deadline had passed before the letter reached you. Signed crew mail carries a portrait recipe so replacing the captain does not change old correspondence. The terminal holds 80 deliveries and protects up to eight unread priority notices while they are current.
- The delivery rule covers the message system and the decisions connected to it. It does not turn every market, personnel file or strategic dashboard into a delayed intelligence estimate. Some operational status, balances and forecasts still update directly. Older campaigns with delayed dispatch disabled retain their existing setting. Use the dispatch office to enable it.

## Managing the larger company

HQ puts the decision queue and ship roster ahead of specialist controls. Inspect operating receipts and expenses over the recent 28 days and three rolling 30-day periods where history exists. A negative ship balance may represent useful internal work. A guard protecting several haulers can be worth more than its visible receipts. Financing, ship purchases and the value of internal deliveries are separate. Expand a ship’s operating result to separate crew pay, repairs, fuel and other expenses. Figures without a recorded source stay unitemized. Captains can tell you their largest recent cost in person or in a dated reply. Older saves cannot reconstruct missing historical transactions.

On a family leave request you can authorize **Original ship** or **First berth**. Both pay seven days off watch. Pay continues after that until pickup or departure from the company. The roster checks for transport at the start of the day and again after ships move. The original vessel gets first priority at the home port. First berth allows another available company ship to collect the same person if there is room. No one boards an impounded, full, absent or laid-up ship. Prize assignments retain their own return terms.

HQ lists the scheduled return, current payroll exposure and a link to **Check pickups**. A person left behind writes when ready and every 28 days thereafter. Letters travel from the port, so the warning may arrive after the crew member has moved. Confirm against the current roster. Pickup arrangements and payroll are company records.

Review seven days of projected station operation and the reasons for population changes. A paced arrival policy admits at most one new resident in a qualifying week. With a governor and freight budget the supply desk plans around the actual route. Its target is an ordinary trip plus four days for handling, with a minimum of ten and a maximum of 21 days. Incoming freight counts against the order. Long crossings can tie up more cash. Keep food, water, housing and orbital service stable. Meeting admission requirements does not guarantee that the site makes money.

## Compatibility and test method

Save format 3 remains in use. Older inbox rows can be carried forward with their original dates. Delivery markers and talk cooldowns survive export and import. Use Download before moving an offline game to a different device or file location.

- Run `node tools/run-tests.mjs --suites=WARD` for deck, mail, timing, colony and account checks. Run `node tools/run-tests.mjs` for all suites. Run `node tools/test-command-mail.mjs` to check delivery and forwarding from every atlas address.
- Set `BOT_CABIN=1` for the automated player's intensive conversation policy. Use `BOT_CABIN=weekly` for one opportunity to talk and read mail every seven days. The delivery count includes in-person entries as well as incoming mail. It is a stress test. A human player is unlikely to talk to a different person every day for decades.
- Set `CAREER_SEED_BASE=3757501` and run `node tools/power-careers.mjs 4 7665 ../careers` in a new output directory. Repeat with the same revision and seeds, changing only the cabin flag and output directory. Compare matching IDs and retain deaths and bankruptcies. Each career also records checkpoint days, maximum ship count and visited ports.
- Set `FAMILY_ORIGIN=cycle` to rotate the starting relationship by career ID. Each origin changes the opening bargain. Use `FAMILY_POLICY=support` to exercise leave and family hires and `BOT_ACADEMY=1` to exercise training. Use `FAMILY_POLICY=roster` to keep the family exercise but authorize only one simultaneous leave per ship, subject to a 21-day cash check and pickup by the first eligible ship. These switches change several things at once and should be tested separately from a comparison of the terminal.
- Build the portable version with `node tools/build-offline.mjs ../TallySpace-Offline`. Test the resulting HTML directly with browser networking disabled.
