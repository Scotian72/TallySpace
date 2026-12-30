import { formatTallies } from '../currency.js';
import { clearRecoveryHull } from './DebtRecovery.js';
import Ship from './Ship.js';
import { SKIFF } from '../data/derelict.js';
import { MODULES } from '../data/rules.js';
import { operatorHullLimit } from '../data/fleetCommand.js';
import { DECK_RULES, SMALL_CRAFT, compactHangar, smallCraftOf } from '../data/smallCraft.js';
import { systemById } from '../data/systems.js';
import { designRacks, sanitizeShipName, tradeInValue } from './ShipBuilder.js';
import * as Fleet from './Fleet.js';
import { onOreRoute } from './SupplyChain.js';
import { routeAssignment } from './ServiceRoutes.js';
import { capitalDeckBlocker, hasDeckPost, restoreLocalWing, wingDepartureBlocker, wingView } from './CarrierWing.js';

const within = (n, max, fallback = 0) => Number.isSafeInteger(n) && n >= 0 && n <= max ? n : fallback;
const validFleetId = (id) => typeof id === 'string' && /^FS-[1-9]\d{0,6}$/.test(id);
const crewName = (value) => typeof value === 'string' && value.length <= 140 ? value : null;
const held = (bay) => bay?.state === 'berthed';
const rackLimit = (s) => s.ship.design?.frame === 'petrel' ? 1 : designRacks(s.ship.design) || DECK_RULES.racks;
const hasRecoveryCase = (s, bay) => s.shipRecovery?.some(({ hull }) => hull?.id === bay.fleetId && hull.ship?.registry === bay.registry);

function deployedCraft(s, bay) {
  const entry = s.getFleetShip(bay.fleetId);
  return entry?.ship.templateId === bay.templateId && entry.ship.registry === bay.registry ? entry : null;
}

function craftRecord(raw, day, spec) {
  const compartments = Object.fromEntries(Object.entries(spec.compartments).map(([id, value]) => [id, within(raw?.compartments?.[id], 100, value)]));
  return {
    name: sanitizeShipName(raw?.name, spec.defaultName),
    registry: typeof raw?.registry === 'string' ? raw.registry.slice(0, 30) : spec.registry ?? 'K-000',
    fuel: within(raw?.fuel, spec.fuelCapacity + 80, spec.startingFuel ?? spec.fuelCapacity),
    ordnance: { decoys: within(raw?.ordnance?.decoys, 2, 2), missiles: 0, drones: 0 },
    compartments,
    modules: (Array.isArray(raw?.modules) ? raw.modules : []).filter((id) => Object.hasOwn(MODULES, id)).slice(0, spec.utilitySlots),
    quirks: (Array.isArray(raw?.quirks) ? raw.quirks : spec.quirks).filter((quirk) => typeof quirk === 'string').slice(0, 12),
    acquiredDay: within(raw?.acquiredDay, day, day) || day,
    totalMissionsCompleted: within(raw?.totalMissionsCompleted, 1e7),
    totalDamageTaken: within(raw?.totalDamageTaken, 1e7),
    repairsPerformed: within(raw?.repairsPerformed, 1e7),
    jumps: within(raw?.jumps, 1e7),
    historyLog: (Array.isArray(raw?.historyLog) ? raw.historyLog : []).filter((line) => typeof line === 'string').slice(0, 100)
  };
}

export function initialBay(skiff, day) {
  const stored = craftRecord(skiff, day, SKIFF);
  return { name: stored.name, registry: stored.registry, templateId: SKIFF.id, hullClass: SKIFF.hullClass, state: 'berthed',
    fleetId: null, stored, accounts: null, refit: false, nextRackId: 1, craft: [] };
}

