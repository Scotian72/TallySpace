# TallySpace: the long game

The [v3.10.0 cluster](ATLAS-v3.10.0.md) gives trade corridors political consequences. Keep species, citizenship, port operators and employment separate. A player can serve a rival government, trade across a disputed border and decline an expedition. The recovered cruiser has no original name on record.

*From one battered ship to a company, a spaceport, a yard, capital ships and, if the money and the moment are right, a colony of your own.*

This document is the long-range plan. [ROADMAP.md](ROADMAP.md) tracks the next few versions; this one says where they are going and why. It is written to stay grounded: every system costs upkeep, takes time and distance, wears out, and needs people.

---

## 1. The dream in one paragraph

You start with one ship, a loan and a small crew. Nothing tells you what kind of company to be. You can haul freight, carry passengers, hunt bounties, scout and survey, escort convoys, mine, scrap wrecks, run blockades, or turn pirate and live with the price on your head. As the money comes in you hire better people and they grow into officers. You add ships, then lease a berth, then buy a spaceport and build it out: warehouses, a repair and maintenance facility, defences, and finally your own construction yard where you design ships on a balanced point system. Factions and rival companies push back. Your company can raise money on a stock exchange, or take a rival over through one. At the top end, carriers and capital ships take whole wings of small craft on a single contract. If you find the right world and can afford it, you charter a colony and start a small empire of your own.

## 2. What the classics teach

We borrow **mechanics and lessons**, never names, characters, art, music or settings. TallySpace stays its own place: the Reach, the Shoals and what lies past them.

| Game | What it does best | What we take |
|---|---|---|
| **Elite** (1984) and its successors | Total freedom from a single ship: trade, bounty hunting, mining or piracy, with a combat rank and a legal status that follows you | Open career paths; a **legal status** per faction (clean, wanted, notorious) with bounties on *you* if you turn pirate; a public career rank |
| **Privateer** | A mission board with variety (cargo, patrol, bounty, scout, defend), factions whose opinion moves with who you work for and who you shoot | **Contract families**; faction standing changed by the job itself (hunting pirates pleases the militia and angers the clans) |
| **Wing Commander** | Wingmen with personalities and kill records; a carrier as home; missions that branch on success or failure | Crew who remember (begun in v2.7); **carriers** as mobile bases; campaign arcs that branch |
| **Star Control II** | A starbase you rebuild into a hub; distinct alien species with personality; landing to gather resources; modular flagship upgrades | **Headquarters** upgraded step by step; species that are cultures, not stat blocks; modular ship interiors |
| **Starflight** | Crew trained at the starport for money; a science officer; surveying planets for minerals; getting paid for finding worlds fit to colonise | **Paid training** as a money sink; a **Science Officer** post; **prospecting** contracts; colony-site surveys that lead to the colony stretch goal |
| **Star Trek games** (Starfleet Command, Bridge Commander, Birth of the Federation) | Ship classes with a balanced point value; bridge officers by station; power allocation; an empire layer with colonies | **Point-budget ship design** (every hull has a budget, every part has a cost); officer stations; a light empire layer at the very end |
| **X series** | Build stations and factories, run a trade empire, fly carriers and capitals | **Station building**, supply chains for the HQ, fleets with carriers |
| **Starsector** | Officers with skills, ships fitted from an ordnance-point budget, colonies with industries, carriers with fighter bays, factions at war | **Point budgets**, **hull mods**, **colonies with industries**, carriers with **hangar bays** |
| **Escape Velocity** | Missions, factions, buying any ship, eventually dominating planets for tribute | A clear ladder from courier to power; faction storylines |
| **Offworld Trading Company** | Companies compete on an exchange: buy rival shares and take them over | A **stock exchange** where you and the rivals can buy each other out |
| **Football Manager / Out of the Park Baseball** | Attribute cards, ratings, value, wage demands, development curves, scouting | Role ratings, market value, raises and potential (begun in v2.8) |

## 3. Pillars

1. **Start small, end big, and every step is earned.** No jump from one ship to an empire; each tier needs the money, the people and the reputation of the one before.
2. **Grounded systems.** Fuel, wear, wages, upkeep, travel time, insurance, interest. Nothing is free to own. Bigger things cost more to run.
3. **People matter most.** Ships are tools; crews and officers are the company. They grow by doing the work, remember what you did, and can leave.
4. **Many ways to make money, each with a cost.** Piracy pays fast and closes doors. Mining is steady and slow. Bounty hunting needs guns and nerve.
5. **Stories that build over time.** Characters, factions and rivals carry plot threads across years of play, like a book series.
6. **Readable.** Every number has a "where does this come from" explanation, as the Ship tab already does for bonuses.

