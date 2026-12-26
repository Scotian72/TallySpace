export const FRONTIER_COMMERCE = {
  // A single funded procurement agreement at the regional staging port.
  lines: {
    food: { demand: 640, price: 155, storage: 52 },
    water: { demand: 640, price: 110, storage: 52 },
    parts: { demand: 960, price: 730 }
  },
  surface: { food: 24, water: 24, metals: 16 },
  orbitUse: { food: 32, water: 24, metals: 22 },
  orbitalOrders: { food: 26, water: 20, metals: 30, parts: 8, medicine: 6, fuel: 19 },
  urgentStores: { food: 14, water: 12, metals: 8, parts: 3, medicine: 2, fuel: 8 },
  consolidatedLoad: 20,
  freightLimit: 72,
  returnBuffer: 5,
  factoryReserve: 10,
  minimumPickup: 1800,
  reportDays: 56
};
