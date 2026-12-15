import { COMBAT_RULES } from '../data/combat.js';
import { REMOTE_FIGHT_RULES } from '../data/fleetCommand.js';
import { systemById } from '../data/systems.js';
import { droneBlocker } from './FlightEquipment.js';
import { dispatchCombatRelief, reliefRoute } from './FleetCommand.js';
import * as Fleet from './Fleet.js';

function responder(s, id) {
  const group = s.fleetCommand.groups.find((item) => item.id === id);
  if (group) return { name: group.name, kind: 'fleet', group, entries: group.members.map((member) => s.getFleetShip(member.id)) };
  const entry = s.getFleetShip(id);
  return entry ? { name: entry.ship.name, kind: 'ship', group: null, entries: [entry] } : null;
}

function willingUnit(s, unit, port) {
  if (!unit?.entries.length || unit.entries.some((entry) => !entry)) return false;
  const dispatch = unit.group ? unit.group.order : unit.entries[0].orders.dispatch;
  return dispatch?.port === port && dispatch.mode === 'hold'
    && (unit.group || !s.taskFleetFor(unit.entries[0].id));
}

const fightingFit = (s, entry) => entry.ship.captain?.isFit && entry.ship.integrity > COMBAT_RULES.beatenAt && !Fleet.workBlocker(s, entry);
const canAssist = (s, entry) => fightingFit(s, entry) && ((entry.ship.compartments.weaponsBay >= 25 && Fleet.fleetView(s, entry).getCombatParts().guns > 0)
  || (entry.ship.design?.mission === 'drones' && !droneBlocker(entry.ship)));

const ongoing = (order) => order && !order.arrived && !order.redirected;

export function assignedElsewhere(s, id) {
  for (const group of s.fleetCommand.groups) {
    if (group.run?.contact?.assistance?.id === id && !group.run.contact.assistance.redirected) return true;
    if (group.battleReports.some((report) => report.assistance?.id === id && ongoing(report.assistance))) return true;
  }
  return false;
}

function reportArchive(s) {
  return s.fleetCommand.groups.flatMap((group) => group.battleReports.map((report) => ({ name: group.name, report })));
}

function routeForCall(s, group, id, sector = null) {
  const unit = responder(s, id);
  if (!unit || id === group.id || unit.entries.some((entry) => !entry || group.members.some((member) => member.id === entry.id))) {
    return { blocker: 'Choose a different ship or fleet.' };
  }
  if (assignedElsewhere(s, id) || unit.entries.some((entry) => s.fleet.some((ship) => ship.rescue?.helperId === entry.id))) {
    return { blocker: 'Already responding to another call.' };
  }
  if (!unit.entries.some((entry) => canAssist(s, entry))) return { blocker: 'Needs a fit crew and working weapons or drones.' };
  return reliefRoute(s, id, group.run.to, { sector });
}

export function candidates(s, group) {
  const ids = [...s.fleet.filter((entry) => !s.taskFleetFor(entry.id)).map(({ id }) => id), ...s.fleetCommand.groups.map(({ id }) => id)];
  return ids.flatMap((id) => {
    const route = routeForCall(s, group, id);
    if (route.blocker) return [];
    const unit = responder(s, id);
    return [{ id, name: unit.name, kind: unit.kind, days: route.days, eta: s.day + route.days }];
  }).sort((a, b) => a.eta - b.eta || a.name.localeCompare(b.name));
}

export function sendAssistance(s, group, id, authorization = null) {
  const contact = group?.run?.contact;
  if (!contact?.fight || !contact.callDay) return s.say('That combat distress call has closed.', false);
  if (contact.reply === 'respond' || (contact.assistance && !contact.assistance.redirected)) {
    return s.say('This call already has a responder.', false);
  }
  const sector = authorization ? systemById[group.run.to].region : null;
  const route = routeForCall(s, group, id, sector);
  if (route.blocker) return s.say(route.blocker, false);
  const result = dispatchCombatRelief(s, id, group.run.to, route, sector);
  if (!result.ok) return result;
  const unit = responder(s, id);
  contact.reply = null;
  delete contact.patrolRequest;
  s.stats.fleetSupportDispatches = (s.stats.fleetSupportDispatches ?? 0) + 1;
  contact.assistance = { id, name: unit.name, kind: unit.kind, ordered: s.day, eta: s.day + route.days, arrived: route.days === 0 ? s.day : null,
    redirected: null, ships: [], ...(authorization ? { authorization } : {}) };
  if (authorization === 'auto') s.log(unit.name + ' answered ' + group.name + ' under standing patrol orders. ETA day ' + contact.assistance.eta + '.');
  return s.say(unit.name + ' dispatched to ' + group.name + ' · estimated arrival day ' + contact.assistance.eta + '.');
}

