import { systemById } from '../data/systems.js';
import { serviceBlocker } from './HullLifecycle.js';
import { OPERATING_DAYS } from './OperatingAccounts.js';

export const watches = { work: 'Revenue work', support: 'Fleet and supply support', transit: 'Unpaid passage', waiting: 'Waiting', yard: 'Yard or lay-up' };
const earliest = (day) => Math.max(1, day - OPERATING_DAYS + 1);
const dated = (day, today) => Number.isSafeInteger(day) && day >= earliest(today) && day <= today;
const waiting = (reason = '') => ({ kind: 'waiting', reason });

export function loadUtilization(raw, today) {
  const rows = Object.fromEntries(Object.entries(raw?.rows ?? {}).flatMap(([key, row]) => {
    const day = Number(key);
    return dated(day, today) && Object.hasOwn(watches, row?.kind) ? [[day, { kind: row.kind,
      ...(typeof row.reason === 'string' && row.reason ? { reason: row.reason.slice(0, 140) } : {}) }]] : [];
  }));
  const offer = raw?.offer;
  const valid = dated(offer?.day, today) && typeof offer.type === 'string' && Object.hasOwn(systemById, offer.to)
    && Number.isSafeInteger(offer.expires) && offer.expires >= offer.day && offer.expires <= offer.day + 30;
  const lastOffer = valid ? { day: offer.day, type: offer.type.slice(0, 40), to: offer.to, expires: offer.expires } : null;
  return Object.keys(rows).length || lastOffer ? { rows, offer: lastOffer } : null;
}

function account(ship, day) {
  const book = ship.utilization ??= { rows: {}, offer: null };
  for (const key of Object.keys(book.rows)) if (Number(key) < earliest(day)) delete book.rows[key];
  if (book.offer?.day < earliest(day)) book.offer = null;
  return book;
}

export function noteSuitableOffer(ship, day, contract) {
  account(ship, day).offer = { day, type: contract.type, to: contract.destination, expires: contract.expiryDay };
}

export function shipWatch(s, id, ship, entry) {
  const yard = serviceBlocker(ship);
  if (yard) return { kind: 'yard', reason: yard };
  if (entry?.rescue) return waiting('Waiting for fuel relief');
  if (ship.activeContract) return { kind: 'work' };
  const group = s.taskFleetFor(id);
  if (group?.run?.job || group?.run?.patrolBase) {
    const role = group.members.find((member) => member.id === id)?.role;
    return { kind: role === 'escort' || role === 'support' ? 'support' : group.run.job ? 'work' : 'support' };
  }
  if (!entry) return ship.travelPlan ? { kind: 'transit' } : waiting('Flagship docked');
  const freight = s.getFrontierFreightAssignment(id);
  if (freight?.phase === 'return' && freight.returnLoad?.result === 'Loaded') return { kind: 'work' };
  if (ship.travelPlan) {
    if (freight?.phase === 'transit') return { kind: s.outposts.projects[freight.to] ? 'support' : 'work' };
    if (s.getOutpostAssignment(id)?.phase === 'deliver' || s.getDevelopmentAssignment(id)?.shipment
      || (s.isMiningEscort(id) && s.getMiningAssignment(id))) return { kind: 'support' };
    if (s.getMiningAssignment(id) && s.mining.claims[s.getMiningAssignment(id)]?.fleet?.cargo) return { kind: 'work' };
    return { kind: 'transit' };
  }
  if (s.getOutpostAssignment(id)?.phase === 'watch' || group?.patrol?.base === ship.location) return { kind: 'support' };
  const status = s.fleetStatus(entry);
  return waiting(status.code === 'looking' ? 'Looking for suitable work' : status.text);
}

export function beginWatches(s) {
  return [
    { id: 'flagship', ship: s.ship, entry: null },
    ...s.fleet.map((entry) => ({ id: entry.id, ship: entry.ship, entry }))
  ].map((unit) => ({ ...unit, before: shipWatch(s, unit.id, unit.ship, unit.entry) }));
}

export function finishWatches(s, started) {
  for (const { id, ship, entry, before } of started) {
    if (entry ? s.getFleetShip(id)?.ship !== ship : s.ship !== ship) continue;
    const current = before.kind === 'waiting' ? shipWatch(s, id, ship, entry) : before;
    account(ship, s.day).rows[s.day] = current;
  }
}

export function utilizationView(ship, today) {
  const totals = Object.fromEntries(Object.keys(watches).map((kind) => [kind, 0]));
  const blockers = new Map();
  const rows = Object.entries(ship.utilization?.rows ?? {}).filter(([day]) => dated(Number(day), today));
  for (const [, { kind, reason }] of rows) {
    totals[kind]++;
    if (kind === 'waiting' && reason) blockers.set(reason, (blockers.get(reason) ?? 0) + 1);
  }
  const longest = [...blockers].sort((a, b) => b[1] - a[1])[0];
  const offer = ship.utilization?.offer;
  return { totals, days: rows.length, waiting: longest ? { reason: longest[0], days: longest[1] } : null,
    offer: dated(offer?.day, today) ? offer : null };
}

export function utilizationProblems(s) {
  return [s.ship, ...s.fleet.map(({ ship }) => ship)].flatMap(({ name, utilization }) => {
    if (!utilization) return [];
    const rows = Object.entries(utilization.rows);
    const invalid = rows.length > OPERATING_DAYS || rows.some(([key, row]) => {
      const day = Number(key);
      return !Number.isSafeInteger(day) || day < 1 || day > s.day || !Object.hasOwn(watches, row.kind);
    });
    return invalid ? ['Invalid daily utilization for ' + name] : [];
  });
}
