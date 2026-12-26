import { DEMAND_ROUTES, DEMAND_RULES } from '../data/demand.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { watchBase } from './MiningPatrol.js';
import { chartKnown } from './Contacts.js';
import { securityOf, standingOf } from './Reach.js';
import { recordOperations } from './OperatingAccounts.js';

const rules = { days: 21, stops: 3, reviewDelay: 5, worstSecurity: 72, escortBelow: 52, minStanding: 42, maxFee: 3200, history: 18 };
const lanes = Object.fromEntries(DEMAND_ROUTES.filter(({ frontier }) => !frontier).map((route) => [route.id, { ...route, region: systemById[route.to].region }]));
const laneFor = (region) => Object.values(lanes).find((lane) => lane.region === region);
const regionOf = (port) => systemById[port]?.region;
const validDay = (day, max) => Number.isSafeInteger(day) && day >= 1 && day <= max;
const correctGroup = (item, group) => group?.members.length > 0 && regionOf(group.patrol?.base) === lanes[item.lane].region;
const closes = ['term ended', 'stood down', 'released'];
const rescueRate = 1.6;

export const newPatrolContracts = () => ({ active: {}, history: [], next: {} });
export const patrolEscrow = (s, lane) => s.patrolContracts?.active[lane]?.remaining ?? 0;

function regionalQuote(s, lane) {
  const security = Math.min(securityOf(s, lane.from), securityOf(s, lane.to));
  const stopFee = Math.min(rules.maxFee, 1050 + Math.max(0, rules.worstSecurity - security) * 40);
  const rescueFee = Math.round(stopFee * rescueRate);
  const budget = stopFee * rules.stops + rescueFee;
  const loadsReserve = lane.base + DEMAND_RULES.localPurchasesReserve;
  const next = s.patrolContracts.next[lane.id] ?? 0;
  const blocker = next > s.day ? 'The broker reviews patrol coverage again on day ' + next + '.'
    : security >= rules.worstSecurity ? 'The broker considers its lanes safe enough without a paid patrol.'
    : s.demand[lane.id].accounts.cash < loadsReserve + budget ? 'The broker is keeping its available funds for freight.'
    : null;
  return { security, stopFee, rescueFee, budget, days: rules.days, stops: rules.stops, blocker };
}

export function patrolSponsor(s, region) {
  const lane = laneFor(region);
  if (!lane || !chartKnown(s, region)) return null;
  const active = s.patrolContracts.active[lane.id] ?? null;
  const recent = s.patrolContracts.history.find((item) => item.lane === lane.id) ?? null;
  return { lane: lane.id, broker: lane.broker, port: lane.to, active, recent, ...regionalQuote(s, lane) };
}

export function patrolOffer(s, group, escorts) {
  const region = regionOf(group.patrol?.base);
  const sponsor = patrolSponsor(s, region);
  if (!sponsor) return null;
  const forGroup = sponsor.active?.group === group.id;
  const quote = { ...sponsor, forGroup };
  if (forGroup) return quote;
  quote.blocker = sponsor.active ? 'The broker already has a signed patrol.'
    : Object.values(s.patrolContracts.active).some((item) => item.group === group.id) ? 'Release the fleet’s earlier paid term first.'
    : watchBase(s, group) ? 'End the mining watch before taking a paid patrol term.'
    : sponsor.blocker ?? (!group.order?.arrived || group.order.mode !== 'patrol' ? 'Reach this sector and start the patrol first.'
      : standingOf(s, sponsor.port) + Math.floor(s.reputation / 8) < rules.minStanding
        ? 'Build standing at ' + systemById[sponsor.port].short + ' or improve your company reputation.'
      : s.heat >= 30 ? 'The broker declines operators under active legal pressure.'
      : sponsor.security < rules.escortBelow && !escorts ? 'The broker requires a working escort on these lanes.'
      : null);
  return quote;
}

export function signPatrol(s, group, escorts) {
  const offer = group && patrolOffer(s, group, escorts);
  if (!offer || offer.active || offer.blocker) return s.say(offer?.blocker ?? 'This fleet has no open patrol offer.', false);
  const { lane, stopFee, rescueFee, budget } = offer;
  s.demand[lane].accounts.cash -= budget;
  s.patrolContracts.active[lane] = { lane, group: group.id, fleet: group.name, opened: s.day, ends: s.day + rules.days,
    stopFee, rescueFee, requiresEscort: offer.security < rules.escortBelow, remaining: budget, paid: 0, runningCost: 0, visits: [], rescue: null };
  return s.say(offer.broker + ' set aside ' + formatTallies(budget) + ' for ' + group.name + ' through day ' + (s.day + rules.days) + '.');
}

function pay(s, item, group, amount) {
  item.remaining -= amount;
  item.paid += amount;
  group.income += amount;
  s.company.cash += amount;
  s.trackFinance({ income: amount });
  recordOperations(group, s.day, { income: amount });
}

export function recordPatrolCosts(s, groupId, amount) {
  if (!(amount > 0) || !s.patrolContracts) return;
  const term = Object.values(s.patrolContracts.active).find(({ group }) => group === groupId);
  if (term) term.runningCost += amount;
}

function live(s, group, port) {
  const lane = laneFor(regionOf(port));
  const item = lane && s.patrolContracts.active[lane.id];
  return item && item.group === group?.id && item.ends >= s.day && correctGroup(item, group) ? item : null;
}

