import Ship from './Ship.js';
import { SKIFF } from '../data/derelict.js';
import { MODULES } from '../data/rules.js';
import { operatorHullLimit } from '../data/fleetCommand.js';
import { sanitizeShipName, tradeInValue } from './ShipBuilder.js';
import * as Fleet from './Fleet.js';
import { onOreRoute } from './SupplyChain.js';
import { routeAssignment } from './ServiceRoutes.js';

const within = (n, max, fallback = 0) => Number.isSafeInteger(n) && n >= 0 && n <= max ? n : fallback;

function deployedSkiff(s, bay) {
  const entry = s.getFleetShip(bay.fleetId);
  return entry?.ship.templateId === SKIFF.id && entry.ship.registry === bay.registry ? entry : null;
}

function skiffRecord(raw, day) {
  const compartments = Object.fromEntries(Object.entries(SKIFF.compartments).map(([id, value]) => [id, within(raw?.compartments?.[id], 100, value)]));
  return {
    name: sanitizeShipName(raw?.name, SKIFF.defaultName),
    registry: typeof raw?.registry === 'string' ? raw.registry.slice(0, 30) : SKIFF.registry,
    fuel: within(raw?.fuel, SKIFF.fuelCapacity + 1000, SKIFF.startingFuel),
    compartments,
    modules: (Array.isArray(raw?.modules) ? raw.modules : []).filter((id) => Object.hasOwn(MODULES, id)).slice(0, SKIFF.utilitySlots),
    quirks: (Array.isArray(raw?.quirks) ? raw.quirks : SKIFF.quirks).filter((quirk) => typeof quirk === 'string').slice(0, 12),
    acquiredDay: within(raw?.acquiredDay, day, day) || day,
    totalMissionsCompleted: within(raw?.totalMissionsCompleted, 1e7),
    totalDamageTaken: within(raw?.totalDamageTaken, 1e7),
    repairsPerformed: within(raw?.repairsPerformed, 1e7),
    jumps: within(raw?.jumps, 1e7),
    historyLog: (Array.isArray(raw?.historyLog) ? raw.historyLog : []).filter((line) => typeof line === 'string').slice(0, 100)
  };
}

export function initialBay(skiff, day) {
  const stored = skiffRecord(skiff, day);
  return { name: stored.name, registry: stored.registry, templateId: SKIFF.id, hullClass: SKIFF.hullClass, state: 'berthed',
    fleetId: null, stored, accounts: null };
}

export function loadBay(s, raw) {
  if (s.ship.templateId !== 'petrel' || !raw || raw.templateId !== SKIFF.id) return null;
  const bay = initialBay(raw.stored ?? raw, s.day);
  bay.fleetId = typeof raw.fleetId === 'string' && /^FS-[1-9]\d{0,6}$/.test(raw.fleetId) ? raw.fleetId : null;
  const existing = s.fleet.find(({ ship }) => ship.templateId === SKIFF.id && ship.registry === bay.registry);
  if (existing) bay.fleetId = existing.id;
  if (raw.state === 'empty') return { ...bay, state: 'empty', fleetId: null, stored: null };
  if (raw.state === 'deployed') return { ...bay, state: 'deployed', stored: null };
  if (deployedSkiff(s, bay)) return { ...bay, state: 'deployed', stored: null };
  const numbers = (record) => ({ income: within(record?.income, 1e9), costs: within(record?.costs, 1e9) });
  if (bay.fleetId && raw.accounts) bay.accounts = {
    totals: numbers(raw.accounts.totals), quarterStart: numbers(raw.accounts.quarterStart),
    jobs: { succeeded: within(raw.accounts.jobs?.succeeded, 1e7), partial: within(raw.accounts.jobs?.partial, 1e7), failed: within(raw.accounts.jobs?.failed, 1e7) },
    orders: Fleet.normalizeOrders(raw.accounts.orders ?? {})
  };
  return bay;
}

export const hasBerthedSkiff = (s) => s.ship.hangar?.state === 'berthed';

export const berthValue = (s) => hasBerthedSkiff(s) ? tradeInValue({ ...s.ship.hangar.stored, shipValue: SKIFF.shipValue }, s.day) : 0;

