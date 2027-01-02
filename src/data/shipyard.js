// Ship design data: hull frames, the components a yard can fit, and the named
// classes that turn up on the used market. A ship is a frame plus one option
// for each component slot. Frames set the size of the ship (crew, fuel, slots,
// how big a job it's offered); components trade speed, fuel, armour, cargo
// and comfort against each other and against price.
//
// Component `effects` use the same modifier keys as rules.js and apply while
// you own the ship. `stats` change the ship's numbers when it's built.
import { TASK_FLEET_RULES } from './fleetCommand.js';
import { OUTER_SHIP_CLASSES, OUTER_SHIP_PARTS } from './outerShipyards.js';

export const FRAMES = {
  light: {
    id: 'light', name: 'Light frame', blurb: 'Courier and scout size. Cheap to run, small jobs.',
    output: 17, price: 118000, buildDays: 14, layout: 'old-cutter', length: 150,
    minCrew: 2, optimalCrew: 4, maxCrew: 6, utilitySlots: 3, fuelCapacity: 85, dailyFuel: 3, cargoCapacity: 70, contractScale: 0.85
  },
  medium: {
    id: 'medium', name: 'Medium frame', blurb: 'The all-rounder. Escort, passenger and mixed work.',
    output: 24, price: 162000, buildDays: 21, layout: 'old-corvette', length: 195,
    minCrew: 3, optimalCrew: 6, maxCrew: 9, utilitySlots: 4, fuelCapacity: 100, dailyFuel: 4, cargoCapacity: 140, contractScale: 1.15
  },
  heavy: {
    id: 'heavy', name: 'Heavy frame', blurb: 'A proper freighter. Big holds and big contracts.',
    output: 28, price: 218000, buildDays: 28, layout: 'old-freighter', length: 235,
    minCrew: 4, optimalCrew: 8, maxCrew: 12, utilitySlots: 4, fuelCapacity: 125, dailyFuel: 5, cargoCapacity: 240, contractScale: 1.6
  },
  ferry: {
    id: 'ferry', name: 'Packet ferry', yard: 'penny-ferry', blurb: 'A low-payroll passenger packet. Good bunks and a small hold.',
    output: 18, price: 130000, buildDays: 17, layout: 'old-cutter', length: 165,
    minCrew: 2, optimalCrew: 4, maxCrew: 7, utilitySlots: 3, fuelCapacity: 88, dailyFuel: 3, cargoCapacity: 90, contractScale: 0.95
  },
  tender: {
    id: 'tender', name: 'Long-range tender', yard: 'drift-anchor', blurb: 'Extra fuel and berths for work beyond the reliable depots.',
    output: 24, price: 186000, buildDays: 24, layout: 'old-corvette', length: 200,
    minCrew: 3, optimalCrew: 6, maxCrew: 9, utilitySlots: 4, fuelCapacity: 155, dailyFuel: 4, cargoCapacity: 120, contractScale: 1.15
  },
  flight: {
    id: 'flight', name: 'Flight tender', blurb: 'Two crewed craft racks and room for a deep drone magazine. Expensive to fuel and crew.',
    output: 30, price: 265000, buildDays: 32, layout: 'bulk', length: 255, droneCapacity: 7, flightDeck: true,
    minCrew: 5, optimalCrew: 9, maxCrew: 14, utilitySlots: 5, fuelCapacity: 145, dailyFuel: 7, cargoCapacity: 175, contractScale: 1.55
  },
  petrel: {
    id: 'petrel', name: 'Petrel recovery hull', salvageOnly: true,
    blurb: 'A recovered Free Fleet hull with balanced mounts and a separate recess for its original boat.',
    output: 29, hotel: 5, price: 235000, buildDays: 31, layout: 'petrel', length: 250,
    minCrew: 6, optimalCrew: 12, maxCrew: 18, utilitySlots: 6, fuelCapacity: 150, dailyFuel: 4, cargoCapacity: 180, contractScale: 1.58
  },
  cruiser: {
    id: 'cruiser', name: 'Garrison deck cruiser', yard: 'arclight-yard',
    clearance: { faction: 'union', standing: 55, reputation: 58 },
    blurb: 'A long-range patrol hull with three compact craft racks, room for a lab or drone bay, and a large watch bill.',
    output: 41, hotel: 8, price: 398000, buildDays: 49, layout: 'bulk', length: 325, droneCapacity: 4, flightDeck: true, racks: 3,
    minCrew: 9, optimalCrew: 20, maxCrew: 32, utilitySlots: 7, fuelCapacity: 200, dailyFuel: 8, cargoCapacity: 240, contractScale: 1.8
  },
  line: {
    id: 'line', name: 'Anvil capital hull', yard: 'halvorsen-deep',
    clearance: { faction: 'consortium', standing: 65, reputation: 70 },
    blurb: 'A ship of the line with heavy mounts and space for an embarked command staff. Expensive even when idle.',
    output: 49, hotel: 10, price: 700000, buildDays: 78, layout: 'bulk', length: 438, droneCapacity: 4, flightDeck: true, racks: 2,
    minCrew: 16, optimalCrew: 32, maxCrew: 46, utilitySlots: 8, fuelCapacity: 245, dailyFuel: 12, cargoCapacity: 310, contractScale: 2.05
  },
  charter: {
    id: 'charter', name: 'Company command hull', privateOnly: true,
    blurb: 'An independent capital frame for a company with a working shipyard and the finances to staff a command ship.',
    output: 47, hotel: 9, price: 640000, buildDays: 74, layout: 'bulk', length: 414, flightDeck: true, racks: 2,
    minCrew: 14, optimalCrew: 28, maxCrew: 43, utilitySlots: 8, fuelCapacity: 252, dailyFuel: 10, cargoCapacity: 320, contractScale: 2
  },
  carrier: {
    id: 'carrier', name: 'Mothlight fleet carrier', yard: 'arclight-yard',
    clearance: { faction: 'union', standing: 70, reputation: 78 },
    blurb: 'Four compact craft racks, staffed deck operations and the stores to support a local air wing.',
    output: 44, hotel: 10, price: 820000, buildDays: 96, layout: 'bulk', length: 370, droneCapacity: 5, flightDeck: true, racks: 4,
    minCrew: 20, optimalCrew: 36, maxCrew: 54, utilitySlots: 6, fuelCapacity: 220, dailyFuel: 9, cargoCapacity: 195, contractScale: 1.8
  },
  bulk: {
    id: 'bulk', name: 'Bulk frame', blurb: 'A deep-space workhorse. The biggest jobs in the Reach, and the biggest payroll.',
    output: 35, price: 318000, buildDays: 35, layout: 'bulk', length: 275,
    minCrew: 6, optimalCrew: 11, maxCrew: 16, utilitySlots: 5, fuelCapacity: 165, dailyFuel: 7, cargoCapacity: 380, contractScale: 2.15
  },
  packet: {
    id: 'packet', name: 'Frontier packet', yard: 'vane-chain-keel', blurb: 'A lean regional freighter with enough tankage to run an unserviced return leg.',
    output: 21, hotel: 3, price: 154000, buildDays: 17, layout: 'old-cutter', length: 163,
    minCrew: 2, optimalCrew: 4, maxCrew: 6, utilitySlots: 3, fuelCapacity: 112, dailyFuel: 3, cargoCapacity: 112, contractScale: 0.95
  },
  relief: {
    id: 'relief', name: 'Relief tender', yard: 'brine-march-listen', blurb: 'A deep-range auxiliary with space for passengers and equipment.',
    output: 26, hotel: 5, price: 186000, buildDays: 22, layout: 'old-corvette', length: 181,
    minCrew: 3, optimalCrew: 5, maxCrew: 9, utilitySlots: 4, fuelCapacity: 140, dailyFuel: 4, cargoCapacity: 105, contractScale: 1.1
  },
  picket: {
    id: 'picket', name: 'Picket frame', yard: 'brine-march-flag', blurb: 'A compact escort with a large power budget and a narrow hold.',
    output: 29, hotel: 4, price: 181000, buildDays: 21, layout: 'old-corvette', length: 172,
    minCrew: 3, optimalCrew: 5, maxCrew: 7, utilitySlots: 4, fuelCapacity: 103, dailyFuel: 4, cargoCapacity: 71, contractScale: 1.05
  },
  tractor: {
    id: 'tractor', name: 'Recovery tractor frame', yard: 'breakwater-hook', blurb: 'A cheap paired-crew frame suited to breakers and short freight loops.',
    output: 23, hotel: 3, price: 136000, buildDays: 15, layout: 'old-cutter', length: 146,
    minCrew: 2, optimalCrew: 3, maxCrew: 6, utilitySlots: 3, fuelCapacity: 97, dailyFuel: 3, cargoCapacity: 90, contractScale: 0.93
  },
  sprat: {
    id: 'sprat', name: 'Nightjar courier', yard: 'penny-ferry', blurb: 'Oversized thrust pods and little room for freight. Quiet registry reduces inspection risk by 4 points.',
    output: 19, hotel: 3, price: 143000, buildDays: 16, layout: 'old-cutter', length: 132,
    minCrew: 2, optimalCrew: 3, maxCrew: 5, utilitySlots: 2, fuelCapacity: 96, dailyFuel: 2, cargoCapacity: 48, contractScale: 0.74
  },
  lantern: {
    id: 'lantern', name: 'Lamplighter dispensary', yard: 'arclight-yard', blurb: 'A traveling pharmacy with six insulated tanks. Its clinic charter halves duty on medical lots.',
    output: 25, hotel: 5, price: 221000, buildDays: 26, layout: 'old-corvette', length: 211,
    minCrew: 5, optimalCrew: 10, maxCrew: 14, utilitySlots: 4, fuelCapacity: 148, dailyFuel: 5, cargoCapacity: 132, contractScale: 1.25
  },
  leeguard: {
    id: 'leeguard', name: 'Breakwater guard frame', yard: 'breakwater-hook', blurb: 'A convoy cutter with a wide reactor bay and shallow stores.',
    output: 30, hotel: 4, price: 174000, buildDays: 20, layout: 'old-corvette', length: 169,
    minCrew: 3, optimalCrew: 4, maxCrew: 7, utilitySlots: 4, fuelCapacity: 100, dailyFuel: 4, cargoCapacity: 68, contractScale: 1
  }
};

