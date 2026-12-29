export const STATION_RULES = {
  assembly: 24500, days: 7, upkeep: 1100,
  construction: { metals: 52, parts: 24, food: 8, water: 8, medicine: 2, fuel: 4 },
  constructionReserve: { metals: 0, parts: 4, food: 8, water: 6, medicine: 2, fuel: 4 },
  stores: { metals: 48, parts: 20, food: 42, water: 38, medicine: 10, fuel: 24 },
  freightQuotas: { food: 17, water: 10, metals: 14, parts: 4, medicine: 3, fuel: 4 },
  factory: { metals: 4, water: 2, parts: 8, output: 80, reserve: 4, days: 2, partsFloor: 4, waterFloor: 4 },
  export: { budget: 36000, lot: 30, stockRoom: 34 },
  guardSlots: 3, trackingBonus: 5, firstWarning: 8, warningDays: 7, nextWarning: 42,
  review: { repelled: 98, delay: 28, minimumLoot: 8, minimumHull: 35 },
  workshop: { batch: 30, pointsPerPart: 10, reserve: 5, cap: 6000 },
  repair: { parts: 5, cash: 900, points: 24 }, minimumIntegrity: 55
};
