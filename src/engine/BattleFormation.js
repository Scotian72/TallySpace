import { fleetView, report } from './Fleet.js';
import { COMBAT_RULES } from '../data/combat.js';
import { TASK_FLEET_RULES } from '../data/fleetCommand.js';
import { droneBlocker, repairTargets, stores } from './FlightEquipment.js';

export const BATTLE_ORDERS = {
  hold: 'Hold formation',
  evade: 'Evade',
  fire: 'Fire on hull',
  guns: 'Suppress weapons',
  drive: 'Disable drive',
  screen: 'Screen a ship',
  'drone-strike': 'Launch strike drones',
  'drone-screen': 'Launch screening drones',
  'drone-repair': 'Launch repair drones'
};
const targeted = new Set(['screen', 'drone-screen', 'drone-repair']);
const artillery = new Set(['fire', 'guns', 'drive']);
const idValid = (id) => id === 'flagship' || typeof id === 'string' && /^FS-[1-9]\d{0,6}$/.test(id);
const disabled = (ship) => ship.integrity <= COMBAT_RULES.beatenAt;

function nearby(s, group, ship) {
  const lead = s.ship.travelPlan;
  const other = ship.travelPlan;
  if (!lead) return !other && ship.location === s.ship.location;
  if (group.run?.from !== lead.from || group.run.to !== lead.to) return false;
  if (other) return other.from === lead.from && other.to === lead.to;
  return ship.location === lead.to && lead.daysRemaining <= 1;
}

export function assembleFormation(s) {
  const group = s.taskFleetFor('flagship');
  if (!group) return null;
  const members = group.members.filter(({ id }) => {
    const ship = id !== 'flagship' && s.getFleetShip(id)?.ship;
    return ship && nearby(s, group, ship);
  }).map(({ id, role }) => {
    const ship = s.getFleetShip(id).ship;
    return { id, role, startHull: ship.integrity, order: 'hold', target: null };
  });
  if (!members.length) return null;
  const leadRole = group.members.find(({ id }) => id === 'flagship').role;
  const cargo = [...(leadRole === 'cargo' ? ['flagship'] : []), ...members.filter(({ role }) => role === 'cargo').map(({ id }) => id)];
  for (const record of members) {
    if (record.role === 'escort' || record.role === 'strike') {
      record.target = record.role === 'escort' ? cargo[0] ?? 'flagship' : null;
      record.order = record.target ? 'screen' : 'fire';
    } else record.order = 'evade';
  }
  return { id: group.id, leadRole, members };
}

export function battleRoster(s) {
  const formation = s.pendingCombat?.formation;
  return [{ id: 'flagship', role: formation?.leadRole ?? 'support', view: s, startHull: s.pendingCombat?.startHull, order: formation?.leadOrder ?? 'hold', target: formation?.leadTarget ?? null },
    ...(formation?.members ?? []).flatMap((record) => {
      if (record.id === 'response' && s.delegatedCombat?.responder) return [{ ...record, view: s.delegatedCombat.responder }];
      const entry = s.getFleetShip(record.id);
      return entry ? [{ ...record, view: fleetView(s, entry) }] : [];
    })];
}

export function carrierContext(s, id) {
  if (id === 'flagship') return s;
  if (id === 'response') return s.delegatedCombat?.responder ?? null;
  if (!s.pendingCombat?.formation?.members.some((member) => member.id === id)) return null;
  const entry = s.getFleetShip(id);
  return entry ? fleetView(s, entry) : null;
}

function positionBlocker(row) {
  const { ship } = row.view;
  if (disabled(ship)) return 'Disabled in battle.';
  if (!ship.captain?.isFit) return 'No fit captain to carry out orders.';
  if (row.view.activeCrew().length < ship.minCrew) return 'Short of fit crew.';
  return null;
}

export function orderBlocker(row, order, target, readyCrew = null) {
  if (order === 'hold') return null;
  const unavailable = positionBlocker(row);
  if (unavailable) return unavailable;
  if (readyCrew !== null && readyCrew < row.view.ship.minCrew) return 'Too few crew aboard after launching craft.';
  const { ship } = row.view;
  if (targeted.has(order) && !target) return 'Choose a ship in this fight.';
  if (order === 'screen' && target.id === row.id) return 'Choose another ship to protect.';
  if (artillery.has(order) && (ship.compartments.weaponsBay ?? 0) < 25) return 'Weapons bay is unavailable.';
  if (order === 'screen' && ((ship.compartments.engines ?? 0) < 35 || (ship.compartments.weaponsBay ?? 0) < 30)) return 'Screening needs working engines and guns.';
  if (order === 'evade' && (ship.compartments.engines ?? 0) < 25) return 'Drive cannot evade.';
  if (order.startsWith('drone-')) {
    return droneBlocker(ship) ?? (order === 'drone-repair' && !repairTargets(target.view.ship).length ? 'That ship has no systems to patch.' : null);
  }
  return null;
}

export function setBattleOrder(s, id, order, targetId) {
  const c = s.pendingCombat;
  if (!c?.formation || c.over || s.isOver || !Object.hasOwn(BATTLE_ORDERS, order)) return s.say('Choose a valid formation order during combat.', false);
  const record = c.formation.members.find((member) => member.id === id);
  const roster = battleRoster(s);
  const row = roster.find((member) => member.id === id);
  if (!record || !row) return s.say('That ship is not in this battle.', false);
  const target = targeted.has(order) ? roster.find((member) => member.id === targetId) : null;
  const issue = orderBlocker(row, order, target);
  if (issue) return s.say(issue, false);
  Object.assign(record, { order, target: target?.id ?? null });
  return { ok: true, message: row.view.ship.name + ' · ' + BATTLE_ORDERS[order] + (target ? ' · ' + target.view.ship.name : '') };
}