export function unberthBlocker(s) {
  if (!hasBerthedSkiff(s)) return 'No skiff is berthed.';
  if (s.ship.travelPlan) return 'Dock the Kittiwake before unberthing the skiff.';
  if (s.taskFleetFor('flagship')?.run) return 'Wait until the formation finishes its voyage.';
  if (s.fleet.length + 1 >= operatorHullLimit(s.fleetCommand.chartered)) return 'Free an active hull slot to unberth the skiff.';
  return null;
}

function makeSkiff(s, record) {
  const ship = new Ship({
    name: record.name, fuel: record.fuel, fuelCapacity: SKIFF.fuelCapacity, dailyFuelConsumption: SKIFF.dailyFuel, location: s.ship.location
  });
  Object.assign(ship, record, {
    location: s.ship.location, templateId: SKIFF.id, hullClass: SKIFF.hullClass, role: SKIFF.role, layout: 'old-cutter',
    minCrew: SKIFF.minCrew, optimalCrew: SKIFF.optimalCrew, maxCrew: SKIFF.maxCrew, cargoCapacity: SKIFF.cargoCapacity,
    utilitySlots: SKIFF.utilitySlots, shipValue: SKIFF.shipValue, contractScale: SKIFF.contractScale, integrity: record.compartments.hull
  });
  return ship;
}

export function unberthSkiff(s) {
  const blocker = unberthBlocker(s);
  if (blocker) return s.say(blocker, false);
  const bay = s.ship.hangar;
  const ship = makeSkiff(s, bay.stored);
  const entry = Fleet.addUnberthedShip(s, ship, bay.fleetId, bay.accounts);
  Object.assign(bay, { state: 'deployed', fleetId: entry.id, stored: null, accounts: null });
  return s.say(`${ship.name} unberthed and holding alongside. Assign a captain and crew in Fleet.`);
}

function berthBlocker(s, entry) {
  if (!entry) return 'The skiff is away from the company.';
  if (!Fleet.canMeet(s, entry)) return 'Dock both ships at the same port.';
  if (s.taskFleetFor(entry.id) || s.taskFleetFor('flagship')?.run || onOreRoute(s, entry) || routeAssignment(s, entry)) {
    return 'Release the skiff from its fleet or route and finish any formation voyage first.';
  }
  if (s.company.crew.length + entry.crew.length > s.ship.maxCrew) return 'Free enough bunks on the Kittiwake for the skiff’s crew.';
  return null;
}

export function berthSkiff(s) {
  const bay = s.ship.hangar;
  const entry = bay?.state === 'deployed' ? deployedSkiff(s, bay) : null;
  const blocker = berthBlocker(s, entry);
  if (blocker) return s.say(blocker, false);
  const { ship } = entry;
  const stored = skiffRecord(ship, s.day);
  Object.assign(bay, {
    name: ship.name, state: 'berthed', stored,
    accounts: { totals: { ...entry.totals }, quarterStart: { ...entry.quarterStart }, jobs: { ...entry.jobs }, orders: { ...entry.orders } }
  });
  for (const crew of entry.crew) {
    crew.setCaptainStatus(false);
    crew.post = null;
    delete crew.resigning;
    s.company.crew.push(crew);
  }
  s.ship.crewCount = s.company.crew.length;
  s.fleet = s.fleet.filter((other) => other !== entry);
  s.fleetFollowUps = s.fleetFollowUps.filter((item) => item.entryId !== entry.id);
  return s.say(`${ship.name} secured in the hangar. Its crew is aboard the Kittiwake.`);
}

export function hangarView(s) {
  const bay = s.ship.hangar;
  if (!bay) return null;
  const entry = deployedSkiff(s, bay);
  return {
    name: entry?.ship.name ?? bay.name, state: bay.state, port: entry?.ship.travelPlan?.to ?? entry?.ship.location ?? null,
    underway: Boolean(entry?.ship.travelPlan), blocker: bay.state === 'berthed' ? unberthBlocker(s) : berthBlocker(s, entry)
  };
}

export function hangarProblems(s) {
  const bay = s.ship.hangar;
  if (!bay) return [];
  if (!['berthed', 'deployed', 'empty'].includes(bay.state)
    || (bay.state === 'berthed') !== Boolean(bay.stored)
    || (bay.state === 'berthed' && deployedSkiff(s, bay))) return ['Kittiwake hangar does not match the fleet roster'];
  return [];
}