function loadCraft(s, raw, bay) {
  bay.fleetId = validFleetId(raw.fleetId) ? raw.fleetId : null;
  const existing = s.fleet.find(({ ship }) => ship.templateId === bay.templateId && ship.registry === bay.registry);
  if (existing) bay.fleetId = existing.id;
  if (raw.state === 'empty') return { ...bay, state: 'empty', fleetId: null, stored: null };
  if (raw.state === 'deployed') return { ...bay, state: 'deployed', stored: null };
  if (deployedCraft(s, bay)) return { ...bay, state: 'deployed', stored: null };
  const numbers = (record) => ({ income: within(record?.income, 1e9), costs: within(record?.costs, 1e9) });
  if (bay.fleetId && raw.accounts) bay.accounts = {
    totals: numbers(raw.accounts.totals), quarterStart: numbers(raw.accounts.quarterStart),
    jobs: { succeeded: within(raw.accounts.jobs?.succeeded, 1e7), partial: within(raw.accounts.jobs?.partial, 1e7), failed: within(raw.accounts.jobs?.failed, 1e7) },
    orders: Fleet.normalizeOrders(raw.accounts.orders ?? {})
  };
  return bay;
}

export function loadBay(s, raw) {
  const compact = s.ship.templateId !== 'petrel' && designRacks(s.ship.design) > 0;
  if (!compact && (s.ship.templateId !== 'petrel' || raw?.templateId !== SKIFF.id)) return null;
  const bay = compact ? compactHangar() : loadCraft(s, raw, initialBay(raw.stored ?? raw, s.day));
  raw ??= {};
  bay.refit = compact || (s.ship.design?.frame === 'petrel' ? designRacks(s.ship.design) > 0 : raw.refit === true);
  const slots = new Set();
  const registries = new Set(compact ? [] : [bay.registry]);
  const assigned = new Set();
  for (const item of (bay.refit && Array.isArray(raw.craft) ? raw.craft : []).slice(0, rackLimit(s))) {
    const spec = smallCraftOf(item);
    if (!spec || typeof item.id !== 'string' || !/^RC-[1-9]\d{0,6}$/.test(item.id) || slots.has(item.id)) continue;
    const stored = craftRecord(item.stored ?? item, s.day, spec);
    if (registries.has(stored.registry) || (s.isFleetView && item.state !== 'berthed')) continue;
    slots.add(item.id);
    registries.add(stored.registry);
    const roles = {};
    for (const key of spec.seats === 1 ? ['pilot'] : ['pilot', 'specialist']) {
      const name = crewName(item.roles?.[key]);
      roles[key] = name && !assigned.has(name) && (item.state === 'deployed' || s.company.crew.some((person) => person.name === name)) ? name : null;
      if (item.state === 'berthed' && roles[key]) assigned.add(roles[key]);
    }
    bay.craft.push(loadCraft(s, item, {
      id: item.id, name: stored.name, registry: stored.registry, templateId: spec.id, hullClass: spec.name, state: 'berthed',
      fleetId: null, stored, accounts: null, roles, readyDay: within(item.readyDay, s.day + DECK_RULES.serviceRepairDays)
    }));
  }
  const next = [...slots].map((id) => Number(id.slice(3)) + 1);
  bay.nextRackId = Math.max(1, within(raw.nextRackId, 9999999, 1), ...next);
  bay.craft = bay.craft.filter((item) => item.state !== 'empty' && (held(item) || deployedCraft(s, item) || hasRecoveryCase(s, item)));
  if (bay.refit && Array.isArray(raw.orders)) {
    const orders = raw.orders.filter(o => o && Object.hasOwn(SMALL_CRAFT, o.kind) && typeof o.kind === 'string'
      && Object.hasOwn(systemById, o.yard) && systemById[o.yard].yard && typeof o.yard === 'string'
      && within(o.due, s.day + SMALL_CRAFT[o.kind].buildDays)).slice(0, Math.max(0, rackLimit(s) - bay.craft.length));
    if (orders.length) bay.orders = orders.map(({ kind, yard, due }) => ({ kind, yard, due }));
  }
  if (bay.state === 'deployed' && !deployedCraft(s, bay) && !hasRecoveryCase(s, bay)) {
    Object.assign(bay, { state: 'empty', fleetId: null, stored: null, accounts: null });
  }
  restoreLocalWing(s, bay, raw);
  return bay;
}

