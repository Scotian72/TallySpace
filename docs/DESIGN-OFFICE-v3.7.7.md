# Company design office · v3.7.7

## Start a yard

Open **Shipyard → Company design office**. Manage any eligible site remotely. The first option is the private yard at Kiln Anchorage when the third development stage opens. The alternative is an operating frontier station. Each frontier site gets one choice of yard. There is no relocation command once it opens.

| Site | Opening cost | Inputs | Working days | Ship charge | Stock source |
| --- | ---: | --- | ---: | ---: | --- |
| Kiln Anchorage | Existing private yard | Existing construction chain | Existing schedule | 84% of design value, plus inputs | Local market |
| Orbital slipway | 88,000 GT | 24 metals, 10 parts | 36 | 84% | Orbital warehouse |
| Surface yard | 59,000 GT | 12 metals, 8 parts | 48 | 76% | Colony stores |

The percentages apply to new company designs. Both frontier options require an online orbital station, at least 36 workers and 55% integrity. The surface site also needs at least 20 residents, 65% health, 70% habitat, 40% approval and no current supply shortage. A yard can run one research or manufacturing order at a time. Separate sites can work concurrently. A completed hull occupies the slipway until you commission it.

Use your fleet, tenders or regular supply routes to stock a frontier site. The orbital warehouse and the surface inventory are separate. If the colony is limiting imports, check its local production and stock targets. Each order takes all quoted materials and cash on acceptance. A shortage pauses work. Cancelling recovers half the remaining unworked share of the cash charge. Materials stay spent.

**Reserve 24 orbital metals** prevents the machine shop using your last construction stock. It does not prevent transfers to the surface or emergency repairs. **Fund relief** adds 7 GT per orbital employee per weekly bill before withholding. It raises morale recovery on supplied days to the guaranteed leave rate and softens outage losses. It cannot keep production running during an outage. Hire replacement workers at the station on the Bridge after morale recovers above 30%.

## Design a class

1. Research hull architecture for 32,000 GT, 4 metals, 3 parts and 24 working days. It unlocks four base frames. Composite structures leads to capital construction and five larger frames. Faction clearances still apply.
2. In **Drawings**, name your class and allocate six points, at most four per category. The profile shows the result. Gold bays add 15 cargo each at a speed cost of 1% per bay. Cyan tanks add 12 fuel. Violet power trunks add 2 output. Red mounts add a fitting point.
3. Research power and propulsion for drives and reactors, or composite structures for holds and armour. Save a named model with a rating of 1 or 2. High-load certification opens rating 3 in researched families. Each rating costs a fitting point, one additional build day and 9,500 GT of design value. Effects and trade-offs scale together.
4. In **Build**, combine a hull drawing with stock components and starred company models. The quote includes power, space, cargo, fuel, costs, required materials and delivery time. A company component occupies its slot in place of the standard model. You can mix up to four of them. Research and up to 120 saved drawings follow the company across sites.
5. Commission the finished vessel into your fleet. Kiln delivers locally. Frontier quotes include five working days to tow the ship to the region’s established staging port. A surface build adds another eight days. Hire or transfer a captain and crew at the destination. Fleet licence limits still apply.

Custom classes use the existing frame silhouettes and ship systems. Engineering changes the ship’s live capabilities. This first pass manufactures custom components as part of new company ships. There is no standalone parts inventory, freehand hull editor or outside customer order book. Drawing names are permanent in this version. The ordinary designer, component refits and commercial yard orders remain available.

## Verification and limitations

All 733 automated tests passed. Focused checks use `node tools/run-tests.mjs --suites=DOX`. They cover shortages and interrupted construction, spending and refunds, multiple yards, migration, duplicate names, tier and power limits, faction clearance, timed commissioning, save recovery and effects on delivered ships.

The same Icebird heavy class with a rating-2 Kestrel reactor was commissioned at Lark in two controlled tests. Each reached Slag Hook with 260 cargo space. The tests supplied stores daily so the time and cash comparisons isolate the yard type. These figures exclude research, yard construction, imported materials, freight, payroll and upkeep.

| Yard | Cash charge | Materials | Working days |
| --- | ---: | --- | ---: |
| Orbital | 277,200 GT | 14 metals, 6 parts | 39 |
| Surface | 250,800 GT | 10 metals, 6 parts | 47 |

In PowerShell, reproduce the supply trials with

```powershell
$env:BOT_TERRITORY='cinder-veil'
$env:BOT_YARD='1'
node tools/run-bot.mjs 330 2 careful normal classic
```

These are staged expeditions starting with 1,000,000 GT, a flagship and three auxiliary ships. The bot must find a site, establish a depot, supply and protect it, upgrade to a station, build an orbital slipway, research two fields and commission an Estuary-class ship. It uses real market purchases and fleet deliveries.

Early trials exposed competing demand for metals and resignations during food outages. Reserving metals alone still left six unfinished yards in a 450-day trial. After adding paid relief and recruiting replacements, six 330-day runs opened all six yards and completed two studies and two drawings each. The trial used the same two seeds across three starting hulls.

| Flagship | Ships commissioned | Closing cash across the two runs |
| --- | ---: | ---: |
| Iron Ledger | 2 of 2 | 50,089 GT and 66,155 GT |
| Boundary Mark | 1 of 2, one still building | −3,390 GT and −5,492 GT |
| Needle Path | 0 of 2, neither could afford the order at the end | 19,333 GT and 13,767 GT |

No run proved that a shipyard pays for itself. The tests cover owning and manufacturing ships, with no external customer income. The bot finishes its yard objective on commissioning. It does not evaluate the return on putting the new ship to work.

Offline Chrome checks used four controlled saves and a fifth from a staged bot expedition. At 1280 pixels, construction, reserves and relief worked. Boreal and its Kingfisher reactor were drawn, ordered and reloaded. At 390 pixels, Low Tide joined the fleet, capital research started and a separate surface yard began construction. In the fifth save the working Silt fleet completed propulsion research when day 222 advanced to 223 and the company saved a new class. A physical phone was not tested. Three v3.7.6 saves loaded with empty research libraries.