## 4. The systems, and how they connect

In [v3.7.0](LIVING-ECONOMY-v3.7.0.md), a local ship order can use kits from ore the player sold, and paid fittings restore factory buying power. The next economic goal is to make those buyers identifiable companies whose maintenance decisions follow traffic, losses and finances.

```
 People ──► Ships ──► Contracts ──► Money ──► Company growth
   ▲          ▲           │            │          │
   │          │           ▼            ▼          ▼
 Training   Yards ◄── Headquarters ◄── Stock & loans   Factions & rivals
   ▲                       │                          │
   └──── Colony ◄──────────┴──────── Reputation & legal status
```

### 4.1 People (built: v2.0 to v2.8)
- **Done:** skills (Leadership, Piloting, Engineering, Tactical), levels, potential as a real ceiling, growth by doing, officer posts with ranks, mentoring, specialties earned from job records, traits earned and lost, role ratings, market value, raise requests, six written characters.
- **Next:**
  - More posts: **Science Officer** (survey, scouting and prospecting), **Quartermaster** (pay, trade and cargo handling) and **Medic** (healing and injuries).
  - **Paid training** at stations and later at your HQ.
  - Crew relationships (friendships and friction between pairs).
  - Arcs for the starting companions and the founder.

### 4.2 Work of every kind (next big step)
Contracts grouped into families, each needing the right ship and people:

| Family | Contracts | Needs | Risk |
|---|---|---|---|
| Transport | Freight, passengers, emergency delivery, colonists, livestock, hazardous cargo | Hold, quarters, life support | Low to medium |
| Security | Escort, patrol, **bounty hunting** (named targets who fight back), station defence | Weapons, armour, Tactical | High |
| Exploration | Survey, **scouting** (find and report), **prospecting** (find ore bodies), **colony-site surveys** | Sensors, range, Science | Medium; deep space is far from help |
| Extraction | **Mining** (asteroids, rings), **scrapping** (break up wrecks for metal), salvage, gas harvesting | Mining gear, hold, Engineering | Medium; wear-heavy |
| Shadow | **Smuggling**, **piracy** (raid shipping) | Speed, weapons, a crew willing to do it | Very high; raises your *wanted* level with the faction you robbed |

Combat stays **resolved, not twitch**: ships get attack, defence, sensors and speed ratings, and officers and crew skill shape the odds. That keeps it a management game.

### 4.3 Factions and rivals
- **4 to 6 factions** that own stations: a patrol authority, the gate authority, the Halvorsen Consortium, the free colonies, and pirate clans who run a few black-market ports.
- **Standing per faction** sits on top of the per-station standing that already exists. Work for one and its enemies notice.
- **Legal status** per faction: clean, suspect, wanted, notorious. Wanted ships get hunted, are refused docking and pay fines. Bounties are posted on you, and other hunters take them.
- **More rival companies** beyond Marrow Line, each with a style (cheap haulers, a mercenary outfit, a mining combine). They buy ships, bid for contracts, go bust, merge, and can follow you through the gate.

### 4.4 Headquarters: from berth to spaceport
Every tier has a price, upkeep, staff and a reason to exist:

1. **Leased berth** at a station: a home port with cheaper docking and storage for spare parts.
2. **Your own outpost or spaceport** (bought, or built on a surveyed site). Its modules:
   - **Warehouse and trade office:** store cargo, buy low and sell high, and run your own freight contracts.
   - **Repair and maintenance facility:** cheaper, faster repairs, and scheduled maintenance that cuts wear fleet-wide.
   - **Crew quarters and academy:** paid training, better recruits, and morale on shore leave.
   - **Defences** (turrets, a patrol craft, shields): needed in low-security space, where raids happen.
   - **Refinery:** turns mined ore into something worth hauling.
   - **Construction yard:** builds your own designs faster and cheaper. Bigger slips allow bigger hulls, up to capital ships.
3. The HQ is a **place on the map**. Rivals and pirates know where it is.

### 4.5 Ship design 2.0: a balanced point system
Today's designer picks a frame and one part per slot, priced in money. Design 2.0 keeps that and adds:
- **Hull classes:** shuttle and fighter, courier, corvette, frigate, freighter, cruiser, then carrier and capital.
- **A point budget per hull** (think "design points"). Every component costs points *and* money, so you can't put everything on one hull. Stock designs (Kestrel, Mule, Warden and others) are legal builds you can copy and change.
- **A modular interior layout:** the ship view shows rooms on a grid (bridge, engine room, hold, quarters, hangar, weapons, mining bay), each drawn from the parts you chose. **Skins** (paint, silhouette style, maker) sit on top and don't change stats.
- **Hull mods** with trade-offs (reinforced bulkheads cost speed; extended tanks cost cargo).