export function restoreDeck(s) {
  if (s.ship.hangar || designRacks(s.ship.design)) s.ship.hangar = loadBay(s, s.ship.hangar);
}

export function carrierCraft(s) {
  const bay = s.ship.hangar;
  return bay?.templateId === 'compact-deck' ? bay.craft : bay ? [bay, ...bay.craft] : [];
}

export const stowedCraft = (s) => carrierCraft(s).filter(held);

const craftSpec = (bay) => smallCraftOf(bay) ?? SKIFF;
export const berthValue = (s) => stowedCraft(s).reduce((sum, bay) => sum + tradeInValue({ ...bay.stored, shipValue: craftSpec(bay).shipValue }, s.day), 0);

function docksideBlocker(s) {
  if (s.ship.travelPlan) return `Dock ${s.ship.name} before moving a craft between the hangar and the roster.`;
  if (s.taskFleetFor('flagship')?.run) return 'Wait until the formation finishes its voyage.';
  return null;
}

function hullRoom(s, count) {
  return s.fleet.length + 1 + count <= operatorHullLimit(s.fleetCommand.chartered);
}

function unberthBlocker(s, bay) {
  if (!held(bay)) return 'That craft is not berthed.';
  return docksideBlocker(s) ?? (hullRoom(s, 1) ? null : 'Free an active hull slot to unberth this craft.');
}

export function makeCraft(s, record, spec) {
  const ship = new Ship({
    name: record.name, fuel: record.fuel, fuelCapacity: spec.fuelCapacity, dailyFuelConsumption: spec.dailyFuel, location: s.ship.location
  });
  Object.assign(ship, record, {
    location: s.ship.location, templateId: spec.id, hullClass: spec.hullClass ?? spec.name, role: spec.role, layout: spec.layout ?? 'old-cutter',
    minCrew: spec.seats ?? spec.minCrew, optimalCrew: spec.seats ?? spec.optimalCrew, maxCrew: spec.seats ?? spec.maxCrew, cargoCapacity: spec.cargoCapacity,
    utilitySlots: spec.utilitySlots, shipValue: spec.shipValue, contractScale: spec.contractScale, integrity: record.compartments.hull
  });
  // The hull's active compartments and modules must not share save references.
  ship.compartments = { ...record.compartments };
  ship.modules = [...record.modules];
  ship.historyLog = [...record.historyLog];
  return ship;
}

function unberth(s, bay) {
  const ship = makeCraft(s, bay.stored, craftSpec(bay));
  const entry = Fleet.addUnberthedShip(s, ship, bay.fleetId, bay.accounts);
  Object.assign(bay, { state: 'deployed', fleetId: entry.id, stored: null, accounts: null });
  return entry;
}

export function unberthSkiff(s) {
  const bay = s.ship.hangar;
  const blocker = unberthBlocker(s, bay);
  if (blocker) return s.say(blocker, false);
  const entry = unberth(s, bay);
  return s.say(`${entry.ship.name} unberthed and holding alongside. Assign a captain and crew in Fleet.`);
}

export function tradeInFlightDeckBlocker(s) {
  if (s.ship.hangar?.orders?.length) return 'Collect pending flight deck orders before trading this ship.';
  if (wingDepartureBlocker(s.ship)) return wingDepartureBlocker(s.ship);
  const count = stowedCraft(s).length;
  if (!count) return null;
  return docksideBlocker(s) ?? (hullRoom(s, count) ? null : 'Free active hull slots for every craft before trading the carrier.');
}

export function offloadForTrade(s) {
  for (const bay of stowedCraft(s)) unberth(s, bay);
}

