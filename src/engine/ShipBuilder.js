import { readPattern, engineering } from '../data/blueprints.js';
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
  const pattern = readPattern(design);
  if (pattern) out.pattern = pattern;
  return out;
}

// Drafts carry only stock part identifiers. Custom drawings stay with the
// private design office, which checks research and ownership on issue.
export function loadDockDrafts(rows) {
  const out = [];
  if (!Array.isArray(rows)) return out;
  for (const row of rows.slice(0, 3)) {
    const raw = row?.design;
    if (typeof raw?.frame !== 'string' || !Object.hasOwn(FRAMES, raw.frame)) continue;
    const design = normalizeDesign({ ...raw, pattern: null });
    if (COMPONENT_SLOTS.some(k => typeof design[k] !== 'string' || design[k] !== raw[k])) continue;
    if (out.some(item => JSON.stringify(item.design) === JSON.stringify(design))) continue;
    const name = sanitizeShipName(typeof row.name === 'string' ? row.name : '', FRAMES[design.frame].name);
    out.push({ name, design });
  }
  return out;
}

// Only immutable catalogue entries are shared. Each design gets fresh stats.
const componentRows = Object.create(null);
function partsFor(d) {
  return COMPONENT_SLOTS.map(slot => {
    const id = d[slot];
    const rows = componentRows[slot] ??= Object.create(null);
    return rows[id] ??= Object.freeze({ slot, id, ...COMPONENTS[slot].options[id], fit: Object.freeze(componentFit(slot, id)) });
  });
}

export function designOptions(design) {
  return partsFor(normalizeDesign(design));
}

export function designRacks(design) {
  const frame = FRAMES[design?.frame];
  if (!frame) return 0;
  return frame.flightDeck ? frame.racks ?? 2 : Number(design.mission === 'deck');
}

export function designPrice(design) {
  const d = normalizeDesign(design);
  return FRAMES[d.frame].price + (engineering(d)?.cost ?? 0) + partsFor(d).reduce((sum, o) => sum + o.price, 0);
}

export function designEffects(design) {
  if (!design) return {};
  const mods = {};
  designOptions(design).forEach((o) => mergeEffects(mods, o.effects));
  if (design.pattern) mergeEffects(mods, engineering(design)?.effects);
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
  const fx = {};
  let used = 0, price = f.price;
  for (const part of partsFor(d)) {
    if (part.stats) for (const [k,v] of Object.entries(part.stats)) stats[k] += v;
    if (part.effects) mergeEffects(fx, part.effects);
    used += part.fit.points;
    price += part.price;
  }
  const custom = engineering(d);
  if (custom) {
    stats.cargoCapacity += custom.cargo;
    stats.fuelCapacity += custom.fuel;
    mergeEffects(fx, custom.effects);
    used += custom.points;
    price += custom.cost;
  }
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
    fit: { ...layout, capacity: layout.capacity + (custom?.capacity ?? 0), used, racks: designRacks(d) },
    power: designPower(d),
    price,
    buildDays: f.buildDays + (custom?.days ?? 0),
    effects: fx
  };
}

// Sponsors buy intelligence or an interception, not a hold full of freight.
// Give larger frames a small endurance premium, and pay for the installed fit.
export function specialistScale(ship, type, risk = 40) {
  const d = ship.design;
  if (!d) return null;
  const endurance = Math.min(0.15, Math.max(0, ((ship.contractScale ?? 1) - 1) * 0.2));
  if (type === 'Bounty Hunt' || type === 'Escort') {
    const guns = COMPONENTS.hardpoints.options[d.hardpoints];
    const battery = (guns?.effects?.success_Escort ?? 0) >= 6 || guns?.weapon === 'pulse';
    const support = d.mission === 'jammer' || d.mission === 'drones';
    if (type === 'Escort') {
      // A quiet trip only needs a screen. Larger batteries and protection
      // become worth hiring as the threat rises.
      const danger = Math.max(0, Math.min(1, (risk - 28) / 40));
      // High-threat convoys pay for an armed capital screen with support
      // craft. A heavy hull alone does not qualify.
      const screen = ['cruiser', 'line'].includes(d.frame) && support && battery
        ? 0.35 + 0.95 * danger : 0;
      return 1 + (battery ? 0.29 : 0) + endurance * danger * 2 + (support ? 0.05 + danger * 0.21 : 0) + screen;
    }
    return 1 + endurance + (battery ? 0.36 : 0) + (support ? 0.14 : 0);
  }
  if (type === 'Survey' || type === 'Scouting' || type === 'Prospecting') {
    const scan = COMPONENTS.sensors.options[d.sensors]?.effects?.scan ?? 0;
    const instruments = type === 'Scouting'
      ? d.mission === 'probes' || d.quarters === 'comfort'
      : d.mission === 'lab' || d.mission === 'probes';
    return 0.96 + endurance + Math.min(0.38, scan * 0.016) + (instruments ? 0.16 : 0);
  }
  return null;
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
    hullClass: d.pattern ? d.pattern.hull.name + ' class' : cls?.name ?? `Custom ${f.name.toLowerCase()}`,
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
export const shipAge = (ship, day) => (isRelic(ship) ? Math.max(317, ship.ageYears ?? 0) : ship.ageYears ?? 0)
  + Math.max(0, (day - (ship.acquiredDay ?? day)) / 365);
export const ageWearMultiplier = (ship, day) => {
  // The restored derelict starts with a fresh service clock. A full overhaul
  // resets accumulated fatigue, while an old frame retains its base wear.
  const serviceYears=Math.max(0,day-(ship.overhauledDay||ship.acquiredDay||day))/365;
  const fatigue=Math.min(.36,Math.max(0,serviceYears-8)*.018);
  const aged = 1 + fatigue + (isRelic(ship)?0:Math.min(0.25, Math.max(0, (shipAge(ship, day) - 18) * 0.012)));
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
