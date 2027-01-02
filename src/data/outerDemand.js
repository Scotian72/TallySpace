// The supplier, customer and each input address are actual markets. Roles in a
// corridor identify the incumbent, a local substitute and a third bidder.
import {corridors} from './cluster.js';
const corridor = (id, region, from, to, good, market, input, firms) =>
  ({ id, region, from, to, good, ...market, input, firms });

export const OUTER_CORRIDORS = [
  corridor('loam', 'loam-crown', 'loam-crown-barley', 'loam-crown-graft', 'food',
    { qty: 32, starts: 19, broker: 'Graft Provisioning Office', reserve: 24000, base: 6800, draw: 4, produce: 5, incomePerUnit: 325 },
    { source: 'basalt', good: 'water', use: 'Spine coolant water keeps Barley’s nutrient vats in service.' },
    [
      ['crown-field-freight', 'Crown Field Freight', 'regional', 'Grain and farm haulage', 'loam-crown-barley'],
      ['barley-cartage', 'Barley Cartage Cooperative', 'local', 'Short-haul provisions', 'loam-crown-graft'],
      ['verdant-service', 'Verdant Service Lines', 'interregional', 'Farm supply across several regions', 'loam-crown-bushel']
    ]),
  corridor('basalt', 'basalt-reaches', 'basalt-reaches-rill', 'basalt-reaches-spine', 'parts',
    { qty: 32, starts: 23, broker: 'Spine Maintenance Board', reserve: 29000, base: 7600, draw: 4, produce: 5, incomePerUnit: 415 },
    { source: 'mirror', good: 'water', use: 'Basin Lip carries clean quench water for the Rill foundries.' },
    [
      ['rill-foundry-carriers', 'Rill Foundry Carriers', 'interregional', 'Foundry output and fuel-stop freight', 'basalt-reaches-rill'],
      ['spine-cartage', 'Spine Bunk Cartage', 'local', 'Local engineering supplies', 'basalt-reaches-spine'],
      ['cairn-transit', 'Cairn Engineering Transit', 'regional', 'Parts and industrial machinery', 'basalt-reaches-anvil']
    ]),
  corridor('mirror', 'mirror-basin', 'mirror-basin-facet', 'mirror-basin-lip', 'parts',
    { qty: 28, starts: 28, broker: 'Basin Lip Repair Board', reserve: 26000, base: 7400, draw: 3, produce: 4, incomePerUnit: 470 },
    { source: 'fens', good: 'food', use: 'Rush Weir rations keep the instrument line staffed through the long watch.' },
    [
      ['facet-instrument-carriage', 'Facet Instrument Carriage', 'regional', 'Instrument crates and research freight', 'mirror-basin-facet'],
      ['lip-relay-haulers', 'Lip Relay Haulers', 'local', 'Emergency dock and relay parts', 'mirror-basin-lip'],
      ['northglass-logistics', 'Northglass Logistics', 'interregional', 'Cold-region freight and convoy work', 'mirror-basin-lattice']
    ]),
  corridor('fens', 'anchor-fens', 'anchor-fens-rope', 'anchor-fens-rush', 'parts',
    { qty: 30, starts: 17, broker: 'Rush Floodworks Dispatch', reserve: 26000, base: 7600, draw: 4, produce: 5, incomePerUnit: 400 },
    { source: 'winter', good: 'medicine', use: 'Blanket Ward medicines keep the tether repair shifts open.' },
    [
      ['rope-cargo', 'Rope Cargo Collective', 'regional', 'Tethers, pump parts and rigging', 'anchor-fens-rope'],
      ['rush-dock-coasters', 'Rush Dock Coasters', 'local', 'Maintenance and food freight', 'anchor-fens-rush'],
      ['moorline-carriers', 'Moorline Carriers', 'interregional', 'Barge contracts and protected freight', 'anchor-fens-fender']
    ]),
  corridor('signal', 'signal-reach', 'signal-reach-watch', 'signal-reach-dial', 'parts',
    { qty: 30, starts: 24, broker: 'Dial Relay Stores', reserve: 28000, base: 7600, draw: 4, produce: 5, incomePerUnit: 405 },
    { source: 'mirror', good: 'water', use: 'Basin water replenishes the Watch’s component processing tanks.' },
    [
      ['watch-supply', 'Watch Supply Flotilla', 'regional', 'Relay spares and consignment loads', 'signal-reach-watch'],
      ['dial-shuttle-works', 'Dial Shuttle Works', 'local', 'Receiver freight and repair runs', 'signal-reach-dial'],
      ['relay-circuit-carriers', 'Relay Circuit Carriers', 'interregional', 'Communications supply across the outer ports', 'signal-reach-cable']
    ]),
  corridor('winter', 'winter-span', 'winter-span-hearth', 'winter-span-blanket', 'parts',
    { qty: 30, starts: 25, broker: 'Blanket Ward Winter Stores', reserve: 31000, base: 8200, draw: 4, produce: 5, incomePerUnit: 440 },
    { source: 'vesta', good: 'food', use: 'Vesta rations keep extra maintenance workers at Hearth during the cold months.' },
    [
      ['hearth-convoy-board', 'Hearth Convoy Board', 'interregional', 'Winter supplies and heavy convoy freight', 'winter-span-hearth'],
      ['blanket-carriage', 'Blanket Ward Carriage', 'local', 'Rescue stores and dock supplies', 'winter-span-blanket'],
      ['long-night-mercantile', 'Long Night Mercantile', 'regional', 'Remote depot freight', 'winter-span-pole']
    ]),
  corridor('juniper', 'juniper-sound', 'juniper-sound-school', 'juniper-sound-post', 'food',
    { qty: 28, starts: 21, broker: 'Good Post Canteen Stores', reserve: 24000, base: 7200, draw: 3, produce: 4, incomePerUnit: 415 },
    { source: 'terminus', good: 'parts', use: 'Bridge replacement seals keep Hartsail’s food stores sealed under vacuum.' },
    [
      ['hartsail-pantry', 'Hartsail Pantry Line', 'regional', 'Food and training-station provisions', 'juniper-sound-school'],
      ['postside-freight', 'Postside Local Freight', 'local', 'Short-haul hospital provisions', 'juniper-sound-post'],
      ['juniper-provision-transfer', 'Juniper Provision and Transfer', 'interregional', 'Canteen and clinic supply', 'juniper-sound-pine']
    ]),
  corridor('choir', 'iron-choir', 'iron-choir-mouth', 'iron-choir-keel', 'metals',
    { qty: 36, starts: 29, broker: 'Bent Keel Plate and Repair Board', reserve: 32000, base: 8500, draw: 4, produce: 6, incomePerUnit: 430 },
    { source: 'loam', good: 'medicine', use: 'Graft House clinic shipments keep the Mouth’s foundry crews working.' },
    [
      ['choir-plate-carriers', 'Choir Bar and Plate', 'interregional', 'Plate steel and metals freight', 'iron-choir-mouth'],
      ['keel-slip-freight', 'Keel Slip Freight', 'local', 'Salvage dock cartage', 'iron-choir-keel'],
      ['rivet-mutual', 'Rivet Mutual Carrier', 'regional', 'Shipyard and breaker supplies', 'iron-choir-brace']
    ]),
  corridor('gloam', 'gloam-tract', 'gloam-tract-eye', 'gloam-tract-lee', 'parts',
    { qty: 28, starts: 33, broker: 'Lee Scatter Repair Stores', reserve: 30000, base: 8600, draw: 3, produce: 4, incomePerUnit: 520 },
    { source: 'juniper', good: 'medicine', use: 'Good Post clinics keep Black Eye’s remote workshops supplied.' },
    [
      ['black-eye-freight', 'Black Eye Freight', 'regional', 'Survey repair and replacement parts', 'gloam-tract-eye'],
      ['lee-dock-senders', 'Lee Dock Senders', 'local', 'Breakers’ freight and local stores', 'gloam-tract-lee'],
      ['lantern-works-shipping', 'Lantern Works Shipping', 'interregional', 'Protected industrial freight', 'gloam-tract-candle']
    ]),
  corridor('terminus', 'blue-terminus', 'blue-terminus-proof', 'blue-terminus-bridge', 'metals',
    { qty: 34, starts: 37, broker: 'Far Bridge Frame Works', reserve: 33000, base: 8800, draw: 4, produce: 5, incomePerUnit: 490 },
    { source: 'choir', good: 'parts', use: 'Bent Keel sends drive parts for the presses and gantries at Last Proof.' },
    [
      ['proof-hall-metals', 'Proof Hall Metals Line', 'regional', 'Heavy metals and dock steel', 'blue-terminus-proof'],
      ['bridge-gantry-cartage', 'Bridge Gantry Cartage', 'local', 'Far-range yard cartage', 'blue-terminus-bridge'],
      ['final-marker-freight', 'Final Marker Industrial Freight', 'interregional', 'Remote steel and recovery freight', 'blue-terminus-wick']
    ]),
  corridor('brine', 'brine-march', 'brine-march-tide', 'brine-march-listen', 'medicine',
    { qty: 22, starts: 26, broker: 'Listening House Field Stores', reserve: 29000, base: 7200, draw: 3, produce: 4, incomePerUnit: 470 },
    { source: 'mirror', good: 'water', use: 'Basin Lip water supplies the clinic workshops at Tidewatch.' },
    [
      ['tidewatch-carriage', 'Tidewatch Carriage', 'regional', 'Clinic freight and cold-chain haulage', 'brine-march-tide'],
      ['baffle-dispatch', 'Baffle Local Dispatch', 'local', 'Workshop and relief cargo', 'brine-march-baffle'],
      ['highwater-coop', 'Highwater Convoy Cooperative', 'interregional', 'Medical freight and remote duty', 'brine-march-lock']
    ]),
  corridor('vane', 'vane-chain', 'vane-chain-press', 'vane-chain-keel', 'metals',
    { qty: 32, starts: 30, broker: 'Keel Lantern Plate Desk', reserve: 32000, base: 8100, draw: 4, produce: 5, incomePerUnit: 440 },
    { source: 'basalt', good: 'water', use: 'Cinder Spine coolant keeps the Crown Press rolls turning.' },
    [
      ['crown-press-freight', 'Crown Press Freight', 'regional', 'Industrial freight and escort', 'vane-chain-press'],
      ['shear-shuttle', 'Shear Shuttle Board', 'local', 'Local mine and yard carriage', 'vane-chain-shear'],
      ['vane-independent', 'Vane Independent Dispatch', 'interregional', 'Plate transport and provision runs', 'vane-chain-keel']
    ]),
  corridor('breakwater', 'breakwater', 'breakwater-kettle', 'breakwater-truce', 'water',
    { qty: 34, starts: 12, broker: 'Truce Ward Water Office', reserve: 31000, base: 8500, draw: 4, produce: 5, incomePerUnit: 410 },
    { source: 'vane', good: 'parts', use: 'Keel Lantern replacement seals keep the water plant’s pressure system working.' },
    [
      ['kettle-water-carriers', 'Kettle Water Carriers', 'regional', 'Tank freight and refinery supplies', 'breakwater-kettle'],
      ['truce-relief-launches', 'Truce Relief Launches', 'local', 'Medical and household supplies', 'breakwater-truce'],
      ['breakwater-bonded-line', 'Breakwater Bonded Line', 'interregional', 'Commercial freight and relief convoys', 'breakwater-bond']
    ]),
  ...corridors
];

export const OUTER_DEMAND_ROUTES = OUTER_CORRIDORS.map(({ input, firms, ...route }) => ({
  ...route, carrier: firms[0][1], reliefCarrier: firms[1][1], entrant: firms[2][1],
  carrierTiers: firms.map(([, , tier]) => tier)
}));

export const OUTER_DEMAND_CONNECTIONS = Object.fromEntries(OUTER_CORRIDORS.map(({ id, input }) => [id, input]));
export const OUTER_CARRIER_KEYS = OUTER_CORRIDORS.map(({ id, firms }) => [id, firms.map(([company]) => company)]);
export const OUTER_CARRIER_COMPANIES = OUTER_CORRIDORS.flatMap(({ region, firms }) => firms.map(([id, name, tier, industry, home]) => ({
  id, name, tier, industry, home, regions: [region], types: ['Freight', 'Escort']
})));
