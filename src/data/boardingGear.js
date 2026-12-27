export const BOARDING_MODES = {
  stun: { label: 'Stun cartridges', description: 'Low-charge shock rounds. Best when you want prisoners or intact systems.' },
  surge: { label: 'Surge cartridge', description: 'Disrupts powered suits and airlock controls. Can damage the equipment you want to salvage.', cells: 1 },
  overcharge: { label: 'Overcharged shot', description: 'A lethal charge. Risks the captives and damages the cutter’s systems.', cells: 1 },
  close: { label: 'Blades and boarding batons', description: 'Knives, short swords and batons leave electrical systems intact. The team has to close the distance.' }
};

export const BOARDING_ARMOUR = {
  standard: { label: 'Work suit', price: 0, protection: 0, sealed: false },
  insulated: { label: 'Insulated boarding suit', price: 1450, protection: 8, sealed: false },
  sealed: { label: 'Powered pressure armour', price: 2300, protection: 12, sealed: true }
};

export const SURGE_CELL = { price: 260, capacity: 8 };