function unassignedCall(contact) {
  return contact?.fight && contact.callDay && !contact.helped && !contact.reply
    && (!contact.assistance || contact.assistance.redirected);
}

function patrolQuote(s, group, patrol) {
  const contact = group.run.contact;
  if (!patrol?.patrol || patrol.order?.mode !== 'patrol' || !patrol.order.arrived || contact.patrolDeclined?.includes(patrol.id)) return null;
  const sector = systemById[patrol.patrol.base].region;
  if (systemById[group.run.to].region !== sector) return null;
  const route = routeForCall(s, group, patrol.id, sector);
  const eta = s.day + route.days;
  if (route.blocker || eta > contact.date + REMOTE_FIGHT_RULES.rounds) return null;
  return { id: patrol.id, name: patrol.name, eta, days: route.days, policy: patrol.patrolResponse };
}

export function patrolRequest(s, group) {
  const contact = group.run?.contact;
  if (!unassignedCall(contact) || !contact.patrolRequest) return null;
  const patrol = s.fleetCommand.groups.find(({ id }) => id === contact.patrolRequest);
  const option = patrolQuote(s, group, patrol);
  return option?.policy === 'ask' ? option : null;
}

export function patrolWaitingForApproval(s, id) {
  return s.fleetCommand.groups.some((group) => group.run?.contact?.patrolRequest === id && patrolRequest(s, group));
}

export function coordinatePatrolRelief(s) {
  if (s.isOver) return;
  const groups = s.fleetCommand.groups;
  const patrols = groups.filter((group) => group.patrol && group.order?.mode === 'patrol' && group.order.arrived);
  if (!patrols.length) return;
  const calls = groups.filter((group) => unassignedCall(group.run?.contact))
    .sort((a, b) => a.run.contact.date - b.run.contact.date);
  for (const group of calls) {
    const contact = group.run.contact;
    const options = patrols.map((patrol) => patrolQuote(s, group, patrol)).filter(Boolean)
      .sort((a, b) => a.eta - b.eta || a.id.localeCompare(b.id));
    const auto = options.find(({ policy }) => policy === 'auto');
    if (auto && sendAssistance(s, group, auto.id, 'auto').ok) continue;
    if (patrolRequest(s, group)) continue;
    delete contact.patrolRequest;
    const request = options.find(({ id, policy }) => policy === 'ask' && !patrolWaitingForApproval(s, id));
    if (request) {
      contact.patrolRequest = request.id;
      s.log(request.name + ' requests clearance to answer ' + group.name + '. ETA day ' + request.eta + '.');
    }
  }
}

export function answerPatrolRequest(s, group, id, approved) {
  const request = patrolRequest(s, group);
  if (!request || request.id !== id) return s.say('That patrol response is no longer available. Check Fleet radio for current options.', false);
  if (approved) return sendAssistance(s, group, id, 'approval');
  const contact = group.run.contact;
  contact.patrolDeclined = [...(contact.patrolDeclined ?? []), id];
  delete contact.patrolRequest;
  return s.say(request.name + ' will continue patrolling.');
}

function watch(s, order, port) {
  if (!ongoing(order)) return null;
  const unit = responder(s, order.id);
  if (!willingUnit(s, unit, port)) {
    order.redirected = s.day;
    return 'redirected';
  }
  if (!unit.entries.every(({ ship }) => !ship.travelPlan && ship.location === port)) return null;
  order.arrived = s.day;
  return 'arrived';
}

export function watchAssistance(s) {
  for (const group of s.fleetCommand.groups) {
    const order = group.run?.contact?.assistance;
    const result = order && watch(s, order, group.run.to);
    if (result === 'arrived') s.log(order.name + ' reached the rendezvous for ' + group.name + '.');
    if (result === 'redirected') s.log(order.name + ' is no longer responding to ' + group.name + '.');
  }
  for (const { name, report } of reportArchive(s)) {
    const order = report.assistance;
    const result = order && watch(s, order, report.to);
    if (result === 'arrived') s.log(order.name + ' arrived for ' + name + ' after the fight had ended.');
    if (result === 'redirected') s.log(order.name + ' was redirected before reaching ' + name + '.');
  }
}

