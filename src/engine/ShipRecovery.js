import { formatTallies } from '../currency.js';
import { systemById } from '../data/systems.js';
import { operatorHullLimit, SHIP_RECOVERY_RULES as RULES } from '../data/fleetCommand.js';
import { cleanStoredFleetShip } from './SaveValidator.js';
import { sanitizeShipName, tradeInValue } from './ShipBuilder.js';
import * as Fleet from './Fleet.js';
import { detachLostShip } from './FleetCommand.js';
import * as Reach from './Reach.js';
import * as Factions from './Factions.js';
import { onOreRoute } from './SupplyChain.js';
import { routeAssignment } from './ServiceRoutes.js';
import { clearSoldCraft, restoreDeck } from './Hangar.js';
import { clearRecoveryHull, impoundBlocker } from './DebtRecovery.js';
import { recordWageClaim } from './WageArrears.js';
import { recordPosting } from './CrewCareer.js';

const portExists = (id) => Object.hasOwn(systemById, id);
const stationName = (id) => systemById[id].name;
const validDay = (day, limit) => Number.isSafeInteger(day) && day > 0 && day <= limit;
const isOpen = (item) => item.outcome === null;
const casesFor = (s) => s.shipRecovery ?? [];

function getawayPorts(s, from) {
  // A stolen hull has access to local lanes. It cannot use your transit licence.
  return Reach.openNeighbours(s, from).filter((to) => systemById[to].region === systemById[from].region);
}

export function theftRisk(s, entry) {
  const { ship, orders } = entry;
  const captain = ship.captain;
  const record = captain?.captainRecord;
  if (!record || ship.travelPlan || ship.activeContract || !captain.isFit || orders.authority !== 'independent'
    || impoundBlocker(s, entry.id, ship) || s.taskFleetFor(entry.id)?.run || onOreRoute(s, entry) || routeAssignment(s, entry)
    || Reach.securityOf(s, ship.location) > RULES.securityLimit) return false;
  const unpaid = Boolean(captain.wageArrears?.notice);
  if (unpaid) {
    if (record.trust > 35 || captain.loyalty > 48 || s.day - record.since < 7) return false;
  } else if (record.trust > RULES.trustLimit || captain.loyalty > RULES.loyaltyLimit
    || captain.morale > RULES.moraleLimit || s.day - record.since < RULES.captainDays) return false;
  return collaborators(entry, unpaid).length >= ship.minCrew && getawayPorts(s, ship.location).length > 0;
}

function collaborators(entry, unpaid) {
  return entry.crew.filter((person) => person === entry.ship.captain || (person.isFit
    && person.loyalty <= (unpaid ? 48 : RULES.loyaltyLimit) && (!unpaid || person.wageArrears)));
}

export function maybeStealShip(s, entry) {
  const captain = entry.ship.captain;
  const unpaid = Boolean(captain?.wageArrears?.notice && captain.wageArrears.notice <= s.day);
  if ((!captain?.resigning && !unpaid) || casesFor(s).filter(isOpen).length >= RULES.maxActive || !theftRisk(s, entry)) return false;
  if (s.rng.int(1, 100) > RULES.theftChance) {
    if (unpaid) s.log(captain.name + ' failed to take ' + entry.ship.name + ' during a wage dispute.');
    return false;
  }
  return takeShip(s, entry, s.rng.pick(getawayPorts(s, entry.ship.location)), { unpaid });
}

export function surrenderForBounty(s, entry, destination) {
  if (!entry?.ship.captain || entry.ship.travelPlan || entry.ship.activeContract || s.taskFleetFor(entry.id)?.run
    || impoundBlocker(s, entry.id, entry.ship) || casesFor(s).filter(isOpen).length >= RULES.maxActive) return false;
  return takeShip(s, entry, destination, { bounty: true });
}

