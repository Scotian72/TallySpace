import { formatTallies } from '../currency.js';
import { ORE_FIELDS } from '../data/mining.js';
import { DIFFICULTIES } from '../data/rules.js';
import { systemById } from '../data/systems.js';
import { jobBlocker } from './Characters.js';
import { safetyBlocker } from './CrewSafety.js';
import * as Fleet from './Fleet.js';
import { combatParts } from './Work.js';

const sectorOf = (port) => systemById[port]?.region;
const miningSectors = new Set(Object.values(ORE_FIELDS).map(({ port }) => sectorOf(port)));
const categories = ['payroll', 'fuel', 'dock', 'repair', 'other'];
const count = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 ? Math.min(n, max) : 0;
const textId = (id) => typeof id === 'string' && id.length <= 40 ? id : '';

function ledger(base, groupId) {
  return { base, groupId, accounts: Object.fromEntries(categories.map((key) => [key, 0])),
    eligible: 0, covered: 0, quotes: 0, raids: 0, repelled: 0, lastScramble: 0, ships: [] };
}

export function loadPatrols(raw, day) {
  const result = {};
  for (const sector of miningSectors) {
    const saved = raw?.[sector];
    if (!saved || sectorOf(saved.base) !== sector) continue;
    const watch = ledger(saved.base, textId(saved.groupId));
    for (const key of categories) watch.accounts[key] = count(saved.accounts?.[key]);
    watch.eligible = count(saved.eligible);
    watch.covered = count(saved.covered, watch.eligible);
    watch.quotes = count(saved.quotes);
    watch.raids = count(saved.raids, watch.covered);
    watch.repelled = count(saved.repelled, watch.raids);
    watch.lastScramble = count(saved.lastScramble, day);
    watch.ships = Array.isArray(saved.ships) ? [...new Set(saved.ships.map(textId).filter(Boolean))].slice(0, 26) : [];
    result[sector] = watch;
  }
  return result;
}

export function escortReadiness(s, entry) {
  return Fleet.workBlocker(s, entry) ?? jobBlocker(entry.crew, 'Escort')
    ?? safetyBlocker(entry.crew, entry.ship, { type: 'Escort' }, s.day)
    ?? ((entry.ship.compartments.weaponsBay ?? 0) < 50 || combatParts(s.fleetView(entry)).guns < 18
      ? 'Needs an armed hull with a working weapons bay.' : null);
}

function watchFor(s, group) {
  const base = group?.patrol?.base;
  const watch = s.mining?.patrols?.[sectorOf(base)];
  return watch?.groupId === group?.id && watch?.base === base ? watch : null;
}

export function watchBase(s, group) {
  return group?.order?.mode === 'patrol' ? watchFor(s, group)?.base ?? null : null;
}

export function recordCost(s, entry, category, amount) {
  const watch = watchFor(s, s.taskFleetFor(entry.id));
  if (watch && Object.hasOwn(watch.accounts, category)) watch.accounts[category] += amount;
}

function sentries(s, group) {
  return group.members.map(({ id }) => s.getFleetShip(id)).filter((entry) => entry && !escortReadiness(s, entry));
}

function candidateBlocker(s, group) {
  if (!group || group.order?.mode !== 'patrol') return 'Give the fleet a sector patrol order first.';
  if (Object.values(s.patrolContracts.active).some(({ group: id }) => id === group.id)) return 'Finish or release the paid patrol term first.';
  if (!s.getFleetShip(group.commander)?.ship.captain?.isFit) return 'Appoint a fit patrol commander.';
  return sentries(s, group).length ? null : 'Assign a crewed escort with a working weapons bay.';
}

export function patrolAction(s, action, sector, id) {
  if (!miningSectors.has(sector)) return s.say('Choose a mining sector.', false);
  const old = s.mining.patrols[sector];
  if (action === 'release' && old?.groupId) {
    old.groupId = '';
    return s.say('Mining watch ended. The patrol resumes its normal sector circuit.');
  }
  const group = s.fleetCommand.groups.find(({ id: groupId }) => groupId === id);
  if (action !== 'assign' || sectorOf(group?.patrol?.base) !== sector) return s.say('Choose a patrol in this sector.', false);
  const blocker = candidateBlocker(s, group);
  if (blocker) return s.say(blocker, false);
  const watch = old ?? ledger(group.patrol.base, group.id);
  Object.assign(watch, { base: group.patrol.base, groupId: group.id });
  s.mining.patrols[sector] = watch;
  return s.say(`${group.name} will protect mining traffic on approaches to ${systemById[watch.base].short}.`);
}

