import { outerGates, outerRegions } from './outerChart.js';
import { SURVEY_CORRIDORS } from './surveyRoutes.js';
import { UNCHARTED } from './uncharted.js';

// Beyond the Ferrous Shoals. Station services, local markets, and the places
// met in flight are authored here so the charts and the simulation agree.

const services = {
  gate: { security: 72, fuelPrice: 84, repairCostModifier: 1.1, dockFee: 80, contractBias: 'Passenger' },
  yard: { security: 70, fuelPrice: 73, repairCostModifier: 0.82, dockFee: 65, yard: true, contractBias: 'Freight' },
  refinery: { security: 58, fuelPrice: 58, repairCostModifier: 0.96, dockFee: 55, contractBias: 'Freight' },
  mine: { security: 38, fuelPrice: 84, repairCostModifier: 1.24, dockFee: 40, contractBias: 'Mining' },
  port: { security: 61, fuelPrice: 76, repairCostModifier: 1.05, dockFee: 62, contractBias: 'Freight' },
  farm: { security: 53, fuelPrice: 70, repairCostModifier: 1.12, dockFee: 44, contractBias: 'Freight' },
  ferry: { security: 70, fuelPrice: 72, repairCostModifier: 1.04, dockFee: 56, contractBias: 'Passenger' },
  clinic: { security: 78, fuelPrice: 82, repairCostModifier: 1.05, dockFee: 54, contractBias: 'Emergency Delivery' },
  survey: { security: 37, fuelPrice: 93, repairCostModifier: 1.34, dockFee: 38, contractBias: 'Survey' },
  wreck: { security: 27, fuelPrice: 97, repairCostModifier: 1.42, dockFee: 33, contractBias: 'Salvage Lead' },
  relay: { security: 59, fuelPrice: 72, repairCostModifier: 1.16, dockFee: 46, contractBias: 'Scouting' },
  freeport: { security: 33, fuelPrice: 79, repairCostModifier: 1.1, dockFee: 35, contractBias: 'Escort' },
  pirate: { security: 17, fuelPrice: 96, repairCostModifier: 1.3, dockFee: 58, yard: true, contractBias: 'Smuggling' }
};

// Each station adds jurisdiction, a market, and a trading reason to visit.
const station = (id, name, short, x, y, service, owner, makes, needs, description, overrides = {}) => ({
  ...services[service], ...overrides, id, name, short, x, y, service, owner, market: { makes, needs }, description
});

