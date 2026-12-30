// New kinds of work (v3.0): combat ratings, the law (heat), special payouts
// for mining and prospecting, and wear from hard jobs. Works for the flagship
// and, through a fleet view, for fleet ships.
import { formatTallies } from '../currency.js';
import { CONTRACT_TYPES, COMBAT, LAW } from '../data/rules.js';
import { systemById } from '../data/systems.js';
import { missileCapacity, stores } from './FlightEquipment.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { recordRaid } from './RaidResponse.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

// ------------------------------------------------------------ combat

// The ship's fighting strength, 0-100: guns (by fit and condition), armour
// and hull, and the best tactical hand aboard.
export function combatParts(s) {
  const ship = s.ship;
  const bay = ship.compartments?.weaponsBay;
  const hasBay = typeof bay === 'number';
  let guns = 0;
  if (hasBay) {
    const mount = ship.design?.hardpoints;
    const workingMount = missileCapacity(mount) && !stores(ship, 'missiles') ? 'light' : mount;
    guns = smallCraftOf(ship)?.guns ?? (mount ? COMBAT.weaponBase[workingMount] ?? 0 : COMBAT.starterWeapons[ship.templateId] ?? 25);
    if ((ship.modules ?? []).includes('turret-hardpoint')) guns += COMBAT.turretBonus;
    guns = guns * (bay / 100);
  }
  const damageMult = typeof s.mod === 'function' ? s.mod('damageMult') : 1;
  const armour = Math.min(60, 30 / Math.max(0.3, damageMult)) * ((ship.integrity ?? 100) / 100);
  const gunner = s.getBestCrew?.('tactical')?.effectiveSkill('tactical') ?? 40;
  return { guns: Math.round(guns), armour: Math.round(armour), gunner: Math.round(gunner) };
}

export function combatRating(s) {
  const p = combatParts(s);
  return Math.round(clamp(p.guns * 0.45 + p.armour * 0.35 + p.gunner * 0.3));
}

export const threatOf = (contract) => Math.round(COMBAT.threatBase + (contract.risk ?? 40) * COMBAT.threatPerRisk);

// Odds adjustment for combat work.
export function combatOdds(s, contract) {
  const rules = CONTRACT_TYPES[contract.type];
  const weight = rules?.combat ? 1 : contract.type === 'Escort' ? COMBAT.escortWeight : 0;
  if (!weight) return 0;
  return Math.round((combatRating(s) - threatOf(contract)) * COMBAT.oddsPerPoint * weight);
}

// ------------------------------------------------------------ payouts and wear

// Extra pay on success: salvage and mining grades, prospecting strikes.
// Returns { mult, note }. Draws from the RNG the same way the old salvage
// bonus did, so existing job types keep their random sequence.
export function successBonus(rules, rng) {
  if (rules.strike) {
    if (rng.next() < rules.strike.chance) return { mult: 1 + rules.strike.bonus, note: ` A real strike: the claim sold for +${Math.round(rules.strike.bonus * 100)}%.` };
    return { mult: 1, note: '' };
  }
  if (rules.salvageBonus) {
    const bonus = rng.next() * rules.salvageBonus;
    return { mult: 1 + bonus, note: bonus > 0.2 ? ` A rich haul: +${Math.round(bonus * 100)}%.` : '' };
  }
  return { mult: 1, note: '' };
}

export function jobWear(ship, rules, rng) {
  Object.entries(rules.wear ?? {}).forEach(([key, [lo, hi]]) => {
    if (typeof ship.compartments[key] === 'number') ship.applyCompartmentDamage(key, rng.int(lo, hi));
  });
}

// ------------------------------------------------------------ the law

export const heatOf = (s) => s.heat ?? 0;

export function legalStatus(s) {
  const h = heatOf(s);
  if (h >= LAW.notorious) return { id: 'notorious', label: 'Notorious' };
  if (h >= LAW.wanted) return { id: 'wanted', label: 'Wanted' };
  if (h >= LAW.suspect) return { id: 'suspect', label: 'Suspect' };
  return { id: 'clean', label: 'Clean' };
}

