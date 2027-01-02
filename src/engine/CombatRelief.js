import { COMBAT_RULES } from '../data/combat.js';
import { REMOTE_FIGHT_RULES, RESCUE_DUTIES } from '../data/fleetCommand.js';
import { systemById } from '../data/systems.js';
import { droneBlocker } from './FlightEquipment.js';
import { dispatchCombatRelief, reliefRoute } from './FleetCommand.js';
import * as Fleet from './Fleet.js';
import { rescueExperience } from './CrewCareer.js';
import { safetyBlocker } from './CrewSafety.js';
import { watchBase } from './MiningPatrol.js';
import * as Dispatch from './Dispatches.js';
import { activeMandate, commanderShip, radioBlocker } from './FleetAuthority.js';
import { canSpendOnWork } from './CashPlan.js';
import { formatTallies } from '../currency.js';

function responder(s, id) {
  const group = s.fleetCommand.groups.find((item) => item.id === id);
  if (group) return { name: group.name, kind: 'fleet', group, entries: group.members.map((member) => s.getFleetShip(member.id)) };
  const entry = s.getFleetShip(id);
  return entry ? { name: entry.ship.name, kind: 'ship', group: null, entries: [entry] } : null;
}

function willingUnit(s, unit, port) {
  if (!unit?.entries.length || unit.entries.some((entry) => !entry)) return false;
  const dispatch = unit.group ? unit.group.order : unit.entries[0].orders.dispatch;
  return dispatch?.port === port && dispatch.mode === 'hold' && !dispatch.itinerary
    && (unit.group || !s.taskFleetFor(unit.entries[0].id));
}

const fightingFit = (s, entry) => entry.ship.captain?.isFit && entry.ship.integrity > COMBAT_RULES.beatenAt && !Fleet.workBlocker(s, entry);
const canAssist = (s, entry) => fightingFit(s, entry) && ((entry.ship.compartments.weaponsBay >= 25 && Fleet.fleetView(s, entry).getCombatParts().guns > 0)
  || (entry.ship.design?.mission === 'drones' && !droneBlocker(entry.ship)));

const canProtectCivilian = (s, entry) => canAssist(s, entry)
  && !safetyBlocker(entry.crew, entry.ship, { type: 'Escort' }, s.day);
const publicFit = (s, entry, kind) => kind === 'drive' ? fightingFit(s, entry) : canProtectCivilian(s, entry);
const ongoing = (order) => order && !order.arrived && !order.redirected;

export function assignedElsewhere(s, id) {
  for (const group of s.fleetCommand.groups) {
    if (group.run?.contact?.assistance?.id === id && !group.run.contact.assistance.redirected) return true;
    if (group.battleReports.some((report) => report.assistance?.id === id && ongoing(report.assistance))) return true;
  }
  return (s.publicDistress?.calls ?? []).some((call) => call.assistance?.id === id && ongoing(call.assistance));
}

export function reliefInProgress(s, id) {
  return assignedElsewhere(s, id) || (s.publicDistress?.calls ?? []).some((call) => !call.outcome
    && call.assistance?.id === id && !call.assistance.redirected);
}

function reportArchive(s) {
  return s.fleetCommand.groups.flatMap((group) => group.battleReports.map((report) => ({ name: group.name, report })));
}

function routeForSignal(s, { group, port, kind }, id, sector = null) {
  const unit = responder(s, id);
  if (!unit || id === group?.id || unit.entries.some((entry) => !entry || group?.members.some((member) => member.id === entry.id))) {
    return { blocker: 'Choose a different ship or fleet.' };
  }
  if (unit.entries.some((entry) => s.getSurveyAssignment(entry.id))) return { blocker: 'Recall the survey expedition first.' };
  if (assignedElsewhere(s, id) || unit.entries.some((entry) => s.fleet.some((ship) => ship.rescue?.helperId === entry.id))) {
    return { blocker: 'Already responding to another call.' };
  }
  if (!unit.entries.some((entry) => kind ? publicFit(s, entry, kind) : canAssist(s, entry))) return {
    blocker: kind === 'drive' ? 'Needs a fit crew and a working hull.' : 'Needs a willing crew and working weapons or drones.'
  };
  return reliefRoute(s, id, port, { sector });
}

function fleetSignal(group) {
  const { contact, to } = group.run;
  return { group, state: contact, port: to, name: group.name, risk: contact.threat, deadline: contact.date + REMOTE_FIGHT_RULES.rounds };
}

