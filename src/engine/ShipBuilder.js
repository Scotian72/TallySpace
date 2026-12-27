// Builds ships from a design (frame + components), prices them, and values
// them for trade-in. Used by the shipyard, the used-ship market and net worth.
import Ship from './Ship.js';
import { compactHangar } from '../data/smallCraft.js';
import { maxStores } from './FlightEquipment.js';
import { mergeEffects } from './Modifiers.js';
import { FRAMES, COMPONENTS, COMPONENT_SLOTS, SHIP_CLASSES, SHIPYARD_RULES } from '../data/shipyard.js';
import { MODULES } from '../data/rules.js';
import { designPower } from './ShipPower.js';
import { HULL_LAYOUTS, componentFit } from '../data/hullTiers.js';

export const DEFAULT_DESIGN = { frame: 'medium', bridge: 'standard', reactor: 'standard', drive: 'standard', hold: 'standard', armor: 'standard', sensors: 'nav', hardpoints: 'light', mission: 'empty', quarters: 'standard' };
const COMPARTMENT_KEYS = ['bridge', 'reactor', 'engines', 'lifeSupport', 'cargoBay', 'crewQuarters', 'engineeringBay', 'sensors', 'weaponsBay', 'medicalBay', 'hull'];
const DEPRECIATION_PER_YEAR = 0.04;

// Fills gaps and drops unknown options, so a design is always buildable.
export function normalizeDesign(design = {}) {
  const out = { frame: Object.hasOwn(FRAMES, design?.frame) ? design.frame : DEFAULT_DESIGN.frame };
  COMPONENT_SLOTS.forEach((slot) => {
    out[slot] = Object.hasOwn(COMPONENTS[slot].options, design?.[slot]) ? design[slot] : DEFAULT_DESIGN[slot];
  });
  return out;
}

export function designOptions(design) {
  const d = normalizeDesign(design);
  return COMPONENT_SLOTS.map((slot) => ({ slot, id: d[slot], ...COMPONENTS[slot].options[d[slot]], fit: componentFit(slot, d[slot]) }));
}

export function designRacks(design) {
  const frame = FRAMES[design?.frame];
  if (!frame) return 0;
  return frame.flightDeck ? frame.racks ?? 2 : Number(design.mission === 'deck');
}

export function designPrice(design) {
  const d = normalizeDesign(design);
  return FRAMES[d.frame].price + designOptions(d).reduce((sum, o) => sum + o.price, 0);
}

export function designEffects(design) {
  if (!design) return {};
  const mods = {};
  designOptions(design).forEach((o) => mergeEffects(mods, o.effects));
  return mods;
}

// The numbers a design produces, for the designer screen and for building.
export function designStats(design) {
  const d = normalizeDesign(design);
  const f = FRAMES[d.frame];
  const stats = {
    minCrew: f.minCrew, optimalCrew: f.optimalCrew, maxCrew: f.maxCrew, utilitySlots: f.utilitySlots,
    fuelCapacity: f.fuelCapacity, dailyFuel: f.dailyFuel, cargoCapacity: f.cargoCapacity, contractScale: f.contractScale
  };
  designOptions(d).forEach((o) => Object.entries(o.stats ?? {}).forEach(([k, v]) => { stats[k] += v; }));
  const fx = designEffects(d);
  const limits = maxStores({ design: d });
  const layout = HULL_LAYOUTS[d.frame];
  return {
    ...stats,
    cargoTotal: stats.cargoCapacity + (fx.cargo ?? 0),
    speed: fx.speedMult ?? 1,
    fuelUse: fx.fuelUseMult ?? 1,
    damage: fx.damageMult ?? 1,
    hasWeapons: !COMPONENTS.hardpoints.options[d.hardpoints].noWeapons,
    missileCapacity: limits.missiles,
    droneCapacity: limits.drones,
    probeCapacity: limits.probes ?? 0,
    fit: { ...layout, used: designOptions(d).reduce((sum, { fit }) => sum + fit.points, 0), racks: designRacks(d) },
    power: designPower(d),
    price: designPrice(d),
    buildDays: f.buildDays,
    effects: fx
  };
}