export function addHeat(s, amount, why = '') {
  const before = heatOf(s);
  s.heat = Math.round(clamp(before + amount) * 10) / 10;
  const was = legalStatusFor(before).id;
  const now = legalStatus(s).id;
  if (was !== now && amount > 0) s.log(`The Patrol now lists you as ${legalStatus(s).label.toLowerCase()}${why ? `: ${why}` : ''}.`);
  return s.heat - before;
}

function legalStatusFor(h) { return legalStatus({ heat: h }); }

export function lawDay(s) {
  if (heatOf(s) > 0) s.heat = Math.max(0, Math.round((heatOf(s) - LAW.decayPerDay) * 100) / 100);
}

// Use the same thresholds for previews and settlement. Law cools daily,
// and the Patrol boards before a new job adds heat at the destination.
export function patrolFine(s, stationId, days = 0, extraHeat = 0) {
  const projected=extraHeat?clamp(heatOf(s)+extraHeat):heatOf(s);
  const h = Math.max(0, Math.round((projected - LAW.decayPerDay * days) * 100) / 100);
  if (h < LAW.wanted || !systemById[stationId]) return 0;
  const security = s.securityOf?.(stationId) ?? systemById[stationId].security ?? 50;
  return security < LAW.highSecurity ? 0 : Math.round(h * LAW.finePerHeat * (s.ship.contractScale ?? 1));
}

// A wanted ship that docks where the Patrol is strong gets boarded and fined.
export function onArrival(s, stationId) {
  const h = heatOf(s);
  const fine = patrolFine(s, stationId);
  if (!fine) return null;
  s.company.cash -= fine;
  s.trackFinance?.({ fees: fine });
  s.heat = Math.max(0, h - LAW.fineHeatDrop);
  s.stats.fines = (s.stats.fines ?? 0) + fine;
  const msg = `A Patrol boarding party met the ship at ${systemById[stationId].short}. Fined ${formatTallies(fine)}.`;
  s.log(msg);
  return msg;
}

// Clients who won't hire a wanted ship.
export function lawBlocker(s, contract) {
  if (heatOf(s) >= LAW.wanted && LAW.respectableTypes.includes(contract.type)) return 'No respectable client hires a wanted ship. Lie low or settle with the Patrol.';
  return null;
}

export const settleCost = (s) => Math.round(heatOf(s) * LAW.settlePerHeat);

export function settleBlocker(s) {
  if (heatOf(s) < 1) return 'Your record is clean.';
  if (s.ship.travelPlan) return 'Dock at a Patrol office first.';
  if ((s.securityOf?.(s.ship.location) ?? 0) < LAW.settleAtSecurity) return 'Only a Patrol office at a well-policed station (security 80+) can clear your record.';
  if (s.company.cash < settleCost(s)) return `Settling costs ${formatTallies(settleCost(s))}.`;
  return null;
}

export function settle(s) {
  const blocker = settleBlocker(s);
  if (blocker) return { ok: false, message: blocker };
  const cost = settleCost(s);
  s.company.cash -= cost;
  s.trackFinance?.({ fees: cost });
  s.heat = 0;
  return { ok: true, message: `You pay ${formatTallies(cost)} in fines and back duties. Your record is clean.` };
}

// After an illegal job: heat, fines if caught, and the station remembers.
export function afterIllegalJob(s, contract, result, payout, shipId) {
  const rules = CONTRACT_TYPES[contract.type];
  if (!rules?.illegal) return '';
  addHeat(s, rules.heat?.[result] ?? 0, contract.type.toLowerCase());
  if (contract.type === 'Piracy' && result !== 'FAILURE') recordRaid(s, contract.destination, shipId);
  s.stats.shadowJobs = (s.stats.shadowJobs ?? 0) + 1;
  let note = '';
  if (result === 'FAILURE' && rules.caughtFine) {
    const fine = Math.round(payout * rules.caughtFine);
    s.company.cash -= fine;
    s.trackFinance?.({ fees: fine });
    s.stats.fines = (s.stats.fines ?? 0) + fine;
    note = ` Caught: fined ${formatTallies(fine)}.`;
  }
  return note;
}