function berthBlocker(s, entry) {
  if (!entry) return 'That craft is away from the company.';
  if([s.accords?.watch?.entry,s.accords?.watch?.cover?.entry].includes(entry.id))return 'Release the exclusive supply assignment first.';
  if (!Fleet.canMeet(s, entry)) return 'Dock both ships at the same port.';
  const impound = s.getImpoundBlocker(entry.id, entry.ship);
  if (impound) return impound;
  if (s.taskFleetFor(entry.id) || s.taskFleetFor('flagship')?.run || onOreRoute(s, entry) || routeAssignment(s, entry) || s.getSurveyAssignment(entry.id) || s.getMiningAssignment(entry.id)) {
    return 'Release the craft from its fleet or route and finish any formation voyage first.';
  }
  if (s.company.crew.length + entry.crew.length > s.ship.maxCrew) return `Free enough bunks on ${s.ship.name} for the returning crew.`;
  return null;
}

function berth(s, bay) {
  const entry = bay?.state === 'deployed' ? deployedCraft(s, bay) : null;
  const blocker = berthBlocker(s, entry);
  if (blocker) return s.say(blocker, false);
  const { ship } = entry;
  const stored = craftRecord(ship, s.day, craftSpec(bay));
  Object.assign(bay, {
    name: ship.name, state: 'berthed', stored,
    accounts: { totals: { ...entry.totals }, quarterStart: { ...entry.quarterStart }, jobs: { ...entry.jobs }, orders: { ...entry.orders } }
  });
  if (bay.roles) {
    const returning = { pilot: ship.captain, specialist: entry.crew.find((crew) => crew !== ship.captain) };
    for (const role of Object.keys(bay.roles)) {
      const member = returning[role];
      const reserved = member && assignedToAnotherRack(s, bay, member.name);
      bay.roles[role] = member && !reserved ? member.name : null;
    }
  }
  for (const crew of entry.crew) {
    crew.setCaptainStatus(false);
    crew.post = null;
    delete crew.resigning;
    s.company.crew.push(crew);
  }
  s.ship.crewCount = s.company.crew.length;
  clearRecoveryHull(s, entry.id);
  s.fleet = s.fleet.filter((other) => other !== entry);
  s.fleetFollowUps = s.fleetFollowUps.filter((item) => item.entryId !== entry.id);
  return s.say(`${ship.name} secured in the hangar. Its crew is aboard ${s.ship.name}.`);
}

export const berthSkiff = (s) => berth(s, s.ship.hangar);

export function clearSoldCraft(s, entry) {
  const found = carrierCraft(s).find((bay) => bay.fleetId === entry.id && bay.registry === entry.ship.registry);
  if (!found) return;
  if (found.id) s.ship.hangar.craft = s.ship.hangar.craft.filter((bay) => bay !== found);
  else Object.assign(found, { state: 'empty', fleetId: null, stored: null, accounts: null });
}

const rackOf = (s, id) => s.ship.hangar?.craft?.find((item) => item.id === id) ?? null;
const atYard = (s) => !s.ship.travelPlan && systemById[s.ship.location].yard;
const crewRoles = (spec) => spec.seats === 1 ? ['pilot'] : ['pilot', 'specialist'];

function roleBlocker(crew, role) {
  if (!crew?.isFit || crew.fatigue >= 90) return 'Needs a fit, rested crew member.';
  const skill = role === 'pilot' ? 'navigation' : 'engineering';
  const minimum = role === 'pilot' ? DECK_RULES.minNavigation : DECK_RULES.minEngineering;
  return crew.attributes[skill] >= minimum ? null : `Needs ${minimum} ${skill}.`;
}

function assignedToAnotherRack(s, bay, name) {
  return stowedCraft(s).some((other) => other !== bay && other.roles && Object.values(other.roles).includes(name));
}

function seatBlocker(s, bay, crew, role) {
  if (crew?.isFounder || crew?.isPartner || crew === s.ship.captain) return 'Keep the owner and commanding crew on the carrier.';
  if (crew && assignedToAnotherRack(s, bay, crew.name)) return 'Already assigned to another craft.';
  if (hasDeckPost(s.ship, crew?.name)) return 'Already on deck watch.';
  const otherRole = role === 'pilot' ? 'specialist' : 'pilot';
  if (crew?.name && bay.roles[otherRole] === crew.name) return 'The other seat needs its own crew member.';
  return roleBlocker(crew, role);
}