export function battlePlan(s, wing) {
  const roster = battleRoster(s);
  const map = new Map(roster.map((row) => [row.id, row]));
  for (const row of roster) {
    row.targetRow = map.get(row.target);
    const ready = row.view.activeCrew().filter((person) => !wing.away.has(person)).length;
    row.issue = orderBlocker(row, row.order, row.targetRow, ready);
    row.action = row.issue ? 'hold' : row.order;
  }
  const escorts = roster.slice(1);
  const raiders = s.pendingCombat.enemy === 'raiders';
  // Raiders go after the freight. Other contacts return fire on the lead ship.
  const cargo = roster.filter(({ role, view }) => role === 'cargo' && !disabled(view.ship));
  const intended = raiders && cargo.length ? cargo[(s.pendingCombat.round - 1) % cargo.length] : roster[0];
  const guard = roster.filter(({ action, target }) => action === 'screen' && target === intended.id)
    .sort((a, b) => b.view.ship.integrity - a.view.ship.integrity)[0] ?? null;
  const screens = escorts.filter(({ action, target }) => action === 'drone-screen' && (target === intended.id || target === guard?.id));
  return { roster, escorts, intended, guard, target: guard ?? intended, screens };
}

export function formationView(plan) {
  if (!plan.escorts.length) return null;
  const { intended, guard } = plan;
  return {
    intended: intended.view.ship.name, intendedId: intended.id, guard: guard?.view.ship.name ?? null,
    ships: plan.roster.map((row) => ({
      id: row.id, role: row.role, name: row.view.ship.name, hull: row.view.ship.integrity,
      drive: row.view.ship.compartments.engines ?? 0,
      drones: stores(row.view.ship, 'drones'), missiles: stores(row.view.ship, 'missiles'), order: row.order, target: row.target,
      disabled: disabled(row.view.ship), issue: row.issue,
      options: row.id === 'flagship' ? [] : Object.entries(BATTLE_ORDERS).filter(([id]) => !id.startsWith('drone-') || row.view.ship.design?.mission === 'drones').map(([id, label]) => ({
        id, label, targeted: targeted.has(id),
        blocker: targeted.has(id) ? positionBlocker(row) : orderBlocker(row, id, null),
        targets: targeted.has(id) ? plan.roster.map((target) => ({ id: target.id, name: target.view.ship.name, issue: orderBlocker(row, id, target) })) : []
      }))
    }))
  };
}

export function finishFormation(s, outcome, lines) {
  const c = s.pendingCombat;
  if (!c.formation) return;
  const group = s.fleetCommand.groups.find(({ id }) => id === c.formation.id);
  const roster = battleRoster(s);
  const cargo = roster.filter(({ role }) => role === 'cargo');
  const disabledCargo = cargo.filter(({ view }) => disabled(view.ship)).length;
  if (group?.run?.job && (outcome === 'beaten' || outcome === 'fled' || disabledCargo)) {
    const damage = disabledCargo === cargo.length && disabledCargo > 0 ? 2 : 1;
    group.run.job.combatLoss = Math.max(group.run.job.combatLoss ?? 0, damage);
    lines.push(damage === 2 ? 'The damaged freighters cannot complete the contract.' : 'The contact disrupted the formation’s contract.');
  }
  for (const row of roster.slice(1)) {
    const entry = s.getFleetShip(row.id);
    if (!entry) continue;
    const damage = row.startHull - entry.ship.integrity;
    if (damage > 0) report(s, entry, 'Formation action against ' + c.name + ' · hull −' + damage + '.', false);
  }
}

export function cleanFormation(raw) {
  if (!raw || typeof raw.id !== 'string' || !/^FG-[1-9]\d{0,6}$/.test(raw.id) || !Array.isArray(raw.members)) return null;
  const roles = ['cargo', 'escort', 'strike', 'survey', 'science', 'support'];
  const seen = new Set(['flagship']);
  const members = [];
  for (const row of raw.members.slice(0, TASK_FLEET_RULES.charterFormationPoints - 1)) {
    if (!row || !idValid(row.id) || seen.has(row.id)) continue;
    seen.add(row.id);
    members.push({ id: row.id, role: roles.includes(row.role) ? row.role : 'support',
      startHull: Number.isInteger(row.startHull) && row.startHull >= 0 && row.startHull <= 100 ? row.startHull : 100,
      order: Object.hasOwn(BATTLE_ORDERS, row.order) ? row.order : 'hold', target: idValid(row.target) ? row.target : null });
  }
  return members.length ? { id: raw.id, leadRole: roles.includes(raw.leadRole) ? raw.leadRole : 'support', members } : null;
}

export function reconcileFormation(s) {
  const fight = s.pendingCombat;
  const formation = fight?.formation;
  if (!formation) return;
  const group = s.taskFleetFor('flagship');
  if (group?.id !== formation.id) { delete fight.formation; return; }
  formation.members = formation.members.filter(({ id }) => {
    const ship = s.getFleetShip(id)?.ship;
    return ship && group.members.some((member) => member.id === id) && nearby(s, group, ship);
  });
  if (!formation.members.length) delete fight.formation;
}