function scrambleFuel(s, entry) {
  // The interceptor starts and ends the sortie on the same approach.
  return s.fleetView(entry).getDailyFuelBurn() * 2;
}

function canScramble(s, entry) {
  const need = Math.max(0, scrambleFuel(s, entry) - entry.ship.fuel);
  const bill = need * s.fuelPriceAt(entry.ship.location);
  return need + entry.ship.fuel <= s.fleetView(entry).getFuelCapacity()
    && (!need || (bill <= Fleet.fundsToday(s, entry) && bill <= s.company.cash + DIFFICULTIES[s.difficulty].creditLimit));
}

function stationed(s, group, base) {
  if (!group || watchBase(s, group) !== base || group.run || !s.getFleetShip(group.commander)?.ship.captain?.isFit) return [];
  return sentries(s, group).filter(({ ship, rescue }) => !rescue && !ship.travelPlan && ship.location === base);
}

export function coverCrossing(s, leg, shipId, raided) {
  const sector = sectorOf(leg.from);
  const watch = s.mining.patrols[sector];
  if (!watch?.groupId || sector !== sectorOf(leg.to) || (leg.from !== watch.base && leg.to !== watch.base)) return null;
  const group = s.fleetCommand.groups.find(({ id }) => id === watch.groupId);
  if (watchFor(s, group) !== watch) return null;
  watch.eligible += 1;
  if (watch.lastScramble === s.day) return { blocker: 'The mining patrol had already scrambled that day.' };
  const entry = stationed(s, group, watch.base).find((unit) => canScramble(s, unit));
  if (!entry || (raided && !Fleet.fuelReliefOperation(s, entry, scrambleFuel(s, entry)))) {
    return { blocker: `No mining escort at ${systemById[watch.base].short} was ready to scramble.` };
  }
  if (raided) {
    watch.lastScramble = s.day;
    watch.raids += 1;
  }
  watch.covered += 1;
  watch.quotes += leg.quote ?? 0;
  if (watch.ships.length < 26 && !watch.ships.includes(shipId)) watch.ships.push(shipId);
  return { entry, watch };
}

export function patrolView(s, sector) {
  const watch = s.mining.patrols[sector];
  const groups = s.fleetCommand.groups.filter((group) => sectorOf(group.patrol?.base) === sector);
  const group = groups.find(({ id }) => id === watch?.groupId);
  const active = Boolean(watch && watchFor(s, group) === watch);
  const ready = active && stationed(s, group, watch.base).some((entry) => canScramble(s, entry));
  const candidates = groups.map((unit) => ({ id: unit.id, name: unit.name, base: unit.patrol.base, blocker: candidateBlocker(s, unit) }));
  if (!watch) return { candidates };
  const costs = Object.values(watch.accounts).reduce((sum, amount) => sum + amount, 0);
  return { ...watch, candidates, active, ready, name: group?.name, costs, difference: watch.quotes - costs,
    status: ready ? (watch.lastScramble === s.day ? 'On watch · already scrambled today' : 'On watch') : active ? `Waiting for a ready escort at ${systemById[watch.base].short}` : 'Watch ended',
    comparison: watch.covered ? `${formatTallies(Math.round(costs / watch.covered))} per covered crossing` : 'Awaiting the first covered crossing' };
}

export function patrolProblems(s) {
  return Object.entries(s.mining.patrols).some(([sector, watch]) => sectorOf(watch.base) !== sector
    || watch.covered > watch.eligible || watch.raids > watch.covered || watch.repelled > watch.raids
    || categories.some((key) => !Number.isSafeInteger(watch.accounts[key]) || watch.accounts[key] < 0));
}
