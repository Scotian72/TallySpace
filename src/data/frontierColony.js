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
  export: { budget: 24000, lot: 36, stockRoom: 45 },
  localFirst: { rationDays: 3, treatments: 2, parts: 4, metals: 3 },
  districtQueue: 2, residentsPerWorker: 2, districtMinimumHabitat: 50,
  servicePriority: ['water', 'recycler', 'cistern', 'farm', 'growbeds', 'yeast', 'clinic', 'infirmary', 'scrubber', 'mine', 'smelter', 'toolshop', 'workshop', 'foundry']
};

export const COLONY_PLOTS = [
  { id: 'A1', terrain: 'ice' }, { id: 'A2', terrain: 'ice' }, { id: 'A3', terrain: 'rock' }, { id: 'A4', terrain: 'rock' },
  { id: 'B1', terrain: 'sun' }, { id: 'B2', terrain: 'sun' }, { id: 'B3', terrain: 'rock' }, { id: 'B4', terrain: 'ice' },
  { id: 'C1', terrain: 'rock' }, { id: 'C2', terrain: 'rock' }, { id: 'C3', terrain: 'sun' }, { id: 'C4', terrain: 'rock' },
  { id: 'D1', terrain: 'rock' }, { id: 'D2', terrain: 'ice' }, { id: 'D3', terrain: 'sun' }, { id: 'D4', terrain: 'rock' },
  { id: 'E1', terrain: 'sun' }, { id: 'E2', terrain: 'rock' }, { id: 'E3', terrain: 'rock' }, { id: 'E4', terrain: 'ice' },
  { id: 'F1', terrain: 'rock' }, { id: 'F2', terrain: 'sun' }, { id: 'F3', terrain: 'ice' }, { id: 'F4', terrain: 'rock' },
  ...['rock','rock','sun','ice', 'sun','rock','rock','rock',
      'ice','sun','ice','rock', 'rock','sun','sun','ice',
      'rock','rock','rock','sun', 'sun','ice','rock','rock'].map((terrain,i) =>
    ({ id:'GHIJKL'[Math.floor(i/4)]+(i%4+1), terrain }))
];

export const COLONY_DISTRICTS = {
  housing: { label: 'Housing', metals: 12, parts: 6, cost: 6400, days: 5, beds: 12 },
  solar: { label: 'Solar array', metals: 9, parts: 6, cost: 8500, days: 5, workers: 0, generation: 6 },
  mine: { label: 'Shaft mine', metals: 14, parts: 9, cost: 12400, days: 7, workers: 3, cycle: 3, water: 2, partsUsed: 1, output: { ore: 12 } },
  farm: { label: 'Farm', metals: 8, parts: 5, cost: 4800, days: 4, workers: 2, cycle: 1, water: 1, yield: 2, bonus: 1 },
  water: { label: 'Water plant', metals: 12, parts: 8, cost: 7600, days: 5, workers: 2, cycle: 1, yield: 2, bonus: 2 },
  recycler: { label: 'Water reclamation', metals: 9, parts: 8, cost: 9400, days: 5, workers: 2, cycle: 1, reclaim: 3, output: { water: 3 } },
  growbeds: { label: 'Stacked grow beds', metals: 12, parts: 9, cost: 11700, days: 6, workers: 3, cycle: 1, water: 2, yield: 4, bonus: 1 },
  clinic: { label: 'Clinic', metals: 9, parts: 8, cost: 6900, days: 5, workers: 2, cycle: 3, water: 1, partsUsed: 1, output: { medicine: 4 } },
  infirmary: { label: 'Infirmary', metals: 13, parts: 11, cost: 13800, days: 7, workers: 3, cycle: 3, water: 2, partsUsed: 1, output: { medicine: 7 } },
  scrubber: { label:'Air scrubber', metals:8, parts:6, cost:7800, days:4, workers:1, cycle:1, water:1, output:{} },
  smelter: { label:'Arc smelter', metals:13, parts:9, cost:15400, days:7, workers:3, cycle:2, water:2, ore:6, heldOre:12, output:{metals:6} },
  toolshop: { label:'Machine works', metals:12, parts:8, cost:14600, days:6, workers:2, cycle:2, metalInput:3, output:{parts:6} },
  workshop: { label: 'Workshop', metals: 12, parts: 8, cost: 8200, days: 6, workers: 2, cycle: 3, water: 1, ore: 4, heldOre: 8, output: { metals: 2, parts: 4 } },
  cistern: { label: 'Closed-loop cistern', metals: 14, parts: 11, cost: 12200, days: 7, workers: 1, cycle: 1, reclaim: 2, output: { water: 2 } },
  yeast: { label: 'Fermentation vats', metals: 10, parts: 7, cost: 9700, days: 6, workers: 2, cycle: 2, water: 1, partsUsed: 1, output: { food: 7 } },
  foundry: { label: 'Ore foundry', metals: 14, parts: 12, cost: 14800, days: 8, workers: 3, cycle: 3, water: 2, ore: 8, heldOre: 16,
    output: { metals: 8, parts: 2 } }
};