export const COMPONENTS = {
  bridge: {
    label: 'Bridge',
    options: {
      standard: { name: 'Standard bridge', price: 0, effects: {}, blurb: 'A basic watch station within the hull.' },
      isolated: { name: 'Isolated control panels', price: 29000, effects: {},
        blurb: 'Protected internal controls halve disruption damage to ship systems while the bridge is at 50% or better.' },
      citadel: { name: 'Armoured command citadel', price: 26500, effects: { damageMult: 0.96, eventCheck: 3 },
        blurb: 'A protected bridge for a security ship. Takes fitting space and extra power.' },
      charts: { name: 'Chart room bridge', price: 17500, effects: { scan: 7, jumpFuelUseMult: 0.94, success_Survey: 3 },
        blurb: 'Gives long-range crews a dedicated chart room and better transit forecasts.' },
      command: { name: 'Fleet command bridge', price: 45000, effects: { success_Escort: 4, fatigueMult: 0.95 },
        blurb: 'Additional watch stations for sustained fleet duty. Requires a larger hull and adequate power.' }
    }
  },
  reactor: {
    label: 'Reactor',
    options: {
      compact: { name: 'Compact reactor', price: 0, output: -4, effects: { fuelUseMult: 0.94, cargo: 8 }, blurb: 'Trades four points of output for lower fuel burn and eight cargo spaces.' },
      standard: { name: 'Standard reactor', price: 0, output: 0, effects: {}, blurb: 'Provides the frame’s rated reactor output.' },
      auxiliary: { name: 'Auxiliary reactor bank', price: 28000, output: 7, effects: { cargo: -12, fuelUseMult: 1.05 }, blurb: 'Seven extra output points. Costs cargo room and increases fuel burn.' },
      kiln: { name: 'Kiln load-sharing plant', price: 41000, output: 10, yard: 'cinder-anchorage', effects: { cargo: -10, fuelUseMult: 1.03 }, blurb: 'Only built in the company yard at Kiln Anchorage. Supplies heavy weapons and powered armour together.' }
    }
  },
  drive: {
    label: 'Drive',
    options: {
      economy: { name: 'Economy drive', price: 0, effects: { fuelUseMult: 0.85, speedMult: 0.92 }, blurb: '15% less fuel, 8% slower.' },
      standard: { name: 'Standard drive', price: 16000, effects: {}, blurb: 'No surprises.' },
      sprint: { name: 'Sprint drive', price: 38000, effects: { speedMult: 1.15, fuelUseMult: 1.1 }, blurb: '15% faster, 10% thirstier.' },
      ...OUTER_SHIP_PARTS.drive
    }
  },
  hold: {
    label: 'Hold',
    options: {
      standard: { name: 'Standard hold', price: 0, effects: {}, blurb: 'The frame\'s normal cargo space.' },
      expanded: { name: 'Expanded hold', price: 26000, effects: { cargo: 80, speedMult: 0.97 }, blurb: '+80 cargo (freight and salvage pay more), a little slower.' },
      coldchain: { name: 'Insulated clinic hold', yard: 'penny-ferry', price: 24000, effects: { cargo: -15, 'success_Emergency Delivery': 10 }, blurb: '+10% emergency delivery success. Insulation takes 15 cargo space.' },
      cabins: { name: 'Passenger cabins', price: 22000, effects: { cargo: -40, success_Passenger: 8 }, blurb: '+8% passenger success, less cargo.' },
      ...OUTER_SHIP_PARTS.hold,
      bonded: { name:'Customs vault',price:19500,effects:{cargo:-12},blurb:'Cuts bonded duties by 40% with power and a sound cargo bay. Costs 12 hold space.' },
      baffled: { name:'Baffled lockers',price:32800,effects:{cargo:-24},blurb:'Reduces inspection risk by 9 points. Needs power and 50% bay condition. Costs 24 hold space.' }
    }
  },
  armor: {
    label: 'Armour',
    options: {
      light: { name: 'Light plating', price: 0, effects: { damageMult: 1.15, speedMult: 1.03 }, blurb: '15% more hull damage, 3% faster.' },
      standard: { name: 'Standard plating', price: 15000, effects: {}, blurb: 'Yard standard.' },
      heavy: { name: 'Heavy plating', price: 42000, effects: { damageMult: 0.75, speedMult: 0.95 }, blurb: '25% less hull damage, 5% slower.' },
      spaced: { name: 'Spaced armour', price: 35000, effects: { cargo: -12, speedMult: 0.97 }, blurb: 'Excellent against missile blasts and fragments. Takes twelve units of cargo space.' },
      reactive: { name: 'Electrified reactive plates', price: 52000, effects: { fuelUseMult: 1.08 }, blurb: 'Powered plates help disperse magnetically guided penetrators while the reactor is healthy. Adds 8% fuel use.' },
      grounded: { name: 'Insulated service plating', price: 38000, yard: 'halvorsen-deep',
        clearance: { faction: 'consortium', standing: 46, reputation: 38 }, effects: { cargo: -7, incidentMult: 0.95 },
        blurb: 'Protects compartments against electrical interference. Moderate protection against conventional fire.' },
      laminate: { name: 'Rill laminate armour', yard: 'vane-chain-keel', price: 43000, effects: { cargo: -9, speedMult: 0.96 }, blurb: 'Better against kinetic and penetrator hits. Added layers take cargo room and perform poorly against blast.' },
      ablative: { name: 'Blast-shedding armour', yard: 'brine-march-flag', price: 48000, effects: { cargo: -13, fuelUseMult: 1.04 }, blurb: 'Strong against blast, especially missiles. Penetrating fire gets through more easily.' }
    }
  },
  sensors: {
    label: 'Sensors',
    options: {
      basic: { name: 'Basic sensors', price: 0, effects: { success_Survey: -4 }, blurb: 'Enough to dock. Weak at survey work and short-sighted on the lanes.' },
      nav: { name: 'Navigation suite', price: 18000, effects: { success_Survey: 6, fuelUseMult: 0.95, scan: 10 }, blurb: '+6% survey success, 5% less fuel, sharper forecasts.' },
      passive: { name: 'Ninefold passive array', yard: 'drift-anchor', price: 46000, effects: { success_Survey: 9, success_Scouting: 8, scan: 24 }, blurb: '+9% survey and +8% scouting success, with a longer forecast range.' },
      array: { name: 'Survey array', price: 40000, effects: { success_Survey: 14, eventCheck: 3, incidentMult: 0.9, scan: 22 }, blurb: '+14% survey success, better event checks, fewer incidents, the best forecasts.' },
      ...OUTER_SHIP_PARTS.sensors
    }
  },
  hardpoints: {
    label: 'Hardpoints',
    options: {
      none: { name: 'No weapons', price: 0, effects: {}, noWeapons: true, blurb: 'No weapons bay: escort jobs are off the table.' },
      light: { name: 'Autocannon turret', price: 16000, effects: {}, blurb: 'Enough to take escort work.' },
      heavy: { name: 'Twin autocannons', price: 46000, effects: { success_Escort: 10, eventCheck: 2 }, blurb: '+10% escort success. Strongest up close.' },
      rail: { name: 'Railgun battery', price: 58000, effects: { cargo: -10, fuelUseMult: 1.06, success_Escort: 8 }, blurb: 'Accurate at stand-off range. Its power hardware takes space and fuel.' },
      missiles: { name: 'Guided missile rack', price: 51000, missiles: 4, effects: { cargo: -16, success_Escort: 6 }, blurb: 'Four strong long-range volleys. Jammers and screening can spoil the guidance. A small gun covers an empty rack or close quarters.' },
      needle: { name: 'Light rail mount', yard: 'vane-chain-keel', weapon: 'rail', price: 36000, effects: { cargo: -6, success_Escort: 4 }, blurb: 'Long-range accuracy at lower power demand and lower striking strength than a full rail battery.' },
      rackBank: { name: 'Extended missile magazine', yard: 'brine-march-flag', missiles: 7, price: 63000, effects: { cargo: -27, success_Escort: 7 }, blurb: 'Seven guided volleys. Extra magazines take hold space. Empty racks fall back to a light gun.' },
      screen: { name: 'Defence autocannons', yard: 'brine-march-listen', pointDefense: 0.76, price: 39500, effects: { cargo: -4, success_Escort: 5 }, blurb: 'Reduces incoming missile damage with working weapons and reactor. Light direct fire.' },
      pulse: { name: 'Disruption canister rack', yard: 'arclight-yard', missiles: 3, weapon: 'pulse', price: 55000,
        clearance: { faction: 'union', standing: 58, reputation: 55 }, effects: { cargo: -20 },
        blurb: 'Three stand-off disruption volleys. Disables ship systems with light hull damage. Insulated plating reduces its effect.' },
      ...OUTER_SHIP_PARTS.hardpoints
    }
  },
  mission: {
    label: 'Mission bay',
    options: {
      empty: { name: 'General storage', price: 0, effects: {}, blurb: 'Leave the bay clear and keep the full hold.' },
      probes: { name: 'Survey probe rack', price: 18000, effects: { cargo: -10, success_Scouting: 4 }, blurb: 'Four expendable probes, or six on a tender. Take a fix without burning survey fuel.' },
      lab: { name: 'Field laboratory', price: 34000, effects: { cargo: -22, success_Survey: 8, success_Prospecting: 6 }, blurb: 'Runs fleet research when the sensors are working. Costs 22 cargo space.' },
      drones: { name: 'Multi-role drone bay', price: 46000, effects: { cargo: -32 }, blurb: 'Deploy uncrewed strike, screen, repair or mining sorties from one pool of stores. Flight tenders carry more.' },
      towWinch: { name: 'Recovery winch', price: 22000, effects: { cargo: -12, towCapacity: 2 }, blurb: 'Tow light hulls. Recovery tractors and heavy frames can pull more.' },
      heavyTow: { name: 'Heavy recovery rig', yard: 'breakwater-hook', price: 42000, effects: { cargo: -25, towCapacity: 3 }, blurb: 'For heavy prizes on a tractor or heavy frame. Requires a working drive and reactor under load.' },
      jammer: { name: 'Electronic warfare bay', price: 32000, effects: { cargo: -15 }, blurb: 'Spoils incoming guided missiles while sensors are working. Adds no protection against direct fire.' },
      infirmary: { name: 'Infirmary', price: 25000, effects: { cargo: -18, healMult: 1.24, injuryMult: 0.94 },
        blurb: 'A dedicated treatment room with recovery bunks. Takes 18 cargo spaces and extra power.' },
      deck: { name: 'Compact craft deck', price: 35000, effects: { cargo: -42 }, blurb: 'A launch and recovery rack for one small craft on a tier 3 or larger hull.' }
    }
  },
  quarters: {
    label: 'Quarters',
    options: {
      bunks: { name: 'Bunk rooms', price: 0, effects: { fatigueMult: 1.08 }, stats: { maxCrew: 2 }, blurb: '+2 bunks, crew tire 8% faster.' },
      standard: { name: 'Standard quarters', price: 10000, effects: {}, blurb: 'A door that closes.' },
      comfort: { name: 'Comfort quarters', price: 28000, effects: { fatigueMult: 0.88, success_Passenger: 4 }, stats: { maxCrew: -1 }, blurb: 'Crew tire 12% slower, passengers notice. One fewer bunk.' },
      ...OUTER_SHIP_PARTS.quarters
    }
  }
};