// Only called for an unencumbered, idle hull after the board's warning expires.
export function disputedFlight(s,entry){
  const [destination]=getawayPorts(s,entry.ship.location);
  if(!destination||!entry.ship.captain||casesFor(s).filter(isOpen).length>=RULES.maxActive)return false;
  return takeShip(s,entry,destination,{disputed:true});
}
function takeShip(s, entry, destination, { unpaid = false, bounty = false, disputed = false } = {}) {
  const { ship } = entry;
  const origin = ship.location;
  const [stored] = Fleet.serializeFleet({ fleet: [entry] });
  stored.crew = [];
  stored.ship.captainIndex = null;
  stored.ship.crewCount = 0;
  stored.orders = { ...Fleet.defaultOrders(), hold: true };
  stored.dailySpend = { day: s.day, amount: 0 };
  stored.jobOffers = [];
  const item = {
    id: `SR-${entry.id.slice(3)}-${s.day}`, name: ship.name, captain: ship.captain.name, stolenDay: s.day,
    origin, location: destination, clue: bounty ? destination : origin, clueDay: s.day, locatedDay: bounty ? s.day : null,
    moveDay: s.day + RULES.moveEveryDays, expires: s.day + RULES.coolOffDays,
    filed: null, receipt: null, outcome: null, closedDay: null, hull: stored, ...(bounty ? { custody: true } : {})
  };
  const cases = [item, ...casesFor(s)];
  const active = cases.filter(isOpen).length;
  s.shipRecovery = [...cases.filter(isOpen), ...cases.filter((record) => !isOpen(record)).slice(0, RULES.maxHistory - active)];
  if (disputed) {
    for (const person of entry.crew) s.recordCrewDeparture(person,ship,person===ship.captain?'disputed':'theft');
  } else if (bounty) {
    for (const person of entry.crew) s.recordCrewDeparture(person, ship, person === ship.captain ? 'defection' : 'theft');
  } else if (unpaid) {
    const mutineers = collaborators(entry, true);
    for (const person of entry.crew) {
      if (mutineers.includes(person)) {
        recordWageClaim(s, person);
      } else if (Fleet.canMeet(s, entry) && s.company.crew.length < s.ship.maxCrew) {
        Fleet.releaseShipAssignments(ship, entry.crew, person);
        person.setCaptainStatus(false);
        person.post = null;
        s.company.crew.push(person);
        recordPosting(s, person, s.ship, 'Stood with the company during the wage dispute');
      } else {
        s.recordCrewDeparture(person, ship, 'theft');
      }
    }
    s.ship.crewCount = s.company.crew.length;
  } else {
    for (const person of entry.crew) recordWageClaim(s, person);
  }
  clearRecoveryHull(s, entry.id);
  detachLostShip(s, entry.id);
  s.fleet = s.fleet.filter((other) => other !== entry);
  s.fleetFollowUps = s.fleetFollowUps.filter((followUp) => followUp.entryId !== entry.id);
  if (s.pendingFleetCall?.entryId === entry.id) s.pendingFleetCall = null;
  const stat = bounty ? 'bountyDefections' : 'fleetThefts';
  s.stats[stat] = (s.stats[stat] ?? 0) + 1;
  s.log(bounty ? `${item.captain} handed over ${item.name} at ${stationName(destination)}. The registry is open for a recovery claim.`
    : `${item.captain} stole ${item.name} from ${stationName(origin)}${unpaid ? ' during a wage dispute' : ''}. The registry is open for a recovery claim.`);
  return true;
}

function locate(item, port, day, confirmed = false) {
  item.clue = port;
  item.clueDay = day;
  item.locatedDay = confirmed ? day : null;
}

function closeCase(s, item, outcome, receipt) {
  item.outcome = outcome;
  item.closedDay = s.day;
  item.receipt = receipt;
  item.hull = null;
  item.location = null;
  item.locatedDay = null;
}

