import { COMPONENTS, FRAMES } from '../data/shipyard.js';
import { supportsPoweredEquipment } from './ShipPower.js';
import { formatTallies } from '../currency.js';

export const storePrices = { missiles: 480, drones: 320, probes: 180, decoys: 110 };
export const droneTasks = {
  'drone-strike': { label: 'Launch strike drones', blurb: 'Send an armed sortie instead of firing the main battery.' },
  'drone-screen': { label: 'Launch screening drones', blurb: 'Screen this round. Strong against guided missiles, limited against direct fire.' },
  'drone-repair': { label: 'Launch repair drones', blurb: 'Patch up to six points on damaged drives, sensors or weapons during this round.' }
};

export const missileCapacity = (mount) => COMPONENTS.hardpoints.options[mount]?.missiles ?? 0;
export const weaponKind = (mount) => COMPONENTS.hardpoints.options[mount]?.weapon ?? (missileCapacity(mount) ? 'missile' : mount === 'rail' ? 'rail' : 'cannon');

export function maxStores(ship) {
  return { decoys: 2, missiles: missileCapacity(ship.design?.hardpoints),
    drones: ship.design?.mission === 'drones' ? FRAMES[ship.design.frame]?.droneCapacity ?? 3 : 0,
    ...(ship.design?.mission === 'probes' ? { probes: ship.design.frame === 'tender' ? 6 : 4 } : {}) };
}

export function loadStores(ship) {
  const max = maxStores(ship);
  if (!Object.values(max).some(Boolean)) { delete ship.ordnance; return; }
  const clean = (key) => Number.isInteger(ship.ordnance?.[key]) ? Math.min(max[key], Math.max(0, ship.ordnance[key])) : key === 'decoys' ? max[key] : 0;
  ship.ordnance = Object.fromEntries(Object.keys(max).map((key) => [key, clean(key)]));
}

export const stores = (ship, key) => ship.ordnance?.[key] ?? 0;
export function spendStore(ship, key) { ship.ordnance[key] -= 1; }

export function repairTargets(ship) {
  return ['engines', 'sensors', 'weaponsBay'].filter((key) => typeof ship.compartments[key] === 'number' && ship.compartments[key] < 100);
}

export function droneBlocker(ship) {
  if (!stores(ship, 'drones')) return 'No drone sortie stores left.';
  if (!supportsPoweredEquipment(ship) || (ship.compartments.reactor ?? 0) < 40 || (ship.compartments.engines ?? 0) < 25) return 'The drone bay needs a working reactor and manoeuvring drive.';
  return null;
}

export const miningDronesReady = (ship, contract) => contract?.type === 'Mining' && ship.design?.mission === 'drones' && !droneBlocker(ship);

export function useMiningDrones(ship, contract) {
  if (miningDronesReady(ship, contract) && !ship.modules?.includes('mining-rig')) spendStore(ship, 'drones');
}

export function equipmentView(s, ship) {
  const max = maxStores(ship);
  if (!Object.values(max).some(Boolean)) return null;
  const cost = Object.entries(max).reduce((sum, [key, capacity]) => sum + (capacity - stores(ship, key)) * storePrices[key], 0);
  const blocker = ship.travelPlan || ship.activeContract ? 'Finish the voyage before restocking.'
    : !s.hasShipyard(ship.location) ? 'Restock at a shipyard.'
    : !cost ? 'Stores full.' : s.company.cash < cost ? 'Company cash is too low.' : null;
  return { max, missiles: stores(ship, 'missiles'), drones: stores(ship, 'drones'), probes: stores(ship, 'probes'), decoys: stores(ship, 'decoys'), cost, blocker };
}

export function restock(s, ship, pay) {
  const view = ship && equipmentView(s, ship);
  if (!view || view.blocker) return s.say(view?.blocker ?? 'This ship has no expendable equipment stores.', false);
  ship.ordnance = view.max;
  pay(view.cost);
  return s.say(ship.name + ' replenished its stores for ' + formatTallies(view.cost) + '.');
}

export function armourName(ship) {
  return Object.hasOwn(COMPONENTS.armor.options, ship.design?.armor) ? COMPONENTS.armor.options[ship.design.armor].name : 'Hull plating';
}

export function armourFactor(armour, damageType, powered = false) {
  if (armour === 'grounded') return damageType === 'surge' ? 0.45 : 0.95;
  if (damageType === 'surge' && armour === 'reactive') return powered ? 1.30 : 1;
  if (armour === 'spaced') return { blast: 0.68, kinetic: 0.9, penetrator: 1.05 }[damageType] ?? 1;
  if (armour === 'reactive') return damageType === 'penetrator' && powered ? 0.58 : 1;
  if (armour === 'heavy' && damageType === 'penetrator') return 1.10;
  if (armour === 'laminate') return { kinetic: 0.79, penetrator: 0.80, blast: 1.13 }[damageType] ?? 1;
  if (armour === 'ablative') return { kinetic: 0.94, penetrator: 1.16, blast: 0.59 }[damageType] ?? 1;
  return 1;
}

export function pointDefense(ship) {
  return ship.compartments.weaponsBay >= 45 && supportsPoweredEquipment(ship)
    ? COMPONENTS.hardpoints.options[ship.design?.hardpoints]?.pointDefense ?? 1 : 1;
}

export const jammerReady = (ship) => ship.design?.mission === 'jammer' && ship.compartments.sensors >= 55 && ship.compartments.reactor >= 40 && supportsPoweredEquipment(ship);