### 4.6 Capital ships and carriers
- **Carriers** have hangar bays that hold small craft: fighters for escort and bounty work, mining drones, survey shuttles and cargo lighters.
- A carrier on a mining contract launches drones; on an escort contract, a fighter wing. Small craft have their own pilots, who are crew who grow by flying.
- Capital ships need big crews, a lot of fuel, an HQ yard to build and maintain, and enough reputation to be allowed to own one.

### 4.7 Money: loans, insurance, stock
- **Loans** exist; add **insurance** (premiums against losing a ship) and **bonds**.
- **Going public:** sell shares to raise money for a big step (HQ, a capital ship). You get investors, a share price that tracks your results, dividends, and pressure from shareholders.
- **The exchange:** rival companies are listed. Buy their shares; with a majority, take them over (their ships, crews and contracts become yours). They can try the same on you.

### 4.8 The colony
- A **colony-site survey** finds a world worth settling. The uncharted territory shortlist already records water, workable materials and landing conditions, as well as likely imports.
- A **charter** from a faction (or none, at your own risk).
- **Colonist contracts** to bring people, plus supplies, a habitat, power and defence. Pivot Research Station gives this loop its first playable example. A sponsor pays for productive days and the station can only book what its cash covers. Full station expansion and colonist traffic are later steps. Price supply jobs against the local stock, the sponsor’s remaining budget, and the real cost of fuel, delays and escorts.
- The colony grows population and **industries** (farming, mining, a shipyard). It pays you, needs protecting, and becomes a faction in its own right: your little empire.

## 5. Phased plan

Each phase is playable on its own. Saves carry forward.