export function flightCrewBlocker(ship, crew) {
  const spec = smallCraftOf(ship);
  if (!spec) return null;
  const pilot = ship.captain;
  const pilotIssue = roleBlocker(pilot, 'pilot');
  if (pilotIssue) return `Pilot: ${pilotIssue}`;
  if (spec.seats === 2) {
    const specialist = crew.find((member) => member !== pilot);
    const issue = roleBlocker(specialist, 'specialist');
    if (issue) return `Systems seat: ${issue}`;
  }
  return null;
}

function crewFor(s, bay) {
  return crewRoles(craftSpec(bay)).map((role) => ({ role, crew: s.company.crew.find((person) => person.name === bay.roles[role]) }));
}

function readiness(s, bay, { sortie = false } = {}) {
  if (!held(bay)) return 'Bring the craft back into its rack first.';
  if (bay.wing) return 'This craft is still flying a local sortie.';
  if ((s.ship.compartments.engineeringBay ?? 0) < DECK_RULES.minBayCondition) return `Repair the carrier’s engineering bay to ${DECK_RULES.minBayCondition}%.`;
  if (bay.readyDay > s.day) return `Deck crew are servicing this craft through day ${bay.readyDay - 1}.`;
  if (bay.stored.compartments.hull < DECK_RULES.minHull || bay.stored.compartments.engines < 35) return 'The craft needs hull or drive repairs.';
  if (bay.stored.compartments.lifeSupport < 40) return 'Repair the craft’s life support.';
  if (bay.stored.fuel < DECK_RULES.minLaunchFuel) return `Needs at least ${DECK_RULES.minLaunchFuel} fuel.`;
  const jobs = crewFor(s, bay);
  for (const { role, crew } of jobs) {
    const issue = seatBlocker(s, bay, crew, role);
    if (issue) return `${role === 'pilot' ? 'Pilot' : 'Systems seat'}: ${issue}`;
  }
  if (!sortie && s.activeCrew().length - jobs.length < s.ship.minCrew) return `Keep ${s.ship.minCrew} fit crew aboard the carrier.`;
  return capitalDeckBlocker(s);
}

export function sortieReadiness(s, bay) {
  return readiness(s, bay, { sortie: true });
}

export function dropLostRack(s, bay) {
  s.ship.hangar.craft = s.ship.hangar.craft.filter((item) => item !== bay);
}

function refitBlocker(s) {
  if (!s.ship.hangar) return 'The flagship needs a compatible hangar.';
  if (s.ship.hangar.refit) return 'The flight deck is already fitted.';
  if (!atYard(s)) return 'Dock the Kittiwake at a shipyard for the flight-deck refit.';
  if (s.company.cash < DECK_RULES.price) return 'The account cannot cover the refit.';
  return null;
}

function purchaseBlocker(s, spec) {
  const bay = s.ship.hangar;
  if (!spec) return 'Choose a compact craft.';
  if (!bay?.refit) return 'Fit the flight deck first.';
  if (!atYard(s)) return 'Dock at a shipyard to buy a craft.';
  if (bay.craft.length + (bay.orders?.length ?? 0) >= rackLimit(s)) return 'All compact racks are reserved. Sell a craft to free one.';
  return s.company.cash < spec.price ? 'The account cannot cover this craft.' : null;
}

function spend(s, amount, kind = 'otherExpense') {
  const owner = s.deckOwner;
  if (owner) Fleet.spend(owner, owner.getFleetShip(s.fleetEntryId), amount, kind);
  else {
    s.company.cash -= amount;
    s.trackFinance({ [kind]: amount });
  }
}

export function refitDeck(s) {
  if (s.ship.design?.frame === 'petrel' && !s.isFleetView) return s.refitShip('mission', 'deck');
  const blocker = refitBlocker(s);
  if (blocker) return s.say(blocker, false);
  spend(s, DECK_RULES.price);
  s.ship.hangar.refit = true;
  return s.say('Flight deck fitted. Two compact racks are open alongside the original skiff berth.');
}

