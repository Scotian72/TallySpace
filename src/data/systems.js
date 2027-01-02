// Stations by region. The Reach and Shoals form the core of the atlas.
// x/y place each station on its region's map (viewBox 600 x 380).
// dockFee is charged per day while docked; yard systems sell ship modules.
import { FRONTIER_STATIONS, FRONTIER_LANES } from './frontierChart.js';
import { GATES } from './regions.js';

const core = [
  {
    id: 'new-canaan',
    name: 'New Canaan Station',
    short: 'New Canaan',
    x: 110, y: 190,
    security: 90,
    fuelPrice: 62,
    repairCostModifier: 0.85,
    dockFee: 60,
    yard: true,
    region: 'reach',
    contractBias: 'Freight',
    description: 'Safe hub with reliable docks, steady recruitment, and low-risk contracts. Your bank, The Forge, keeps an office on the concourse.',
    connectedSystems: ['kejik-gate', 'arclight-yard', 'vesta-ring']
  },
  {
    id: 'kejik-gate',
    name: 'Kejik Gate Terminal',
    short: 'Kejik Gate',
    x: 275, y: 92,
    security: 75,
    fuelPrice: 85,
    repairCostModifier: 1.15,
    dockFee: 95,
    yard: false,
    region: 'reach',
    contractBias: 'Passenger',
    description: 'Major jump gate with heavy traffic, strict customs, and expensive tariffs. Passenger lines pay well for a clean ship. The gate itself leads to the Ferrous Shoals, for anyone with a transit licence.',
    connectedSystems: ['new-canaan', 'hollow-drift', 'blackline-expanse', 'lantern-gate']
  },
  {
    id: 'arclight-yard',
    name: 'Arclight Yard',
    short: 'Arclight',
    x: 250, y: 222,
    security: 65,
    fuelPrice: 70,
    repairCostModifier: 0.75,
    dockFee: 50,
    yard: true,
    region: 'reach',
    contractBias: 'Salvage Lead',
    description: 'Industrial yard known for used parts, rough crews, and salvage leads. The cheapest repairs and the best module stock in the Reach.',
    connectedSystems: ['new-canaan', 'hollow-drift']
  },
  {
    id: 'hollow-drift',
    name: 'Hollow Drift',
    short: 'Hollow Drift',
    x: 425, y: 255,
    security: 35,
    fuelPrice: 78,
    repairCostModifier: 1.3,
    dockFee: 70,
    yard: false,
    region: 'reach',
    contractBias: 'Escort',
    description: 'Dangerous frontier lane where escorts and salvage pay well if you survive. Every route in the Reach crosses here.',
    connectedSystems: ['arclight-yard', 'kejik-gate', 'vesta-ring', 'blackline-expanse']
  },
  {
    id: 'vesta-ring',
    name: 'Vesta Agricultural Ring',
    short: 'Vesta Ring',
    x: 205, y: 325,
    security: 45,
    fuelPrice: 66,
    repairCostModifier: 1,
    dockFee: 55,
    yard: false,
    region: 'reach',
    contractBias: 'Freight',
    description: 'Farm habitats with heavy food and passenger traffic under growing piracy pressure.',
    connectedSystems: ['new-canaan', 'hollow-drift']
  },
  {
    id: 'blackline-expanse',
    name: 'Blackline Expanse',
    short: 'Blackline',
    x: 505, y: 92,
    security: 20,
    fuelPrice: 92,
    repairCostModifier: 1.45,
    dockFee: 40,
    yard: false,
    region: 'reach',
    contractBias: 'Survey',
    description: 'Unstable deep-space region with high-risk, high-reward survey work. Nobody comes out here by accident.',
    connectedSystems: ['kejik-gate', 'hollow-drift']
  },
  // ---------------------------------------------------- the Ferrous Shoals
  {
    id: 'lantern-gate',
    name: 'Lantern Gate',
    short: 'Lantern Gate',
    x: 100, y: 150,
    security: 70,
    fuelPrice: 88,
    repairCostModifier: 1.2,
    dockFee: 90,
    yard: false,
    region: 'shoals',
    contractBias: 'Passenger',
    description: 'The far end of the Kejik gate: a customs ring, a transit hostel full of colonists, and a beacon you can see from anywhere in the Shoals.',
    connectedSystems: ['halvorsen-deep', 'saltmarsh', 'kejik-gate']
  },
  {
    id: 'halvorsen-deep',
    name: 'Halvorsen Deep',
    short: 'Halvorsen',
    x: 260, y: 92,
    security: 80,
    fuelPrice: 74,
    repairCostModifier: 0.8,
    dockFee: 80,
    yard: true,
    region: 'shoals',
    contractBias: 'Freight',
    description: 'Headquarters of the Halvorsen Consortium, which owns the ore, the refinery contracts and most of the patrol cutters in the Shoals. A big yard, clean docks and long memories.',
    connectedSystems: ['lantern-gate', 'copperhead', 'pale-reef']
  },
  {
    id: 'saltmarsh',
    name: 'Saltmarsh Colony',
    short: 'Saltmarsh',
    x: 215, y: 300,
    security: 50,
    fuelPrice: 66,
    repairCostModifier: 1.05,
    dockFee: 45,
    yard: false,
    region: 'shoals',
    contractBias: 'Passenger',
    description: 'A farming colony on a cold moon, three generations old. Short of everything except people willing to work, and grateful to carriers who show up.',
    connectedSystems: ['lantern-gate', 'copperhead']
  },
  {
    id: 'copperhead',
    name: 'Copperhead Refinery',
    short: 'Copperhead',
    x: 385, y: 228,
    security: 40,
    fuelPrice: 56,
    repairCostModifier: 1.1,
    dockFee: 55,
    yard: false,
    region: 'shoals',
    contractBias: 'Freight',
    description: 'An independent refinery the Consortium hasn\'t bought yet. The cheapest fuel on either side of the gate, ore barges at every berth, and claim disputes settled in the bar.',
    connectedSystems: ['halvorsen-deep', 'saltmarsh', 'pale-reef', 'wrens-edge']
  },
  {
    id: 'pale-reef',
    name: 'The Pale Reef',
    short: 'Pale Reef',
    x: 478, y: 96,
    security: 25,
    fuelPrice: 96,
    repairCostModifier: 1.5,
    dockFee: 35,
    yard: false,
    region: 'shoals',
    contractBias: 'Salvage Lead',
    description: 'The wreck field of the first colony fleet, ninety years dead. Salvage crews, scavengers and the families who still come looking for names.',
    connectedSystems: ['halvorsen-deep', 'copperhead', 'wrens-edge']
  },
  {
    id: 'wrens-edge',
    name: "Wren's Edge",
    short: "Wren's Edge",
    x: 528, y: 300,
    security: 15,
    fuelPrice: 104,
    repairCostModifier: 1.6,
    dockFee: 30,
    yard: false,
    region: 'shoals',
    contractBias: 'Survey',
    description: 'A survey outpost at the edge of the charts. Prospectors pay well for anyone who will fly further out, and nobody asks where you came from.',
    connectedSystems: ['copperhead', 'pale-reef']
  }
];

