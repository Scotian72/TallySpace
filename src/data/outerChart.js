// The outer chart keeps old ports and primary crossings intact. Each local lane
// has its own encounter location. Some longer approaches add a second site.
import {clusterSectors,clusterGates} from './cluster.js';
const layouts = {
  fan: [[92, 170], [228, 70], [233, 308], [443, 104], [368, 214], [505, 310]],
  arc: [[106, 256], [203, 102], [257, 310], [444, 76], [365, 195], [509, 258]],
  fork: [[96, 156], [238, 86], [213, 273], [497, 163], [363, 251], [409, 327]]
};

function sector(id, name, short, atlas, layout, nebula, work, stations, lanes, blurb, description) {
  return { id, name, short, atlas, layout, nebula, work, stations, lanes, blurb, description };
}

const sectors = [
  sector('loam-crown', 'The Loam Crown', 'Loam Crown', [47, 9], 'fan', ['#365314', '#84cc16'],
    { types: ['Freight', 'Passenger'], rate: 1.16, broker: 'Crown Water Board' }, [
      ['lock', 'Loam Lock', 'Loam Lock', 'gate', 'union', ['water', 'food'], ['parts'], 'The lock releases convoys in order of which farm is closest to running dry.'],
      ['barley', 'Barley Wheel', 'Barley Wheel', 'farm', 'freeholds', ['food', 'luxuries'], ['water', 'parts'], 'A grain drum the size of a town turns on rollers made in another generation.'],
      ['silt', 'Silt Intake', 'Silt Intake', 'refinery', 'freeholds', ['water'], ['parts', 'metals'], 'Tugs strain ice with filters borrowed from an old ore plant.'],
      ['graft', 'Graft House', 'Graft House', 'clinic', 'union', ['medicine'], ['food', 'water'], 'Orchard doctors staff two wards for people and one for plant diseases.'],
      ['bushel', 'Bushel Exchange', 'Bushel', 'port', 'freeholds', ['food'], ['medicine', 'metals'], 'A public weighing floor lets small farmers dispute a carrier’s cargo figures.'],
      ['rack', 'Seed Rack', 'Seed Rack', 'relay', 'freeholds', ['salvage', 'luxuries'], ['food', 'parts'], 'The archive keeps each seed variety in two vaults on opposite sides of the relay.']
    ], [
      [0, 1, 'Sowing Line', 'traffic'], [0, 2, 'Runoff Reach', 'ice'], [0, 4, 'White Weights', 'traffic'],
      [1, 3, 'Grafting Row', 'signal'], [1, 4, 'Pollen Wake', 'deep'], [2, 4, 'Broken Sluice', 'wrecks'],
      [2, 5, 'Mudglass Drift', 'belt'], [3, 5, 'Orchard Lantern', 'signal'], [4, 5, 'Dry Furrow', 'deep', 'Counting Buoy', 'traffic']
    ], 'Food, irrigation water and passenger traffic between farming drums.', 'The Crown ships grain outward and pays for pump spares. A poor ice season can put a whole arc of farms on emergency rotations.'),
  sector('basalt-reaches', 'The Basalt Reaches', 'Basalt', [47, 49], 'arc', ['#7f1d1d', '#fb923c'],
    { types: ['Mining', 'Freight'], rate: 1.23, broker: 'Basalt Lease Exchange' }, [
      ['sluice', 'Basalt Sluice', 'Basalt Sluice', 'gate', 'consortium', ['metals'], ['food', 'water'], 'The gate log doubles as a queue for ore assay and load balancing.'],
      ['rill', 'Black Rill', 'Black Rill', 'refinery', 'consortium', ['metals', 'parts'], ['ore', 'water'], 'Sodium lamps are the only light around the cooling troughs.'],
      ['ash', 'Ash Vane Claims', 'Ash Vane', 'mine', 'freeholds', ['ore'], ['medicine', 'water'], 'Three cooperatives share a hopper and take turns feeding the road to Black Rill.'],
      ['anvil', 'Anvil Annex', 'Anvil Annex', 'yard', 'consortium', ['parts', 'salvage'], ['metals', 'food'], 'Bulkheads here are built thick enough to be re-machined after a strike.'],
      ['spine', 'Cinder Spine', 'Cinder Spine', 'relay', 'consortium', ['water'], ['food', 'parts'], 'Radio operators read out shift changes for the crews drilling behind the shadow line.'],
      ['sump', 'Warm Sump', 'Warm Sump', 'freeport', 'freeholds', ['salvage', 'arms'], ['medicine', 'food'], 'Tug crews use a retired slag hopper as a repair shelter.']
    ], [
      [0, 1, 'Assay Queue', 'traffic'], [0, 2, 'Riven Shelf', 'belt'], [0, 4, 'Lease Markers', 'signal'],
      [1, 3, 'Tap Channel', 'ion'], [1, 4, 'Cooling Bed', 'traffic'], [2, 4, 'Prospect Face', 'belt'],
      [2, 5, 'Magnetite Teeth', 'belt', 'Slag Curtain', 'ion'], [3, 4, 'Anvil Traffic', 'traffic'], [4, 5, 'Discard Road', 'wrecks']
    ], 'Ore leases, bunker fuel and heavy repair work.', 'The Reaches trade cheap fuel for everything needed to keep the claims working. Freehold crews and Consortium refineries do business across an uneasy line.'),
  sector('mirror-basin', 'The Mirror Basin', 'Mirror Basin', [48, 86], 'fork', ['#164e63', '#22d3ee'],
    { types: ['Survey', 'Scouting'], rate: 1.26, broker: 'Basin Instrument Union' }, [
      ['lip', 'Basin Lip', 'Basin Lip', 'gate', 'freeholds', ['water'], ['medicine', 'parts'], 'A permanent sunshade protects arrivals from the reflected side of the ice sheets.'],
      ['facet', 'Facet Laboratory', 'Facet Lab', 'survey', 'union', ['luxuries', 'parts'], ['water', 'food'], 'Scanners use distant quasars to calibrate instruments disturbed by the basin.'],
      ['veil', 'Veil Camp', 'Veil Camp', 'mine', 'freeholds', ['ore', 'water'], ['parts', 'food'], 'The camp shelters visiting crews in vacant sample freezers when the light gets bad.'],
      ['lattice', 'Lattice Pier', 'Lattice Pier', 'port', 'consortium', ['parts'], ['salvage', 'metals'], 'Brokers buy survey drives by the kilogram and resell the recordings intact.'],
      ['speculum', 'Speculum Array', 'Speculum', 'relay', 'union', ['salvage'], ['water', 'medicine'], 'The long baseline is maintained by two crews that only see one another between eclipse runs.'],
      ['umbra', 'Umbra Anchorage', 'Umbra', 'freeport', 'freeholds', ['salvage', 'water'], ['food', 'parts'], 'Anything found under the ice changes hands at the anchorage. The dockmaster keeps a cabinet of lost transponders.']
    ], [
      [0, 1, 'First Reflection', 'ion'], [0, 2, 'Terminator Flakes', 'ice'], [0, 4, 'Range Check', 'signal'],
      [1, 3, 'Parallax Line', 'ion'], [1, 4, 'Slow Sweep', 'deep', 'West Baseline', 'signal'], [2, 4, 'Mirror Break', 'ice'],
      [2, 5, 'Cold Return', 'wrecks'], [3, 4, 'Detector Queue', 'traffic'], [4, 5, 'Shadow Register', 'deep']
    ], 'Instrument work in a basin of reflective ice and sensor interference.', 'Thin traffic and difficult instrument runs make the Basin attractive to survey crews. Cheap ice and valuable recovered equipment keep the crossings occupied.'),
  sector('anchor-fens', 'The Anchor Fens', 'Anchor Fens', [62, 30], 'fan', ['#064e3b', '#2dd4bf'],
    { types: ['Escort', 'Passenger'], rate: 1.18, broker: 'Fens Tow Association' }, [
      ['rope', 'Ropemakers’ Gate', 'Rope Gate', 'gate', 'freeholds', ['parts'], ['water', 'medicine'], 'Tow crews auction the next live berth when a convoy meets the gate.'],
      ['marsh', 'Marsh Battery', 'Marsh Battery', 'port', 'union', ['parts', 'water'], ['food', 'metals'], 'A patrol depot shares shore power with two hundred families tied to its outer dock.'],
      ['rush', 'Rush Weir', 'Rush Weir', 'farm', 'freeholds', ['food'], ['water', 'parts'], 'Mussel beds travel in insulated cages between aeration drums.'],
      ['fender', 'Fender Yards', 'Fender Yards', 'yard', 'freeholds', ['parts', 'salvage'], ['metals', 'medicine'], 'Former Navy line handlers train local tug crews between rebuilds.'],
      ['cord', 'Cord Quay', 'Cord Quay', 'ferry', 'freeholds', ['food', 'luxuries'], ['medicine', 'metals'], 'Pilot officers drink tea beside the ferry board while they wait for relief shifts.'],
      ['sink', 'The Sinker', 'The Sinker', 'wreck', 'freeholds', ['salvage', 'ore'], ['food', 'parts'], 'Old anchors are struck back into trade ingots in the hold of a salvage ship.']
    ], [
      [0, 1, 'Tow Lights', 'traffic'], [0, 2, 'Marsh Wall', 'belt'], [0, 4, 'Floating Berths', 'traffic'],
      [1, 3, 'Navy Soundings', 'signal'], [1, 4, 'Pier Chain', 'traffic'], [2, 4, 'Weir Gaps', 'ice'],
      [2, 5, 'Sunken Yard', 'wrecks'], [3, 5, 'Tow Rope Reach', 'deep'], [4, 5, 'Scrap Current', 'wrecks', 'Lost Bollard', 'signal']
    ], 'Tug country, ferry crossings and escort work around floating docks.', 'Consolidated yards serve most of the Fens. Small ferry companies fill the gaps, and nobody schedules an ice tow without checking the tide of debris.'),
  sector('signal-reach', 'The Signal Reach', 'Signal Reach', [64, 69], 'arc', ['#312e81', '#818cf8'],
    { types: ['Scouting', 'Salvage Lead'], rate: 1.25, broker: 'Relay Keepers’ Accord' }, [
      ['watch', 'Signal Watch', 'Signal Watch', 'gate', 'union', ['parts'], ['water', 'food'], 'Three relay operators share a gate desk and a common ledger of lost ships.'],
      ['breadboard', 'Breadboard Station', 'Breadboard', 'yard', 'freeholds', ['parts'], ['metals', 'salvage'], 'The machine room rebuilds transceivers around whatever salvage arrives on the last courier.'],
      ['gap', 'Narrow Gap Relay', 'Narrow Gap', 'relay', 'freeholds', ['water', 'salvage'], ['food', 'medicine'], 'The repeater runs on a direct line to its neighbours if the dish shutters freeze.'],
      ['phase', 'Phase Orchard', 'Phase Orchard', 'survey', 'union', ['parts', 'luxuries'], ['food', 'water'], 'A grid of phased receivers tests old maps against the stars overhead.'],
      ['dial', 'Dial Exchange', 'Dial Exchange', 'port', 'consortium', ['salvage'], ['parts', 'medicine'], 'Tessera-certified clocks trade alongside jury-rigged local receivers.'],
      ['cable', 'Last Cable', 'Last Cable', 'wreck', 'freeholds', ['salvage', 'metals'], ['food', 'water'], 'Cable crews still find usable copper under ceramic tiles stamped before the Long Withdrawal.']
    ], [
      [0, 1, 'Watch Sweep', 'signal'], [0, 2, 'Relay Flight', 'deep'], [0, 4, 'Check Chime', 'traffic'],
      [1, 3, 'Receiver Rack', 'ion'], [2, 4, 'Half Duplex', 'signal'], [2, 5, 'Cut Line', 'wrecks'],
      [3, 4, 'Phase Fringe', 'ion'], [3, 5, 'Dead Receiver', 'signal', 'Deadman’s Loop', 'deep'], [4, 5, 'Scrap Cable', 'wrecks']
    ], 'Quiet relay stations and old signal infrastructure worth surveying.', 'Some map errors are older than the gate. A network of independent keepers hires captains who will check the coordinates by hand.'),
  sector('winter-span', 'The Winter Span', 'Winter Span', [81, 49], 'fork', ['#075985', '#93c5fd'],
    { types: ['Emergency Delivery', 'Freight'], rate: 1.27, broker: 'Winter Provisioning Board' }, [
      ['pole', 'Pole Gate', 'Pole Gate', 'gate', 'union', ['water'], ['medicine', 'food'], 'Fresh ice sloughs off the underside of the docking ring after every jump.'],
      ['hearth', 'Hearth Depot', 'Hearth Depot', 'refinery', 'consortium', ['water', 'parts'], ['ore', 'food'], 'Two cold depots buy heat from the fuel plant in exchange for ration priority.'],
      ['cut', 'Melt Cut', 'Melt Cut', 'mine', 'freeholds', ['water', 'ore'], ['food', 'medicine'], 'The diggers come out of the ice to eat because their rigs cannot spare the waste heat.'],
      ['blanket', 'Blanket Ward', 'Blanket Ward', 'clinic', 'union', ['medicine'], ['water', 'parts'], 'The ward specializes in treating pressure and cold injuries after long-haul failures.'],
      ['wax', 'Waxblock Terminal', 'Waxblock', 'ferry', 'freeholds', ['food'], ['water', 'parts'], 'Ferry crews use old wax stamps to record breakdowns on frozen door seals.'],
      ['shelf', 'North Shelf', 'North Shelf', 'survey', 'freeholds', ['salvage', 'water'], ['parts', 'medicine'], 'A row of ice surveyors work from a port whose apron is rebuilt each year.']
    ], [
      [0, 1, 'Hearth Track', 'traffic'], [0, 2, 'Melt Channel', 'ice'], [0, 4, 'Pole Shadows', 'deep'],
      [1, 3, 'Warm Convoy', 'traffic'], [1, 4, 'Blue Drift', 'ice'], [2, 4, 'Bitter Slush', 'ice'],
      [2, 5, 'Sheared Shelf', 'belt', 'Seal Watch', 'signal'], [3, 4, 'Hospital Buoys', 'traffic'], [4, 5, 'Foundered Haul', 'wrecks']
    ], 'Medical emergencies and long ice hauls at the cold end of the network.', 'Every settlement has spare water and a short list of specialists. A failed heater can become tomorrow’s best emergency contract.'),
  sector('juniper-sound', 'Juniper Sound', 'Juniper', [66, 8], 'arc', ['#3f6212', '#bef264'],
    { types: ['Passenger', 'Emergency Delivery'], rate: 1.21, broker: 'Juniper Mutual Aid Council' }, [
      ['bar', 'Juniper Bar', 'Juniper Bar', 'gate', 'freeholds', ['water', 'food'], ['medicine', 'metals'], 'The entrance drum signs its own ferry permits and keeps the gate committee’s old mistakes in public view.'],
      ['school', 'Hartsail School', 'Hartsail', 'ferry', 'union', ['food'], ['parts', 'medicine'], 'Navigation trainees work the short ferry when there is no classroom berth available.'],
      ['pine', 'Pine Spiral', 'Pine Spiral', 'farm', 'freeholds', ['food', 'luxuries'], ['water', 'parts'], 'Pressed trees change hands alongside seed stock and farmland time.'],
      ['post', 'Good Post', 'Good Post', 'clinic', 'union', ['medicine'], ['food', 'metals'], 'The doctors use one retired Navy mess as a clinic for crews waiting for passage.'],
      ['saw', 'Sawfiddle Dock', 'Sawfiddle', 'yard', 'freeholds', ['parts', 'salvage'], ['metals', 'water'], 'Apprentice fitters use the smallest repair orders to qualify for a shipboard berth.'],
      ['wind', 'East Wind Annex', 'East Wind', 'relay', 'freeholds', ['water', 'salvage'], ['food', 'medicine'], 'Temporary housing fills every spare pressure cell around the annex.']
    ], [
      [0, 1, 'School Route', 'traffic'], [0, 2, 'Sawgrass Front', 'deep'], [0, 4, 'Old Tow', 'wrecks'],
      [1, 3, 'Clinic Run', 'traffic'], [1, 5, 'Weather Board', 'signal'], [2, 4, 'Spiral Freighters', 'traffic'],
      [2, 5, 'Dry Root', 'belt'], [3, 4, 'Waiting Berths', 'traffic'], [4, 5, 'Blue Crossing', 'ice', 'Home Signal', 'signal']
    ], 'Refugee ferries, training berths and independent clinics.', 'Small stations share instructors, medics and pilots. A captain can build a reliable chain of local contacts by doing short services repeatedly.'),
  sector('iron-choir', 'The Iron Choir', 'Iron Choir', [64, 48], 'fan', ['#581c87', '#e879f9'],
    { types: ['Salvage Lead', 'Escort'], rate: 1.24, broker: 'Choir Salvage Board' }, [
      ['mouth', 'Choir Mouth', 'Choir Mouth', 'gate', 'consortium', ['metals'], ['water', 'medicine', 'ore'], 'Threadbare warnings from half a dozen salvage firms cover the arrivals desk.'],
      ['keel', 'Bent Keel Yard', 'Bent Keel', 'yard', 'freeholds', ['parts', 'salvage'], ['metals', 'food'], 'Veteran dockworkers turn damaged cargo decks into serviceable hulls in the open.'],
      ['horn', 'Tin Horn Claim', 'Tin Horn', 'mine', 'freeholds', ['ore', 'metals'], ['food', 'water'], 'Gravity vents make the ore chutes sing when the plant is running.'],
      ['choir', 'Choir Redoubt', 'Redoubt', 'port', 'union', ['parts', 'water'], ['metals', 'medicine'], 'The patrol keeps a list of private escorts willing to work in pairs.'],
      ['brace', 'Brace Market', 'Brace Market', 'port', 'consortium', ['salvage', 'parts'], ['metals', 'food'], 'Buyers inspect every captured hull for records of title before cutting begins.'],
      ['chord', 'Last Chord', 'Last Chord', 'wreck', 'freeholds', ['salvage', 'arms'], ['food', 'medicine', 'metals'], 'The refit ledgers run out here. Wrecks keep arriving as if there were still a breakers’ yard.']
    ], [
      [0, 1, 'Iron Queue', 'traffic'], [0, 2, 'Metal Whistlers', 'belt'], [0, 4, 'Lot Numbers', 'traffic'],
      [1, 3, 'Plate Screen', 'signal'], [2, 3, 'Horn Flare', 'ion'], [2, 4, 'Broken Counterweight', 'wrecks'],
      [2, 5, 'Black Apron', 'deep'], [3, 4, 'Watch Corridor', 'traffic'], [3, 5, 'Bent Rib', 'wrecks'],
      [4, 5, 'Low Chord', 'wrecks']
    ], 'Escorted salvage, cheap scrap, and a yard that keeps old steel flying.', 'The Choir is built around wreck recycling. A strong escort pays off near the outer claims, where salvage registries take days to reach.'),
  sector('gloam-tract', 'The Gloam Tract', 'Gloam', [65, 89], 'fork', ['#4c1d95', '#c4b5fd'],
    { types: ['Survey', 'Prospecting'], rate: 1.29, broker: 'Gloam Survey Commission' }, [
      ['candle', 'Candle Gate', 'Candle Gate', 'gate', 'union', ['parts'], ['food', 'water'], 'The gate tends to receive more return fuel than arrivals because most crews stay a season.'],
      ['eye', 'Black Eye Array', 'Black Eye', 'survey', 'union', ['salvage', 'parts'], ['water', 'medicine'], 'The array takes unbroken photographs of the opacity beyond the last catalogued star.'],
      ['key', 'Night Key Claim', 'Night Key', 'mine', 'freeholds', ['ore', 'water'], ['food', 'parts'], 'Survey parties sell ice at the claim to fund the run back to the gate.'],
      ['thread', 'Threadbare Post', 'Threadbare', 'relay', 'freeholds', ['water'], ['food', 'medicine'], 'A rotating watch sleeps by a phone that is never switched off.'],
      ['lee', 'Lee Scatter', 'Lee Scatter', 'freeport', 'freeholds', ['salvage', 'arms'], ['water', 'parts'], 'Spare radio gains and anonymous lab findings are auctioned through the same board.']
    ], [
      [0, 1, 'Candle Wicks', 'signal'], [0, 2, 'Starless Talus', 'belt'], [1, 3, 'Black Aperture', 'deep', 'Unlit Baseline', 'signal'],
      [1, 4, 'Static Vein', 'ion'], [2, 4, 'Cooled Shale', 'belt'], [3, 4, 'Lee Side', 'deep', 'Lost Finder', 'wrecks']
    ], 'Deep survey work and isolated claims that depend on visiting engineers.', 'Beyond the Candle is an open tract mapped in short passes. The stations make up for thin traffic with good survey terms.'),
  sector('blue-terminus', 'The Blue Terminus', 'Terminus', [93, 62], 'arc', ['#1e3a8a', '#60a5fa'],
    { types: ['Scouting', 'Emergency Delivery'], rate: 1.30, broker: 'Terminus Light Office' }, [
      ['glass', 'Blue Glass Gate', 'Blue Glass', 'gate', 'union', ['water', 'parts'], ['food', 'metals'], 'The outbound office takes no fee for recording a destination or a next of kin.'],
      ['wick', 'Long Wick', 'Long Wick', 'relay', 'freeholds', ['water'], ['food', 'medicine'], 'One heater keeps a quarter of the relay habitable. Everything else is cold-stored.'],
      ['here', 'Still Here Anchorage', 'Still Here', 'freeport', 'freeholds', ['salvage'], ['water', 'food', 'medicine'], 'Unclaimed cargo, letters and spare tools wait in lockers marked by route.'],
      ['bridge', 'Far Bridge', 'Far Bridge', 'yard', 'consortium', ['parts', 'salvage'], ['metals', 'food'], 'The yard keeps a ring of obsolete fittings for ships returning from the far search.'],
      ['proof', 'Last Proof Station', 'Last Proof', 'survey', 'union', ['salvage', 'metals'], ['water', 'parts'], 'The survey station publishes everything it can prove by a second visit.']
    ], [
      [0, 1, 'Departure Ledger', 'traffic'], [0, 2, 'Blue Ice Steps', 'ice'], [1, 3, 'Wick Shadow', 'deep'],
      [1, 4, 'Proof Chain', 'signal', 'Archive Current', 'ion'], [2, 4, 'Long Ice', 'ice'], [3, 4, 'Bridge Register', 'signal', 'First Return Wreck', 'wrecks']
    ], 'End-of-line repairs and deep scouting at the far end of the Winter Span.', 'There are five staffed destinations around the Terminus. The last gate links them to the rest of the chart, but repairs and inbound crews can take time.'),
  sector('brine-march', 'The Brine March', 'Brine March', [82, 29], 'fan', ['#164e63', '#67e8f9'],
    { types: ['Emergency Delivery', 'Freight'], rate: 1.22, broker: 'Tidewatch Mutual Aid' }, [
      ['lock', 'Highwater Lock', 'Highwater', 'gate', 'union', ['water'], ['food', 'medicine'], 'The gate crews hold a berth for any ship carrying urgent aid.'],
      ['tide', 'Tidewatch Colony', 'Tidewatch', 'clinic', 'freeholds', ['medicine'], ['water', 'parts', 'food'], 'A salt storm forced the settlers to move the clinic into a retired shuttle hangar.'],
      ['seam', 'Glass Salt Seam', 'Glass Salt', 'mine', 'freeholds', ['ore', 'water'], ['parts', 'food'], 'Crews alternate shifts between a rich seam and a sheltered ice cut.'],
      ['baffle', 'Baffle Works', 'Baffle', 'refinery', 'consortium', ['metals', 'parts'], ['ore', 'water'], 'The works keeps rolling orders for concentrate, even when the salt dust closes the short lane.'],
      ['listen', 'Listening House', 'Listening', 'survey', 'union', ['salvage', 'parts'], ['medicine', 'water'], 'The staff follow irregular bearings from a silent beacon. A small tuning yard builds long-range rescue tenders.', { yard: true }],
      ['flag', 'Drowned Flag', 'Drowned Flag', 'pirate', 'freeholds', ['salvage', 'arms'], ['medicine', 'parts'], 'The yard takes cash, asks who vouched for you, and never asks what the hold used to contain.']
    ], [
      [0, 1, 'Tide Channel', 'traffic'], [0, 2, 'Salt Marker', 'ice'], [0, 4, 'Buoy Ledger', 'signal'],
      [1, 3, 'Drainage Run', 'traffic'], [1, 4, 'Listening Drift', 'signal'], [2, 3, 'Bitter Lens', 'belt'],
      [2, 5, 'Flag Wake', 'wrecks'], [3, 4, 'Clear Brine', 'ion'], [4, 5, 'Unreturned Bearings', 'deep']
    ], 'Ice freight, medical aid and a pirate repair yard on the lee side.', 'The March lives on salt-ice shipping and mutual aid. Convoys carry medical stock outward and put concentrate in the hold for the return.'),
  sector('vane-chain', 'The Vane Chain', 'Vane Chain', [31, 83], 'arc', ['#4c1d95', '#f0abfc'],
    { types: ['Mining', 'Escort', 'Survey'], rate: 1.24, broker: 'Vane Lane Cooperative' }, [
      ['shear', 'Shear Gate', 'Shear', 'gate', 'freeholds', ['parts'], ['food', 'water'], 'A dispatch bell sorts refinery queues from passing escorts.'],
      ['keel', 'Keel Lantern Yard', 'Keel Lantern', 'yard', 'union', ['parts', 'salvage'], ['metals', 'food'], 'The yard sells quick-turn freight frames and parts for ships taking a harder route.'],
      ['flats', 'Rattle Flats', 'Rattle Flats', 'mine', 'freeholds', ['ore'], ['water', 'medicine'], 'Shallow concentrate pockets are easy to work and uncomfortable to defend.'],
      ['press', 'Crown Press', 'Crown Press', 'refinery', 'consortium', ['metals'], ['ore', 'parts', 'water'], 'The press pays by assay and keeps a board of recent carrier losses.'],
      ['mercy', 'Little Vane Settlement', 'Little Vane', 'farm', 'freeholds', ['food'], ['water', 'medicine'], 'The surface launches refrigerated food and takes on passengers after storms.'],
      ['toll', 'Toll Ash Pier', 'Toll Ash', 'pirate', 'freeholds', ['arms', 'salvage'], ['medicine', 'food'], 'Several crews use the same repair beam. Their colours stay outside the airlock.']
    ], [
      [0, 1, 'Gate Teeth', 'traffic'], [0, 2, 'Rattling Stones', 'belt'], [0, 4, 'Low Vane', 'deep'],
      [1, 3, 'Press Approach', 'traffic'], [1, 4, 'Vane Receiver', 'signal'], [2, 3, 'Rattle Cut', 'belt'],
      [2, 5, 'Cold Toll', 'wrecks'], [3, 4, 'Farm Orbit', 'traffic'], [4, 5, 'Bent Loom', 'ion']
    ], 'Refinery work, fast yards, vulnerable ore routes and a pirate refuge.', 'The mines and food shuttles pay for escorts. Captains who do not want to pay for escorts can risk the back lane to Toll Ash.'),
  sector('breakwater', 'The Breakwater March', 'Breakwater', [82, 69], 'fork', ['#164544', '#c48957'],
    { types: ['Freight', 'Emergency Delivery', 'Escort'], rate: 1.2, broker: 'Breakwater Mutual Freight Board' }, [
      ['bond', 'Bond Gate', 'Bond Gate', 'gate', 'breakwater', ['parts', 'metals'], ['medicine', 'food'], 'Captains deposit freight manifests with the mutual before clearing the gate.'],
      ['kettle', 'Brine Kettle', 'Brine Kettle', 'refinery', 'breakwater', ['water', 'ore'], ['parts', 'medicine'], 'The water plant works two shifts whenever the outer stations are drawing down their tanks.'],
      ['hook', 'Hooklight Yard', 'Hooklight', 'yard', 'keel-syndic', ['salvage', 'parts'], ['metals', 'food'], 'Rebuilt tugs leave the sheds with welds you can still see through the paint.'],
      ['truce', 'Truce Ward', 'Truce Ward', 'clinic', 'breakwater', ['medicine'], ['water', 'food'], 'A port hospital receives both local families and crews hurt along the raider routes.'],
      ['barge', 'Cairn Barge', 'Cairn Barge', 'farm', 'breakwater', ['food'], ['water', 'metals'], 'The farm tethers release a tug at high harvest. Keeping it supplied is the more expensive part.'],
      ['scuttle', 'Scuttle Anchorage', 'Scuttle', 'pirate', 'keel-syndic', ['salvage', 'arms'], ['medicine', 'food'], 'The Syndic keeps its own berthing log and flies a patrol only when a ship breaks the Anchorage truce.']
    ], [
      [0, 1, 'Bond Queue', 'traffic'], [1, 3, 'Clinic Channel', 'signal'], [0, 3, 'Ward Lights', 'traffic'],
      [0, 2, 'Hook Passage', 'wrecks'], [1, 4, 'Kettle Bloom', 'ice'], [2, 4, 'Tether Shelf', 'belt'],
      [2, 5, 'Cutting Field', 'wrecks'], [3, 4, 'Hospital Ferry Arc', 'traffic'], [4, 5, 'Truce Buoy', 'deep']
    ], 'Freight through a mutual aid network, with a nearby independent breaker yard.', 'The Mutual licenses ordinary work. The Syndic provides cheap repairs and a place for crews wanted across the gate. Two surveys reach worlds neither faction has settled.')
];

