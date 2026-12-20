export const COLONY_RULES = {
  assembly: 28500, buildDays: 8, upkeep: 740,
  build: { metals: 48, parts: 28 },
  landing: { people: 16, laterPeople: 6, capacity: 34, cost: 4800, days: 4, food: 12, water: 12, medicine: 4 },
  surface: { food: 46, water: 46, medicine: 14, parts: 14, metals: 16 },
  shuttle: { days: 2, cargo: 24, ore: 24, fuelReserve: 3, orbitFuel: 14, oreBuffer: 88 },
  shuttleQuotas: { food: 8, water: 6, medicine: 4, parts: 3, metals: 3 },
  orbitBuffer: { food: 26, water: 24, medicine: 10, parts: 19, metals: 28, fuel: 14 },
  orbitReserve: { food: 12, water: 10, medicine: 2, parts: 5, metals: 8 },
  freightQuotas: { food: 14, water: 7, medicine: 3, fuel: 5, parts: 6, metals: 13 },
  farm: { days: 3, water: 2, food: 4 },
  quarry: { days: 3, water: 1, parts: 1, storage: 72, reserve: 3 },
  export: { budget: 24000, lot: 36, stockRoom: 45 }
};