export function buyCraft(s, kind) {
  const spec = smallCraftOf({ templateId: kind });
  const blocker = purchaseBlocker(s, spec);
  if (blocker) return s.say(blocker, false);
  const bay = s.ship.hangar;
  spend(s, spec.price);
  const due = s.day + spec.buildDays;
  (bay.orders ??= []).push({ kind, yard: s.ship.location, due });
  return s.say(`${spec.name} ordered. Collect at ${systemById[s.ship.location].name} from day ${due}.`);
}

export function collectOrders(s, ship) {
  const bay = ship.hangar;
  if (!bay?.orders?.length || ship.travelPlan) return;
  bay.orders = bay.orders.filter(({ kind, yard, due }) => {
    if (ship.location !== yard || s.day < due) return true;
    deliverCraft(s, ship, SMALL_CRAFT[kind]);
    return false;
  });
  if (!bay.orders.length) delete bay.orders;
}

function deliverCraft(s, ship, spec) {
  const bay = ship.hangar;
  const serial = bay.nextRackId++;
  const name = `${spec.defaultName} ${serial}`;
  const suffix = `-R${serial}`;
  const registry = `${ship.registry.slice(0, 30 - suffix.length)}${suffix}`;
  const stored = craftRecord({ name, registry, acquiredDay: s.day, historyLog: [`Day ${s.day}: Delivered to ${ship.name}.`] }, s.day, spec);
  bay.craft.push({
    id: `RC-${serial}`, name, registry: stored.registry, templateId: spec.id, hullClass: spec.name, state: 'berthed',
    fleetId: null, stored, roles: { pilot: null, ...(spec.seats === 2 ? { specialist: null } : {}) }, readyDay: 0, accounts: null
  });
  s.stats.shipsOwned = (s.stats.shipsOwned ?? 1) + 1;
  s.log(`${name} delivered to ${ship.name}. Assign ${spec.seats === 1 ? 'a pilot' : 'a pilot and systems officer'} in the hangar.`);
}

export function assignSeat(s, id, role, name) {
  const bay = rackOf(s, id);
  if (!held(bay) || bay.wing || !crewRoles(craftSpec(bay)).includes(role)) return s.say('Choose a seat on a berthed craft.', false);
  if (!name) {
    bay.roles[role] = null;
    return s.say(`${bay.name}: seat cleared.`);
  }
  const crew = s.company.crew.find((person) => person.name === name);
  const blocker = seatBlocker(s, bay, crew, role);
  if (blocker) return s.say(blocker, false);
  bay.roles[role] = crew.name;
  return s.say(`${crew.name} assigned to ${bay.name}.`);
}

export function launchSmallCraft(s, id) {
  if (s.ship.design?.frame === 'carrier') return s.say('Use the carrier’s local flight orders to launch this craft.', false);
  const bay = rackOf(s, id);
  const blocker = unberthBlocker(s, bay) ?? readiness(s, bay);
  if (blocker) return s.say(blocker, false);
  const crew = crewFor(s, bay).map(({ crew: person }) => person);
  const entry = unberth(s, bay);
  Fleet.transferFlightCrew(s, entry, crew);
  return s.say(`${entry.ship.name} unberthed under ${crew[0].name}. Give it a port or a fleet assignment.`);
}

export const recoverSmallCraft = (s, id) => berth(s, rackOf(s, id));

function rendezvousQuote(s, entry) {
  if (!entry) return null;
  const port = s.ship.travelPlan?.to ?? s.ship.location;
  if (!entry.ship.travelPlan && entry.ship.location === port) return null;
  const current = entry.orders.dispatch;
  const ordered = current?.port === port && current.mode === 'hold';
  return { port, ordered, blocker: Fleet.shipDispatchBlocker(s, entry, port, 'hold') };
}