export const COMPONENT_SLOTS = Object.keys(COMPONENTS);

// Named classes: yard presets in the designer, and what turns up used.
export const SHIP_CLASSES = {
  garrison: { name: 'Garrison deck cruiser', maker: 'Arclight Patrol Yard', yard: FRAMES.cruiser.yard,
    design: { frame: 'cruiser', drive: 'standard', hold: 'standard', armor: 'spaced', sensors: 'nav', hardpoints: 'missiles', mission: 'drones', quarters: 'standard' },
    blurb: 'A cruiser with three compact craft racks and a multirole drone bay.' },
  anvil: { name: 'Anvil-class battleship', maker: 'Halvorsen Consortium Yards', yard: FRAMES.line.yard,
    design: { frame: 'line', drive: 'standard', hold: 'standard', armor: 'grounded', sensors: 'nav', hardpoints: 'rail', mission: 'jammer', quarters: 'standard' },
    blurb: 'A large crew, heavy rail battery and a protected command deck.' },
  ternwing: { name: 'Ternwing drone tender', maker: 'Canaan Orbital Works', design: { frame: 'flight', drive: 'standard', hold: 'standard', armor: 'spaced', sensors: 'nav', hardpoints: 'light', mission: 'drones', quarters: 'standard' }, blurb: 'An auxiliary carrier with compact fighters and a deep magazine for uncrewed sorties.', customOnly: true },
  mothlight: { name: 'Mothlight fleet carrier', maker: 'Canaan Orbital Works', yard: FRAMES.carrier.yard, design: { frame: 'carrier', drive: 'standard', hold: 'standard', armor: 'spaced', sensors: 'nav', hardpoints: 'light', mission: 'empty', quarters: 'standard' }, blurb: 'A long-haul capital ship with four racks and dedicated recovery crews.' },
  beacon: { name: 'Beacon research ship', maker: 'Kejik Survey Office', design: { frame: 'light', drive: 'economy', hold: 'standard', armor: 'standard', sensors: 'array', hardpoints: 'none', mission: 'lab', quarters: 'standard' }, blurb: 'A quiet, economical laboratory ship with a survey array.', customOnly: true },
  breakwater: { name: 'Breakwater fleet escort', maker: 'Kestral Defense Yards', design: { frame: 'medium', reactor: 'auxiliary', drive: 'standard', hold: 'standard', armor: 'reactive', sensors: 'nav', hardpoints: 'rail', mission: 'jammer', quarters: 'standard' }, blurb: 'A railgun escort with powered plating and a guidance jammer.', customOnly: true },
  kestrel: { name: 'Kestrel-class courier', maker: 'Aster Reach Labs', design: { frame: 'light', drive: 'sprint', hold: 'standard', armor: 'light', sensors: 'nav', hardpoints: 'none', quarters: 'standard' }, blurb: 'Fast, light and thirsty. Built for rush jobs.' },
  pathfinder: { name: 'Pathfinder survey ship', maker: 'Kejik Survey Office', design: { frame: 'light', drive: 'economy', hold: 'standard', armor: 'standard', sensors: 'array', hardpoints: 'none', quarters: 'comfort' }, blurb: 'Long legs, good eyes. Blackline survey crews swear by them.' },
  warden: { name: 'Warden-class frigate', maker: 'Kestral Defense Yards', design: { frame: 'medium', drive: 'standard', hold: 'standard', armor: 'heavy', sensors: 'basic', hardpoints: 'heavy', quarters: 'bunks' }, blurb: 'A retired patrol hull. Made for escort work.' },
  concord: { name: 'Concord liner', maker: 'Vesta Shipwrights', design: { frame: 'medium', drive: 'standard', hold: 'cabins', armor: 'standard', sensors: 'nav', hardpoints: 'light', quarters: 'comfort' }, blurb: 'Passenger service with real beds.' },
  mule: { name: 'Mule-class hauler', maker: 'Vega Heavyworks', design: { frame: 'heavy', drive: 'economy', hold: 'expanded', armor: 'standard', sensors: 'basic', hardpoints: 'light', quarters: 'bunks' }, blurb: 'Slow, ugly and profitable.' },
  bastion: { name: 'Bastion armed freighter', maker: 'Vega Heavyworks', design: { frame: 'heavy', drive: 'standard', hold: 'standard', armor: 'heavy', sensors: 'nav', hardpoints: 'heavy', quarters: 'standard' }, blurb: 'Freight that can look after itself.' },
  wayfarer: { name: 'Wayfarer packet ferry', maker: 'Penny Ferry Cooperative', yard: 'penny-ferry', design: { frame: 'ferry', drive: 'economy', hold: 'cabins', armor: 'standard', sensors: 'nav', hardpoints: 'light', quarters: 'comfort' }, blurb: 'A small passenger boat for thin routes and short payrolls.' },
  baseline: { name: 'Baseline survey tender', maker: 'Drift Anchor Survey Yard', yard: 'drift-anchor', design: { frame: 'tender', drive: 'economy', hold: 'standard', armor: 'standard', sensors: 'passive', hardpoints: 'light', quarters: 'standard' }, blurb: 'Long legs and passive sensors. Built for survey work far from fuel.' },
  leviathan: { name: 'Leviathan bulk carrier', maker: 'Canaan Orbital Works', design: { frame: 'bulk', drive: 'economy', hold: 'expanded', armor: 'standard', sensors: 'nav', hardpoints: 'light', quarters: 'bunks' }, blurb: 'A Reach bulk freighter for the heaviest commercial loads.' },
  ...OUTER_SHIP_CLASSES
};

