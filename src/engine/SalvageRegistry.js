import { systemById } from '../data/systems.js';
import { chartKnown } from './Contacts.js';
import { holdFree, recoverCargo } from './Trade.js';
import { addHeat } from './Work.js';
import { noteJobMoment } from './CrewJobMemory.js';

const timeToDrift = 24;
const recent = 24;
const validDay = (n, current) => Number.isSafeInteger(n) && n > 0 && n <= current;
const knownPort = (key) => typeof key === 'string' && Object.hasOwn(systemById, key);

export const newSalvageRegistry = () => ({ next: 1, sites: [] });

// Disabled crews get clear of the hull. A negotiated surrender with working
// propulsion leaves a ship behind to recover its own crew and cargo.
export function noteDisabledHull(s, fight) {
  if (fight.enemyHull > 24 && fight.enemyDrive >= 39) return null;
  const board = s.salvageRegistry;
  const from = s.ship.travelPlan?.from ?? s.ship.location;
  const to = s.ship.travelPlan?.to ?? from;
  if (board.sites.length >= recent && !board.sites.some(({ expires, recovered }) => recovered || expires < s.day)) return null;
  const registered = ['convoy', 'orthean-picket', 'trade-patrol'].includes(fight.enemy);
  const type = { convoy: 'Convoy escort', bounty: 'Wanted cutter', 'orthean-picket': 'Directorate picket', 'trade-patrol': 'Patrol cutter' }[fight.enemy] ?? 'Raider hull';
  const id = board.next++;
  const name = type + ' ' + (7300 + id);
  board.sites.unshift({ id, name, from, to, day: s.day, expires: s.day + timeToDrift, registered,
    parts: fight.enemyHull > 50 ? 14 : 8, metal: fight.enemyHull > 50 ? 17 : 11, recovered: null });
  if (board.sites.length > recent) board.sites.splice(board.sites.findLastIndex(({ expires, recovered }) => recovered || expires < s.day), 1);
  s.ship.historyLog.unshift(`Day ${s.day}: Disabled ${name} on the ${systemById[from].short} approach.`);
  s.ship.historyLog.length = Math.min(100, s.ship.historyLog.length);
  return name;
}

function inReach(s, wreck) {
  const plan = s.ship.travelPlan;
  return wreck.from === wreck.to ? !plan && s.ship.location === wreck.from
    : Boolean(plan && ((plan.from === wreck.from && plan.to === wreck.to) || (plan.from === wreck.to && plan.to === wreck.from)));
}

function cuts(s, wreck) {
  const engineer = s.getBestCrew('engineering');
  const skill = engineer?.effectiveSkill('engineering') ?? 35;
  const condition = s.ship.compartments.engines ?? 60;
  const odds = Math.max(20, Math.min(94, Math.round(35 + skill * 0.68 + (condition - 70) / 4)));
  return [
    { id: 'lockers', label: 'Clear the equipment lockers', chance: Math.min(96, odds + 16), delay: 0, parts: Math.max(4, Math.floor(wreck.parts * 0.55)), metal: 0 },
    { id: 'machinery', label: 'Recover machinery and plate', chance: odds, delay: 1, parts: wreck.parts, metal: wreck.metal }
  ];
}

function blocker(s, wreck, cut) {
  if (wreck.recovered) return 'The site has already been stripped.';
  if (s.day > wreck.expires) return 'The wreck has drifted off the recorded bearing.';
  if (!inReach(s, wreck)) return wreck.from === wreck.to ? 'Return to this approach to work the hull.' : 'Travel the recorded lane to reach the hull.';
  if (!s.activeCrew().length) return 'A fit hand needs to go out with the recovery rig.';
  if (holdFree(s) < cut.parts + cut.metal) return `Free ${cut.parts + cut.metal} hold units first.`;
  if (s.ship.travelPlan && cut.delay && s.ship.fuel < s.getDailyFuelBurn() * (s.ship.travelPlan.daysRemaining + cut.delay))
    return 'Carry enough fuel for the extra day before attempting this recovery.';
  return null;
}