export function recoveryDay(s) {
  if (s.isOver) return;
  for (const item of casesFor(s).filter(isOpen)) {
    if (s.day > item.expires) {
      clearSoldCraft(s, item.hull);
      closeCase(s, item, 'escaped', item.custody ? `${item.name} was auctioned after the custody window closed.`
        : `${item.name} dropped out of the registry. The recovery window closed.`);
      s.log(item.receipt);
      continue;
    }
    if (!item.custody && s.day >= item.moveDay) {
      const ports = getawayPorts(s, item.location);
      if (ports.length) {
        item.location = s.rng.pick(ports);
        item.hull.ship.jumps = (item.hull.ship.jumps ?? 0) + 1;
        item.locatedDay = null;
      }
      item.moveDay = s.day + RULES.moveEveryDays;
    }
    if (item.filed && s.day - item.clueDay >= RULES.reportsEveryDays) {
      locate(item, item.location, s.day);
      s.log(`Registry alert: ${item.name} was sighted at ${stationName(item.clue)}.`);
    }
  }
}

function afterReport(s, item) {
  if (item.custody) return 'The faction registry already records the seizure.';
  if (item.filed) return 'The claim is already filed.';
  if (s.ship.travelPlan || Factions.ownerOf(s, s.ship.location) !== 'union' || Reach.securityOf(s, s.ship.location) < 60) {
    return 'File the claim at a secure Union port.';
  }
  if (s.company.cash < RULES.reportFee) return 'The company account cannot cover the filing fee.';
  return null;
}

function searchBlocker(s, item) {
  return s.ship.travelPlan || s.ship.location !== item.clue ? 'Dock where it was last seen to ask around.' : null;
}

function recoveryPrice(s, item, action) {
  return action === 'seizure' ? RULES.seizureFee : Math.max(7000, Math.ceil(tradeInValue(item.hull.ship, s.day) * 0.13));
}

function returnBlocker(s, item, action) {
  if (searchBlocker(s, item) || !item.locatedDay || item.location !== s.ship.location) return 'Trace the ship to its current berth first.';
  if (action === 'seizure' && item.custody) return 'The ship is in faction custody. Negotiate its release.';
  if (action === 'seizure' && (!item.filed || Reach.securityOf(s, item.location) < 45)) return 'Seizure requires a filed claim and local port security of 45 or higher.';
  if (s.fleet.length + 1 >= operatorHullLimit(s.fleetCommand.chartered)) return 'Free a hull slot before taking the ship back.';
  if (s.company.cash < recoveryPrice(s, item, action)) return 'The company account cannot cover recovery.';
  return null;
}

function pay(s, amount) {
  s.company.cash -= amount;
  s.trackFinance({ fees: amount });
}

export function handleRecovery(s, id, action) {
  const item = casesFor(s).find((candidate) => candidate.id === id);
  if (!item || !isOpen(item)) return s.say('That recovery case is closed.', false);
  if (action === 'file') {
    const blocker = afterReport(s, item);
    if (blocker) return s.say(blocker, false);
    pay(s, RULES.reportFee);
    item.filed = s.day;
    locate(item, item.location, s.day);
    return s.say(`Claim filed. The registry places ${item.name} at ${stationName(item.clue)}.`);
  }
  if (action === 'search') {
    const blocker = searchBlocker(s, item);
    if (blocker) return s.say(blocker, false);
    const present = item.location === s.ship.location;
    locate(item, item.location, s.day, present);
    return s.say(present ? `${item.name} is still at this berth. ${item.captain} knows you found it.`
      : `The dock agents saw ${item.name} leave. Their manifests lead to ${stationName(item.clue)}.`);
  }
  if (action !== 'seizure' && action !== 'settlement') return s.say('Choose how to recover the ship.', false);
  const blocker = returnBlocker(s, item, action);
  if (blocker) return s.say(blocker, false);
  const [entry] = Fleet.deserializeFleet([item.hull], () => null, s.day);
  entry.ship.location = item.location;
  restoreDeck(Fleet.fleetView(s, entry));
  entry.ship.historyLog.unshift(`Day ${s.day}: Returned to the company at ${stationName(item.location)}.`);
  entry.ship.historyLog = entry.ship.historyLog.slice(0, 100);
  entry.reports.unshift(`Day ${s.day}: Recovered. Holding at port until you appoint a captain.`);
  entry.reports = entry.reports.slice(0, 30);
  const cost = recoveryPrice(s, item, action);
  pay(s, cost);
  entry.totals.costs += cost;
  s.fleet.push(entry);
  if (action === 'seizure') s.changeReputation(2);
  s.stats.fleetRecovered = (s.stats.fleetRecovered ?? 0) + 1;
  const message = `${item.name} recovered at ${stationName(item.location)} for ${formatTallies(cost)}. It needs a new captain.`;
  closeCase(s, item, action, message);
  return s.say(message);
}

