// The Tally Reach: six systems on a small lane network.
// x/y place each system on the sector map (viewBox 600 x 380).
// dockFee is charged per day while docked; yard systems sell ship modules.
export const systems = [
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
    contractBias: 'Freight',
    description: 'Safe hub with reliable docks, steady recruitment, and low-risk contracts. Your bank, Canaan Mutual, keeps an office on the concourse.',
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
    contractBias: 'Passenger',
    description: 'Major jump gate with heavy traffic, strict customs, and expensive tariffs. Passenger lines pay well for a clean ship.',
    connectedSystems: ['new-canaan', 'hollow-drift', 'blackline-expanse']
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
    contractBias: 'Survey',
    description: 'Unstable deep-space region with high-risk, high-reward survey work. Nobody comes out here by accident.',
    connectedSystems: ['kejik-gate', 'hollow-drift']
  }
];

export const systemById = Object.fromEntries(systems.map((system) => [system.id, system]));

// Days to fly a lane between two neighbouring systems (1–3), from map distance.
export function laneDays(from, to) {
  const dist = Math.hypot(from.x - to.x, from.y - to.y);
  return Math.max(1, Math.min(3, Math.round(dist / 110)));
}