// Quirks a used ship can come with. Older hulls lean to the bad ones.
export const USED_QUIRKS_GOOD = ['Reliable armor', 'Excellent navigation suite', 'High sprint speed'];
export const USED_QUIRKS_BAD = ['Maintenance hungry', 'Slow acceleration', 'Tight berthing', 'Fragile frame', 'Legacy targeting bus'];

// Name pieces for used ships already on the register.
export const SHIP_NAME_PARTS = {
  first: ['Quiet', 'Long', 'Iron', 'Salt', 'Patient', 'Lucky', 'Second', 'Hollow', 'Bright', 'Old', 'Stubborn', 'Far'],
  second: ['Harbor', 'Margin', 'Tally', 'Promise', 'Errand', 'Lantern', 'Meridian', 'Ledger', 'Comet', 'Anchor', 'Courage', 'Wake']
};

export const SHIPYARD_RULES = {
  downPayment: 0.1,      // the bank wants 10% of the price in cash or trade-in equity
  orderDeposit: 0.1,     // non-refundable share paid when a build is ordered
  cancelRefund: 0.5,     // share of the deposit returned if you cancel
  maxStrikesToFinance: 1, // more missed payments than this and the bank won't lend
  tradeInShare: 0.6,     // trade-in value as a share of the hull's book value
  moduleResale: 0.5,     // modules sell for half what they cost
  listingsPerYard: 3,
  marketRefreshDays: 30
};