export const FRONTIER = [
  {
    id: 'pilgrim-chain', name: 'The Pilgrim Chain', short: 'Pilgrim', atlas: [31, 18],
    payMult: 1.18, startStanding: 28, nebula: ['#0369a1', '#047857'],
    blurb: 'Passenger ferries, hospital runs and the orchards that feed the crossing.',
    description: 'Six small ports share a ferry timetable. The sick and the travelling keep the corridor busy, and spare refrigeration parts are always welcome.',
    stations: [
      station('mercy-relay', 'Mercy Relay', 'Mercy Relay', 105, 176, 'gate', 'union',
        ['water', 'parts'], ['food', 'medicine'], 'The ferry board lists every missed connection in red. The Union inspects passenger craft before they leave for the Chain.'),
      station('little-haven', 'Little Haven Hospital', 'Little Haven', 248, 68, 'clinic', 'union',
        ['medicine'], ['water', 'food', 'parts'], 'The three wards share one refrigeration loop. Staff meet incoming medical consignments at the cargo gate.'),
      station('thimble-orchard', 'Thimble Orchard', 'Thimble', 243, 303, 'farm', 'freeholds',
        ['food', 'luxuries'], ['water', 'parts'], 'The first apple trees came across in specimen jars. Today the harvest travels out in insulated crates.'),
      station('covenant-steps', 'Covenant Steps', 'Covenant', 480, 111, 'gate', 'union',
        ['luxuries', 'medicine'], ['food', 'metals'], 'The waiting rooms double as dormitories. The gate north lets pilgrims reach the Charter Marches without backtracking.'),
      station('penny-ferry', 'Penny Ferry Terminal', 'Penny Ferry', 389, 224, 'ferry', 'freeholds',
        ['food', 'water'], ['medicine', 'parts'], 'Mechanics run a volunteer tow and a repair yard out of the ferry slips. Visiting ships can buy a used ferry when the local fleet is refitted.', { yard: true, repairCostModifier: 0.95 }),
      station('sisters-watch', 'Sisters’ Watch', 'Sisters’ Watch', 487, 317, 'relay', 'freeholds',
        ['salvage', 'water'], ['medicine', 'food'], 'Two crews maintain a beacon for the Glasswake crossing. Their repeater still uses valves that can be replaced by hand.'),
    ],
    areas: [
      ['mercy-buoys', 'Mercy Buoys', 'traffic'], ['the-queue', 'The Queue', 'traffic'],
      ['green-arc', 'Green Arc', 'deep'], ['cold-chain', 'The Cold Chain', 'ice'],
      ['the-rest', 'Pilgrim’s Rest', 'deep'], ['ferry-crossing', 'Ferry Crossing', 'traffic'],
      ['orchard-lights', 'Orchard Lights', 'traffic'], ['the-sisters', 'The Two Lamps', 'signal'],
      ['lantern-drums', 'Lantern Drums', 'belt'], ['waiting-water', 'Waiting Water', 'ice']
    ],
    lanes: [
      ['mercy-relay', 'little-haven', 'mercy-buoys', 'cold-chain'],
      ['mercy-relay', 'thimble-orchard', 'mercy-buoys', 'green-arc', 'orchard-lights'],
      ['mercy-relay', 'penny-ferry', 'the-queue', 'ferry-crossing'],
      ['little-haven', 'covenant-steps', 'cold-chain', 'the-rest'],
      ['little-haven', 'penny-ferry', 'waiting-water', 'ferry-crossing'],
      ['thimble-orchard', 'penny-ferry', 'orchard-lights', 'ferry-crossing'],
      ['thimble-orchard', 'sisters-watch', 'green-arc', 'lantern-drums', 'the-sisters'],
      ['penny-ferry', 'sisters-watch', 'ferry-crossing', 'the-sisters'],
      ['covenant-steps', 'sisters-watch', 'the-rest', 'the-sisters']
    ]
  },
  {
    id: 'cinder-belt', name: 'The Cinder Belt', short: 'Cinder', atlas: [32, 44],
    payMult: 1.22, startStanding: 24, nebula: ['#b45309', '#9f1239'],
    blurb: 'Ore, cheap refinery fuel and worn industrial hardware.',
    description: 'Ore shuttles and tanker crews make their money between the kilns. Cheap fuel draws traffic through working belts where stray rock and slag are regular hazards.',
    stations: [
      station('windlass-gate', 'Windlass Gate', 'Windlass', 106, 183, 'gate', 'consortium',
        ['parts'], ['food', 'water'], 'The Consortium built the gate around the old ore winch. Bulk carriers queue along the outer light ring for a slot.'),
      station('furnace-nine', 'Furnace Nine', 'Furnace Nine', 263, 76, 'refinery', 'consortium',
        ['metals'], ['ore', 'parts', 'water'], 'The refinery sells bunker fuel as a by-product. Gate crews keep a tally of shortages on the hull of an old shuttle.'),
      station('ember-wells', 'Ember Wells', 'Ember Wells', 260, 293, 'mine', 'freeholds',
        ['ore', 'water'], ['food', 'medicine', 'parts'], 'Miners cut nickel from a loose pack of spinning rocks. The claim office trades water ice to keep rigs in service.'),
      station('tern-kilns', 'Tern Kilns', 'Tern Kilns', 457, 118, 'refinery', 'consortium',
        ['metals', 'parts'], ['ore', 'food'], 'The kilns roll standardized plates for export. Freight leaves through an outward gate on the edge of the casting yards.'),
      station('bellows-station', 'Bellows Station', 'Bellows', 385, 218, 'yard', 'consortium',
        ['parts', 'salvage'], ['metals', 'food'], 'Used ore cutters arrive with clocks full of dust. The yard strips them for useful parts or puts them back in service.'),
      station('slag-hook', 'Slag Hook', 'Slag Hook', 489, 309, 'freeport', 'freeholds',
        ['salvage', 'arms', 'parts'], ['water', 'medicine', 'food'], 'Independent tug crews and parts rebuilders share a dead furnace ship. An escort berth is easier to find than an honest fuel gauge.'),
      station('cinder-anchorage', 'Kiln Anchorage', 'Anchorage', 562, 197, 'port', 'freeholds',
        ['salvage', 'water'], ['parts', 'metals', 'food'], 'A public yard services the open trusses. The registry leases empty orbital berths to crews with the cargo and staff to build on them.', { dockFee: 84, security: 66 }),
      station('cinder-pipeside', 'Pipeside Gardens', 'Pipeside', 427, 63, 'farm', 'freeholds',
        ['food', 'water'], ['parts', 'metals'], 'Condensers salvage water from the hot pipework. Pressure farms feed the construction crews.'),
      station('cinder-charfield', 'Charfield Relay', 'Charfield', 556, 257, 'survey', 'freeholds',
        ['salvage', 'ore'], ['parts', 'medicine'], 'Survey tenders listen for debris drifting into the Veil crossing. A patrol can work the quiet edge of the belt from here.'),
    ],
    areas: [
      ['windlass-marker', 'Windlass Marker', 'traffic'], ['rolling-cinders', 'Rolling Cinders', 'belt'],
      ['slag-rain', 'Slag Rain', 'belt'], ['red-tithe', 'The Red Tithe', 'traffic'],
      ['hot-column', 'Hot Column', 'ion'], ['stood-chain', 'Standing Chain', 'wrecks'],
      ['ember-face', 'Ember Face', 'belt'], ['tern-formation', 'Tern Convoy Line', 'traffic'],
      ['hook-dark', 'Hook Dark', 'deep'], ['iron-rafts', 'The Iron Rafts', 'wrecks'],
      ['kiln-truss', 'Kiln Truss', 'traffic'], ['pipeside-shadow', 'Pipeside Shadow', 'traffic'],
      ['charfield-listen', 'Charfield Listening Line', 'signal'], ['ember-break', 'Ember Break', 'belt']
    ],
    lanes: [
      ['windlass-gate', 'furnace-nine', 'windlass-marker', 'red-tithe'],
      ['windlass-gate', 'ember-wells', 'windlass-marker', 'rolling-cinders', 'ember-face'],
      ['windlass-gate', 'bellows-station', 'red-tithe', 'iron-rafts'],
      ['furnace-nine', 'tern-kilns', 'hot-column', 'tern-formation'],
      ['furnace-nine', 'bellows-station', 'slag-rain', 'iron-rafts'],
      ['ember-wells', 'tern-kilns', 'ember-face', 'hot-column', 'tern-formation'],
      ['ember-wells', 'slag-hook', 'rolling-cinders', 'hook-dark'],
      ['tern-kilns', 'slag-hook', 'tern-formation', 'stood-chain', 'hook-dark'],
      ['tern-kilns', 'bellows-station', 'tern-formation', 'iron-rafts'],
      ['bellows-station', 'slag-hook', 'iron-rafts', 'stood-chain'],
      ['cinder-anchorage', 'tern-kilns', 'kiln-truss', 'tern-formation'],
      ['cinder-anchorage', 'bellows-station', 'kiln-truss', 'iron-rafts'],
      ['cinder-anchorage', 'cinder-pipeside', 'kiln-truss', 'pipeside-shadow'],
      ['cinder-anchorage', 'cinder-charfield', 'charfield-listen', 'kiln-truss'],
      ['cinder-charfield', 'slag-hook', 'charfield-listen', 'hook-dark'],
      ['cinder-pipeside', 'furnace-nine', 'pipeside-shadow', 'ember-break'],
      ['cinder-charfield', 'furnace-nine', 'charfield-listen', 'ember-break']
    ]
  },
  {
    id: 'glasswake', name: 'The Glasswake', short: 'Glasswake', atlas: [32, 76],
    payMult: 1.28, startStanding: 21, nebula: ['#4338ca', '#0891b2'],
    blurb: 'Ion fields, salvage courts and instruments that disagree with one another.',
    description: 'Survey baselines run through charged dust and old wreck fields. A careful sensor operator and a second route around the weather are worth their wages.',
    stations: [
      station('glass-gate', 'Glass Gate', 'Glass Gate', 112, 171, 'gate', 'freeholds',
        ['water', 'salvage'], ['food', 'parts'], 'The pilots at the gate post two sets of headings. One holds when the beacon is clear. The other assumes it is lying.'),
      station('refraction', 'Refraction Array', 'Refraction', 448, 79, 'survey', 'union',
        ['salvage', 'medicine'], ['parts', 'water'], 'The array measures changes in ion density to keep the lanes charted. A spare channel serves the Quiet Meridian gate.'),
      station('debris-court', 'Debris Court', 'Debris Court', 240, 71, 'port', 'freeholds',
        ['salvage', 'metals'], ['food', 'parts'], 'Salvage claims are settled with time-stamped sensor records. The court bar has a separate door for the losing crew.'),
      station('lens-harbour', 'Lens Harbour', 'Lens Harbour', 243, 289, 'yard', 'consortium',
        ['parts'], ['salvage', 'metals', 'food'], 'The repair slips specialize in scorched antenna arrays. A narrow pilot channel keeps most storm debris outside the harbour.'),
      station('prism-anchorage', 'Prism Anchorage', 'Prism', 418, 210, 'relay', 'freeholds',
        ['water', 'luxuries'], ['food', 'medicine', 'parts'], 'The anchorage runs a common weather feed. Its owners charge for dock time and give away whatever data might keep a ship alive.'),
      station('fault-bell', 'Fault Bell', 'Fault Bell', 482, 312, 'wreck', 'freeholds',
        ['salvage', 'arms'], ['medicine', 'water', 'food'], 'A bell rings when the wreck pack shifts across the range line. Crews here pay for medical supplies before they pay for comforts.'),
    ],
    areas: [
      ['split-halo', 'Split Halo', 'ion'], ['glass-dust', 'Glass Dust', 'ion'],
      ['court-range', 'Court Range', 'traffic'], ['flashing-wake', 'Flashing Wake', 'ion'],
      ['slow-lens', 'The Slow Lens', 'belt'], ['floating-jury', 'Floating Jury', 'wrecks'],
      ['prism-lines', 'Prism Lines', 'signal'], ['blind-meridian', 'Blind Meridian', 'ion'],
      ['bell-rope', 'Bell Rope', 'wrecks'], ['current-lee', 'Current Lee', 'deep']
    ],
    lanes: [
      ['glass-gate', 'debris-court', 'split-halo', 'court-range'],
      ['glass-gate', 'lens-harbour', 'glass-dust', 'slow-lens'],
      ['glass-gate', 'prism-anchorage', 'split-halo', 'flashing-wake', 'prism-lines'],
      ['debris-court', 'refraction', 'floating-jury', 'blind-meridian'],
      ['debris-court', 'prism-anchorage', 'court-range', 'prism-lines'],
      ['lens-harbour', 'prism-anchorage', 'slow-lens', 'current-lee'],
      ['lens-harbour', 'fault-bell', 'current-lee', 'bell-rope'],
      ['prism-anchorage', 'refraction', 'prism-lines', 'blind-meridian'],
      ['prism-anchorage', 'fault-bell', 'glass-dust', 'bell-rope']
    ]
  },
  {
    id: 'charter-marches', name: 'The Charter Marches', short: 'Charter', atlas: [43, 30],
    payMult: 1.24, startStanding: 27, nebula: ['#0f766e', '#a16207'],
    blurb: 'Independent berths, construction markets and competing transit charters.',
    description: 'Freehold dock syndicates move metal and prefab sections between growing settlements. Gate crossings make the Marches a useful way around trouble elsewhere.',
    stations: [
      station('charter-light', 'Charter Light', 'Charter Light', 164, 73, 'gate', 'freeholds',
        ['food', 'luxuries'], ['metals', 'parts'], 'The founding charters are painted on a wall inside customs. Most clauses cover who pays when a neighbour needs a tow.'),
      station('anchor-commons', 'Anchor Commons', 'Anchor Commons', 113, 234, 'port', 'freeholds',
        ['metals', 'water'], ['food', 'parts'], 'Crew share cranes and maintenance sheds by the shift. The Cinder Belt gate lights up every time a metal shipment arrives.'),
      station('tamarack-station', 'Tamarack Station', 'Tamarack', 255, 291, 'farm', 'freeholds',
        ['food', 'water'], ['parts', 'medicine'], 'The habitat’s seed bank survived two moves and a failed reactor. The grow rings trade surplus oxygen for replacement filters.'),
      station('wet-dock', 'Wet Dock Shipworks', 'Wet Dock', 308, 166, 'yard', 'freeholds',
        ['parts', 'salvage'], ['metals', 'ore', 'food'], 'The drydock was built around a water tank nobody could afford to move. Their brokers know which yards can still supply old components.'),
      station('scaffold-market', 'Scaffold Market', 'Scaffold', 454, 287, 'port', 'consortium',
        ['parts', 'metals'], ['food', 'water', 'luxuries'], 'Temporary staging rigs have grown into a permanent parts exchange. You can still see the original shipping numbers on the bulkheads.'),
      station('far-row', 'Far Row Terminal', 'Far Row', 480, 105, 'gate', 'union',
        ['luxuries', 'medicine'], ['parts', 'food'], 'The terminal records pilot hours and declared cargo going toward the survey stations of the Meridian. Patrol crews use the same berths as civilians.'),
    ],
    areas: [
      ['charter-buoy', 'The Charter Buoy', 'traffic'], ['commons-thousand', 'The Thousand Anchors', 'traffic'],
      ['blue-tanks', 'Blue Tanks', 'ice'], ['tamarack-lee', 'Tamarack Lee', 'deep'],
      ['riggery', 'The Riggery', 'belt'], ['dock-tugs', 'Dock Tug Assembly', 'traffic'],
      ['pine-spindle', 'Pine Spindle', 'belt'], ['scaffold-row', 'Scaffold Row', 'wrecks'],
      ['merchant-mile', 'Merchant Mile', 'traffic'], ['posts-end', 'Post’s End', 'deep']
    ],
    lanes: [
      ['charter-light', 'anchor-commons', 'charter-buoy', 'commons-thousand'],
      ['charter-light', 'wet-dock', 'charter-buoy', 'dock-tugs'],
      ['charter-light', 'far-row', 'merchant-mile', 'posts-end'],
      ['anchor-commons', 'wet-dock', 'commons-thousand', 'blue-tanks', 'dock-tugs'],
      ['anchor-commons', 'tamarack-station', 'blue-tanks', 'tamarack-lee'],
      ['tamarack-station', 'wet-dock', 'pine-spindle', 'dock-tugs'],
      ['tamarack-station', 'scaffold-market', 'pine-spindle', 'scaffold-row'],
      ['wet-dock', 'far-row', 'riggery', 'merchant-mile'],
      ['scaffold-market', 'far-row', 'scaffold-row', 'posts-end']
    ]
  },
  {
    id: 'quiet-meridian', name: 'The Quiet Meridian', short: 'Meridian', atlas: [46, 65],
    payMult: 1.30, startStanding: 22, nebula: ['#4c1d95', '#0e7490'],
    blurb: 'Deep-space observatories, disputed bearings and long-haul repair work.',
    description: 'Chartmakers watch the former withdrawal corridor from civilian relays. Their records disagree about where the last military transmissions came from.',
    stations: [
      station('signal-steps', 'Signal Steps', 'Signal Steps', 110, 220, 'gate', 'freeholds',
        ['salvage', 'water'], ['parts', 'food', 'medicine'], 'A line of old receiver dishes carries ships in from the Glasswake. Range crews still keep one dish on the civilian rescue band.'),
      station('dawn-gauge', 'Dawn Gauge', 'Dawn Gauge', 182, 70, 'gate', 'union',
        ['parts', 'medicine'], ['water', 'food', 'metals'], 'A ring of clocks measures small changes in transit time. Crews crossing from the Marches reset their own timepieces at its outer limit.'),
      station('quorum-radio', 'Quorum Radio', 'Quorum', 277, 281, 'relay', 'freeholds',
        ['salvage', 'luxuries'], ['parts', 'medicine'], 'Three observatories agreed to maintain the relay, then three private clubs kept it alive. They pay visiting captains for reliable bearings.'),
      station('archive-berth', 'Archive Berth', 'Archive', 288, 155, 'port', 'union',
        ['medicine', 'salvage'], ['parts', 'water', 'food'], 'An archive ship became a station after its last engine failed. Visitors can search arrival ledgers and weather records at the union hall.'),
      station('line-three', 'Line Three Array', 'Line Three', 441, 290, 'survey', 'freeholds',
        ['water', 'salvage'], ['parts', 'food'], 'The array is named for a line in a surveyor’s notebook. Its operators publish raw readings so later expeditions can see where the old chart was uncertain.'),
      station('lantern-vault', 'Lantern Vault', 'Lantern Vault', 476, 117, 'yard', 'freeholds',
        ['parts', 'water'], ['salvage', 'metals', 'medicine'], 'Fuel bunkers and one repair slip support the Longward crossing. The station keeps tow records for every crew that called from beyond the next gate.'),
    ],
    areas: [
      ['line-of-clocks', 'The Line of Clocks', 'traffic'], ['silent-fifth', 'Silent Fifth', 'signal'],
      ['grey-channel', 'Grey Channel', 'deep'], ['old-baseline', 'Old Baseline', 'signal'],
      ['archive-crossing', 'Archive Crossing', 'traffic'], ['receiver-float', 'Receiver Float', 'wrecks'],
      ['quorum-gap', 'Quorum Gap', 'signal'], ['bearing-stone', 'Bearing Stone', 'ice'],
      ['the-residual', 'The Residual', 'ion'], ['open-receiver', 'Open Receiver', 'signal']
    ],
    lanes: [
      ['signal-steps', 'dawn-gauge', 'silent-fifth', 'line-of-clocks'],
      ['signal-steps', 'archive-berth', 'grey-channel', 'archive-crossing'],
      ['signal-steps', 'quorum-radio', 'silent-fifth', 'quorum-gap'],
      ['dawn-gauge', 'archive-berth', 'line-of-clocks', 'archive-crossing'],
      ['dawn-gauge', 'lantern-vault', 'old-baseline', 'open-receiver'],
      ['archive-berth', 'quorum-radio', 'archive-crossing', 'receiver-float'],
      ['archive-berth', 'line-three', 'bearing-stone', 'the-residual'],
      ['quorum-radio', 'line-three', 'quorum-gap', 'bearing-stone'],
      ['line-three', 'lantern-vault', 'the-residual', 'open-receiver']
    ]
  },
  {
    id: 'longward', name: 'The Longward', short: 'Longward', atlas: [78, 68],
    payMult: 1.34, startStanding: 20, nebula: ['#1e3a8a', '#7e22ce'],
    blurb: 'Cold stores, survey camps and a road built from old transit records.',
    description: 'Small depots keep crews and instruments alive along a cold frontier. The last charted berths are useful staging points for a future expedition beyond the established route.',
    stations: [
      station('far-berth', 'Far Berth', 'Far Berth', 116, 184, 'gate', 'freeholds',
        ['water', 'parts'], ['food', 'medicine'], 'Berths are booked by the watch so the fuel tenders can come alongside. Most traffic turns back here.'),
      station('coldstock', 'Coldstock Depot', 'Coldstock', 230, 68, 'refinery', 'freeholds',
        ['food'], ['parts', 'medicine', 'water'], 'They cut ice for tanker fuel and store food in rock-cut vaults. The vats run better on clean water shipped in from the ferry slips.', { security: 57 }),
      station('drift-anchor', 'Drift Anchor', 'Drift Anchor', 252, 305, 'yard', 'freeholds',
        ['parts', 'salvage'], ['metals', 'food', 'medicine'], 'The only deep repair slip hangs from a retired survey tender. You can see tow lines coiled across the old hangar deck.'),
      station('ninefold-signal', 'Ninefold Signal', 'Ninefold', 379, 208, 'relay', 'freeholds',
        ['water', 'salvage'], ['food', 'parts'], 'Nine repeaters take turns keeping the local clock. Every first watch starts with a roll call for crews away from a port.'),
      station('last-survey', 'Last Survey Camp', 'Last Survey', 475, 84, 'survey', 'union',
        ['salvage', 'medicine'], ['water', 'food', 'parts'], 'Survey teams mark hazards beyond the public chart. They take paying freight to keep their instruments supplied.'),
      station('witness-rock', 'Witness Rock', 'Witness Rock', 469, 325, 'wreck', 'freeholds',
        ['salvage', 'ore'], ['parts', 'food', 'medicine'], 'The oldest dock is a carved cavity in the rock. Its keepers log wrecks and returning ships alike.', { fuelPrice: 104 }),
    ],
    areas: [
      ['berth-limit', 'The Berth Limit', 'traffic'], ['cold-shoal', 'Cold Shoal', 'ice'],
      ['pressure-keel', 'Pressure Keel', 'belt'], ['anchor-watch', 'Anchor Watch', 'traffic'],
      ['old-towline', 'Old Towline', 'wrecks'], ['nine-receipts', 'Nine Receipts', 'signal'],
      ['the-short-hour', 'The Short Hour', 'ion'], ['chart-edge', 'Chart Edge', 'deep'],
      ['witness-drift', 'Witness Drift', 'wrecks'], ['light-of-return', 'Light of Return', 'signal']
    ],
    lanes: [
      ['far-berth', 'coldstock', 'berth-limit', 'cold-shoal'],
      ['far-berth', 'drift-anchor', 'berth-limit', 'anchor-watch'],
      ['far-berth', 'ninefold-signal', 'pressure-keel', 'nine-receipts'],
      ['coldstock', 'ninefold-signal', 'cold-shoal', 'nine-receipts'],
      ['coldstock', 'last-survey', 'cold-shoal', 'chart-edge'],
      ['drift-anchor', 'ninefold-signal', 'old-towline', 'the-short-hour'],
      ['drift-anchor', 'witness-rock', 'anchor-watch', 'witness-drift'],
      ['ninefold-signal', 'last-survey', 'nine-receipts', 'light-of-return'],
      ['ninefold-signal', 'witness-rock', 'the-short-hour', 'witness-drift']
    ]
  }
];