| Version | Phase | Headline |
|---|---|---|
| v2.7 | People | Officer posts, mentoring, six written characters (done) |
| v2.8 | People | **Growth by doing:** practice, potential ceilings, specialties, earned traits, ratings, value, raises (done) |
| v2.9 | People | Science Officer, Quartermaster and Medic posts; paid training; companion arcs |
| v3.0 | Work | Contract families: bounty hunting, scouting, prospecting, mining, scrapping, smuggling, piracy; ship combat ratings; the law and heat; a mining rig (done) |
| v3.1 | Story | **The derelict start:** you and your best friend, a five-berth skiff, and a Petrel-class warship from the Meridian War to save before her orbit decays (done) |
| v3.2 | Travel | **Courses and action points:** named places on every lane, sensor forecasts as probabilities, approaches, encounters, multi-stop courses (done) |
| v3.3 | Combat | **A turn-based combat screen:** seven tactics each round against raiders, convoy escorts and bounty targets (done) |
| v3.4 | Trade | **Trade goods:** nine goods, what each station makes and needs, drifting prices you move yourself, a price book of what you've seen, one shared hold, customs and convoys (done) |
| v3.5 | Factions | **Factions:** the Union, the Consortium and the Freeholds own the stations; standing with each moves pay, prices, fees and customs; two conflicts where you choose a side and the winner takes a station (done) |
| v3.6 | Rivals and atlas | Marrow Line bids against you for the Arclight Supply Run. A second ship can hold a regular schedule, earn renewal and call on Marrow for standby cover. The atlas charts eight regions and 48 stations. Future carriers and scheduled markets are in the backlog. |
| v3.6.1 | Opening and operating accounts | Both starts show a next action. Arclight accounts show whether a second ship earns enough to cover its operation. A Reach dispatch and a Kejik broker give early captains a part in the Copperhead vote. |
| v3.6.2 | Commitments and consequences | Opportunities can pass when a player leaves or waits. Jobs, faction support and regular service can be ended, with consequences for pay and relationships. |
| v3.6.3 | Cinder Belt supply chain | A mine, refinery and yard depend on two deliveries. The map shows current tenders, what Windlass Freight carries, and what the yard actually produces. |
| v3.6.4 | Your first regular route | Put a second ship on the Cinder Ore Run from the map. It ships each available ore tender to Tern and returns while you run the flagship. |
| v3.6.5 | Fleet command | Dispatch ships and fleets from the map, choose captain authority and ship roles, and run concurrent freight, patrol and survey contracts. A charter allows five formations of five ships each. |
| v3.6.6 | Fleet operations | Give captains spending limits, set company pay floors, negotiate wages, and send aid to a ship stranded short of fuel. |
| v3.6.7 | Ship recovery and hangar | Trace a stolen ship through dock reports and registry claims. Carry, deploy and recover the original Kittiwake skiff. |
| v3.6.8 | Kittiwake flight deck | Assign real pilots to compact craft. Screen the carrier, intercept, scout an upcoming contact, or unberth them for local fleet work. |
| v3.6.9 | Robots and specialists | Maintain basic or advanced task units and sign contracts with android and augmented crew. A service-lien petition resolves even if the player leaves it alone. |
| v3.6.10 | First contact | Confirm two new territory charts. A relief deadline can change sovereignty at Dry Beacon, and a rival can win the first tender at Mooring Nine. |
| v3.6.11 | Shortages and escorts | Four ports consume supplies and post freight or escort tenders. Player and independent carriers draw from the same supplier stock and deliver into the same markets. |
| v3.6.12 | Port and carrier accounts | Brokers must fund jobs, local use earns revenue, suppliers pay for production, and independent carriers finance their voyages. A shortage can persist if the local economy cannot afford to fix it. |
| v3.6.13 | Galactic Tallies | The Galactic Tally is the standard unit of currency. Amounts in Galactic Tallies use GT. |
| v3.6.14 | Route competition | Incumbents defend their routes. A proven operator can bid for first call, and companies losing money can switch to convoy protection or close. |
| v3.6.15 | Competitive route bids | A healthy incumbent keeps the work on a tie. Proven operators can compete on price or better service, and disruption opens a shorter path for new carriers. |
| v3.6.16 | Connected freight and regional specialties | Four supply lanes support each other with finite imports. Travel opens specialist work, equipment and crew while local work keeps its value. |
| v3.6.17 | Earned routes and a lasting rescue | Put a company ship on an earned lane with operating accounts. Rescue a recruit whose experience and work boundaries follow her across the fleet. |
| v3.6.18 | First meetings and procedural survivors | Arrive at a company or new region and respond to its greeting. Rescue a generated crew member or follow another carrier’s response. |
| v3.6.25 | Fleet fitting and combat | Research, rescue patrol and pirate fleets qualify through their gear. Yard designs include dedicated labs, drone bays, conventional batteries, physical armour and missile guidance jamming. |
| v3.6.26 | Formation battles | Ships accompanying the flagship take individual battle orders. Escorts can intercept fire aimed at freighters, and custom flight tenders deploy crewed craft and drones. |
| v3.6.27 | Remote fleet combat | Captains fight under standing orders, call for help if outmatched, and file a report with damage, relief and contract consequences. |
| v3.6.28 | Combat relief dispatch | Send an available ship or fleet to a distress call. The live ETA follows its dispatch, and the report records the actual arrival even if the fight ended first. |
| v3.6.29 | Sector patrols | Give a fleet a sector to patrol and let its captain request clearance or answer nearby combat distress calls under standing orders. |
| v3.6.30 | Public rescues | Answer civilians and other operators. Successful patrol rescues build a safer sector and improve your company’s standing at its ports. |
| v3.6.31 | Outer chart and crew careers | Explore ten connected sectors and build an officer corps through work, mentoring and dockside schools. |
| v3.6.32 | Outer port concourses | Meet a recruit at each outer port, use local services, choose fleet deputies and review the captain’s recent work. |
| v3.6.33 | Frontier commissions and job leads | Locally written work rotates across the outer ports. Give crew responsibility for the skill check, or let another operator take a job you pass. |
| v3.6.57 | Loan recovery | Fly through default, manage port holds, settle with the lender, and pay individual crew claims. |
| v3.6.58 | Pursuit and warrants | Track a lender’s cutter by registry reports and run sponsor-funded pirate hunts. |
| v3.6.59 | First company route | Earn a regular service during the loan, commission a captain from your own crew, run light packets with the skiff, and buy gated utility fittings. |
| v3.6.60 | Mining operations | Survey finite deposits, choose manual or delegated extraction, move assayed ore with optional escort, and sell to working refineries. |
| v3.6.61 | Company mining escorts | Assign an armed company ship and captain to a claim convoy. Read raid results and compare the convoy’s running costs with the hired fee. |
| v3.6.62 | Mining protection rates | Compare risk-based passage quotes with the actual cost of running company escorts. |
| v3.6.63 | Shared mining patrols | Post an armed company patrol at a port. It protects company mining ships on the approaches and records actual expenses against hire quotes. |
| v3.6.64 | Independent survey expeditions | Assign a scout to a lead, read the crew’s fixes and costs, and open the Bellows Spur to Penny Ferry. |
| v3.6.67 | Pivot Research Station | Staff the first frontier lab and connect funded shortages, rival freight and flexible company escort. |
| v3.6.68 | Headquarters and ship design | Staff a rented office, build Kiln Anchorage, commission modular ships and test fleet growth through 25 hulls. |
| v3.6.69 | Ship-to-job comparisons | Test a purchase against live work and price the empty return before adding another hull. |
| v3.6.70 | Fleet headquarters | Monitor ship work, earnings, cash and crew decisions from one screen. Review a losing hull's sale and payroll consequences. |
| v3.6.71 | Voyage provisions and ship lifecycle | Stock food, water and return fuel for long charted voyages. Overhaul, store or dismantle aging ships at a yard. |
| v3.6.72 | Frontier outposts | Survey and claim a site ahead of rival filings, then use dedicated supply ships to build and maintain a depot. |
| v3.6.73 | Orbital station industry and defense | Expand a frontier outpost, make and sell parts, and defend supply and production with armed watch ships. |
| v3.6.74 | Surface colony | Build below a frontier station, land settlers, supply residents and export locally mined ore. |
| v3.6.75 | Colony districts | Expand housing and staff farms, water plants, clinics and workshops on a terrain map. Run local production with an import fallback or suspend surface imports. |
| v3.6.76 | Frontier trade | Sell local food, water and factory goods by fleet and compare fleet sales with the costs of keeping the colony and station open. |
| v3.6.77 | Colony freight tenders | Fund a freight account, take bids from existing carriers or use a company ship, and see what physically arrives. |
| v3.6.78 | Colony operations | Respond to civilian aid calls and equipment failures, expand surface services, and process cargo in two new orbital industries. |
| v3.6.79 | Frontier routes and new fleets | Add two settled regions and the Hush Deep with new colony candidates, mines, pirate docks, hulls, technology and crew. |
| v3.6.80 | Frontier construction shipping | Let players buy construction deliveries from competing carriers as soon as they file a claim. Preserve freight accounts and receipts through expansion. |
| v3.6.81–82 | Multi-colony freight | Own and supply more than one colony, and contract warehouse transfers, public-market exports and imports from the Bridge. |
| v3.6.88 | Crew careers and fleet command | Promote serving crew through HQ, track working relationships, and find and rehire former staff after they take other jobs. |
| v3.6.89 | Campaign years | Build a company through decades of operations. Delegate profitable regular work, plan command succession, and defend earned routes before funding a permanent settlement. |
| v3.6.90 | Branches and alternate careers | Start in five ports, ship seasonal circuits, compete with funded rival branches and explore new sites suited to different frontier businesses. |
| v3.6.66 | Unmarked territories | Chart three more wild territories, compare six future base sites and save likely import needs. |
| v3.6.65 | Ashfall Verge | Provision a flagship for a jump beyond Far Berth. Race salvage crews or survey and pin a site for a future base. |
| v3.6.56 | Tight weeks | Preserve working cash with a priced one-time deferral or a smaller fuel purchase. The company still owes the full balance. |
| v3.6.55 | Rescue teams | Officers and crew build a duty record from actual recovery, screening, and guard assignments. |
| v3.6.54 | Live chart directory | Find local services, open work, carrier departures and recent deliveries from the map. |
| v3.6.53 | Company cash outlook | See upcoming payroll, berth, loan and office charges before choosing how much to reserve against autonomous departures. |
| v3.6.52 | Regional schools | Train across all 20 sectors and earn qualifications through field duties suited to each local school. |
| v3.6.51 | Long Road signal | Follow the old Free Fleet radio band through two real survey regions, answer from Ninefold, and decide how to handle the reply. |
| v3.6.50 | Shore instructors | Give experienced people teaching duties at a leased office. Actual classes develop both teacher and trainee and add a teaching wage. |
| v3.6.49 | Fleet cash margins | Compare expected cash margins with actual receipts, and choose when autonomous fleets pause for an owner’s review. |
| v3.6.48 | Company personnel | Find people across postings, compare command readiness, and move them between company ships and shore offices. |
| v3.6.47 | Captain authority requests | Strong performances and failures can prompt real requests for different operating orders. The player decides how much responsibility to give. |
| v3.6.46 | Commercial patrols | Freight buyers can pay for check-ins and civilian rescues from finite accounts while demand and local security justify spending. |
| v3.6.45 | Fleet duty leads | Work under supervision on one ship in a formation, with separate cargo, escort, and survey experience. |
| v3.6.44 | Company office | Lease shore berths, rotate crew off the ships for recovery or training, and pay the actual cost of keeping a company office. |
| v3.6.43 | Former crew | People who leave go ashore at a real port. Some negotiate a return and remember their earlier time with the company. |
| v3.6.42 | Outer ships and fittings | Outfit continued careers at specialist ports, with six regional hull classes, six components, and one field or yard fitting in each outer sector. |
| v3.6.41 | Supervised fleet work | Captains let a chosen crew member lead an eligible job, within the owner’s odds policy, to build real command practice and field credit. |
| v3.6.40 | Outer freight markets | Fourteen competitive freight corridors with real cargo, finite accounts, connected factories and operators from local outfits to interregional carriers. |
| v3.6.39 | Field endorsements | Each school combines classroom practice and two relevant completed duties for a portable crew endorsement. |
| v3.6.38 | Hiring exchange | Recruit people displaced by real carrier closures and pivots. Their prior work carries forward, and other companies can sign them first. |
| v3.6.37 | Crew postings | Move crew between docked company hulls. Keep qualifications, rank progress, job memories and command trust as people change roles. |
| v3.6.36 | Remote itineraries | Issue successive port orders from the chart. A captain checks in at each stop, can answer an emergency, and returns to the agreed itinerary. |
| v3.6.35 | Chart finder | Find a port, cargo buyer, supplier, company, school, crossing or lane site and pin regular stops. |
| v3.6.34 | Survey crossings | Collect field evidence in person or with a survey fleet. File a chart to open a new shortcut for the company. |
| v3.7 | HQ I | Leased berth, then an outpost: warehouse, repair and maintenance facility, quarters and academy |
| v3.8 | HQ II | Defences, raids, a refinery; the HQ on the map |
| v3.9 | Design 2.0 | Point-budget design, hull classes, hull mods, interior layout view, skins |
| v3.10 | Yards | Your own construction yard; bigger slips; build times and costs |
| v3.6.102 onward | Capital ships | The Mothlight is playable with a staffed hangar and local flights. HQ can delegate fleet decisions and issue live radio orders. Command points determine formation size. Future carrier hulls, hangar specialties and larger company command offices are open. |
| v3.6.104 | Specialist careers | Bounty hunters, salvagers and surveyors can work funded commissions from a Classic start. Every settled sector lists all 13 job types while local specialties affect pay and risk. |
| v3.6.105 | Changing lines of business | Set work focus by ship and compare results by industry in HQ. Existing crew, ships, loans and commitments carry forward when the company changes direction. |
| v3.7.13 | Keeping command | Idle formations can release a flagship. Captains budget for yard time. Owners can see the cash risk of a failed job. |
| v3.7.14 | A captain ashore | A surviving founder can work for another company, rent a skiff or rebuild on credit. Debt, lost crew and reputation carry forward. |
| v3.7.15 | Impoundment | A founder can earn a salary while customs holds the ship. Reinstatement and surrender carry different costs into the next voyage. |
| v3.7.48 | Ships and their people | Fit the ship visually, recognize both founders and each hull, judge return fuel and keep emergency supplies moving between the ground and orbit. |
| v3.7.47 | Colony reserves | Produce fuel, keep the orbital pantry supplied, negotiate a trader corridor or risk a closed year under blockade. |
| v3.7.46 | Escort and prize command | A cutter fights independently. Take a transport, detach a crew, and commission it at a shadow port under a warrant. |
| v3.7.45 | Pursuit and boarding | Target the hauler’s drive or guns, demand surrender and choose the people crossing the airlock. You can always leave before boarding. |
| v3.7.44 | Convoy intelligence | Hire a Signals officer, discover ore and relief traffic, lead a raid or issue limited authority to a scout captain. Cargo losses reach the destination ledger. |
| v3.7.43 | Counterintelligence | A copied order can compromise a company vault. An intercepted manifest can decide who gets a real load of freight. |
| v3.7.42 | Dispatch office | Make a living carrying messages, trust distant crews to act, or intercept a dispatch at the risk of being identified. |
| v3.7.41 | The Forge | A former hand can own a ship, win your business, share the profits or beat you to a shipment. |
| v3.7.40 | Crew requests | Decide who gets the next berth, time with family or safer work. Keep the consequences in each person’s file. |
| v3.7.39 | Crew life | Help people pursue ambitions, recruit relatives and decide who to keep when a friend at another company calls. |
| v3.7.38 | Labour market | Negotiate pay, retain a specialist or let a rival hire them, and recruit staff from other carriers. |
| v3.7.37 | Crew careers | Choose officers by skill and experience, delegate open appointments and pay for campus or remote study. |
| v3.7.36 | Underserved markets | Compare spare ships with available demand, fund real transfers and track the result before adding another hull. |
| v3.7.35 | Shared bids | Compare a processing fleet against finite regional budgets and buyer demand. Let spare ships take local jobs and come back. |
| v3.7.34 | Captain processing | Set an empty-return margin and standby limit, book freight home, and train the next specialist on the job. |
| v3.7.33 | Processing and provisioning | Compare one-way and return economics, hire processors, stock the galley and build a relief watch. |
| v3.7.32 | Delegated watches | Set captain spending and risk limits, pursue personal goals, compare civilian job rotations and direct scarce labour and power by district. |
| v3.7.31 | Fleet logistics | Recover a military logistics rack, move fighters by carrier and turn workshop production into paid return loads. |
| v3.7.30 | Industrial risk | Drill a finite seam, budget for old hulls, settle crew claims and bid to run a distressed town. |
| v3.7.29 | Territorial competition | Powers stretch their fleets across several towns, compete for vulnerable concessions and weather credit downturns. |
| v3.7.28 | Independent exploration | Rivals commit ships, cargo and cash to survey new systems. Race for a site, buy a reading or try another location. |
| v3.7.27 | Fragile settlements | Even large powers must pay staff and supply settlers. Haul relief for a rival or let another sponsor take its place. |
| v3.7.26 | Neighbours on watch | Local powers can guard a settlement for a fee and risk their own hull. Strong watches can deter opportunists. |
| v3.7.25 | First industry contacts | Carry parts on ordinary jobs, compare buyers on arrival and see exactly what an extra load earned on a scheduled assignment. |
| v3.7.24 | Industrial powers | A mining ally supplies your shipyard. Your ships can help that ally win work and fund a settlement. Guard your own orbital approach or negotiate. |
| v3.7.22 | Controlled expansion | Compare the cost of a fifth ship, choose paid or free job searches and set separate supply limits per colony. |
| v3.7.16 | Working in port | Docked captains can earn pay on another company’s ship, build a launch budget and decide what to spend on hiring, fuel and repairs. |
| v3.7.12 | Ship loss | Hull breaches leave survivors in pods and can end the company. HQ watches can take local work. |
| v3.7.11 | Tactical plot | Plot formation burns, bring guns to bear and catch fire aimed at a freighter. Launch crewed wings or delegate the plotted fight. |
| v3.7.10 | Combat command | Set flagship and boarding orders independently, take over during watched actions, and set the withdrawal threshold for each remote fleet. |
| v3.7.9 | Yard trade | Sell custom ships to competitors, take credit risk and build settlement capacity to keep multiple slipways working. |
| v3.7.8 | Asset profiles | Follow a hull between hangar and fleet, inspect its watch and fittings, and see the sites it serves. |
| v3.7.7 | Company design office | Research hulls and equipment, run orbital or surface yards and commission your own classes. |
| v3.7.6 | Ship’s companies | Staff large hulls and stations, provision the mess, order compact craft, promote a hand and set each colony’s charter. |
| v3.7.5 | Company record | Choose founder training, equip the crew, recover rare gear, compare specialist pay and pursue eight overlapping paths. |
| v3.7.4 | Crew careers | Compare hiring costs and job odds, train on specialist watches and qualify for command through service. |
| v3.7.3 | Company supplies | Mill ore under contract, ship owned metals, set station stock priorities and redeploy miners. |
| v3.7.2 | Captain discretion | Compare the next two mining trips, keep a cash reserve, change buyers or take local work. Measure the ship against the whole business. |
| v3.7.1 | Company decisions | Named firms buy service, manage cash and respond to trading losses. Specialization can earn repeat business. A risky contract can still lose the voyage cost. |
| v3.7.0 | Living industry | Ore feeds factories and shipyards. Completed fittings renew purchasing power. |
| v3.6.108 | Civilian and outlaw careers | Compare jobs with payroll, preserve a survey business through calibration, or operate a hidden post and recall raiders before a sweep. |
| v3.6.107 | First-year survival | Weigh the work party’s full wages against a paying voyage. Keep the Petrel, cash out the wreck or continue after losing it. |
| v3.6.106 | Derelict and naval progression | Begin with a co-owned skiff and recover a modular Tier 3 Petrel. Staff ship watches, fit systems within mount and power limits, and grow into faction cruisers, capital hulls and a private yard. |
| v3.7.52 | [Criminal diplomacy](DIPLOMACY.md) | Hire network ships, negotiate a truce, answer an ally or decide whether to trust a guard captain facing a cash offer. |
| v3.7.53 | [Commercial relations](ACCORDS.md) | Earn preferred supplier status, spend influence, face competing shipments or request a partner’s help defending a station. |
| v3.7.54 | [Captain supply runs](CAPTAIN-ACCORDS.md) | Delegate exclusive lines, cap repairs, look for funded return loads and compare actual margins. |
| v3.7.55 | [Route reviews](ROUTE-REVIEWS.md) | Captains flag losing and stalled supply work. Compare waiting, withdrawing and a live alternative before committing. |
| v3.7.56 | [Relief ships](SUPPLY-COVER.md) | Cover one pickup during an overhaul, fund another company or try to make the window yourself. |
| v3.7.57 | [Supply negotiations](RENEGOTIATION.md) | Weigh rates, fuel and collection time against the buyer’s cash and a competing carrier. |
| v3.7.58 | [HQ replacement work](ROUTE-RECOVERY.md) | Set limits before a buyer leaves. Find other funded work and measure the cost of recovery. |
| v3.9.0 | [Peoples of the cluster](CLUSTER-v3.9.md) | Meet crews from eight populations, with regional trades, individual professions and serviceable Mubb frames. |
| v3.8.6 | [Expansion and industry](EXPANSION-v3.8.6.md) | Keep a reserve for each new hull, serve underserved markets, outfit crews and research the Whalom governor. |
| v3.8.5 | [Peoples and trade](CLUSTER-v3.8.5.md) | Hire from regional communities. Supply dry industries from farming worlds, put skilled hands in charge and compete for remaining salvage. |
| v3.8.4 | [Operating a diversified company](CAPITAL-v3.8.4.md) | Compare buying, repositioning and hiring capacity. Compete for regional work, protect people from shortages and sell processed supplies. |
| v3.8.3 | [Fleet and colony balance](BALANCE-v3.8.3.md) | Price the crew before buying a hull, sell spares to passing carriers and keep dry settlements supplied. |
| v3.8.2 | [Settlement construction](SETTLEMENT-v3.8.2.md) | Divide a working fleet between earning, defence and deliveries for a multi-year build. |
| v3.8.1 | [Local authority](BALANCE-v3.8.1.md) | Maintain a staffed port, earn fees from industrial carriers and decide how much an isolated captain or governor may spend. |
| v3.8.0 | [Command deck](COMMAND.md) | Visit crew and officials in person, ask for a lead or a debrief, and wait for reports to catch up with your ship. |
| v3.7.75 | [Native flora](SETTLEMENT-ECOLOGY.md) | Survey useful and hazardous plants, then decide which to grow, contain or clear. |
| v3.7.74 | [Deep surveys](DEEP-SURVEYS.md) | Decide where to send staffed scouts, what discoveries to sell and when to move the team. |
| v3.7.73 | [Orbital surveys](BODY-SURVEYS.md) | Explore planets, moons and belts, recover resources and locate frontier building sites. |
| v3.7.72 | [Bridge navigation](NAVIGATION.md) | Browse regions, individual stops, local traffic and station services before departure. |
| v3.7.71 | [Freight and renewals](FREIGHT-RIVALS.md) | See a breakaway win your supply contract, deliver its orders or sell an idle auxiliary. |
| v3.7.70 | [Breakaway fleets](BREAKAWAYS.md) | Follow each captain, take their work or let them grow into a rival. |
| v3.7.62–69 | [Ownership and succession](PARTNERSHIP.md) | Follow a co-founder into business, share profits, split a fleet and see how the new firm survives. |
| v3.7.61 | [Generations and Legacies](GENERATIONS.md) | Choose who pooled their savings with you, test their command and meet the next generation at work. |
| v3.7.60 | [Charts, crews and depot freight](PILOT-REVIEW-v3.7.60.md) | Test a run before committing. Put surplus capacity to work and see who pays for each shipment. |
| v3.7.59 | [Hiring and paired freight](PAIRED-FREIGHT.md) | Control new payroll commitments and reserve cargo for the way home before departure. |
| v3.12 | Money | Insurance, bonds, going public, the exchange, takeovers |
| v4.0 | Colony | Colony-site surveys, charters, founding and growing a colony |

