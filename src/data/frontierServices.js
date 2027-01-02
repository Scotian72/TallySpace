export const FRONTIER_INCIDENTS = {
  aidDelay: 42, cooldown: 26, repairCooldown: 30, history: 8,
  kinds: {
    surge: { label: 'Medical aid · injured survey team', days: 18, supplies: { medicine: 5, water: 4 }, tender: 'medicine' },
    evacuation: { label: 'Disaster support · displaced landing camp', days: 20, supplies: { food: 10, water: 10, medicine: 3 }, tender: 'food' },
    pump: { label: 'Water circulation fault', days: 16, supplies: { parts: 5, metals: 4 }, tender: 'parts' },
    habitat: { label: 'Habitat pressure-system failure', days: 19, supplies: { parts: 6, metals: 6 }, tender: 'metals' }
  }
};

export const FRONTIER_INDUSTRIES = {
  fuelPlant: { label: 'Electrolysis plant', cost: 22800, days: 8, build: { parts: 10, metals: 14 },
    inputs: { water: 2 }, good: 'fuel', units: 2, cycle: 3, reserve: { water: 12 } },
  clinicLab: { label: 'Orbital medical workshop', cost: 17600, days: 6, build: { parts: 8, metals: 12 },
    inputs: { parts: 2, water: 1 }, good: 'medicine', units: 4, cycle: 3, reserve: { parts: 4, water: 8 } },
  casting: { label: 'Reclamation foundry', cost: 21200, days: 7, build: { parts: 12, metals: 14 },
    inputs: { ore: 8, water: 2 }, good: 'metals', units: 5, cycle: 3, reserve: { water: 8 } }
};