export const CONTACT_REGIONS = [
  {
    id: 'red-verge', name: 'The Red Verge', short: 'Red Verge', atlas: [92, 26],
    payMult: 1.40, startStanding: 18, nebula: ['#802c3b', '#e08b61'],
    blurb: 'An Orthean picket controls the interior. Dry Beacon is the last civilian berth on the approach.',
    description: 'The Orthean Directorate claims the territory beyond the survey line. Its first patrol opened fire without a reply to the civilian hails.',
    stations: [
      station('dry-beacon', 'Dry Beacon', 'Dry Beacon', 104, 184, 'yard', 'freeholds',
        ['water', 'salvage'], ['medicine', 'food', 'parts'], 'A civilian repair berth on the edge of Directorate space. Its mechanics keep the casualty ward open between convoy arrivals.', { security: 42 }),
      station('silt-relay', 'Silt Relay', 'Silt Relay', 255, 87, 'relay', 'orthean',
        ['water', 'metals'], ['parts', 'medicine'], 'A receiver farm rebroadcasts the Directorate’s restricted-crossing codes across the Verge.', { security: 38 }),
      station('tally-of-stone', 'Tally of Stone', 'Tally of Stone', 268, 287, 'mine', 'orthean',
        ['ore', 'metals'], ['food', 'parts', 'water'], 'Mine tenders wait for the patrol clearance bell. Their manifests list production quotas down to the watch.'),
      station('cairn-shield', 'Cairn Shield', 'Cairn Shield', 460, 95, 'port', 'orthean',
        ['parts', 'salvage'], ['medicine', 'metals'], 'The hulls tethered outside the station belong to different eras. Yard crews are still fabricating spares for all of them.', { security: 49 }),
      station('vigil-foundry', 'Vigil Foundry', 'Vigil Foundry', 462, 288, 'yard', 'orthean',
        ['parts', 'metals'], ['ore', 'medicine', 'water'], 'The Directorate buys engine castings here. Civilian operators keep one repair slip available to anyone who can pay.'),
    ],
    areas: [
      ['beacon-moorings', 'Beacon Moorings', 'traffic'], ['scar-line', 'Scar Line', 'wrecks'],
      ['silt-baseline', 'Silt Baseline', 'signal'], ['stone-haul', 'Stone Haul', 'belt'],
      ['broken-register', 'Broken Register', 'signal'], ['cairn-approach', 'Cairn Approach', 'traffic'],
      ['foundry-dust', 'Foundry Dust', 'ion'], ['closed-watch', 'Closed Watch', 'deep']
    ],
    lanes: [
      ['dry-beacon', 'silt-relay', 'beacon-moorings', 'scar-line', 'silt-baseline'],
      ['dry-beacon', 'tally-of-stone', 'beacon-moorings', 'stone-haul'],
      ['silt-relay', 'tally-of-stone', 'silt-baseline', 'broken-register'],
      ['silt-relay', 'cairn-shield', 'closed-watch', 'cairn-approach'],
      ['tally-of-stone', 'vigil-foundry', 'stone-haul', 'foundry-dust'],
      ['cairn-shield', 'vigil-foundry', 'cairn-approach', 'foundry-dust'],
      ['tally-of-stone', 'cairn-shield', 'broken-register', 'closed-watch']
    ]
  },
  {
    id: 'tessaran-roads', name: 'The Tessaran Roads', short: 'Tessara', atlas: [76, 89],
    payMult: 1.30, startStanding: 34, nebula: ['#07527a', '#69c6a6'],
    blurb: 'Mooring Nine welcomes foreign carriers. The Tessaran Exchange registers permits for the inner ports.',
    description: 'The Tessaran Exchange keeps its gates open to outsiders who can keep a consignment and honour a written quote.',
    stations: [
      station('mooring-nine', 'Mooring Nine', 'Mooring Nine', 108, 172, 'yard', 'tessaran',
        ['water', 'food'], ['parts', 'medicine', 'metals'], 'A neutral berth with a registry shared by all member ports. Importers inspect a sample from each sealed load before they settle it.', { security: 73 }),
      station('blue-escrow', 'Blue Escrow', 'Blue Escrow', 255, 83, 'port', 'tessaran',
        ['luxuries', 'medicine'], ['food', 'parts'], 'Cargo changes hands in bonded berths. Nobody moves a crate until the inspector and both brokers have signed the same bill.'),
      station('prism-wells', 'Prism Wells', 'Prism Wells', 268, 275, 'refinery', 'tessaran',
        ['water', 'metals'], ['parts', 'food'], 'The pumps draw water and dissolved metals from deep brine. Crews trade for pressure fittings and replacement seals.'),
      station('tessara-ring', 'Tessara Inner Ring', 'Tessara Ring', 452, 89, 'yard', 'tessaran',
        ['parts', 'luxuries'], ['metals', 'food', 'salvage'], 'A habitat ring built alongside a series of old dry docks. Brokers post rates at the beginning of each watch.', { security: 84 }),
      station('reed-chambers', 'Reed Chambers', 'Reed Chambers', 467, 283, 'clinic', 'tessaran',
        ['medicine', 'food'], ['water', 'parts'], 'Wide shallow chambers keep a crop of soft-stemmed reeds alive. The growers sell extracts to any clinic with a cold hold.'),
    ],
    areas: [
      ['outer-ledger', 'Outer Ledger', 'traffic'], ['three-weights', 'Three Weights', 'signal'],
      ['escrow-buoys', 'Escrow Buoys', 'traffic'], ['prism-shoal', 'Prism Shoal', 'ion'],
      ['brine-trace', 'Brine Trace', 'belt'], ['tessaran-noon', 'Tessaran Noon', 'deep'],
      ['reed-wakes', 'Reed Wakes', 'ice'], ['ring-beacons', 'Ring Beacons', 'signal']
    ],
    lanes: [
      ['mooring-nine', 'blue-escrow', 'outer-ledger', 'three-weights', 'escrow-buoys'],
      ['mooring-nine', 'prism-wells', 'outer-ledger', 'prism-shoal'],
      ['blue-escrow', 'prism-wells', 'escrow-buoys', 'brine-trace'],
      ['blue-escrow', 'tessara-ring', 'tessaran-noon', 'ring-beacons'],
      ['prism-wells', 'reed-chambers', 'brine-trace', 'reed-wakes'],
      ['tessara-ring', 'reed-chambers', 'ring-beacons', 'reed-wakes'],
      ['blue-escrow', 'reed-chambers', 'tessaran-noon', 'reed-wakes']
    ]
  }
];

