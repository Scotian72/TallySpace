export const BOARDING_MODES = {
  stun: { label: 'Stun cartridges', description: 'Low-charge shock rounds. Best when you want prisoners or intact systems.' },
  surge: { label: 'Surge cartridge', description: 'Disrupts powered suits and airlock controls. Can damage the equipment you want to salvage.', cells: 1 },
  overcharge: { label: 'Overcharged shot', description: 'A lethal charge. Risks the captives and damages the cutter’s systems.', cells: 1 },
  close: { label: 'Boarding batons', description: 'A restrained approach for taking prisoners. Powered suits resist it.', odds: -3, injury: 4 },
  knife: { label: 'Utility knives', description: 'A small team can move through a damaged cutter more easily. Higher injury risk.', odds: -5, injury: 8 },
  sword: { label: 'Short swords', description: 'A trained marine can force a passage. Close fighting puts the team at greater risk.', odds: 2, injury: 12 }
};

export const BOARDING_ARMOUR = {
  standard: { label: 'Work suit', price: 0, protection: 0, sealed: false },
  insulated: { label: 'Insulated boarding suit', price: 1450, protection: 8, sealed: false },
  sealed: { label: 'Powered pressure armour', price: 2300, protection: 12, sealed: true }
};

export const SURGE_CELL = { price: 260, capacity: 8 };