export function rendezvousSmallCraft(s, id) {
  const bay = rackOf(s, id);
  const entry = bay?.state === 'deployed' ? deployedCraft(s, bay) : null;
  const quote = rendezvousQuote(s, entry);
  if (!quote || quote.blocker || quote.ordered) return s.say(quote?.blocker ?? 'No new rendezvous is needed.', false);
  return Fleet.dispatchShip(s, entry.id, quote.port, 'hold');
}

function deckFuelAvailable(s) {
  const planned = s.ship.travelPlan ? s.ship.travelPlan.daysRemaining * s.getDailyFuelBurn() : s.getJumpFuelCost();
  return Math.max(0, s.ship.fuel - planned - s.getDailyFuelBurn() * 2);
}

function fuelTransfer(s, bay) {
  return Math.max(0, Math.min(craftSpec(bay).fuelCapacity - bay.stored.fuel, deckFuelAvailable(s)));
}

export function refuelSmallCraft(s, id) {
  const bay = rackOf(s, id);
  if (!held(bay) || bay.wing) return s.say('Recover the craft before refuelling it from the carrier.', false);
  const units = fuelTransfer(s, bay);
  if (!units) return s.say('No carrier fuel is available for this craft.', false);
  s.ship.fuel -= units;
  bay.stored.fuel += units;
  return s.say(`Transferred ${units} fuel from the carrier to ${bay.name}.`);
}

function serviceQuote(s, bay) {
  const spec = craftSpec(bay);
  const damage = Object.values(bay.stored.compartments).reduce((sum, integrity) => sum + 100 - integrity, 0);
  const fuel = Math.max(0, spec.fuelCapacity - bay.stored.fuel);
  const fuelCost = fuel * s.fuelPriceAt(s.ship.location);
  return { damage, fuel, fuelCost, cost: damage * 54 + fuelCost };
}

export function serviceSmallCraft(s, id) {
  const bay = rackOf(s, id);
  if (!held(bay) || bay.wing || !atYard(s)) return s.say('Secure the craft in its rack while docked at a shipyard.', false);
  if (bay.readyDay > s.day) return s.say('The craft is already being serviced.', false);
  const quote = serviceQuote(s, bay);
  if (!quote.cost || s.company.cash < quote.cost) return s.say(quote.cost ? 'The account cannot cover the service.' : 'No service is due.', false);
  spend(s, quote.cost - quote.fuelCost, 'repair');
  spend(s, quote.fuelCost, 'fuel');
  for (const system of Object.keys(bay.stored.compartments)) bay.stored.compartments[system] = 100;
  bay.stored.fuel += quote.fuel;
  bay.stored.repairsPerformed += Number(quote.damage > 0);
  bay.readyDay = s.day + DECK_RULES.serviceRepairDays;
  return s.say(`${bay.name} serviced for ${formatTallies(quote.cost)}. Ready on day ${bay.readyDay}.`);
}

export function sellSmallCraft(s, id) {
  const bay = rackOf(s, id);
  if (!held(bay) || bay.wing || !atYard(s)) return s.say('Berth the craft at a shipyard before selling it from the hangar.', false);
  const price = tradeInValue({ ...bay.stored, shipValue: craftSpec(bay).shipValue }, s.day);
  const owner = s.deckOwner;
  if (owner) Fleet.earn(owner, owner.getFleetShip(s.fleetEntryId), price);
  else {
    s.company.cash += price;
    s.trackFinance({ income: price });
  }
  s.ship.hangar.craft = s.ship.hangar.craft.filter((item) => item !== bay);
  return s.say(`Sold ${bay.name} for ${formatTallies(price)} and freed a rack.`);
}

