# Station decks, charts and surface plots

## Find your way around

From the Bridge, **Walk the deck** opens the current port. Tap the deck, a person or the directory. Arrow keys and WASD move one tile, E talks. **Zoom** follows the player and **Fit** restores the whole floor. Gold marks the player. Mint marks available hires. Read the offer before signing. Hiring uses the usual signing cost, bunk checks and daily payroll. The crew roster and service tabs remain available.

All 137 settled chart locations have decks, up from 90. The 32 wilderness sites keep their existing exploration rules. A player's frontier project there does not create a walkable public concourse. The original four custom decks remain in place. The other ports share room plans with variations in doors, furnishings, local employers, services, staff, colours and skylines. Applicants come from the current hiring pool. Their presence near a counter does not make them employees of its owner.

- **Find** searches chart entries including jobs, services, equipment and ports. Mark a location or walk to a service while docked there.
- **Route** opens a destination search. Pick an eligible port to preview travel. Adjacent destinations use the ordinary departure controls. Longer courses list the legs, costs and stops. Review the fuel top-up option before choosing Set course. During fleet dispatch a selection previews that unit's orders.
- **My ship** clears the preview and returns to the flagship's sector. It does not cancel a voyage or alter standing orders.
- The sector chart retains live routes and security rings. The desktop atlas shows connections. Narrow layouts offer a compact region grid. Chart positions are independent of simulation distances. Planets, moons, comets, meteor streaks and asteroid fields are scenery. They do not create destinations or collision damage.

## Found a settlement

Use an eligible orbital station and satisfy the operating and settlement requirements. Plan the surface colony, deliver 48 metals and 28 parts, and fund eight days of habitat assembly for 28,500 GT. Stage at least 12 food, 12 water and four medicine. Book the first 16 settlers for 4,800 GT and allow four days for the flight. Shortages, outstanding permits and pressure failures can delay landing.

Open the district map after landing. Its 16 plots use the existing construction orders, material stocks, staffing and production rules. All 11 district types have art. The crane means construction is pending. Check a warning for a fault or missing workers. A sunny farm can turn one water into three food per day with two workers. A water plant on workable ice produces four water per day with two workers. The charter controls migration, tax and shifts. There is no road or utility network simulation in this version.

## Verification

- Run `node tools/run-tests.mjs` and `node tools/build-offline.mjs`. AD tests cover public counters, six simultaneous applicants per deck, access rules, 137 distinct panoramas, atlas spacing and district conditions.
- Chrome offline, fresh starts at 320, 390 and 1366 CSS pixels wide. Checked movement, zoom, conversations and hires restored from autosaves. Clicked Dessa on the Arclight canvas in a docked test save. Used separate saved positions to check other ports.
- Checked Find, a remote chart, My ship, adjacent selection and the two-hop course from New Canaan via Kejik Gate to Blackline. Preview left the ship at New Canaan. This test quoted four days, 24 fuel and 2,160 GT in wages.
- Used a saved Lark Sluice colony and stocked it for a construction test. Ordered the B1 farm on day 44 and verified the day 48 build marker. A separate staged 29-person layout illustrated the staffing limit and all building families at 412 pixels. This was a UI test, not a new economic playthrough.
- Sampled text contrast on the Bridge, sector, atlas, deck header, course and district controls. The lowest sampled ratio was 5.12 to 1. These are browser viewport checks, not a physical phone test or a full accessibility audit.
