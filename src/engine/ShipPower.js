import { engineering } from '../data/blueprints.js';
import { COMPONENTS, FRAMES } from '../data/shipyard.js';

// A hull pays its hotel load before power is available to mission equipment.
const support = { light: 3, medium: 4, heavy: 5, ferry: 3, tender: 4, flight: 6, bulk: 7 };
const loads = {
  bridge: { standard: 0, isolated: 2, citadel: 3, charts: 2, command: 5, other: 0 },
  drive: { economy: 3, standard: 5, sprint: 8, other: 5 },
  hold: { bonded:2, baffled:4, expanded: 1, coldchain: 2, other: 0 },
  armor: { reactive: 4, other: 0 },
  sensors: { basic: 1, nav: 2, passive: 2, array: 4, other: 3 },
  hardpoints: { none: 0, light: 2, heavy: 4, rail: 7, missiles: 3, needle: 5, rackBank: 4, screen: 4, pulse: 8, other: 2 },
  mission: { empty: 0, lab: 4, drones: 5, jammer: 5, probes: 3, towWinch: 4, heavyTow: 8, deck: 5, infirmary: 4, other: 0 },
  quarters: { comfort: 1, other: 0 }
};
const defaults = { bridge: 'standard', drive: 'standard', hold: 'standard', armor: 'standard', sensors: 'nav', hardpoints: 'light', mission: 'empty', quarters: 'standard' };

export function designPower(design) {
  const frame = FRAMES[design?.frame] ?? FRAMES.medium;
  const plant = COMPONENTS.reactor.options[design?.reactor] ?? COMPONENTS.reactor.options.standard;
  const draw = Object.fromEntries(Object.entries(loads).map(([slot, options]) =>
    [slot, options[design?.[slot] ?? defaults[slot]] ?? options.other]));
  const custom = engineering(design);
  if (custom) draw.drive += custom.draw;
  const hotel = frame.hotel ?? support[frame.id];
  const demand = hotel + Object.values(draw).reduce((sum, value) => sum + value, 0);
  const capacity = frame.output + plant.output + (custom?.output ?? 0);
  return { capacity, demand, margin: capacity - demand, draw, hotel };
}

export function shipPower(ship) {
  if (!ship.design) return null;
  const profile = designPower(ship.design);
  const condition = Math.max(0, Math.min(100, ship.compartments?.reactor ?? 100));
  const output = Math.floor(profile.capacity * (0.55 + condition * 0.0045));
  return { ...profile, output, margin: output - profile.demand };
}

export function drivePowerFactor(ship) {
  const power = shipPower(ship);
  return power && power.margin < 0 ? Math.max(0.78, power.output / power.demand) : 1;
}

export function supportsPoweredEquipment(ship) {
  return (shipPower(ship)?.margin ?? 0) >= 0;
}
