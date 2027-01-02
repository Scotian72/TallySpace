export const OUTPOST_RULES = {
  filing: 6500, assembly: 11000, buildDays: 5, claimDays: 21, rivalSpacing: 12,
  supplierLimit: 3, minimumHold: 20, shipmentLimit: 48,
  returnBuffer: 3, upkeep: 520, cycle: 7, fuelPerDrum: 4, auxiliaryDrums: 12,
  build: { metals: 36, parts: 22, food: 10, water: 8, medicine: 3, fuel: 4 },
  pantry: { food: 24, water: 22, parts: 8, medicine: 6, fuel: 10 }
};

// Water is processed only while the outpost has a staffed, paid watch.
export const OUTPOST_SITES = {
  'ashfall-spring': { water: 2, metals: -6 },
  'ashfall-shelf': { water: 0, metals: -12, drinking: 2 },
  'veil-basin': { water: 1, metals: -6 },
  'veil-ridge': { water: 0, metals: -12, drinking: 2 },
  'veil-sluice': { water: 2, metals: 8 },
  'veil-bench': { water: 0, metals: -16, drinking: 2 },
  'vesper-vault': { water: 2, metals: -8 },
  'vesper-spine': { water: 0, metals: -4, drinking: 2 },
  'rime-well': { water: 3, metals: 4 },
  'rime-moraine': { water: 0, metals: -10, drinking: 2 },
  'hush-tarn': { water: 3, metals: 9 },
  'hush-lamp': { water: 0, metals: -15, drinking: 2 },
  'hush-trestle': { water: 1, metals: -4 },
  'mercury-tarn': { water: 3, metals: 12 },
  'mercury-ridge': { water: 0, metals: -14, drinking: 2 },
  'mercury-apron': { water: 1, metals: 14 },
  'shadow-cove': { water: 1, metals: 4, drinking: 2 },
  'shadow-hearth': { water: 0, metals: -12, drinking: 2 }
};