export function payPatrolStop(s, group, run, escorts) {
  const item = live(s, group, run.to);
  if (!item || (item.requiresEscort && !escorts) || run.leftOn < item.opened || item.visits.length >= rules.stops || item.visits.some(({ port }) => port === run.to)) return 0;
  item.visits.push({ port: run.to, day: s.day });
  pay(s, item, group, item.stopFee);
  s.log(lanes[item.lane].broker + ' paid ' + formatTallies(item.stopFee) + ' for the patrol check-in at ' + systemById[run.to].short + '.');
  return item.stopFee;
}

export function payPatrolRescue(s, call) {
  if (call.assistance?.kind !== 'fleet') return 0;
  const group = s.fleetCommand.groups.find(({ id }) => id === call.assistance.id);
  const item = live(s, group, call.port);
  if (!item || item.rescue) return 0;
  item.rescue = { port: call.port, day: s.day, ship: call.ship };
  pay(s, item, group, item.rescueFee);
  s.log(lanes[item.lane].broker + ' paid ' + formatTallies(item.rescueFee) + ' for bringing in ' + call.ship + '.');
  return item.rescueFee;
}

function close(s, item, reason) {
  const book = s.patrolContracts;
  s.demand[item.lane].accounts.cash += item.remaining;
  delete book.active[item.lane];
  book.next[item.lane] = s.day + rules.reviewDelay;
  book.history.unshift({ ...item, closed: s.day, reason });
  book.history.length = Math.min(rules.history, book.history.length);
  return lanes[item.lane].broker + ' closed ' + item.fleet + '’s patrol term. Paid ' + formatTallies(item.paid)
    + ' and returned ' + formatTallies(item.remaining) + ' to its freight account.';
}

export function releasePatrol(s, groupId) {
  const item = Object.values(s.patrolContracts.active).find(({ group }) => group === groupId);
  return item ? s.say(close(s, item, 'released')) : s.say('There is no paid term for this fleet.', false);
}

export function advancePatrolContracts(s) {
  for (const item of Object.values(s.patrolContracts.active)) {
    const group = s.fleetCommand.groups.find(({ id }) => id === item.group);
    if (!correctGroup(item, group)) s.log(close(s, item, 'stood down'));
    else if (s.day > item.ends || item.remaining === 0) s.log(close(s, item, 'term ended'));
  }
}

function loadTerm(raw, day) {
  const lane = Object.hasOwn(lanes, raw?.lane) ? lanes[raw.lane] : null;
  if (!lane || typeof raw.group !== 'string' || !/^FG-[1-9]\d{0,6}$/.test(raw.group) || typeof raw.fleet !== 'string' || !raw.fleet
    || !validDay(raw.opened, day) || raw.ends !== raw.opened + rules.days
    || !Number.isSafeInteger(raw.stopFee) || raw.stopFee < 1050 || raw.stopFee > rules.maxFee
    || raw.rescueFee !== Math.round(raw.stopFee * rescueRate)) return null;
  const ports = new Set();
  const visit = (entry) => entry && regionOf(entry.port) === lane.region && validDay(entry.day, Math.min(day, raw.ends)) && entry.day >= raw.opened;
  const visits = (Array.isArray(raw.visits) ? raw.visits : []).slice(0, rules.stops).filter((entry) => {
    if (!visit(entry) || ports.has(entry.port)) return false;
    ports.add(entry.port);
    return true;
  }).map(({ port, day }) => ({ port, day }));
  const rescue = visit(raw.rescue) && typeof raw.rescue.ship === 'string'
    ? { port: raw.rescue.port, day: raw.rescue.day, ship: raw.rescue.ship.slice(0, 48) } : null;
  const paid = raw.stopFee * visits.length + (rescue ? raw.rescueFee : 0);
  const remaining = raw.stopFee * (rules.stops - visits.length) + (rescue ? 0 : raw.rescueFee);
  if (raw.paid !== paid || raw.remaining !== remaining) return null;
  return { lane: lane.id, group: raw.group, fleet: raw.fleet.slice(0, 48), opened: raw.opened, ends: raw.ends, stopFee: raw.stopFee,
    rescueFee: raw.rescueFee, requiresEscort: raw.requiresEscort === true, visits, rescue, paid, remaining,
    runningCost: Number.isSafeInteger(raw.runningCost) && raw.runningCost >= 0 ? raw.runningCost : 0 };
}

export function loadPatrolContracts(raw, day) {
  const book = newPatrolContracts();
  for (const lane of Object.keys(lanes)) {
    const item = loadTerm(raw?.active?.[lane], day);
    if (item?.lane === lane) book.active[lane] = item;
    if (validDay(raw?.next?.[lane], day + rules.reviewDelay)) book.next[lane] = raw.next[lane];
  }
  book.history = (Array.isArray(raw?.history) ? raw.history : []).slice(0, rules.history).flatMap((row) => {
    const item = loadTerm(row, day);
    return item && validDay(row.closed, day) && row.closed >= item.opened && closes.includes(row.reason)
      ? [{ ...item, closed: row.closed, reason: row.reason }] : [];
  });
  return book;
}

export function patrolContractProblems(s) {
  const active = Object.values(s.patrolContracts.active);
  return new Set(active.map(({ group }) => group)).size !== active.length || active.some((row) => !loadTerm(row, s.day))
    ? ['Patrol terms or disbursement records are inconsistent'] : [];
}
