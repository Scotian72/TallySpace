// Only one kit and one suit can be worn. Workshop tools do not replace
// training, qualify officers for command or change a permanent stat.
export const DISCIPLINES = {
  command: 'Command', navigation: 'Navigation', engineering: 'Engineering', tactical: 'Tactics'
};
export const EQUIPMENT = {
  slate:    { name: 'Dispatch slate', slot: 'kit', price: 1800, sale: 720, skill: 'command', bonus: 5, icon: 'slate' },
  sextant:  { name: 'Optical sextant', slot: 'kit', price: 1650, sale: 660, skill: 'navigation', bonus: 6, icon: 'sight' },
  meter:    { name: 'Fault tracer', slot: 'kit', price: 1750, sale: 700, skill: 'engineering', bonus: 6, icon: 'meter' },
  sight:    { name: 'Threat visor', slot: 'kit', price: 2100, sale: 840, skill: 'tactical', bonus: 6, icon: 'visor' },
  webbing:  { name: 'Load harness', slot: 'suit', price: 2300, sale: 920, fatigue: 0.88, icon: 'suit' },
  padded:   { name: 'Pressure liner', slot: 'suit', price: 2600, sale: 1040, injury: 0.75, icon: 'suit' },
  relay:    { name: 'Admiralty relay', slot: 'kit', sale: 12800, skill: 'command', bonus: 11, penalty: 'tactical', icon: 'slate' },
  finder:   { name: 'Veil star finder', slot: 'kit', sale: 11900, skill: 'navigation', bonus: 13, penalty: 'command', icon: 'sight' },
  iris:     { name: 'Kiln diagnostic iris', slot: 'kit', sale: 13400, skill: 'engineering', bonus: 13, penalty: 'navigation', icon: 'meter' },
  kestrel:  { name: 'Gunnery predictor', slot: 'kit', sale: 14100, skill: 'tactical', bonus: 13, penalty: 'engineering', icon: 'visor' },
  rescue:   { name: 'Rescue exosuit', slot: 'suit', sale: 16500, injury: 0.5, fatigue: 1.12, icon: 'suit' },
  seals:    { name: 'Registry punch', slot: 'kit', price: 3250, sale: 1250, skill: 'command', bonus: 3, icon: 'punch', extra: '10% lower bonded duties' },
  glass:    { name: 'Dockside loupe', slot: 'kit', price: 4800, sale: 1900, skill: 'engineering', bonus: 4, icon: 'loupe', extra: '5% off broker purchases' },
  rig:      { name: 'Cargo rigger suit', slot: 'suit', price: 4350, sale: 1700, injury: 0.92, fatigue: 0.91, icon: 'rig' },
  frame:    { name: 'Pilgrim walking frame', slot: 'suit', sale: 15200, injury: 1.15, fatigue: 0.73, icon: 'suit' }
};

export const equipmentOf = (p, slot) => {
  const id = p?.equipment?.[slot];
  return Object.hasOwn(EQUIPMENT, id) && EQUIPMENT[id].slot === slot ? EQUIPMENT[id] : null;
};
export const kitAdjustment = (kit, skill) =>
  kit?.skill === skill ? kit.bonus : kit?.penalty === skill ? -4 : 0;

export function personalBonus(person, skill) {
  const focus = person.isFounder && person.disciplineFocus === skill ? focusBonus(person) : 0;
  return focus + kitAdjustment(equipmentOf(person, 'kit'), skill);
}
export function focusBonus(p) {
  return p.level >= 8 ? 6 : p.level >= 5 ? 4 : p.level >= 3 ? 2 : 0;
}
export const CACHE_ODDS = {
  lockers: { standard: 32, rare: 8 },
  machinery: { standard: 12, rare: 4 }
};

export const protectedDays = (p, days) => Math.max(1, Math.round(days * (equipmentOf(p, 'suit')?.injury ?? 1)));
