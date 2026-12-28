// Compact craft use the regular fleet hull and crew systems when deployed.
// They lack gate drives and occupy dedicated racks on a fitted flight deck.
export const DECK_RULES = {
  price: 24000,
  racks: 2,
  minBayCondition: 45,
  minNavigation: 50,
  minEngineering: 48,
  minHull: 30,
  launchFuel: 3,
  minLaunchFuel: 6,
  serviceRepairDays: 1,
  pilotFatigue: 9,
  sortieLimit: 5,
  scoutRange: 4,
  scoutFuel: 5,
  scoutFatigue: 12
};

export const compactHangar = () => ({ templateId: 'compact-deck', refit: true, nextRackId: 1, craft: [] });

export const SMALL_CRAFT = {
  flint: {
    id: 'flint', name: 'Flint interceptor', defaultName: 'Flint', seats: 1, buildDays: 5, price: 39000,
    role: 'Escort and local interception', fleetRole: 'escort', layout: 'flint',
    description: 'A one-seat interceptor with a short-legged drive, twin gun pods and just enough room for survival gear.',
    fuelCapacity: 30, dailyFuel: 2, cargoCapacity: 6, utilitySlots: 1, contractScale: 0.58, shipValue: 39000,
    quirks: ['High sprint speed', 'Fragile frame'], guns: 40, combatFuel: 2,
    contracts: ['Escort', 'Bounty Hunt'],
    compartments: { hull: 82, bridge: 85, reactor: 82, engines: 94, lifeSupport: 85, cargoBay: 80, crewQuarters: 63, sensors: 67, weaponsBay: 92, engineeringBay: 74 }
  },
  gull: {
    id: 'gull', name: 'Gull utility launch', defaultName: 'Gull', seats: 2, buildDays: 7, price: 34500,
    role: 'Short-haul survey, search and rescue', fleetRole: 'survey', layout: 'gull',
    description: 'A pilot and systems officer share a nose cabin. Its side lockers hold sensors, transfer hoses and a stretcher.',
    fuelCapacity: 36, dailyFuel: 2, cargoCapacity: 22, utilitySlots: 2, contractScale: 0.62, shipValue: 34500,
    quirks: ['Excellent navigation suite'], guns: 0, combatFuel: 1,
    contracts: ['Survey', 'Scouting', 'Emergency Delivery', 'Salvage Lead'],
    compartments: { hull: 87, bridge: 86, reactor: 83, engines: 85, lifeSupport: 90, cargoBay: 87, crewQuarters: 71, sensors: 94, engineeringBay: 88, medicalBay: 74 }
  }
};

export const smallCraftOf = (ship) => Object.hasOwn(SMALL_CRAFT, ship?.templateId) ? SMALL_CRAFT[ship.templateId] : null;
export const canFlyContract = (ship, type) => smallCraftOf(ship)?.contracts.includes(type) ?? true;
