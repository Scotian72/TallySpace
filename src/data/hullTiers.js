import { smallCraftOf } from './smallCraft.js';

export const HULL_TIERS = {
  1: { label: 'Embarked craft', crew: '1–3', role: 'System-bound fighters, scouts and utility boats. Recover aboard a carrier before departure.' },
  2: { label: 'Cutter', crew: '3–8', role: 'Light independent ships with limited fitting space.' },
  3: { label: 'Frigate and transport', crew: '10–20', role: 'Independent workhorses such as the Petrel, with room for one compact craft if fitted.' },
  4: { label: 'Cruiser', crew: '52–108 including support', role: 'Larger escorts, logistics ships and light carriers with up to three craft.' },
  5: { label: 'Capital ship', crew: '112–156 support plus officers', role: 'Line ships and heavy command hulls.' },
  6: { label: 'Fleet carrier', crew: '240 support plus officers and pilots', role: 'Multiple wings with dedicated deck crews and recovery stores.' },
  7: { label: 'Orbital installation', crew: '48 orbital workers', role: 'Permanent stations, orbital factories and private yards.' }
};

export const HULL_LAYOUTS = {
  light: { tier: 2, capacity: 13 }, medium: { tier: 2, capacity: 18 }, ferry: { tier: 2, capacity: 13 },
  packet: { tier: 2, capacity: 14 }, relief: { tier: 2, capacity: 15 }, picket: { tier: 2, capacity: 16 },
  sprat: { tier: 2, capacity: 13 }, lantern: { tier: 3, capacity: 18 },
  tractor: { tier: 2, capacity: 15 }, leeguard: { tier: 2, capacity: 17 },
  heavy: { tier: 3, capacity: 18 }, tender: { tier: 2, capacity: 16 },
  bulk: { tier: 3, capacity: 20 }, petrel: { tier: 3, capacity: 21 },
  flight: { tier: 4, capacity: 22 }, cruiser: { tier: 4, capacity: 26 },
  line: { tier: 5, capacity: 29 }, charter: { tier: 5, capacity: 28 }, carrier: { tier: 6, capacity: 24 }
};

// The bracket is a mount size. Power and available fitting space are tested separately.
const demanding = {
  'hold/bonded': [2,2], 'hold/baffled': [2,3],
  'bridge/standard': [1, 0], 'bridge/isolated': [3, 3], 'bridge/citadel': [2, 2], 'bridge/charts': [2, 2], 'bridge/command': [4, 4],
  'reactor/auxiliary': [3, 3], 'reactor/kiln': [3, 4], 'drive/sprint': [2, 3], 'hold/expanded': [2, 3],
  'armor/heavy': [2, 3], 'armor/reactive': [3, 4], 'armor/grounded': [3, 3],
  'sensors/array': [3, 3], 'sensors/passive': [3, 3], 'hardpoints/heavy': [2, 3],
  'hardpoints/rail': [3, 4], 'hardpoints/missiles': [3, 3], 'hardpoints/rackBank': [3, 4],
  'hardpoints/needle': [2, 3], 'hardpoints/screen': [2, 3], 'hardpoints/pulse': [4, 4], 'mission/drones': [3, 4], 'mission/lab': [2, 3],
  'mission/heavyTow': [3, 4], 'mission/jammer': [2, 3], 'mission/deck': [3, 4], 'mission/infirmary': [2, 3]
};

export function componentFit(slot, id) {
  const [tier, points] = demanding[slot + '/' + id] ?? [1, 1];
  return { tier, points };
}

export function hullTier(ship) {
  if (smallCraftOf(ship)) return 1;
  if (ship.templateId === 'petrel' || ship.templateId === 'old-freighter') return 3;
  return HULL_LAYOUTS[ship.design?.frame]?.tier ?? 2;
}
