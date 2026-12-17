// Regions: clusters of stations, each on its own map, joined by jump gates.
// The Tally Reach is where every career starts. The Ferrous Shoals lie
// beyond Kejik Gate: a mining frontier that pays better and forgives less.
import { CONTACT_REGIONS, FRONTIER, FRONTIER_GATES, OUTER_REGIONS, UNCHARTED_REGIONS } from './frontierChart.js';

export const CORE_REGIONS = ['reach', 'shoals'];

export const REGIONS = {
  reach: {
    id: 'reach',
    name: 'The Tally Reach',
    short: 'The Reach',
    atlas: [8, 49],
    payMult: 1,
    blurb: 'Six stations on eight lanes. Canaan Mutual\'s home ground, Marrow Line\'s too.',
    description: 'Where every career starts: a safe hub at New Canaan, a busy gate at Kejik, cheap repairs at Arclight and a frontier that gets rougher the further east you fly.',
    nebula: ['#7c3aed', '#0ea5e9']
  },
  shoals: {
    id: 'shoals',
    name: 'The Ferrous Shoals',
    short: 'The Shoals',
    atlas: [20, 49],
    payMult: 1.15,
    startStanding: 25,
    blurb: 'Six stations beyond Kejik Gate. Ore, colonists and wrecks; 15% better pay.',
    description: 'A mining frontier run, more or less, by the Halvorsen Consortium. Work here pays about 15% more than in the Reach, fuel is dear outside the refinery, and nobody beyond the gate knows your name yet.',
    nebula: ['#b45309', '#0f766e']
  },
  ...Object.fromEntries([...FRONTIER, ...CONTACT_REGIONS, ...OUTER_REGIONS, ...UNCHARTED_REGIONS].map(({ stations, areas, lanes, ...region }) => [region.id, region]))
};

export const REGIONAL_WORK = {
  pilgrim: { types: ['Passenger', 'Emergency Delivery'], rate: 1.18, broker: 'Ferry and clinic network' },
  longward: { types: ['Survey', 'Scouting'], rate: 1.24, broker: 'Longward survey offices' },
  'tessaran-roads': { types: ['Freight', 'Salvage Lead'], rate: 1.16, broker: 'Tessaran yard and exchange' },
  ...Object.fromEntries(OUTER_REGIONS.map(({ id, work }) => [id, work]))
};

// Jump gates. `portal` places the gate's exit on each side's map.
export const GATES = [
  {
    id: 'kejik-lantern',
    a: 'kejik-gate',
    b: 'lantern-gate',
    days: 1,
    authority: 'Kejik Gate Authority',
    portal: {
      'kejik-gate': { x: 345, y: 26, label: 'Gate to the Shoals' },
      'lantern-gate': { x: 28, y: 64, label: 'Gate to the Reach' }
    }
  },
  ...FRONTIER_GATES
];

export const GATE_RULES = {
  licencePrice: 30000,   // one licence covers every ship in the company
  licenceMinRep: 30,     // the Authority won't license an unknown outfit
  tollBase: 250,         // per jump, times the hull's contract scale
  shoalsGateStanding: 30 // Lantern Gate knows gate traffic a little
};