function frontierGate(id, a, b, aExit, bExit, days = 1) {
  const [ax, ay, aName] = aExit;
  const [bx, by, bName] = bExit;
  return {
    id, a, b, days, authority: 'Kejik Gate Authority', place: id + '-throat',
    placeName: aName + ' Crossing',
    portal: { [a]: { x: ax, y: ay, label: 'To ' + aName }, [b]: { x: bx, y: by, label: 'To ' + bName } }
  };
}

export const OUTER_REGIONS = outerRegions(station);

const unserviced = (id, name, short, x, y, security, description) => station(
  id, name, short, x, y, 'wreck', 'freeholds', [], id === 'veil-pivot' ? ['parts'] : [], description, { wild: true, security, dockFee: 0 }
);
export const UNCHARTED_REGIONS = UNCHARTED.map(({ id, name, short, atlas, nebula, blurb, description, approaches, areas, lanes }) => ({
  id, name, short, atlas, nebula, blurb, description, areas, lanes, wild: true, startStanding: 0, payMult: 1,
  stations: approaches.map((port) => unserviced(port.id, port.name, port.short, port.x, port.y, port.security, port.text))
}));

export const FRONTIER_GATES = [
  frontierGate('lantern-mercy', 'lantern-gate', 'mercy-relay', [99, 38, 'Pilgrim'], [33, 112, 'Shoals']),
  frontierGate('wren-windlass', 'wrens-edge', 'windlass-gate', [565, 279, 'Cinder'], [40, 110, 'Shoals']),
  frontierGate('reef-glass', 'pale-reef', 'glass-gate', [552, 67, 'Glasswake'], [42, 107, 'Shoals']),
  frontierGate('covenant-charter', 'covenant-steps', 'charter-light', [540, 47, 'Charter'], [93, 28, 'Pilgrim']),
  frontierGate('tern-commons', 'tern-kilns', 'anchor-commons', [528, 61, 'Charter'], [34, 196, 'Cinder']),
  frontierGate('watch-court', 'sisters-watch', 'debris-court', [551, 327, 'Glasswake'], [195, 25, 'Pilgrim']),
  frontierGate('refraction-signal', 'refraction', 'signal-steps', [541, 59, 'Meridian'], [37, 182, 'Glasswake']),
  frontierGate('row-dawn', 'far-row', 'dawn-gauge', [540, 58, 'Meridian'], [115, 32, 'Charter']),
  frontierGate('vault-berth', 'lantern-vault', 'far-berth', [549, 73, 'Longward'], [38, 121, 'Meridian'], 2),
  frontierGate('survey-beacon', 'last-survey', 'dry-beacon', [559, 36, 'Red Verge'], [32, 134, 'Longward'], 2),
  frontierGate('line-mooring', 'line-three', 'mooring-nine', [526, 333, 'Tessara'], [34, 125, 'Meridian'], 2),
  ...outerGates(frontierGate),
  ...SURVEY_CORRIDORS.map(({ id, name, from, to, exits, days, wild }) => ({
    ...frontierGate(id, from, to, ...exits, days), survey: true, placeName: name, ...(wild ? { wild: true } : {})
  }))
];

const charted = [...FRONTIER, ...CONTACT_REGIONS, ...OUTER_REGIONS, ...UNCHARTED_REGIONS];
export const FRONTIER_STATIONS = charted.flatMap((region) => region.stations.map((entry) => ({ ...entry, region: region.id })));
export const FRONTIER_LANES = [
  ...charted.flatMap(({ lanes }) => lanes.map(([from, to, ...areas]) => [from, to, areas])),
  ...FRONTIER_GATES.map((gate) => [gate.a, gate.b, [gate.place]])
];
export const FRONTIER_PLACES = Object.fromEntries([
  ...charted.flatMap(({ areas }) => areas.map(([id, name, kind]) => [id, { name, kind }])),
  ...FRONTIER_GATES.map((gate) => [gate.place, { name: gate.placeName, kind: gate.wild ? 'wild' : 'gate' }])
]);