function publicSignal(call) {
  return { state: call, port: call.port, name: call.ship, deadline: call.deadline, kind: call.kind };
}

export function candidates(s, group) {
  const ids = [...s.fleet.filter((entry) => !s.taskFleetFor(entry.id)).map(({ id }) => id), ...s.fleetCommand.groups.map(({ id }) => id)];
  return ids.flatMap((id) => {
    const route = routeForSignal(s, fleetSignal(group), id);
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
  return dispatchToSignal(s, fleetSignal(group), id, authorization);
}

function dispatchToSignal(s, signal, id, authorization) {
  const { state, port, name } = signal;
  const sector = authorization ? systemById[port].region : null;
  const route = routeForSignal(s, signal, id, sector);
  if (route.blocker) return s.say(route.blocker, false);
  if (authorization && s.day + route.days > signal.deadline) return s.say('The patrol can no longer make the rendezvous in time.', false);
  const result = dispatchCombatRelief(s, id, port, route, sector);
  if (!result.ok) return result;
  const unit = responder(s, id);
  if (signal.group) state.reply = null;
  delete state.patrolRequest;
  if (signal.group) s.stats.fleetSupportDispatches = (s.stats.fleetSupportDispatches ?? 0) + 1;
  state.assistance = { id, name: unit.name, kind: unit.kind, ordered: s.day, eta: s.day + route.days, arrived: route.days === 0 ? s.day : null,
    redirected: null, ships: [], ...(authorization ? { authorization } : {}) };
  if (authorization === 'auto'&&s.comms?.enabled){
    const message=unit.name+' answered '+name+' under standing orders. ETA day '+state.assistance.eta+'.';
    Dispatch.report(s,Dispatch.address(commanderShip(s,unit.group)),message);
    return {ok:true,message};
  }
  if (authorization === 'auto') s.log(unit.name + ' answered ' + name + ' under standing patrol orders. ETA day ' + state.assistance.eta + '.');
  return s.say(unit.name + ' dispatched to ' + name + ' · estimated arrival day ' + state.assistance.eta + '.');
}

function unassignedCall(contact) {
  return contact?.fight && contact.callDay && !contact.helped && !contact.reply
    && (!contact.assistance || contact.assistance.redirected);
}

function isOpenPublicCall(call) {
  return call && !call.outcome && (!call.assistance || call.assistance.redirected);
}

export function distressWatchPort(s, group) {
  if (group.patrol && group.order?.mode === 'patrol' && group.order.arrived) return group.patrol.base;
  if (!group.mandate || group.run || group.order?.mode !== 'hold' || !group.order.arrived
    || group.members.some(({ id }) => id === 'flagship') || reliefInProgress(s, group.id)) return null;
  return group.order.port;
}

function patrolQuote(s, signal, patrol) {
  const base = patrol && distressWatchPort(s, patrol);
  if (!base || (patrol.patrol && watchBase(s, patrol)) || signal.state.patrolDeclined?.includes(patrol.id)) return null;
  const signalId=signal.group?Dispatch.combatKey(signal.group):signal.state.id;
  if(!Dispatch.heard(s,signalId,patrol.id))return null;
  const sector = systemById[base].region;
  if (systemById[signal.port].region !== sector) return null;
  const route = routeForSignal(s, signal, patrol.id, sector);
  if (route.blocker || s.day + route.days > signal.deadline) return null;
  const mandate = activeMandate(s, patrol);
  const quote = { id: patrol.id, name: patrol.name, eta: s.day + route.days, days: route.days, policy: patrol.patrolResponse };
  if (!mandate) return quote;
  const risk = signal.risk ?? (signal.kind === 'drive' ? 20 : Math.max(35, 100 - s.securityOf(signal.port)));
  const cost = route.firstLeg?.cost ?? 0;
  const reason = mandate.mode === 'ask' ? 'The commander asks before diverting.'
    : route.underway || route.legs > 1 ? 'This diversion needs approval for a longer or already-underway route.'
    : mandate.mode === 'limits' && route.days > 2 ? 'The diversion exceeds the two-day limit.'
    : risk > mandate.risk ? `Threat ${risk} exceeds the ceiling of ${mandate.risk}.`
    : cost > mandate.departureCap ? `Departure costs ${formatTallies(cost)} against a ${formatTallies(mandate.departureCap)} cap.`
    : !canSpendOnWork(s, cost) ? 'The company cash reserve blocks the diversion.' : null;
  return { ...quote, policy: reason ? 'ask' : 'auto', reason, risk, cost,
    blocker: reason&&!s.comms?.enabled ? radioBlocker(s, commanderShip(s, patrol)) : null };
}

function requestForSignal(s, signal) {
  const patrol = s.fleetCommand.groups.find(({ id }) => id === signal.state.patrolRequest);
  const option = patrolQuote(s, signal, patrol);
  return option?.policy === 'ask' ? option : null;
}

export function patrolRequest(s, group) {
  return unassignedCall(group.run?.contact) ? requestForSignal(s, fleetSignal(group)) : null;
}

export function publicPatrolRequest(s, call) {
  return isOpenPublicCall(call) ? requestForSignal(s, publicSignal(call)) : null;
}

export function patrolWaitingForApproval(s, id) {
  return s.fleetCommand.groups.some((group) => group.run?.contact?.patrolRequest === id && patrolRequest(s, group))
    || s.publicDistress.calls.some((call) => call.patrolRequest === id && publicPatrolRequest(s, call));
}

export function coordinatePatrolRelief(s) {
  if (s.isOver) return;
  const groups = s.fleetCommand.groups;
  const patrols = groups.filter((group) => distressWatchPort(s, group));
  if (!patrols.length) return;
  const company = groups.filter((group) => unassignedCall(group.run?.contact)).map(fleetSignal);
  const publicCalls = s.publicDistress.calls.filter(isOpenPublicCall).map(publicSignal);
  const signals = [...company, ...publicCalls].sort((a, b) => a.deadline - b.deadline);
  for (const signal of signals) {
    const { state, name } = signal;
    const options = patrols.map((patrol) => patrolQuote(s, signal, patrol)).filter(Boolean)
      .sort((a, b) => a.eta - b.eta || a.id.localeCompare(b.id));
    const auto = options.find(({ policy }) => policy === 'auto');
    if (auto && dispatchToSignal(s, signal, auto.id, 'auto').ok) continue;
    if (requestForSignal(s, signal)) continue;
    delete state.patrolRequest;
    const request = options.find(({ id, policy, blocker }) => policy === 'ask' && !blocker && !patrolWaitingForApproval(s, id));
    if (request) {
      state.patrolRequest = request.id;
      Dispatch.report(s,Dispatch.address(commanderShip(s,patrols.find(p=>p.id===request.id))),request.name + ' requests clearance to answer ' + name + '. ETA day ' + request.eta + '.');
    }
  }
}

function answerPatrolSignal(s, signal, id, approved) {
  const request = signal && requestForSignal(s, signal);
  if (!request || request.id !== id) return s.say('That patrol response is no longer available. Check Fleet radio for current options.', false);
  if (request.blocker) return s.say(request.blocker, false);
  if (approved) return dispatchToSignal(s, signal, id, 'approval');
  const { state } = signal;
  state.patrolDeclined = [...(state.patrolDeclined ?? []), id];
  delete state.patrolRequest;
  return s.say(request.name + ' will continue patrolling.');
}

export function answerPatrolRequest(s, group, id, approved) {
  return answerPatrolSignal(s, unassignedCall(group.run?.contact) ? fleetSignal(group) : null, id, approved);
}

export function answerPublicPatrolRequest(s, call, id, approved) {
  return answerPatrolSignal(s, isOpenPublicCall(call) ? publicSignal(call) : null, id, approved);
}

export function watchResponder(s, order, port) {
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
    const result = order && watchResponder(s, order, group.run.to);
    if (result === 'arrived') s.log(order.name + ' reached the rendezvous for ' + group.name + '.');
    if (result === 'redirected') s.log(order.name + ' is no longer responding to ' + group.name + '.');
  }
  for (const { name, report } of reportArchive(s)) {
    const order = report.assistance;
    const result = order && watchResponder(s, order, report.to);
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

function workRescue(s, call, member, duty) {
  const { view, entry: { id, ship } } = member;
  const specialist = view.getBestCrew(RESCUE_DUTIES[duty].skill)?.name;
  call.assistance.ships.push({ id, name: ship.name, startHull: ship.integrity, hull: ship.integrity,
    startDamage: ship.totalDamageTaken, damage: 0, duty, specialist });
  rescueExperience(s, view, call, duty);
}

// The best available lead takes the call. A formation with the right second
// hull can cover the rescue using fuel already in its tank.
export function escortPublicShip(s, call) {
  const unit = responder(s, call.assistance.id);
  if (!willingUnit(s, unit, call.port) || unit.group?.run?.contact?.fight) return false;
  const disabled = call.kind === 'drive';
  const primaryDuty = disabled ? 'tow' : 'screen';
  const supportDuty = disabled ? 'guard' : 'standby';
  const skill = RESCUE_DUTIES[primaryDuty].skill;
  const ships = unit.entries.filter(({ ship }) => !ship.travelPlan && ship.location === call.port).map((entry) => ({
    entry, view: Fleet.fleetView(s, entry), role: unit.group?.members.find(({ id }) => id === entry.id)?.role
  }));
  const roleFits = ({ role }) => disabled ? role === 'support' : ['escort', 'strike'].includes(role);
  const crewSkill = ({ view }) => view.getBestCrew(skill)?.effectiveSkill(skill) ?? 0;
  const ranked = ships.filter(({ entry }) => publicFit(s, entry, call.kind))
    .sort((a, b) => Number(roleFits(b)) - Number(roleFits(a)) || crewSkill(b) - crewSkill(a));
  const lead = ranked.find(({ entry, view }) => Fleet.fuelReliefOperation(s, entry, Math.max(2, Math.round(view.getDailyFuelBurn() * 0.5))));
  if (!lead) return false;
  workRescue(s, call, lead, primaryDuty);
  const support = ships.find(({ entry, role, view }) => {
    if (entry === lead.entry) return false;
    const assigned = disabled ? ['escort', 'strike'].includes(role) && canProtectCivilian(s, entry) : role === 'support' && fightingFit(s, entry);
    if (!assigned) return false;
    const dailyBurn = view.getDailyFuelBurn();
    const fuel = Math.max(1, Math.round(dailyBurn * 0.25));
    return entry.ship.fuel >= dailyBurn + fuel && Fleet.fuelReliefOperation(s, entry, fuel);
  });
  if (support) workRescue(s, call, support, supportDuty);
  return true;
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
    if (!Fleet.fuelReliefOperation(s, entry, fuel)) continue;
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
  const publicMissions = s.publicDistress.calls.map((call) => call.assistance).filter(ongoing);
  const ids = [...active, ...travelling, ...publicMissions].map(({ id }) => id);
  return new Set(ids).size === ids.length ? [] : ['A combat relief responder has conflicting assignments'];
}

const bounded = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export function loadAssistance(raw, day) {
  if (!raw || typeof raw.id !== 'string' || !/^(FS|FG)-[1-9]\d{0,6}$/.test(raw.id) || typeof raw.name !== 'string'
    || !bounded(raw.ordered, 1, day) || !bounded(raw.eta, raw.ordered, raw.ordered + 500)) return null;
  const ships = (Array.isArray(raw.ships) ? raw.ships : []).slice(0, 5)
    .filter((ship) => ship && /^FS-[1-9]\d{0,6}$/.test(ship.id) && typeof ship.name === 'string'
      && bounded(ship.startHull, 0, 100) && bounded(ship.hull, 0, 100))
    .map(({ id, name, startHull, hull, startDamage, damage, duty, specialist }) => ({ id, name: name.slice(0, 32), startHull, hull,
      startDamage: bounded(startDamage, 0, 1e9) ? startDamage : 0, damage: bounded(damage, 0, 1e9) ? damage : 0,
      ...(Object.hasOwn(RESCUE_DUTIES, duty) ? { duty, specialist: typeof specialist === 'string' ? specialist.slice(0, 80) : null } : {}) }));
  const arrived = bounded(raw.arrived, raw.ordered, day) ? raw.arrived : null;
  return { id: raw.id, name: raw.name.slice(0, 32), kind: raw.id.startsWith('FG') ? 'fleet' : 'ship', ordered: raw.ordered, eta: raw.eta,
    arrived, redirected: !arrived && bounded(raw.redirected, raw.ordered, day) ? raw.redirected : null, ships,
    ...(raw.id.startsWith('FG-') && ['auto', 'approval'].includes(raw.authorization) ? { authorization: raw.authorization } : {}) };
}