const siteId = (region, station) => region + '-' + station;
const slug = (name) => name.toLowerCase().replace(/[^a-z]+/g, '-');

export function outerRegions(station) {
  return [...sectors,...clusterSectors()].map(({ layout, stations: stops, lanes: routes, work, ...region }) => {
    const areas = [];
    const lanes = routes.map(([from, to, ...places]) => {
      const keys = [];
      for (let i = 0; i < places.length; i += 2) {
        const [name, kind] = places.slice(i, i + 2);
        const id = siteId(region.id, slug(name));
        areas.push([id, name, kind]);
        keys.push(id);
      }
      return [siteId(region.id, stops[from][0]), siteId(region.id, stops[to][0]), ...keys];
    });
    const stations = stops.map(([id, name, short, service, owner, makes, needs, text, overrides], i) =>
      station(siteId(region.id, id), name, short, ...layouts[layout][i], service, owner, makes, needs, text, overrides));
    return { ...region, work, stations, lanes, areas, startStanding: 24, payMult: 1.18 };
  });
}

export function outerGates(gate) {
  return [
    gate('thimble-loam', 'thimble-orchard', 'loam-crown-lock', [181, 365, 'Loam Crown'], [31, 117, 'Pilgrim']),
    gate('furnace-basalt', 'furnace-nine', 'basalt-reaches-sluice', [345, 35, 'Basalt'], [28, 282, 'Cinder']),
    gate('lens-basin', 'lens-harbour', 'mirror-basin-lip', [558, 207, 'Mirror Basin'], [24, 119, 'Glasswake']),
    gate('commons-fens', 'anchor-commons', 'anchor-fens-rope', [543, 62, 'Anchor Fens'], [30, 129, 'Charter']),
    gate('dawn-watch', 'dawn-gauge', 'signal-reach-watch', [541, 102, 'Signal Reach'], [32, 297, 'Meridian']),
    gate('survey-pole', 'last-survey', 'winter-span-pole', [559, 109, 'Winter Span'], [26, 111, 'Longward'], 2),
    gate('graft-juniper', 'loam-crown-graft', 'juniper-sound-bar', [538, 51, 'Juniper'], [31, 214, 'Loam Crown']),
    gate('anvil-choir', 'basalt-reaches-anvil', 'iron-choir-mouth', [541, 41, 'Iron Choir'], [23, 224, 'Basalt']),
    gate('lattice-gloam', 'mirror-basin-lattice', 'gloam-tract-candle', [565, 123, 'Gloam'], [25, 169, 'Mirror Basin']),
    gate('shelf-blue', 'winter-span-shelf', 'blue-terminus-glass', [525, 332, 'Terminus'], [27, 292, 'Winter Span'], 2),
    gate('fender-saw', 'anchor-fens-fender', 'juniper-sound-saw', [520, 72, 'Juniper'], [541, 241, 'Anchor Fens']),
    gate('phase-thread', 'signal-reach-phase', 'gloam-tract-thread', [553, 96, 'Gloam'], [563, 133, 'Signal Reach']),
    gate('blanket-highwater', 'winter-span-blanket', 'brine-march-lock', [477, 39, 'Brine March'], [30, 148, 'Winter Span'], 2),
    gate('choir-shear', 'iron-choir-choir', 'vane-chain-shear', [550, 107, 'Vane Chain'], [29, 271, 'Iron Choir'], 2),
    gate('brine-bond', 'brine-march-baffle', 'breakwater-bond', [554, 208, 'Breakwater'], [25, 119, 'Brine March']),
    ...clusterGates(gate),
    gate('vane-bond', 'vane-chain-press', 'breakwater-bond', [551, 161, 'Breakwater'], [37, 263, 'Vane Chain'])
  ];
}