// Running more than one ship. You fly the flagship; each fleet ship has a
// hired captain who works under your standing orders.
export const FLEET_RULES = {
  maxShips: TASK_FLEET_RULES.basicHullLimit - 1,
  brokerFee: 120, extraOffers: 6,
  offersPerDay: 3,        // brokers' jobs a fleet captain looks at each day in port
  idleDaysBeforeMoving: 4, // days without a suitable job before the captain tries the next station
  leaveFatigue: 55,       // average fatigue at which a captain pays for shore leave
  cashReserve: 5000,      // captains don't spend company money on extras below this balance
  repShare: 0.5,          // fleet jobs move company reputation half as much as yours
  reportsKept: 30,
  severanceDays: 3,       // wages paid to fleet crew laid off when their ship is sold, as for your own crew
  // Radio calls from fleet captains (data/fleetCalls.js)
  callChance: 0.025,      // daily chance per fleet ship with a captain, outside the cooldown
  callCooldown: 14,       // days between calls from the same ship
  trustStart: 50,         // a new captain's trust in you
  trustedAt: 70,          // trusted captains run their ship a little better (+3% job odds)
  resignAt: 15,           // a captain whose trust falls this low resigns at the next port
  memoriesKept: 8,        // lines kept in each captain's record
  followUpExpiry: 60      // a follow-up call that can't happen this many days after it's due is dropped
};