export function deckView(s) {
  const bay = s.ship.hangar;
  if (!bay) return null;
  const quote = s.ship.design?.frame === 'petrel' && !s.isFleetView ? s.quoteYardRefit('mission', 'deck') : null;
  return {
    orders: (bay.orders ?? []).map(o => ({ ...o, port: systemById[o.yard].name, name: SMALL_CRAFT[o.kind].name })),
    refit: bay.refit, refitCost: quote?.price ?? DECK_RULES.price, refitDays: quote?.days,
    refitBlocker: quote ? quote.blocker : refitBlocker(s), limit: rackLimit(s), capital: wingView(s),
    offers: Object.values(SMALL_CRAFT).map((spec) => ({ ...spec, blocker: purchaseBlocker(s, spec) })),
    craft: bay.craft.map((item) => {
      const entry = deployedCraft(s, item);
      const ship = entry?.ship;
      const spec = craftSpec(item);
      return {
        id: item.id, name: ship?.name ?? item.name, registry: item.registry, type: spec.name, templateId: spec.id, seats: spec.seats,
        state: item.state, port: ship?.travelPlan?.to ?? ship?.location ?? null, underway: Boolean(ship?.travelPlan),
        fleetId: entry?.id ?? null, groupId: entry ? s.taskFleetFor(entry.id)?.id ?? null : null,
        rendezvous: rendezvousQuote(s, entry),
        fuel: item.stored?.fuel ?? ship?.fuel ?? null, fuelCapacity: spec.fuelCapacity, hull: item.stored?.compartments.hull ?? ship?.integrity ?? null,
        manifest: crewRoles(spec).map(role=>({role,name:item.roles[role]})),
        assignments: held(item) && !item.wing ? crewRoles(spec).map((role) => ({
          role, name: item.roles[role],
          candidates: s.company.crew.filter((crew) => !crew.isFounder && !crew.isPartner && crew !== s.ship.captain)
            .map((crew) => ({ name: crew.name, blocker: seatBlocker(s, item, crew, role) }))
        })) : [],
        blocker: held(item) ? (s.isFleetView || s.ship.design?.frame === 'carrier' ? sortieReadiness(s, item) : unberthBlocker(s, item) ?? readiness(s, item)) : berthBlocker(s, entry),
        transfer: held(item) && !item.wing ? fuelTransfer(s, item) : 0,
        service: held(item) && !item.wing && atYard(s) && item.readyDay <= s.day ? serviceQuote(s, item) : null,
        sale: held(item) && !item.wing && atYard(s) ? tradeInValue({ ...item.stored, shipValue: spec.shipValue }, s.day) : null
      };
    })
  };
}

export function hangarView(s) {
  const bay = s.ship.hangar;
  if (bay?.templateId !== SKIFF.id) return null;
  const entry = deployedCraft(s, bay);
  return {
    name: entry?.ship.name ?? bay.name, state: bay.state, port: entry?.ship.travelPlan?.to ?? entry?.ship.location ?? null,
    underway: Boolean(entry?.ship.travelPlan), blocker: bay.state === 'berthed' ? unberthBlocker(s, bay) : berthBlocker(s, entry)
  };
}

export function hangarProblems(s) {
  const slots = carrierCraft(s);
  if (slots.length + (s.ship.hangar?.orders?.length ?? 0) > rackLimit(s) + Number(s.ship.hangar?.templateId === SKIFF.id) || new Set(slots.map(({ registry }) => registry)).size !== slots.length
    || slots.some((bay) => !['berthed', 'deployed', 'empty'].includes(bay.state)
      || (bay.state === 'berthed') !== Boolean(bay.stored)
      || (bay.state === 'berthed' && deployedCraft(s, bay)))) return [s.ship.name + ' hangar does not match the fleet roster'];
  const airborne = slots.filter(({ wing }) => wing);
  const occupied = [...Object.values(s.ship.hangar?.deck ?? {}).filter(Boolean), ...airborne.flatMap(({ roles }) => Object.values(roles))];
  if (new Set(occupied).size !== occupied.length || airborne.some((bay) => bay.wing.from !== s.ship.location || s.ship.travelPlan
    || !held(bay) || bay.stored.fuel < 0 || Object.values(bay.roles).some((name) => !s.company.crew.some((person) => person.name === name)))) {
    return [s.ship.name + ' local wing has a posting, fuel or recovery position mismatch'];
  }
  return [];
}