export function viewAssistance(s, order, port) {
  if (!order) return null;
  const sector = order.authorization ? systemById[port].region : null;
  const quote = ongoing(order) ? reliefRoute(s, order.id, port, { departNow: false, sector }) : null;
  return { ...order, days: quote && !quote.blocker ? quote.days : null, delay: quote?.blocker ?? null };
}

// The responder only enters combat once it has physically reached the approach.
export function prepareSupportingShips(s, group, contact) {
  const order = contact.assistance;
  if (!order?.arrived || order.redirected) return [];
  const unit = responder(s, order.id);
  if (!willingUnit(s, unit, group.run.to) || unit.group?.run?.contact?.fight) return [];
  const supporting = [];
  for (const entry of unit.entries) {
    const { ship } = entry;
    if (ship.travelPlan || ship.location !== group.run.to || !canAssist(s, entry)) continue;
    const fuel = Math.max(2, Math.round(Fleet.fleetView(s, entry).getDailyFuelBurn() * 0.5));
    if (!Fleet.fuelCombatRelief(s, entry, fuel)) continue;
    let shipRecord = order.ships.find(({ id }) => id === entry.id);
    if (!shipRecord) {
      shipRecord = { id: entry.id, name: ship.name, startHull: ship.integrity, hull: ship.integrity,
        startDamage: ship.totalDamageTaken, damage: 0 };
      order.ships.push(shipRecord);
    }
    supporting.push({ id: entry.id, role: 'strike', startHull: shipRecord.startHull, order: 'fire', target: null, relief: true });
  }
  if (supporting.length && !contact.helped) {
    contact.helped = s.day;
    s.log(order.name + ' joined the fight in time to cover ' + group.name + '.');
  }
  return supporting;
}

export function recordSupportingDamage(s, order, supporting) {
  for (const member of supporting) {
    const ship = s.getFleetShip(member.id)?.ship;
    const record = order.ships.find(({ id }) => id === member.id);
    if (ship && record) {
      record.hull = ship.integrity;
      record.damage = Math.max(0, ship.totalDamageTaken - record.startDamage);
    }
  }
}

export function assistanceProblems(s) {
  const active = s.fleetCommand.groups.map((group) => group.run?.contact?.assistance).filter((order) => order && !order.redirected);
  const travelling = reportArchive(s).map(({ report }) => report.assistance).filter(ongoing);
  const ids = [...active, ...travelling].map(({ id }) => id);
  return new Set(ids).size === ids.length ? [] : ['A combat relief responder has conflicting assignments'];
}

const bounded = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export function loadAssistance(raw, day) {
  if (!raw || typeof raw.id !== 'string' || !/^(FS|FG)-[1-9]\d{0,6}$/.test(raw.id) || typeof raw.name !== 'string'
    || !bounded(raw.ordered, 1, day) || !bounded(raw.eta, raw.ordered, raw.ordered + 500)) return null;
  const ships = (Array.isArray(raw.ships) ? raw.ships : []).slice(0, 5)
    .filter((ship) => ship && /^FS-[1-9]\d{0,6}$/.test(ship.id) && typeof ship.name === 'string'
      && bounded(ship.startHull, 0, 100) && bounded(ship.hull, 0, 100))
    .map(({ id, name, startHull, hull, startDamage, damage }) => ({ id, name: name.slice(0, 32), startHull, hull,
      startDamage: bounded(startDamage, 0, 1e9) ? startDamage : 0, damage: bounded(damage, 0, 1e9) ? damage : 0 }));
  const arrived = bounded(raw.arrived, raw.ordered, day) ? raw.arrived : null;
  return { id: raw.id, name: raw.name.slice(0, 32), kind: raw.id.startsWith('FG') ? 'fleet' : 'ship', ordered: raw.ordered, eta: raw.eta,
    arrived, redirected: !arrived && bounded(raw.redirected, raw.ordered, day) ? raw.redirected : null, ships,
    ...(raw.id.startsWith('FG-') && ['auto', 'approval'].includes(raw.authorization) ? { authorization: raw.authorization } : {}) };
}