export function sanitizeShipName(name, fallback = 'Unnamed') {
  const clean = String(name ?? '').replace(/[^\p{L}\p{N} '\-.]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 28);
  return clean || fallback;
}

// Builds a ready-to-fly ship. `condition` sets the average compartment state.
export function buildShip({ design, name, registry, condition = 100, quirks = [], location = 'new-canaan', classId = null, value = null, ageYears = 0, day = 1, rng = null }) {
  const d = normalizeDesign(design);
  const f = FRAMES[d.frame];
  const stats = designStats(d);
  const ship = new Ship({ name: sanitizeShipName(name), fuel: Math.round(stats.fuelCapacity * 0.5), fuelCapacity: stats.fuelCapacity, dailyFuelConsumption: stats.dailyFuel, location });
  const cls = classId ? SHIP_CLASSES[classId] : null;
  Object.assign(ship, {
    registry: registry ?? 'NC-0000',
    hullClass: cls?.name ?? `Custom ${f.name.toLowerCase()}`,
    templateId: null,
    layout: f.layout,
    role: cls?.blurb ?? 'Built to your specification.',
    design: d,
    classId,
    minCrew: stats.minCrew, maxCrew: stats.maxCrew, optimalCrew: stats.optimalCrew,
    cargoCapacity: stats.cargoCapacity, utilitySlots: stats.utilitySlots,
    shipValue: value ?? stats.price, contractScale: stats.contractScale,
    quirks: [...quirks], acquiredDay: day, ageYears
  });
  const keys = COMPARTMENT_KEYS.filter((k) => k !== 'weaponsBay' || stats.hasWeapons);
  const jitter = () => (rng ? rng.int(-8, 8) : 0);
  ship.compartments = Object.fromEntries(keys.map((k) => [k, Math.max(30, Math.min(100, Math.round(condition + (condition < 100 ? jitter() : 0))))]));
  ship.integrity = ship.compartments.hull;
  if (designRacks(d)) ship.hangar = compactHangar();
  if (stats.missileCapacity || stats.droneCapacity || stats.probeCapacity) {
    ship.ordnance = maxStores(ship);
  }
  return ship;
}

const isRelic = (ship) => (ship.quirks ?? []).includes('Two-century-old systems');
export const shipAge = (ship, day) => (isRelic(ship) ? Math.max(200, ship.ageYears ?? 0) : ship.ageYears ?? 0)
  + Math.max(0, (day - (ship.acquiredDay ?? day)) / 365);
export const ageWearMultiplier = (ship, day) => {
  const aged = isRelic(ship) ? 1 : 1 + Math.min(0.25, Math.max(0, (shipAge(ship, day) - 18) * 0.012));
  if (!ship.overhauledDay) return aged;
  const remaining = Math.max(0, 1 - (day - ship.overhauledDay) / 365);
  return aged * (1 - 0.18 * remaining);
};

export function averageCondition(ship) {
  const vals = Object.values(ship.compartments ?? {});
  return vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length / 100 : 1;
}

// What the hull is worth today: value when acquired, minus 4% a year you've
// owned it, scaled by condition and by how hard it has been flown.
export function shipBookValue(ship, day) {
  const years = Math.max(0, (day - (ship.acquiredDay ?? 1)) / 365);
  const age = Math.max(0.5, 1 - DEPRECIATION_PER_YEAR * years);
  const jumps = Math.max(0.75, 1 - (ship.jumps ?? 0) / 2400);
  return Math.round((ship.shipValue ?? 90000) * age * jumps * averageCondition(ship));
}

export function moduleResaleValue(ship) {
  return (ship.modules ?? []).reduce((a, id) => a + Math.round((MODULES[id]?.price ?? 0) * SHIPYARD_RULES.moduleResale), 0);
}

// What a yard will give you for the ship, modules included.
export function tradeInValue(ship, day) {
  return Math.round(shipBookValue(ship, day) * SHIPYARD_RULES.tradeInShare) + moduleResaleValue(ship);
}
