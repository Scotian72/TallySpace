import * as Post from './OutlawPost.js';
import { safetyBlocker } from './CrewSafety.js';
import { noteJobMoment, rememberJob } from './CrewJobMemory.js';
import { formatTallies } from '../currency.js';
import { systemById, laneDays } from '../data/systems.js';
import { CONTRACT_ADVANCE_SHARE, CONTRACT_TYPES, DIFFICULTIES } from '../data/rules.js';
import { BATTLE_POLICIES, DISPATCH_MODES, FLEET_DISPATCH_MODES, FLEET_JOBS, FLEET_LOSS_POLICIES, PATROL_RESPONSE, REMOTE_SHIP_ORDERS, TASK_FLEET_RULES as RULES, hullCommandPoints } from '../data/fleetCommand.js';
import { sanitizeShipName } from './ShipBuilder.js';
import * as Fleet from './Fleet.js';
import { fleetAssignment } from './Demand.js';
import { jobBlocker as crewJobBlocker } from './Characters.js';
import * as Factions from './Factions.js';
import * as Reach from './Reach.js';
import * as Regions from './Regions.js';
import * as Work from './Work.js';
import { holdFree } from './Trade.js';
import { captainRecord } from './FleetCalls.js';
import { jobExperience, recordPosting } from './CrewCareer.js';
import { recordCrewRelations } from './CrewRelations.js';
import { credentialOdds } from './CrewCredentials.js';
import { contractGrowth } from './Growth.js';
import { recordSurveyJob } from './SurveyCharts.js';
import { lanePlaces } from './Course.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { wingDepartureBlocker } from './CarrierWing.js';
import { activeMandate, commanderShip, loadMandate, mandateView, radioBlocker, setMandate } from './FleetAuthority.js';
import { droneBlocker, armourName, weaponKind } from './FlightEquipment.js';
import * as Remote from './RemoteFleetCombat.js';
import { assignedElsewhere, patrolWaitingForApproval, reliefInProgress, viewAssistance } from './CombatRelief.js';
import { bookWorkSettlement, loadOperations, recordOperations } from './OperatingAccounts.js';
import { reserveStores } from './VoyageStores.js';
import { destinationAccess } from './Contacts.js';
import * as PatrolContracts from './PatrolContracts.js';
import { watchBase } from './MiningPatrol.js';
import { canSpendOnWork } from './CashPlan.js';
import { checkIn, itineraryAccess, itineraryInput, itineraryOrder, normalizeDispatch, pendingStops } from './DispatchItinerary.js';