export function recoveryView(s) {
  return casesFor(s).map((item) => ({
    id: item.id, name: item.name, captain: item.captain, clue: item.clue, clueDay: item.clueDay, expires: item.expires,
    outcome: item.outcome, receipt: item.receipt, filed: item.filed, located: Boolean(item.locatedDay), custody: item.custody === true,
    actions: isOpen(item) ? {
      file: afterReport(s, item), search: searchBlocker(s, item),
      seizure: returnBlocker(s, item, 'seizure'), seizurePrice: RULES.seizureFee,
      settlement: returnBlocker(s, item, 'settlement'), settlementPrice: recoveryPrice(s, item, 'settlement')
    } : null
  }));
}

export function loadRecovery(s, raw) {
  const cleaned = [];
  const seen = new Set();
  const missingHulls = new Set(s.fleet.map((entry) => entry.id));
  const entries = Array.isArray(raw) ? raw.slice(0, RULES.maxHistory) : [];
  for (const item of entries) {
    if (!item || typeof item.id !== 'string' || !/^SR-\d{1,7}-\d{1,9}$/.test(item.id) || seen.has(item.id)
      || !portExists(item.origin) || !portExists(item.clue) || !validDay(item.stolenDay, s.day) || !validDay(item.clueDay, s.day)
      || item.expires !== item.stolenDay + RULES.coolOffDays) continue;
    const { id, origin, clue, stolenDay, clueDay, expires } = item;
    const name = sanitizeShipName(item.name, 'Missing ship');
    const captain = typeof item.captain === 'string' ? item.captain.slice(0, 70) : 'Former captain';
    const filed = validDay(item.filed, s.day) ? item.filed : null;
    if (isOpen(item)) {
      const hull = cleanStoredFleetShip(item.hull);
      if (!hull || missingHulls.has(hull.id) || !portExists(item.location) || !validDay(item.moveDay, s.day + RULES.moveEveryDays)
        || expires < s.day || cleaned.filter(isOpen).length >= RULES.maxActive) continue;
      missingHulls.add(hull.id);
      cleaned.push({ id, name, captain, origin, location: item.location, clue, clueDay, stolenDay, expires, moveDay: item.moveDay,
        locatedDay: item.location === clue && validDay(item.locatedDay, s.day) ? item.locatedDay : null,
        filed, receipt: null, outcome: null, closedDay: null, hull, ...(item.custody === true ? { custody: true } : {}) });
    } else if (['escaped', 'seizure', 'settlement'].includes(item.outcome) && validDay(item.closedDay, s.day)) {
      cleaned.push({ id, name, captain, origin, location: null, clue, clueDay, stolenDay, expires, moveDay: item.moveDay, locatedDay: null,
        filed, receipt: typeof item.receipt === 'string' ? item.receipt.slice(0, 260) : 'Case closed.', outcome: item.outcome, closedDay: item.closedDay, hull: null });
    } else continue;
    seen.add(id);
  }
  return cleaned;
}

export function recoveryProblems(s) {
  const cases = casesFor(s);
  const active = cases.filter(isOpen);
  const hulls = active.map((item) => item.hull?.id);
  if (cases.length > RULES.maxHistory || active.length > RULES.maxActive || new Set(hulls).size !== hulls.length
    || hulls.some((id) => !id || s.getFleetShip(id))
    || active.some((item) => !portExists(item.location) || !portExists(item.clue) || item.expires < s.day)) return ['Invalid outstanding ship recovery case'];
  return [];
}