## 6. First contact and territorial borders

The people already living within chartered space remain part of the setting. First contact concerns independent civilizations across the edge of the surveyed map. The atlas should retain both confirmed borders and dated reports about uncharted or contested lanes.

- **The Red Verge beyond Longward.** The Orthean Directorate holds the interior behind a picket. If relief fails to reach Dry Beacon, the Directorate can seize the depot, delay incoming traffic and raise fuel prices. A carrier can fund relief, fly it personally, challenge the picket, or withdraw to Longward.
- **The Tessaran Roads beyond Quiet Meridian.** The Exchange admits foreign traffic at Mooring Nine and registers permits for the inner ports. Meridian Haulage can win the first tender while the player works elsewhere. Public permits remain available after the shipment changes hands.
- Each atlas report tracks whether the chart is confirmed, who controls the stations, and which crossings need permission. Later campaigns can connect those changes to long shortages, insurance, patrols, and colony access.

## 7. What stays true throughout

- **The game runs without the UI.** The engine has no DOM. The autoplay bot plays every new system for years and the invariant checker watches every rule. Every phase adds tests and bot behaviour before it ships.
- **Balance is measured.** Every version is swept with the careful and reckless bots on Normal and Hard, and the payoff rates are reported honestly.
- **Old saves load.** Every version migrates the last.