export function recoverWreck(s, id, kind) {
  const guard = s.guard();
  if (guard) return guard;
  const wreck = s.salvageRegistry.sites.find((site) => site.id === id);
  const cut = wreck && cuts(s, wreck).find((option) => option.id === kind);
  if (!cut) return s.say('Choose a recorded wreck and recovery method.', false);
  const why = blocker(s, wreck, cut);
  if (why) return s.say(why, false);
  const saved = s.rng.int(1, 100) <= cut.chance;
  wreck.recovered = { day: s.day, saved, kind };
  if (wreck.registered) addHeat(s, cut.delay ? 13 : 7, 'stripping a registered hull');
  if (cut.delay && s.ship.travelPlan) {
    s.ship.travelPlan.daysRemaining++;
    s.ship.travelPlan.totalDays++;
  }
  let message;
  if (saved) {
    recoverCargo(s, 'parts', cut.parts);
    if (cut.metal) recoverCargo(s, 'metals', cut.metal);
    const engineer = s.getBestCrew('engineering');
    if (engineer) s.grantXp(engineer, cut.delay ? 25 : 12, 'engineering', 'Wreck recovery');
    message = `${wreck.name} yielded ${cut.parts} parts${cut.metal ? ` and ${cut.metal} metals` : ''}.`;
  } else {
    const damage = s.ship.applyDamage(cut.delay ? 5 : 2);
    message = `Recovery aboard ${wreck.name} failed. The tow released after ${damage} hull damage.`;
  }
  noteJobMoment(s.ship.activeContract, s.day, message, s.activeCrew(), !saved);
  s.ship.historyLog.unshift(`Day ${s.day}: ${message}`);
  s.ship.historyLog.length = Math.min(100, s.ship.historyLog.length);
  if (cut.delay && !s.ship.travelPlan) s.advanceDay();
  return s.say(message, saved);
}

export function salvageRegistryView(s, region) {
  return s.salvageRegistry.sites.filter(({ from, to }) => (!region || [from, to].some((port) => systemById[port].region === region))
    && chartKnown(s, systemById[from].region) && chartKnown(s, systemById[to].region)).map((wreck) => ({
    ...wreck, nearby: inReach(s, wreck), cuts: cuts(s, wreck).map((cut) => ({ ...cut, blocker: blocker(s, wreck, cut) }))
  }));
}

export function loadSalvageRegistry(raw, day) {
  const board = newSalvageRegistry();
  const ids = new Set();
  for (const row of (Array.isArray(raw?.sites) ? raw.sites : []).slice(0, recent)) {
    if (!row || !validDay(row.id, 100000000) || ids.has(row.id) || !knownPort(row.from) || !knownPort(row.to)
      || typeof row.name !== 'string' || !validDay(row.day, day) || row.expires !== row.day + timeToDrift
      || row.from !== row.to && !systemById[row.from].connectedSystems.includes(row.to)
      || !validDay(row.parts, 25) || !validDay(row.metal, 25)) continue;
    const recovery = row.recovered;
    const recovered = recovery && validDay(recovery.day, day) && recovery.day >= row.day && recovery.day <= row.expires
      && ['lockers', 'machinery'].includes(recovery.kind) ? { day: recovery.day, saved: recovery.saved === true, kind: recovery.kind } : null;
    board.sites.push({ id: row.id, name: row.name.slice(0, 70), from: row.from, to: row.to, day: row.day, expires: row.expires,
      registered: row.registered === true, parts: row.parts, metal: row.metal, recovered });
    ids.add(row.id);
    board.next = Math.max(board.next, row.id + 1);
  }
  if (validDay(raw?.next, 100000000)) board.next = Math.max(board.next, raw.next);
  return board;
}