export const FLAGSHIP = 'flagship';
export const FLEET_ROLES = { cargo: 'Freight', escort: 'Escort', strike: 'Strike', survey: 'Survey', science: 'Science', support: 'Support' };
const portExists = (id) => Object.hasOwn(systemById, id);
const valid = (dictionary, key) => Object.hasOwn(dictionary, key);
const count = (n, limit = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= limit ? n : 0;
const nameOf = (id) => systemById[id].short;
const regionOf = (id) => systemById[id]?.region;
const memberShip = (s, id) => id === FLAGSHIP ? s.ship : Fleet.getFleetShip(s, id)?.ship;
const memberView = (s, id) => id === FLAGSHIP ? s : Fleet.fleetView(s, Fleet.getFleetShip(s, id));
const groupById = (s, id) => s.fleetCommand.groups.find((group) => group.id === id);
export const taskFleetFor = (s, id) => s.fleetCommand?.groups.find((group) => group.members.some((member) => member.id === id)) ?? null;
export const fleetGroupLimit = (s) => s.fleetCommand.chartered ? RULES.groupLimit : 1;
export const formationLimit = (s) => s.fleetCommand.chartered ? RULES.charterFormationPoints : RULES.basicFormationPoints;
export const formationPoints = (s, group) => group.members.reduce((total, { id }) => total + hullCommandPoints(memberShip(s, id)), 0);

function capacityBlocker(s, group, ship) {
  const limit = formationLimit(s);
  const points = formationPoints(s, group) + (ship ? hullCommandPoints(ship) : 0);
  return points > limit ? `This formation would use ${points} of ${limit} command points. Free capacity before proceeding.` : null;
}

export function newFleetCommand() {
  return { chartered: false, nextId: 1, groups: [] };
}

export function charterBlocker(s) {
  if (s.fleetCommand.chartered) return 'Your company already has a fleet charter.';
  if (s.isOver || s.ship.travelPlan || !s.hasShipyard()) return 'Register the charter while docked at a shipyard.';
  if (s.reputation < RULES.charterReputation) return `Needs company reputation ${RULES.charterReputation}.`;
  if (s.company.cash < RULES.charterPrice) return `Needs ${formatTallies(RULES.charterPrice)} in cash.`;
  return null;
}

export function registerCharter(s) {
  const blocker = charterBlocker(s);
  if (blocker) return s.say(blocker, false);
  s.company.cash -= RULES.charterPrice;
  s.trackFinance({ otherExpense: RULES.charterPrice });
  s.fleetCommand.chartered = true;
  return s.say('Fleet charter registered. Your company can operate five fleets and 25 ships.');
}

export function createFleet(s, rawName) {
  if (s.fleetCommand.groups.length >= fleetGroupLimit(s)) {
    return s.say(s.fleetCommand.chartered ? 'You already command five fleets.' : 'Register a fleet charter to command another fleet.', false);
  }
  const id = `FG-${s.fleetCommand.nextId++}`;
  const name = sanitizeShipName(rawName, `Fleet ${Number(id.slice(3))}`);
  s.fleetCommand.groups.push({
    id, name, members: [], commander: null, duty: 'convoy', order: null, run: null, lastJobDay: null,
    receipts: [], retreatHull: 35, battlePolicy: 'protect', battleReports: [], patrol: null, patrolResponse: 'ask', delivered: 0, income: 0, costs: 0,
    lossPolicy: 'continue', lastLossReview: null
  });
  return s.say(`${name} formed. Assign ships and choose a commander in Fleet.`);
}

export function disbandFleet(s, id) {
  const group = groupById(s, id);
  if (!group) return s.say('That fleet no longer exists.', false);
  if (group.run || group.members.some((member) => memberShip(s, member.id)?.travelPlan)) return s.say('Wait until every ship is docked before disbanding.', false);
  for (const member of group.members) releaseMember(s, member.id);
  s.fleetCommand.groups = s.fleetCommand.groups.filter((other) => other !== group);
  return s.say(`${group.name} disbanded. Its ships are holding at their ports.`);
}

function releaseMember(s, id) {
  const entry = Fleet.getFleetShip(s, id);
  if (entry) Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
}

// Membership alone is not a commitment. An outbound order, patrol or
// itinerary must not be cancelled by a change of flagship.
export function idleFormation(s, id) {
  const group = taskFleetFor(s, id);
  return !group || (!group.run && !group.patrol && !pendingStops(group.order).length &&
    (!group.order || (group.order.mode === 'hold' && group.order.arrived)) &&
    group.members.every(m => !memberShip(s, m.id)?.travelPlan));
}

// A defection or seizure still requires the owner's review. Only a battle
// loss (including a reserve taking over) triggers immediate succession.
export function detachLostShip(s, id, { succession = false } = {}) {
  const group = taskFleetFor(s, id);
  if (!group) return;
  group.members = group.members.filter((member) => member.id !== id);
  if (group.commander === id) {
    const relief = succession && group.members.find(m => {
      const ship = memberShip(s, m.id);
      return ship?.integrity > 0 && ship.captain?.isFit;
    });
    group.commander = relief?.id ?? null;
    if (relief) {
      const ship = memberShip(s, relief.id);
      recordPosting(s, ship.captain, ship, 'Assumed command of ' + group.name);
      s.log(ship.captain.name + ' takes command of ' + group.name + ' aboard ' + ship.name + '.');
    }
  }
  if (!group.members.length) {
    if (group.patrol) standDown(group);
    group.order = null;
    group.run = null;
  }
}

export function memberBlocker(s, memberId, groupId = null) {
  const current = taskFleetFor(s, memberId);
  const group = groupById(s, groupId);
  const ship = memberShip(s, memberId);
  if (!ship || (groupId && !group)) return 'Choose an owned ship and fleet.';
  if (memberId === FLAGSHIP && group?.patrol) return 'Stand down the sector patrol before adding the flagship.';
  if (current?.run || group?.run) return 'Wait for the current fleet voyage to settle.';
  if (ship.travelPlan || ship.activeContract) return 'Wait until this ship is docked.';
  if (group && group !== current) {
    const capacity = capacityBlocker(s, group, ship);
    if (capacity) return capacity;
  }
  if (group && s.getSurveyAssignment(memberId)) return 'Recall the survey expedition before adding this ship.';
  if (group && s.getDevelopmentAssignment(memberId)) return 'Release the project supplier before adding this ship.';
  if (group && (s.getOtherRegularDuty(memberId) || s.getMiningAssignment(memberId))) return 'Release this ship from its regular route first.';
  return null;
}

export function assignMember(s, memberId, groupId) {
  const blocker = memberBlocker(s, memberId, groupId);
  if (blocker) return s.say(blocker, false);
  const current = taskFleetFor(s, memberId);
  const group = groupById(s, groupId);
  const ship = memberShip(s, memberId);
  if (current === group || (!current && !group)) return s.say('The assignment is already set.');
  if (current) {
    current.members = current.members.filter((member) => member.id !== memberId);
    if (current.commander === memberId) current.commander = null;
    if (!current.members.length && current.patrol) standDown(current);
    releaseMember(s, memberId);
  }
  if (!group) return s.say(`${ship.name} left ${current.name}.`);
  const view = memberView(s, memberId);
  const role = suggestedRole(view);
  group.members.push({ id: memberId, role });
  if (!group.commander && ship.captain) group.commander = memberId;
  const entry = Fleet.getFleetShip(s, memberId);
  if (entry) {
    Object.assign(entry.orders, { hold: false, sendTo: null, dispatch: null });
    entry.jobOffers = [];
  }
  return s.say(`${ship.name} joined ${group.name}.`);
}

export function standDown(group) {
  group.order = null;
  group.patrol = null;
}

export function setGroupOrder(s, id, action, value, memberId) {
  const group = groupById(s, id);
  if (!group) return s.say('That fleet no longer exists.', false);
  if (['authority', 'departure-cap', 'risk-ceiling'].includes(action)) return setMandate(s, group, action, value);
  if (action === 'hold') {
    standDown(group);
    return s.say(`${group.name} will hold after any voyages underway.`);
  }
  if (action === 'patrol-response' && valid(PATROL_RESPONSE, value)) {
    if (group.mandate) return s.say('Use this commander’s mandate in HQ to change distress response.', false);
    group.patrolResponse = value;
    return s.say(group.name + ' patrol response set to “' + PATROL_RESPONSE[value] + '”.');
  }
  if (action === 'loss-policy' && valid(FLEET_LOSS_POLICIES, value)) {
    group.lossPolicy = value;
    return s.say(group.name + ' · ' + FLEET_LOSS_POLICIES[value] + '.');
  }
  if (action === 'retreat-hull' && [30,35,45,60,75].includes(Number(value))) {
    const radio = group.run?.contact?.fight ? radioBlocker(s, commanderShip(s, group)) : null;
    if (radio) return s.say(radio, false);
    group.retreatHull = Number(value);
    return s.say(group.name + ' will try to break off at ' + group.retreatHull + '% hull.');
  }
  if (action === 'battle-policy' && valid(BATTLE_POLICIES, value)) {
    const radio = group.run?.contact?.fight ? radioBlocker(s, commanderShip(s, group)) : null;
    if (radio) return s.say(radio, false);
    group.battlePolicy = value;
    return s.say(group.name + ' combat order set to ' + BATTLE_POLICIES[value].label.toLowerCase() + '.');
  }
  if (action === 'ship-combat' && valid(REMOTE_SHIP_ORDERS, value)) {
    const member = group.members.find(({ id }) => id === memberId);
    if (!member) return s.say('Choose a ship in this fleet.', false);
    const radio = group.run?.contact?.fight ? radioBlocker(s, memberShip(s, member.id)) : null;
    if (radio) return s.say(radio, false);
    if (value === 'doctrine') delete member.battleOrder;
    else member.battleOrder = value;
    return s.say(memberShip(s, member.id).name + ' will ' + REMOTE_SHIP_ORDERS[value].toLowerCase() + '.');
  }
  if (group.run) return s.say('Wait for the current fleet voyage to settle.', false);
  if (action === 'duty' && valid(FLEET_JOBS, value)) group.duty = value;
  else if (action === 'commander') {
    const ship = group.members.some((member) => member.id === value) ? memberShip(s, value) : null;
    if (value !== '' && !ship?.captain?.isFit) return s.say('Choose a fit captain serving in this fleet.', false);
    const changed = group.commander !== (value || null);
    group.commander = value || null;
    if (changed && ship?.captain) {
      recordPosting(s, ship.captain, ship, `Appointed fleet commander of ${group.name}`);
      return s.say(`${ship.captain.name} now commands ${group.name} from ${ship.name}.`);
    }
  } else if (action === 'role' && valid(FLEET_ROLES, value)) {
    const member = group.members.find((item) => item.id === memberId);
    if (!member) return s.say('That ship is no longer in this fleet.', false);
    member.role = value;
  } else return s.say('Choose a valid duty, commander or ship role.', false);
  return s.say(`${group.name} orders updated.`);
}

export function groupDispatchBlocker(s, group, port, mode) {
  if (!group?.members.length) return 'Assign at least one ship first.';
  if (!portExists(port) || !valid(FLEET_DISPATCH_MODES, mode)) return 'Choose a port and arrival order.';
  if (systemById[port].wild) return 'Only an independent flagship can provision a voyage into uncharted space.';
  const capacity = capacityBlocker(s, group);
  if (capacity) return capacity;
  const wing = group.members.map(({ id }) => wingDepartureBlocker(memberShip(s, id))).find(Boolean);
  if (wing) return wing;
  if (mode === 'patrol') {
    if (group.members.some(({ id }) => id === FLAGSHIP)) return 'Assign the patrol to a fleet away from the flagship.';
    if (!readyCommander(s, group)) return 'Appoint a fit fleet commander first.';
  }
  const crossers = group.members.filter(({ id }) => {
    const ship = memberShip(s, id);
    return systemById[ship.travelPlan?.to ?? ship.location].region !== systemById[port].region;
  });
  if(group.members.some(({id})=>{const ship=memberShip(s,id);return smallCraftOf(ship) && (ship.travelPlan?.to??ship.location)!==port;}))return 'Recover Tier 1 craft into the carrier before leaving this system.';
  if (crossers.length && !Regions.hasLicence(s)) return 'A company transit licence is required.';
  for (const { id } of group.members) {
    const ship = memberShip(s, id);
    const access = destinationAccess(s, ship.travelPlan?.to ?? ship.location, port);
    if (access) return access;
  }
  return null;
}

export function previewDispatch(s, id, port, fromOverride = null) {
  if (!portExists(port)) return null;
  const group = groupById(s, id);
  const identities = group ? group.members.map((member) => member.id) : memberShip(s, id) ? [id] : [];
  if (!identities.length) return null;
  const paths = identities.map((member) => {
    const ship = memberShip(s, member);
    const from = fromOverride ?? ship.travelPlan?.to ?? ship.location;
    const stops = Fleet.fleetCourse(from, port, (a, b) => Fleet.fleetLaneOpen(s, ship, a, b));
    if (!stops) return null;
    const view = memberView(s, member);
    const legs = [];
    let days = fromOverride ? 0 : ship.travelPlan?.daysRemaining ?? 0;
    let last = from;
    for (const to of stops) {
      days += view.getVoyageDays(laneDays(systemById[last], systemById[to])) + Reach.travelDelay(s, last, to);
      legs.push([last, to].sort().join('|'));
      last = to;
    }
    return { days, legs };
  });
  const open = paths.filter(Boolean);
  return {
    legs: [...new Set(open.flatMap((path) => path.legs))],
    days: Math.max(0, ...open.map((path) => path.days)),
    blocked: paths.length - open.length
  };
}

export function previewItinerary(s, id, ports) {
  const legs = new Set();
  let sailing = 0;
  let blocked = false;
  const stops = ports.map((port, index) => {
    if (blocked) return { port, days: null };
    const plot = previewDispatch(s, id, port, ports[index - 1]);
    if (!plot || plot.blocked) {
      blocked = true;
      return { port, days: null, blocked: true };
    }
    plot.legs.forEach((leg) => legs.add(leg));
    sailing += plot.days;
    return { port, days: sailing };
  });
  return { legs: [...legs], days: blocked ? null : sailing, blocked, stops };
}

export function itineraryBlocker(s, id, ports, mode) {
  const group = groupById(s, id);
  const entry = Fleet.getFleetShip(s, id);
  const invalid = itineraryInput(ports, group ? FLEET_DISPATCH_MODES : DISPATCH_MODES, mode);
  if (invalid) return invalid;
  if (!group && !entry) return 'Choose a ship or fleet.';
  if (group?.members.some(({ id }) => id === FLAGSHIP)) return 'Remove the flagship from this fleet before setting remote stops.';
  const initial = group ? groupDispatchBlocker(s, group, ports[0], 'hold') : Fleet.shipDispatchBlocker(s, entry, ports[0], 'hold');
  if (initial) return initial;
  if (group && !readyCommander(s, group)) return 'Appoint a fit fleet commander first.';
  const ships = group ? group.members.map(({ id }) => memberShip(s, id)) : [entry.ship];
  return itineraryAccess(s, ships, ports);
}

export function dispatchItinerary(s, id, ports, mode) {
  const blocker = itineraryBlocker(s, id, ports, mode);
  if (blocker) return s.say(blocker, false);
  const group = groupById(s, id);
  const entry = Fleet.getFleetShip(s, id);
  if (group) {
    group.patrol = null;
    group.order = itineraryOrder(ports, mode);
  } else Fleet.setShipItinerary(s, entry, ports, mode);
  const name = group?.name ?? entry.ship.name;
  const queued = group?.run || entry?.ship.travelPlan ? ' Queued after the current voyage.' : '';
  return s.say(`${name} ordered to make ${ports.length} stops, starting at ${nameOf(ports[0])}.${queued}`);
}

export function standDownItinerary(s, id) {
  const group = groupById(s, id);
  const entry = Fleet.getFleetShip(s, id);
  const order = group?.order ?? entry?.orders.dispatch;
  if (order?.resume) {
    if (group && order.resume.mode === 'patrol') group.patrol = null;
    delete order.resume;
    return s.say('Remaining itinerary cancelled. The distress response will continue.');
  }
  if (!pendingStops(order).length) return s.say('This command has no pending itinerary.', false);
  if (group) {
    group.order = null;
    group.patrol = null;
  } else Object.assign(entry.orders, { dispatch: null, sendTo: null, hold: true });
  return s.say(`${group?.name ?? entry.ship.name} stood down. Any current passage will finish.`);
}

export function dispatchGroup(s, id, port, mode, { relief = false } = {}) {
  const group = groupById(s, id);
  const blocker = groupDispatchBlocker(s, group, port, mode);
  if (blocker) return s.say(blocker, false);
  if (!relief) group.patrol = mode === 'patrol' ? { base: port, stops: 0, visits: {} } : null;
  const arrived = mode === 'patrol' && !group.run && dockedTogether(s, group) === port;
  group.order = { port, mode, arrived };
  return s.say(`${group.name} ordered to ${systemById[port].name}. ${FLEET_DISPATCH_MODES[mode]}.${group.run ? ' Queued after the current voyage.' : ''}`);
}

// Relief can leave immediately from a dock. Subsequent legs use the normal dispatch tick.
export function reliefRoute(s, id, port, { departNow = true, sector = null } = {}) {
  const group = groupById(s, id);
  const entries = (group ? group.members.map((member) => Fleet.getFleetShip(s, member.id)) : [Fleet.getFleetShip(s, id)]);
  if (!entries.length || entries.some((entry) => !entry)) return { blocker: 'Choose a responder away from the flagship.' };
  const gateBlocker = group ? groupDispatchBlocker(s, group, port, 'hold') : Fleet.shipDispatchBlocker(s, entries[0], port, 'hold');
  if (gateBlocker) return { blocker: gateBlocker };
  if (group?.run?.job || entries.some((entry) => entry.ship.activeContract)) return { blocker: 'Finish the responder’s current contract first.' };
  if (group?.run?.contact?.fight || entries.some(({ rescue }) => rescue)) return { blocker: 'Responder is handling its own emergency.' };
  if (group && !readyCommander(s, group)) return { blocker: 'Appoint a fit fleet commander first.' };
  const crewIssue = entries.map((entry) => Fleet.workBlocker(s, entry)).find(Boolean);
  if (crewIssue) return { blocker: crewIssue };
  const first = entries[0].ship;
  const from = group?.run?.to ?? first.travelPlan?.to ?? first.location;
  const underway = Boolean(group?.run || first.travelPlan);
  if (group && !group.run && dockedTogether(s, group) !== from) return { blocker: 'Gather the responding fleet at one port first.' };
  if (sector && (regionOf(from) !== sector || regionOf(port) !== sector)) return { blocker: 'Outside the assigned patrol sector.' };
  const open = (a, b) => (!sector || patrolLane(s, a, b, sector)) && (group ? formationCanUseLane(s, group, a, b) : Fleet.fleetLaneOpen(s, first, a, b));
  const course = Fleet.fleetCourse(from, port, open);
  if (!course) return { blocker: 'No open route to the rendezvous.' };
  const views = entries.map((entry) => Fleet.fleetView(s, entry));
  let days = Math.max(...entries.map(({ ship }) => ship.travelPlan?.daysRemaining ?? 0));
  let last = from;
  for (const [index, to] of course.entries()) {
    const base = laneDays(systemById[last], systemById[to]);
    const legDays = Math.max(...views.map((view) => view.getVoyageDays(base))) + Reach.travelDelay(s, last, to);
    if (views.some((view) => view.getVoyageFuel(legDays) > view.getFuelCapacity())) return { blocker: 'A responder cannot fuel a leg on this route.' };
    days += legDays + (underway || index > 0 || !departNow ? 1 : 0);
    last = to;
  }
  let firstLeg = null;
  if (!underway && course.length) {
    const base = laneDays(systemById[from], systemById[course[0]]);
    firstLeg = group ? groupLeg(s, group, course[0], base, 1) : Fleet.planFleetLeg(s, entries[0], course[0], base, null, { reserveDays: 1 });
    if (firstLeg.blocker) return { blocker: firstLeg.blocker };
    if (s.company.cash - firstLeg.cost < -DIFFICULTIES[s.difficulty].creditLimit) return { blocker: 'The company cannot cover departure fuel and tolls.' };
  }
  return { days, firstLeg, group, entries, legs: course.length, underway };
}

export function dispatchCombatRelief(s, id, port, route, sector) {
  const previous = route.group?.order ?? route.entries[0].orders.dispatch;
  const ordered = route.group ? dispatchGroup(s, id, port, 'hold', { relief: true }) : Fleet.dispatchShip(s, id, port, 'hold');
  if (!ordered.ok) return ordered;
  const current = route.group?.order ?? route.entries[0].orders.dispatch;
  if (pendingStops(previous).length) {
    current.resume = previous;
    s.log(`${route.group?.name ?? route.entries[0].ship.name}: itinerary paused for the distress response.`);
  }
  if (route.group && sector) route.group.order.sectorOnly = true;
  if (route.firstLeg) {
    if (route.group) launchGroup(s, route.group, route.firstLeg, null, { automated: true });
    else Fleet.launchFleetLeg(s, route.entries[0], route.firstLeg);
  }
  return ordered;
}

export function resumeReliefItineraries(s) {
  for (const group of s.fleetCommand.groups) {
    if (!group.order?.resume || reliefInProgress(s, group.id)) continue;
    group.order = group.order.resume;
    s.log(`${group.name}: resumed its itinerary toward ${nameOf(group.order.port)}.`);
  }
  for (const entry of s.fleet) {
    if (!entry.orders.dispatch?.resume || reliefInProgress(s, entry.id)) continue;
    entry.orders.dispatch = entry.orders.dispatch.resume;
    entry.orders.workRegion = regionOf(entry.orders.dispatch.itinerary.ports.at(-1));
    s.log(`${entry.ship.name}: resumed its itinerary toward ${nameOf(entry.orders.dispatch.port)}.`);
  }
}

function dockedTogether(s, group) {
  if (!group.members.length) return null;
  const ships = group.members.map(({ id }) => memberShip(s, id));
  const port = ships[0]?.location;
  return ships.every((ship) => ship && !ship.travelPlan && ship.location === port) ? port : null;
}

function groupTarget(s, group) {
  const { order } = group;
  if (!order) return null;
  if (!order.arrived || order.mode === 'hold' || order.mode === 'port') return order.port;
  const watch = watchBase(s, group);
  if (watch) return watch;
  const port = dockedTogether(s, group);
  if (order.mode === 'patrol' && !port) return order.port;
  if (['sector', 'patrol'].includes(order.mode) && port && regionOf(port) !== regionOf(order.port)) return order.port;
  return null;
}

function readyCommander(s, group) {
  return group.commander && memberShip(s, group.commander)?.captain?.isFit;
}

function formationCanUseLane(s, group, from, to) {
  return Reach.laneOpen(s, from, to)
    && !group.members.some(({ id }) => smallCraftOf(memberShip(s, id)));
}

const patrolLane = (s, from, to, sector) => regionOf(from) === sector && regionOf(to) === sector && !destinationAccess(s, from, to);

function groupLeg(s, group, to, baseDays, reserveDays = 0) {
  const capacity = capacityBlocker(s, group);
  if (capacity) return { blocker: capacity };
  const from = dockedTogether(s, group);
  if (!from) return { blocker: 'Rendezvous before launching as a fleet.' };
  if (!readyCommander(s, group)) return { blocker: 'Choose a ship with a fit captain to lead the fleet.' };
  if (!Reach.laneOpen(s, from, to) || !systemById[from].connectedSystems.includes(to)) return { blocker: 'No open lane to that port.' };
  const crewed = group.members.map(({ id }) => ({ id, view: memberView(s, id) }));
  const days = Math.max(...crewed.map(({ view }) => view.voyageDaysFor(to, baseDays)));
  const reservedStores = {};
  const plans = crewed.map(({ id, view }) => {
    if (id !== FLAGSHIP) {
      const plan = Fleet.planFleetLeg(s, Fleet.getFleetShip(s, id), to, baseDays, days, { reserveDays, reservedStores });
      reserveStores(reservedStores, plan.stores);
      return { id, ...plan };
    }
    const toll = Regions.tollFor(s, from, to);
    const stores = s.getProvisionQuote(to, days, reservedStores);
    const blocker = s.ship.activeContract ? 'Finish the flagship contract first.' : s.getLaunchBlocker(s.getVoyageFuel(days), to, days, stores);
    const escort = s.mining.hand?.hired ? s.getMiningEscortQuote(to, days)?.fee ?? 0 : 0;
    const supply = stores ? stores.cost + Math.max(0, stores.fuel - s.ship.fuel) * s.fuelPriceAt(from) : 0;
    reserveStores(reservedStores, stores);
    return { id, blocker, stores, cost: toll + escort + supply };
  });
  const held = plans.find((plan) => plan.blocker);
  if (held) return { blocker: `${memberShip(s, held.id).name}: ${held.blocker}` };
  const cost = plans.reduce((sum, plan) => sum + plan.cost, 0);
  if (cost && s.company.cash - cost < -DIFFICULTIES[s.difficulty].creditLimit) return { blocker: 'The company account cannot cover the whole fleet’s fuel and tolls.' };
  const wages = crewed.reduce((sum, { view }) => sum + view.dailyWages, 0) * days;
  return { from, to, days, plans, cost, wages, blocker: null };
}

const isArmed = (role) => role === 'escort' || role === 'strike';
const isSurvey = (role) => role === 'survey' || role === 'science';
function missionType(role, rules) {
  if (rules.type === 'Piracy') return 'Piracy';
  if (isArmed(role)) return 'Escort';
  if (isSurvey(role)) return 'Survey';
  if (role === 'cargo' && rules.cargo && rules.type !== 'Emergency Delivery') return 'Freight';
  return rules.type;
}

function suggestedRole(view) {
  const ship = view.ship;
  const d = ship.design;
  if (d?.mission === 'lab') return 'science';
  const gun = weaponKind(d?.hardpoints);
  if (d?.mission === 'drones' && gun !== 'cannon') return 'strike';
  if (d?.mission === 'drones') return 'support';
  if (d?.sensors === 'array' || d?.sensors === 'passive') return 'survey';
  if (gun !== 'cannon' || d?.hardpoints === 'screen' || (d?.hardpoints === 'heavy' && view.getCargoCapacity() <= 150)) return 'escort';
  return smallCraftOf(ship)?.fleetRole ?? (view.getCargoCapacity() >= 140 ? 'cargo' : view.getCombatRating() >= 35 ? 'escort' : 'survey');
}

function abilities(s, group) {
  return group.members.reduce((all, member) => {
    const view = memberView(s, member.id);
    if (member.role === 'cargo') all.cargo += member.id === FLAGSHIP ? holdFree(s) : Math.max(0, view.getCargoCapacity());
    if (isArmed(member.role) && view.ship.compartments.weaponsBay >= 40 && Work.combatParts(view).guns > 0) {
      all.escorts += 1;
      all.combat += view.getCombatRating();
    }
    if (isSurvey(member.role) && view.ship.compartments.sensors >= 55) {
      all.sensorShips += 1;
      all.sensors += view.ship.compartments.sensors + Math.max(0, view.mod('scan'));
      if (member.role === 'science' && view.ship.design?.mission === 'lab') all.labs += 1;
    }
    if (member.role === 'support' && (view.ship.compartments.medicalBay >= 65 || !droneBlocker(view.ship))) all.support += 1;
    return all;
  }, { cargo: 0, escorts: 0, sensorShips: 0, combat: 0, sensors: 0, labs: 0, support: 0 });
}

export function patrolContractAction(s, id, choice) {
  const group = groupById(s, id);
  if (choice === 'release') return PatrolContracts.releasePatrol(s, id);
  if (choice === 'sign' && group) return PatrolContracts.signPatrol(s, group, abilities(s, group).escorts);
  return s.say('Choose a patrol and a broker’s offer.', false);
}

function jobBlocker(group, capability) {
  const rules = FLEET_JOBS[group.duty];
  if (group.members.length < 2) return 'Fleet contracts need at least two ships.';
  if (rules.cargo && capability.cargo < rules.cargo) return `Assign freight ships with at least ${rules.cargo} free cargo space in total.`;
  if (rules.escorts && capability.escorts < rules.escorts) return `Assign ${rules.escorts} escort or strike ships with working weapons.`;
  if (rules.sensorShips && capability.sensorShips < rules.sensorShips) return `Assign ${rules.sensorShips} survey or science ships with working sensors.`;
  if (rules.lab && !capability.labs) return 'Assign a science ship with a field laboratory and working sensors.';
  if (rules.support && !capability.support) return 'Assign a support ship with a working medical bay or a stocked drone bay.';
  return null;
}

function jobAssignments(s, group, rules) {
  return group.members.map(({ id, role }) => {
    const view = memberView(s, id);
    const contract = { type: missionType(role, rules) };
    const crew = view.company.crew;
    const captain = view.ship.captain;
    const usual = view.getContractSkill(contract);
    const entry = id === FLAGSHIP ? null : Fleet.getFleetShip(s, id);
    const trainee = rules.type !== 'Piracy' && captain?.isFit && entry?.orders.trainee
      ? view.activeCrew().find((person) => person !== captain && person.name === entry.orders.trainee) : null;
    const endorsement = credentialOdds(crew, contract, usual.actor);
    const backup = trainee ? view.getContractSkill({ ...contract, jobLead: trainee.name }) : null;
    const oddsDelta = backup ? (backup.value - usual.value) * 0.18 + credentialOdds(crew, contract, trainee) - endorsement : 0;
    return {
      id, type: contract.type, names: crew.map(({ name }) => name), lead: usual.actor?.name ?? null, endorsement,
      trainee: trainee?.name ?? null, captain: captain?.name ?? null, oddsDelta,
      floor: trainee ? Math.max(entry.orders.trainingOdds, Fleet.RISK_POLICIES[entry.orders.risk].minChance) : 0
    };
  });
}

function planJobLeads(assignments, rawChance) {
  const odds = (value) => Math.round(Math.max(25, Math.min(95, value)));
  let floor = 0;
  let adjusted = rawChance;
  const leads = assignments.map(({ id, type, names, lead, trainee, captain, oddsDelta, floor: personalFloor }) => {
    const nextFloor = Math.max(floor, personalFloor);
    if (!trainee || odds(adjusted + oddsDelta) < nextFloor) return { id, type, names, lead };
    floor = nextFloor;
    adjusted += oddsDelta;
    return { id, type, names, lead: trainee, supervisor: captain };
  });
  return { chance: odds(adjusted), leads };
}

function workCandidates(s, group, from, region = null) {
  const rules = FLEET_JOBS[group.duty];
  const capability = abilities(s, group);
  const blocked = jobBlocker(group, capability) ?? Work.lawBlocker(s, rules) ?? group.members.map(({ id, role }) => crewJobBlocker(
    memberView(s, id).company.crew, missionType(role, rules))).find(Boolean);
  if (blocked) return { offers: [], blocked };
  if (group.duty === 'raid' && Reach.securityOf(s, from) > 45 && !(s.outlawPost?.group === group.id && s.outlawPost.base === from)) return { offers: [], blocked: 'Raid offers are found at ports with security 45 or lower.' };
  if (group.lastJobDay === s.day) return { offers: [], blocked: 'New fleet tenders open tomorrow.' };
  if (!readyCommander(s, group)) return { offers: [], blocked: 'Choose a ship with a fit captain to lead the fleet.' };
  const command = memberShip(s, group.commander).captain.effectiveSkill('command');
  const assignments = jobAssignments(s, group, rules);
  const endorsement = Math.max(0, ...assignments.map((assignment) => assignment.endorsement));
  const offers = Reach.openNeighbours(s, from).filter((to) => !region || systemById[to].region === region).map((to) => {
    const baseDays = laneDays(systemById[from], systemById[to]) + 1;
    const risk = Math.min(95, Math.max(10, 100 - Reach.securityOf(s, to) + (group.duty === 'raid' ? 18 : 0)));
    const contribution = rules.sensorShips ? Math.min(21, capability.sensors / 10) + (rules.lab ? 4 : 0)
      : rules.support ? Math.min(16, capability.support * 8) : Math.min(22, capability.combat / 8);
    const { chance, leads } = planJobLeads(assignments, 52 + command * 0.38 + contribution + endorsement - risk * 0.48);
    const payout = rules.payout + baseDays * 2700 + risk * 85 + (rules.cargo ? Math.min(12000, capability.cargo * 16) : 0);
    const leg = groupLeg(s, group, to, baseDays);
    const duration = leg.days ?? baseDays;
    const collectPartial = Math.min(20, 100 - chance);
    const collectAdvance = 100 - chance - collectPartial;
    const voyageFuel = (leg.plans ?? []).reduce((sum, plan) => sum
      + memberView(s, plan.id).getVoyageFuel(duration) * s.fuelPriceAt(from) + (plan.toll ?? 0), 0);
    const estimatedCosts = voyageFuel + (leg.wages ?? 0);
    const weightedReceipt = (payout * (chance + collectPartial * 0.55) + Math.round(payout * CONTRACT_ADVANCE_SHARE) * collectAdvance) / 100;
    const net = Math.round(weightedReceipt - estimatedCosts);
    const refusal = group.members.map(({ id, role }) => {
      const view = memberView(s, id);
      return safetyBlocker(view.company.crew, view.ship, { type: missionType(role, rules), risk }, s.day);
    }).find(Boolean);
    return { to, chance, payout, days: duration, net, estimatedCosts, risk, leads,
      waitingForReserve: !canSpendOnWork(s, leg.cost ?? 0), blocker: leg.blocker ?? refusal, leg };
  });
  return { offers, blocked: offers.length ? null : 'No open lanes for this fleet’s orders.' };
}

function commanderRegion(s, group, port) {
  const mandate = activeMandate(s, group);
  const authority = Fleet.getFleetShip(s, group.commander)?.orders.authority;
  const sector = mandate ? mandate.mode !== 'discretion' || group.order?.mode !== 'roam'
    : authority === 'sector' || group.order?.mode === 'sector';
  if (sector) return systemById[group.order?.port ?? port].region;
  return null;
}

function mandateJobReason(mandate, offer) {
  if (!mandate) return null;
  if (mandate.mode === 'ask') return 'The commander needs your clearance.';
  if (offer.risk > mandate.risk) return `Threat ${offer.risk} exceeds the ceiling of ${mandate.risk}.`;
  return offer.leg.cost > mandate.departureCap
    ? `Departure costs ${formatTallies(offer.leg.cost)} against a ${formatTallies(mandate.departureCap)} cap.` : null;
}

function launchGroup(s, group, leg, offer = null, { automated = false, patrolBase = null } = {}) {
  if (leg.plans.some(({ id }) => id === FLAGSHIP)) {
    const blocker = s.prepareFlagshipFleetLaunch();
    if (blocker) return s.say(blocker, false);
    // Passing a dockside opportunity can change the flagship or the account.
    const baseDays = laneDays(systemById[leg.from], systemById[leg.to]) + (offer ? 1 : 0);
    leg = groupLeg(s, group, leg.to, baseDays);
    if (leg.blocker) return s.say(leg.blocker, false);
    if (offer) {
      const { offers } = workCandidates(s, group, leg.from);
      offer = offers.find(({ to }) => to === leg.to);
      if (!offer || offer.blocker) return s.say(offer?.blocker ?? 'The fleet tender is no longer available.', false);
    }
  }
  const { from, to, days } = leg;
  const departureCosts = group.costs;
  for (const plan of leg.plans) {
    if (plan.id === FLAGSHIP) {
      s.launch({ to, daysOverride: days, provisioning: plan.stores });
    } else Fleet.launchFleetLeg(s, Fleet.getFleetShip(s, plan.id), plan);
  }
  const job = offer ? {
    kind: group.duty, payout: offer.payout, advance: Math.round(offer.payout * CONTRACT_ADVANCE_SHARE), chance: offer.chance,
    risk: offer.risk, witnesses: offer.leads, departureCosts, estimatedCosts: offer.estimatedCosts, automatic: automated
  } : null;
  group.run = { from, to, leftOn: s.day, eta: s.day + days, job, ...(patrolBase ? { patrolBase } : {}) };
  if (job) {
    group.lastJobDay = s.day;
    receivePay(s, group, job.advance);
  }
  Remote.scheduleContact(s, group);
  const message = `${group.name} left ${nameOf(from)} for ${nameOf(to)}${job ? ` on a ${FLEET_JOBS[job.kind].name.toLowerCase()} contract` : ''}. Expected passage: ${days} day(s).`;
  return automated ? { ok: true, message: s.log(message) } : s.say(message);
}

function receivePay(s, group, amount) {
  s.company.cash += amount;
  group.income += amount;
  s.trackFinance({ income: amount });
  recordOperations(group, s.day, { income: amount });
}

export function receiveProtectionPay(s, group, amount) {
  receivePay(s, group, amount);
}

export function launchInterdiction(s, group, to, threat) {
  const from = dockedTogether(s, group);
  if (!from || group.run || group.members.some(({ id }) => id === FLAGSHIP)) return false;
  const leg = groupLeg(s, group, to, laneDays(systemById[from], systemById[to]));
  if (leg.blocker) return false;
  const result = launchGroup(s, group, leg, null, { automated: true });
  if (result.ok) Remote.scheduleInterdiction(s, group, threat);
  return result.ok;
}

export function recordCost(s, shipId, cost) {
  const group = taskFleetFor(s, shipId);
  if (!group) return;
  group.costs += cost;
  PatrolContracts.recordPatrolCosts(s, group.id, cost);
}

export function launchGroupJob(s, id, to) {
  const group = groupById(s, id);
  const from = group && dockedTogether(s, group);
  if (!from || group.run || !portExists(to)) return s.say('The fleet must be docked together before taking a contract.', false);
  if (group.patrol) return s.say('Stand down the sector patrol before taking a fleet contract.', false);
  if (pendingStops(group.order).length) return s.say('Finish or stand down the itinerary before taking a fleet contract.', false);
  const { offers, blocked } = workCandidates(s, group, from);
  const offer = offers.find((candidate) => candidate.to === to);
  if (!offer || offer.blocker) return s.say(offer?.blocker ?? blocked ?? 'That offer is no longer available.', false);
  return launchGroup(s, group, offer.leg, offer);
}

export function deskOffers(s, id, reserveFloor) {
  const group = groupById(s, id);
  if (!group || group.run || group.patrol || !group.order || !group.order.arrived || group.order.mode === 'hold'
    || pendingStops(group.order).length || taskFleetFor(s, FLAGSHIP) === group) return [];
  const lead = Fleet.getFleetShip(s, group.commander);
  const from = dockedTogether(s, group);
  if (!from || !lead || lead.orders.authority !== 'approval') return [];
  const mandate = activeMandate(s, group);
  return workCandidates(s, group, from, commanderRegion(s, group, from)).offers
    .filter((offer) => !offer.blocker && !mandateJobReason(mandate, offer) && s.company.cash - offer.leg.cost >= reserveFloor
      && offer.chance >= Fleet.RISK_POLICIES[lead.orders.risk].minChance)
    .map((offer) => ({ ...offer, label: group.name, launch: () => launchGroup(s, group, offer.leg, offer, { automated: true }) }));
}

export function fillDeskBerth(s, id, role) {
  const group = groupById(s, id);
  if (!group || formationPoints(s, group) >= formationLimit(s)) return { ok: false, closed: true, message: 'That formation has no command capacity left.' };
  if (group.run || group.patrol || pendingStops(group.order).length) return { ok: false };
  const port = dockedTogether(s, group);
  if (!port) return { ok: false };
  const candidates = s.fleet.filter((entry) => entry.ship.location === port && !taskFleetFor(s, entry.id) && !entry.rescue
    && !entry.orders.sendTo && (!entry.orders.dispatch || entry.orders.dispatch.mode === 'hold')
    && !Fleet.workBlocker(s, entry) && !memberBlocker(s, entry.id, id));
  const fit = (entry) => {
    const caps = abilities(s, { members: [{ id: entry.id, role }] });
    return { cargo: caps.cargo >= 48 ? caps.cargo : 0, escort: caps.combat, survey: caps.sensors, support: caps.support }[role];
  };
  const option = candidates.map((entry) => ({ entry, score: fit(entry) / Math.max(1, Fleet.crewPay(s, entry)) }))
    .filter(({ score }) => score > 0).sort((a, b) => b.score - a.score)[0];
  if (!option) return { ok: false };
  const { entry } = option;
  const result = assignMember(s, entry.id, id);
  if (result.ok) group.members.find((member) => member.id === entry.id).role = role;
  return result.ok ? { ok: true, message: entry.ship.name + ' joined ' + group.name + ' as ' + role + '.' } : result;
}

export function sailWithFlagship(s, id) {
  const group = groupById(s, id);
  const from = group && dockedTogether(s, group);
  const target = group && groupTarget(s, group);
  if (!from || !target || from === target || group.run || taskFleetFor(s, FLAGSHIP) !== group) return s.say('Gather the fleet with your flagship and set a destination first.', false);
  const hop = Fleet.nextHop(from, target, (a, b) => formationCanUseLane(s, group, a, b));
  if (!hop) return s.say(`No open course to ${nameOf(target)}.`, false);
  const leg = groupLeg(s, group, hop, laneDays(systemById[from], systemById[hop]));
  return leg.blocker ? s.say(leg.blocker, false) : launchGroup(s, group, leg);
}

function reviewLosses(s, group) {
  if (group.lossPolicy !== 'review' || !group.order) return;
  const [latest, previous] = group.receipts;
  const since = group.lastLossReview?.day ?? 0;
  if (![latest, previous].every((receipt) => receipt?.automatic && receipt.day > since && receipt.runningCost > receipt.paid)) return;
  group.lastLossReview = { day: s.day, port: latest.to };
  standDown(group);
  const loss = latest.runningCost + previous.runningCost - latest.paid - previous.paid;
  s.log(group.name + ' is holding at ' + nameOf(latest.to) + ' after two jobs lost ' + formatTallies(loss) + ' in total.');
}

function settleGroup(s, group) {
  const { run } = group;
  const { job, from, to } = run;
  group.run = null;
  if (run.patrolBase && group.patrol?.base === run.patrolBase) {
    group.patrol.stops += 1;
    group.patrol.visits[to] = s.day;
    PatrolContracts.payPatrolStop(s, group, run, abilities(s, group).escorts);
  }
  if (!job) return;
  const rules = FLEET_JOBS[job.kind];
  const chance = Math.max(5, job.chance - Math.max(0, s.day - run.eta) * 4);
  const roll = s.rng.int(1, 100);
  const loss = job.combatLoss ?? 0;
  const result = loss === 2 ? 'FAILURE' : roll <= chance && !loss ? 'SUCCESS' : roll <= chance + 20 ? 'PARTIAL' : 'FAILURE';
  const paid = result === 'SUCCESS' ? job.payout : result === 'PARTIAL' ? Math.round(job.payout * 0.55) : job.advance;
  receivePay(s, group, paid - job.advance);
  bookWorkSettlement(s, rules.type, paid, result);
  if (result !== 'FAILURE') group.delivered += 1;
  const contract = { id: `${group.id}:${job.kind}:${run.leftOn}`, type: rules.type, origin: from, destination: to,
    risk: job.risk ?? 100 - Reach.securityOf(s, to) };
  Reach.onContractResolved(s, contract, result, { fleet: true });
  Factions.onContractResolved(s, contract, result, { fleet: true });
  if (rules.type === 'Piracy') {
    Post.record(s, group, run, result, paid);
    const before = s.company.cash;
    const note = Work.afterIllegalJob(s, contract, result, job.payout, group.commander);
    group.costs += before - s.company.cash;
    if (note) s.log(note.trim());
    if (result === 'SUCCESS') Reach.changeStanding(s, to, CONTRACT_TYPES.Piracy.standingHit);
    s.changeReputation(result === 'FAILURE' ? -5 : CONTRACT_TYPES.Piracy.rep);
  } else s.changeReputation(result === 'SUCCESS' ? 2 : result === 'PARTIAL' ? 0 : -2);
  const stats = s.stats.fleetJobs ??= { succeeded: 0, partial: 0, failed: 0 };
  stats[result === 'SUCCESS' ? 'succeeded' : result === 'PARTIAL' ? 'partial' : 'failed'] += 1;
  const companyCrew = new Map([...s.company.crew, ...s.fleet.flatMap((entry) => entry.crew), ...(s.officeRoster()?.crew ?? [])]
    .map((person) => [person.name, person]));
  const training = [];
  const captains = [];
  for (const { id, role } of group.members) {
    const view = memberView(s, id);
    const crew = view.company.crew;
    const manifest = job.witnesses?.find((entry) => entry.id === id);
    const witnesses = manifest ? manifest.names.map((name) => companyCrew.get(name)).filter(Boolean)
      : crew.filter(({ joinedDay }) => joinedDay == null || joinedDay <= run.leftOn);
    const duty = { ...contract, type: manifest?.type ?? missionType(role, rules) };
    const jobMemory = { ...contract, type: rules.name };
    if (manifest?.supervisor) {
      const lead = companyCrew.get(manifest.lead);
      const supervisor = companyCrew.get(manifest.supervisor);
      noteJobMoment(jobMemory, s.day, `${manifest.supervisor} supervised ${manifest.lead} on ${duty.type.toLowerCase()} duty.`,
        [lead, supervisor].filter(Boolean));
      training.push({ ship: view.ship.name, lead: manifest.lead, supervisor: manifest.supervisor, type: duty.type });
    }
    if (job.battleNote) noteJobMoment(jobMemory, s.day, job.battleNote, crew.filter((person) => witnesses.includes(person)), Boolean(loss));
    if (result === 'FAILURE') {
      const damage = view.ship.applyDamage(s.rng.int(2, 7));
      if (damage > 0) noteJobMoment(jobMemory, s.day, `The fleet job damaged the hull (${damage} points).`, crew.filter((person) => witnesses.includes(person)));
    }
    const participants = crew.filter((person) => witnesses.includes(person));
    if (participants.includes(view.ship.captain)) captains.push(view.ship.captain);
    recordCrewRelations(s, witnesses, result, rules.name);
    const actor = manifest?.type ? participants.find(({ name }) => name === manifest.lead) : view.getContractSkill(duty).actor;
    jobExperience(s, participants, view.ship, duty, result, actor, (...args) => view.grantXp(...args), { toLog: false, shipId: id });
    contractGrowth(s, participants, view.ship, duty, result, actor, { toLog: false });
    if (isSurvey(role) && rules.type !== 'Piracy') recordSurveyJob(s, view, duty, result, lanePlaces(from, to));
    rememberJob(s.day, witnesses, view.ship, jobMemory, result, { actor });
    if (result === 'SUCCESS' && id !== FLAGSHIP && view.ship.captain) captainRecord(view.ship.captain, s.day, id).jobs += 1;
  }
  recordCrewRelations(s, captains, result, rules.name);
  const measured = job.departureCosts != null ? {
    runningCost: Math.max(0, group.costs - job.departureCosts), estimatedCosts: job.estimatedCosts, automatic: job.automatic === true
  } : {};
  group.receipts.unshift({ day: s.day, kind: job.kind, from, to, paid, result, ...measured, ...(training.length ? { training } : {}) });
  group.receipts.length = Math.min(8, group.receipts.length);
  reviewLosses(s, group);
  s.log(`${group.name}: ${rules.name} to ${nameOf(to)} ${result === 'SUCCESS' ? 'completed' : result === 'PARTIAL' ? 'partly completed' : 'failed'}. ${formatTallies(paid)} total received.`);
}

function rendezvous(s, group, port) {
  for (const { id } of group.members) {
    if (id === FLAGSHIP) continue;
    const entry = Fleet.getFleetShip(s, id);
    const from = entry.ship.location;
    if (entry.ship.travelPlan || from === port) continue;
    const to = Fleet.nextHop(from, port, (a, b) => Fleet.fleetLaneOpen(s, entry.ship, a, b));
    if (!to) continue;
    const plan = Fleet.planFleetLeg(s, entry, to, laneDays(systemById[from], systemById[to]));
    if (plan.blocker || (plan.cost && s.company.cash - plan.cost < -DIFFICULTIES[s.difficulty].creditLimit)) continue;
    Fleet.launchFleetLeg(s, entry, plan);
  }
}

function launchPatrol(s, group, from) {
  const { base, visits } = group.patrol;
  const sector = regionOf(base);
  const ports = Reach.openNeighbours(s, from).filter((to) => patrolLane(s, from, to, sector) && formationCanUseLane(s, group, from, to))
    .sort((a, b) => (visits[a] ?? 0) - (visits[b] ?? 0) || Reach.securityOf(s, a) - Reach.securityOf(s, b));
  for (const to of ports) {
    const leg = groupLeg(s, group, to, laneDays(systemById[from], systemById[to]));
    if (leg.blocker) continue;
    const mandate = activeMandate(s, group);
    if (mandate && (leg.cost > mandate.departureCap || !canSpendOnWork(s, leg.cost))) continue;
    visits[from] = s.day;
    launchGroup(s, group, leg, null, { automated: true, patrolBase: base });
    return;
  }
}

export function advanceTaskFleets(s) {
  if (s.isOver) return;
  for (const group of s.fleetCommand.groups) {
    const from = dockedTogether(s, group);
    if (group.run) {
      if (s.pendingCombat?.formation?.id === group.id) continue;
      if (group.run.contact?.fight) Remote.advanceContact(s, group);
      if (!group.run || group.run.contact?.fight) continue;
      if (from === group.run.to) {
        settleGroup(s, group);
        for (const { id } of group.members) {
          if (id === FLAGSHIP) s.finishFlagshipDepartures();
          else Fleet.finishFleetDepartures(s, Fleet.getFleetShip(s, id));
        }
      }
      continue;
    }
    if (group.patrol && group.order?.mode === 'hold' && !group.order.resume && !assignedElsewhere(s, group.id)) {
      const { base } = group.patrol;
      group.order = { port: base, mode: 'patrol', arrived: regionOf(from) === regionOf(base) };
      s.log(group.name + ' resumed its sector patrol.');
    }
    if (!group.order || !group.members.length) continue;
    if (capacityBlocker(s, group)) continue;
    if (checkIn(s, group.name, group.order, from) && group.order.mode === 'patrol') {
      group.patrol = { base: group.order.port, stops: 0, visits: {} };
    }
    const target = groupTarget(s, group);
    if (!from) {
      if (target) rendezvous(s, group, target);
      continue;
    }
    if (target && target !== from) {
      if (taskFleetFor(s, FLAGSHIP) === group) continue;
      const sector = group.order.sectorOnly ? regionOf(target) : null;
      const hop = Fleet.nextHop(from, target, (a, b) => formationCanUseLane(s, group, a, b)
        && (!sector || patrolLane(s, a, b, sector)));
      if (hop) {
        const leg = groupLeg(s, group, hop, laneDays(systemById[from], systemById[hop]));
        if (!leg.blocker) launchGroup(s, group, leg, null, { automated: true });
      }
      continue;
    }
    group.order.arrived = true;
    if (Post.raidOrder(s, group, from, () => {
      const work = workCandidates(s, group, from, regionOf(from));
      const mandate = activeMandate(s, group);
      const lead = Fleet.getFleetShip(s, group.commander);
      for (const offer of work.offers) {
        offer.reason = mandateJobReason(mandate, offer) || (!mandate && lead?.orders.authority === 'approval'
          ? 'Captain needs independent orders.' : null);
      }
      return work;
    }, offer => {
      const result = launchGroup(s, group, offer.leg, offer, { automated: true });
      if (result.ok) group.run.job.postRaid = true;
      return result;
    })) continue;
    if (group.order.mode === 'hold' || taskFleetFor(s, FLAGSHIP) === group) continue;
    if (group.patrol) {
      if (!watchBase(s, group) && !patrolWaitingForApproval(s, group.id)) launchPatrol(s, group, from);
      continue;
    }
    const lead = Fleet.getFleetShip(s, group.commander);
    const mandate = activeMandate(s, group);
    if (!lead || (mandate ? mandate.mode === 'ask' : lead.orders.authority === 'approval')) continue;
    const { offers } = workCandidates(s, group, from, commanderRegion(s, group, from));
    const offer = offers.filter((candidate) => !candidate.blocker && !mandateJobReason(mandate, candidate) && !candidate.waitingForReserve && candidate.net > 0
      && candidate.chance >= Fleet.RISK_POLICIES[lead.orders.risk].minChance).sort((a, b) => b.net / b.days - a.net / a.days)[0];
    if (offer) launchGroup(s, group, offer.leg, offer, { automated: true });
  }
}

export function fleetCommandView(s) {
  const hulls = [{ id: FLAGSHIP, name: s.ship.name }, ...s.fleet.map(({ id, ship }) => ({ id, name: ship.name }))].map((hull) => ({
    ...hull, commandPoints: hullCommandPoints(memberShip(s, hull.id)),
    port: systemById[memberShip(s, hull.id).travelPlan?.to ?? memberShip(s, hull.id).location].name,
    underway: Boolean(memberShip(s, hull.id).travelPlan), groupId: taskFleetFor(s, hull.id)?.id ?? null,
    captain: memberShip(s, hull.id).captain?.name ?? null, blocker: memberBlocker(s, hull.id),
    recommended: FLEET_ROLES[suggestedRole(memberView(s, hull.id))], plating: armourName(memberShip(s, hull.id))
  }));
  return {
    ...s.fleetCommand, hulls, charterBlocker: charterBlocker(s), groupLimit: fleetGroupLimit(s),
    groups: s.fleetCommand.groups.map((group) => {
      const from = dockedTogether(s, group);
      const target = groupTarget(s, group);
      const hasFlagship = group.members.some(({ id }) => id === FLAGSHIP);
      const work = from && !group.run && !group.patrol && !pendingStops(group.order).length ? workCandidates(s, group, from) : { offers: [], blocked: null };
      const ready = group.members.filter(({ id }) => !memberShip(s, id).travelPlan && memberShip(s, id).location === group.run?.to).length;
      let status = from ? `Docked at ${nameOf(from)}` : 'Ships are at different ports';
      if (group.run?.contact?.fight) status = `Under fire on approach to ${nameOf(group.run.to)}`;
      else if (group.run) status = `${group.run.job ? FLEET_JOBS[group.run.job.kind].name : group.run.patrolBase ? 'Patrol passage' : 'Fleet passage'} to ${nameOf(group.run.to)} · ${ready}/${group.members.length} docked`;
      else if (target && target !== from) status = `Rendezvous at ${nameOf(target)}`;
      if (from && !group.run && group.patrol && patrolWaitingForApproval(s, group.id)) status = 'Awaiting patrol response approval at ' + nameOf(from);
      const search = s.getMissingCrewFleet(group.id)?.search.mission;
      if (search && !group.run?.contact?.fight) status = `Crew recovery near ${nameOf(search.port)} · ETA day ${search.eta}`;
      const capabilities = abilities(s, group);
      const mandate = activeMandate(s, group);
      const standingWork = mandate && from && !hasFlagship && !group.run && !group.patrol && group.order?.arrived
        && group.order.mode !== 'hold' && !pendingStops(group.order).length;
      const plannedOffers = standingWork ? workCandidates(s, group, from, commanderRegion(s, group, from)).offers : [];
      const approvals = plannedOffers.filter((offer) => !offer.blocker && offer.net > 0)
        .map((offer) => ({ ...offer, reason: mandateJobReason(mandate, offer) }));
      const requestedOffers = approvals.some((offer) => !offer.reason && !offer.waitingForReserve)
        ? [] : approvals.filter(({ reason }) => reason);
      return {
        ...group, ...work, from, target, status, hasFlagship, contact: Remote.contactView(s, group),
        points: formationPoints(s, group), pointLimit: formationLimit(s), capacityBlocker: capacityBlocker(s, group),
        mandate: mandateView(s, group),
        requestedOffers,
        capabilities, sponsor: PatrolContracts.patrolOffer(s, group, capabilities.escorts),
        battleReports: group.battleReports.map((report) => report.assistance ? { ...report, assistance: viewAssistance(s, report.assistance, report.to) } : report),
        maySail: Boolean(hasFlagship && from && target && from !== target && !group.run),
        canDisband: !group.run && !group.members.some(({ id }) => memberShip(s, id).travelPlan)
      };
    })
  };
}

function readLeg(s, raw, members) {
  if (!raw || !portExists(raw.from) || !portExists(raw.to) || !systemById[raw.from].connectedSystems.includes(raw.to)
    || !count(raw.leftOn, s.day) || !count(raw.eta, raw.leftOn + 60) || raw.eta <= raw.leftOn) return null;
  if (!members.length || !members.every(({ id }) => {
    const { location, travelPlan } = memberShip(s, id);
    return travelPlan ? travelPlan.from === raw.from && travelPlan.to === raw.to && !travelPlan.contractId : location === raw.to;
  })) return null;
  const job = raw.job;
  if (job && (!valid(FLEET_JOBS, job.kind) || !count(job.payout, 200000) || !count(job.chance, 95)
    || job.advance !== Math.round(job.payout * CONTRACT_ADVANCE_SHARE))) return null;
  const witnesses = Array.isArray(job?.witnesses) ? members.flatMap(({ id }) => {
    const assignment = job.witnesses.find((entry) => entry?.id === id);
    if (!Array.isArray(assignment?.names)) return [];
    const names = [...new Set(assignment.names.filter((name) => typeof name === 'string' && name.length <= 96))].slice(0, 80);
    const lead = names.includes(assignment.lead) ? assignment.lead : null;
    const supervisor = lead && assignment.supervisor !== lead && names.includes(assignment.supervisor) ? assignment.supervisor : null;
    const duty = valid(CONTRACT_TYPES, assignment.type) ? { type: assignment.type, lead, ...(supervisor ? { supervisor } : {}) } : {};
    return [{ id, names, ...duty }];
  }) : undefined;
  const patrolBase = !job && portExists(raw.patrolBase) && regionOf(raw.patrolBase) === regionOf(raw.from) && regionOf(raw.from) === regionOf(raw.to) ? raw.patrolBase : null;
  return { from: raw.from, to: raw.to, leftOn: raw.leftOn, eta: raw.eta, ...(patrolBase ? { patrolBase } : {}),
    job: job ? { kind: job.kind, ...(job.postRaid === true ? { postRaid: true } : {}), payout: job.payout, advance: job.advance, chance: job.chance, ...(count(job.risk, 95) ? { risk: job.risk } : {}),
      ...(Number.isSafeInteger(job.departureCosts) && job.departureCosts >= 0 ? { departureCosts: job.departureCosts,
        estimatedCosts: count(job.estimatedCosts), automatic: job.automatic === true } : {}), ...(typeof job.battleNote === 'string' ? { battleNote: job.battleNote.slice(0, 260) } : {}), ...([1, 2].includes(job.combatLoss) ? { combatLoss: job.combatLoss } : {}), ...(witnesses ? { witnesses } : {}) } : null };
}

export function loadFleetCommand(s, raw) {
  const book = newFleetCommand();
  book.chartered = raw?.chartered === true;
  const ids = new Set();
  const memberIds = new Set();
  const input = Array.isArray(raw?.groups) ? raw.groups : [];
  for (const saved of input.slice(0, book.chartered ? RULES.groupLimit : 1)) {
    if (!saved || typeof saved.id !== 'string' || !/^FG-[1-9]\d{0,6}$/.test(saved.id) || ids.has(saved.id)) continue;
    ids.add(saved.id);
    book.nextId = Math.max(book.nextId, Number(saved.id.slice(3)) + 1);
    const members = [];
    for (const member of (Array.isArray(saved.members) ? saved.members : []).slice(0, RULES.charterFormationPoints)) {
      if (!member || memberIds.has(member.id) || !memberShip(s, member.id)
        || [s.serviceBook.active?.entryId, s.supplyChain.oreRouteEntryId].includes(member.id) || s.getMiningAssignment(member.id)) continue;
      memberIds.add(member.id);
      members.push({ id: member.id, role: valid(FLEET_ROLES, member.role) ? member.role : 'support',
        ...(valid(REMOTE_SHIP_ORDERS, member.battleOrder) && member.battleOrder !== 'doctrine' ? { battleOrder: member.battleOrder } : {}) });
    }
    const run = members.length === saved.members?.length ? readLeg(s, saved.run, members) : null;
    let order = !saved.run || run ? normalizeDispatch(saved.order, FLEET_DISPATCH_MODES) : null;
    const base = order?.mode === 'patrol' ? order.port : order?.mode === 'hold' ? saved.patrol?.base : null;
    const patrol = members.length && !members.some(({ id }) => id === FLAGSHIP) && portExists(base)
      ? { base, stops: count(saved.patrol?.stops), visits: Object.fromEntries(Object.keys(systemById)
        .filter((id) => regionOf(id) === regionOf(base) && count(saved.patrol?.visits?.[id], s.day))
        .map((id) => [id, saved.patrol.visits[id]])) } : null;
    if (!patrol && order?.mode === 'patrol') order = null;
    if (patrol && order.mode === 'hold' && saved.order.sectorOnly === true && regionOf(base) === regionOf(order.port)) order.sectorOnly = true;
    const receipts = (Array.isArray(saved.receipts) ? saved.receipts : []).slice(0, 8).filter((receipt) => receipt
      && count(receipt.day, s.day) && count(receipt.paid, 200000) && valid(FLEET_JOBS, receipt.kind)
      && portExists(receipt.from) && portExists(receipt.to) && ['SUCCESS', 'PARTIAL', 'FAILURE'].includes(receipt.result))
      .map(({ day, kind, from, to, paid, result, training, runningCost, estimatedCosts, automatic }) => {
        const crew = (Array.isArray(training) ? training : []).slice(0, RULES.charterFormationPoints).filter((item) => item
          && valid(CONTRACT_TYPES, item.type) && ['ship', 'lead', 'supervisor'].every((key) => typeof item[key] === 'string' && item[key].length <= 96))
          .map(({ ship, lead, supervisor, type }) => ({ ship, lead, supervisor, type }));
        const measured = Number.isSafeInteger(runningCost) && runningCost >= 0 ? { runningCost, estimatedCosts: count(estimatedCosts), automatic: automatic === true } : {};
        return { day, kind, from, to, paid, result, ...measured, ...(crew.length ? { training: crew } : {}) };
      });
    const mandate = loadMandate(saved.mandate);
    book.groups.push({
      id: saved.id, name: sanitizeShipName(saved.name, 'Fleet'), members,
      commander: members.some(({ id }) => id === saved.commander) ? saved.commander : null,
      ...(mandate ? { mandate } : {}),
      duty: valid(FLEET_JOBS, saved.duty) ? saved.duty : 'convoy', order, run,
      patrol, patrolResponse: valid(PATROL_RESPONSE, saved.patrolResponse) ? saved.patrolResponse : 'ask',
      lastJobDay: count(saved.lastJobDay, s.day) || null, receipts,
      lossPolicy: valid(FLEET_LOSS_POLICIES, saved.lossPolicy) ? saved.lossPolicy : 'continue',
      lastLossReview: count(saved.lastLossReview?.day, s.day) && portExists(saved.lastLossReview?.port)
        ? { day: saved.lastLossReview.day, port: saved.lastLossReview.port } : null,
      retreatHull: [30,35,45,60,75].includes(saved.retreatHull) ? saved.retreatHull : 35,
      battlePolicy: valid(BATTLE_POLICIES, saved.battlePolicy) ? saved.battlePolicy : 'protect', battleReports: Remote.loadBattleReports(saved.battleReports, s.day),
      delivered: count(saved.delivered), income: count(saved.income), costs: count(saved.costs),
      ...(saved.operations ? { operations: loadOperations(saved.operations, s.day) } : {})
    });
    if (run && saved.run?.contact) {
      const contact = Remote.loadContact(saved.run.contact, s, run, book.groups.at(-1));
      if (contact) run.contact = contact;
    }
  }
  book.nextId = Math.max(book.nextId, count(raw?.nextId, 9999999));
  return book;
}

export function fleetCommandProblems(s) {
  const groups = s.fleetCommand.groups;
  const ships = groups.flatMap((group) => group.members.map(({ id }) => id));
  const bad = groups.length > fleetGroupLimit(s) || new Set(groups.map(({ id }) => id)).size !== groups.length
    || ships.length !== new Set(ships).size
    || ships.some((id) => !memberShip(s, id) || [s.serviceBook.active?.entryId, s.supplyChain.oreRouteEntryId].includes(id) || s.getMiningAssignment(id))
    || groups.some((group) => group.members.length > RULES.charterFormationPoints
      || (group.commander !== null && !group.members.some(({ id }) => id === group.commander))
      || (group.patrol && (!portExists(group.patrol.base) || group.members.some(({ id }) => id === FLAGSHIP)
        || !['patrol', 'hold'].includes(group.order?.mode)))
      || (group.order?.mode === 'patrol' && group.patrol?.base !== group.order.port)
      || !valid(PATROL_RESPONSE, group.patrolResponse)
      || (group.run && !readLeg(s, group.run, group.members))
      || (group.run?.contact?.fight && (group.members.some(({ id }) => id === FLAGSHIP) || !group.members.some(({ id }) => id === group.run.contact.lead)
        || group.run.contact.fight.formation?.id !== group.id)));
  return bad ? ['Fleet command assignments or voyages are inconsistent'] : [];
}