import {seats} from './communities.js';
const assigned=new Map();
function colony(region){
  const n=(assigned.get(region)??0)+1;
  assigned.set(region,n);
  const name=seats[region]?.[n];
  return name?{settledWorld:name,government:seats[region][0]}:{};
}
const links = new Map();
for (const [from, to] of FRONTIER_LANES) {
  links.set(from, [...(links.get(from) ?? []), to]);
  links.set(to, [...(links.get(to) ?? []), from]);
}
export const systems = [...core, ...FRONTIER_STATIONS].map((system) => ({
  ...system, ...colony(system.region), connectedSystems: [...(system.connectedSystems ?? []), ...(links.get(system.id) ?? [])]
}));
export const systemById = Object.fromEntries(systems.map((system) => [system.id, system]));

export const systemsIn = (region) => systems.filter((sys) => sys.region === region);
const gatesByLane = new Map(GATES.flatMap((gate) => [[gate.a + '|' + gate.b, gate], [gate.b + '|' + gate.a, gate]]));

// Days to fly a lane between two neighbouring systems (1–3), from map distance.
// Gate corridors can have different transit lengths.
export function laneDays(from, to) {
  if (from.region !== to.region) return gatesByLane.get(from.id + '|' + to.id)?.days ?? 1;
  const dist = Math.hypot(from.x - to.x, from.y - to.y);
  return Math.max(1, Math.min(3, Math.round(dist / 110)));
}
