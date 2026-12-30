import { settleBattleLosses } from './BattleLoss.js';
import RNG from './RNG.js';
import { systemById } from '../data/systems.js';
import { BATTLE_POLICIES, REMOTE_FIGHT_RULES as RULES, TASK_FLEET_RULES } from '../data/fleetCommand.js';
import { COMBAT_RULES } from '../data/combat.js';
import * as Combat from './Combat.js';
import * as Fleet from './Fleet.js';
import * as Sorties from './CarrierSorties.js';
import * as Relief from './CombatRelief.js';
import { standDown } from './FleetCommand.js';
import { BATTLE_ORDERS, battleRoster, orderBlocker } from './BattleFormation.js';
import * as Dispatch from './Dispatches.js';
import { radioBlocker } from './FleetAuthority.js';
import { securityOf } from './Reach.js';
import { isGateLane } from './Regions.js';

const inService = new Set(['protect', 'engage']);
const outcomes = { won: 'Repelled the attackers', surrendered: 'Forced a surrender', fled: 'Broke contact', beaten: 'Driven off', drawn: 'Contact broke off' };
const numberIn = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
const sameRoute = (ship, run) => ship.travelPlan?.from === run.from && ship.travelPlan.to === run.to;
const linesOf = (raw) => (Array.isArray(raw) ? raw : []).filter((line) => typeof line === 'string').slice(-16).map((line) => line.slice(0, 320));
const targeted = new Set(['screen', 'drone-screen', 'drone-repair']);
const leadOrders = new Set(['hold', 'evade', 'screen', 'fire', 'guns', 'drive', 'drone-strike']);
const battleId = (contact, id) => id === contact.lead ? 'flagship' : id;
const shipId = (contact, id) => id === 'flagship' ? contact.lead : id;

export function scheduleContact(s, group) {
  const { run } = group;
  if (group.members.some(({ id }) => id === 'flagship') || isGateLane(run.from, run.to)) return;
  const security = Math.min(securityOf(s, run.from), securityOf(s, run.to));
  const patrol = run.job?.kind === 'patrol';
  const raid = run.job?.kind === 'raid';
  const chance = raid ? 75 : Math.min(34, Math.max(0, Math.floor((68 - security) * 0.65)) + (patrol ? 10 : 0));
  // Contact rolls do not borrow from the flagship’s voyage and crew random stream.
  const seed = (s.rng.seed ^ Math.imul(run.leftOn, 0x45d9f3b) ^ Math.imul(Number(group.id.slice(3)), 0x27d4eb2d)) >>> 0;
  const rng = new RNG(seed);
  if (rng.int(1, 100) > chance) return;
  run.contact = {
    opens: Math.max(run.leftOn + 1, run.eta - 1), threat: Math.max(40, Math.min(88, 90 - security + rng.int(2, 18))),
    enemy: raid ? 'convoy' : 'raiders', rng: rng.getState(), fight: null, date: null, callDay: null, reply: null, helped: null
  };
}

export function scheduleInterdiction(s, group, threat) {
  const run = group.run;
  const seed = (s.rng.seed ^ Math.imul(run.leftOn, 478069) ^ Math.imul(Number(group.id.slice(3)), 1520779)) >>> 0;
  run.contact = { opens: run.leftOn + 1, threat, enemy: 'trade-frigate', rng: new RNG(seed).getState(),
    fight: null, date: null, callDay: null, reply: null, helped: null };
}

function delegatedSession(s, group, contact) {
  const entry = s.getFleetShip(contact.lead);
  if (!entry) return null;
  const context = Fleet.fleetView(s, entry);
  context.pendingCombat = contact.fight;
  context.rng = new RNG(contact.rng.seed);
  context.rng.setState(contact.rng);
  context.delegatedCombat = { rounds: RULES.rounds, responder: null,
    settle: (fight, outcome, lines) => finishContact(s, group, fight, outcome, lines) };
  return context;
}

function recordInstruction(s, contact, message) {
  if (!contact.fight.lines.includes(message)) contact.fight.lines = linesOf([...contact.fight.lines, message]);
  contact.log = linesOf([...(contact.log ?? []), message]);
  s.log(message);
  return s.say(message);
}

export function commandShip(s, group, id, order, targetId = null) {
  const contact = group?.run?.contact;
  if (!contact?.fight || !group.members.some((row) => row.id === id)) return s.say('That ship has no active battle channel.', false);
  const context = delegatedSession(s, group, contact);
  if (!context) return s.say('The fleet has lost its command ship.', false);
  const roster = battleRoster(context);
  const row = roster.find((unit) => unit.id === battleId(contact, id));
  if (!row) return s.say('That ship is no longer on the battle roster.', false);
  const radio = radioBlocker(s, row.view.ship);
  if (radio) return s.say(radio, false);
  if (order === 'delegate') {
    if (contact.direct?.[id]) delete contact.direct[id];
    return recordInstruction(s, contact, `${row.view.ship.name} acknowledged. The commander has the ship again.`);
  }
  if (!Object.hasOwn(BATTLE_ORDERS, order) || (id === contact.lead && !leadOrders.has(order))) return s.say('Choose an available battle order.', false);
  const target = targeted.has(order) && targetId ? roster.find((unit) => unit.id === battleId(contact, targetId)) : null;
  const blocker = orderBlocker(row, order, target);
  if (blocker) return s.say(blocker, false);
  contact.direct ??= {};
  contact.direct[id] = { order, ...(target ? { target: shipId(contact, target.id) } : {}) };
  return recordInstruction(s, contact, `Direct order acknowledged by ${row.view.ship.name}. ${BATTLE_ORDERS[order]}${target ? ' · ' + target.view.ship.name : ''}.`);
}

export function commandFlight(s, group, hostId, craftId, order) {
  const contact = group?.run?.contact;
  if (!contact?.fight || !group.members.some(({ id }) => id === hostId)) return s.say('That flight deck has no active battle channel.', false);
  const radio = radioBlocker(s, s.getFleetShip(hostId)?.ship);
  if (radio) return s.say(radio, false);
  const context = delegatedSession(s, group, contact);
  if (!context) return s.say('The fleet has lost its command ship.', false);
  const host = battleId(contact, hostId);
  const result = order === 'recall' ? Sorties.recallSortie(context, craftId, host) : Sorties.launchSortie(context, craftId, order, host);
  return result.ok ? recordInstruction(s, contact, result.message) : s.say(result.message, false);
}

function radioView(s, group, contact) {
  const context = delegatedSession(s, group, contact);
  if (!context) return { ships: [], flights: [] };
  const roster = battleRoster(context);
  const ships = roster.map((row) => {
    const id = shipId(contact, row.id);
    const current = contact.direct?.[id];
    const blocker = radioBlocker(s, row.view.ship);
    const orders = Object.entries(BATTLE_ORDERS).filter(([order]) => id !== contact.lead || leadOrders.has(order))
      .flatMap(([order, label]) => (targeted.has(order) ? roster : [null]).flatMap((target) => {
        if (orderBlocker(row, order, target)) return [];
        const value = target ? order + '|' + shipId(contact, target.id) : order;
        return [{ value, label: target ? label + ' · ' + target.view.ship.name : label }];
      }));
    return { id, name: row.view.ship.name, role: row.role, hull: row.view.ship.integrity, blocker, orders,
      current: current ? current.order + (current.target ? '|' + current.target : '') : null };
  });
  const flights = Sorties.sortieView(context).map((craft) => {
    const host = shipId(contact, craft.carrier);
    return { ...craft, hostId: host, radio: ships.find(({ id }) => id === host)?.blocker };
  });
  return { ships, flights };
}

function weaponPower(s, group) {
  return group.members.reduce((sum, { id }) => {
    const entry = s.getFleetShip(id);
    if (!entry?.ship.captain?.isFit || entry.ship.integrity <= COMBAT_RULES.beatenAt) return sum;
    const view = Fleet.fleetView(s, entry);
    if (view.activeCrew().length < entry.ship.minCrew) return sum;
    const { guns } = view.getCombatParts();
    return sum + guns * Math.min(1, entry.ship.integrity / 70);
  }, 0);
}

function outmatched(s, group, contact) {
  const guns = contact.fight.enemyGuns;
  return guns > 15 && (weaponPower(s, group) < guns * 0.95
    || group.members.some(({ id, role }) => role === 'cargo' && (s.getFleetShip(id)?.ship.integrity ?? 0) <= 42));
}

function callForHelp(s, group, contact) {
  if (contact.callDay || !outmatched(s, group, contact)) return;
  contact.callDay = s.day;
  s.stats.fleetDistressCalls = (s.stats.fleetDistressCalls ?? 0) + 1;
  const leader = s.getFleetShip(contact.lead);
  const message = 'Combat distress from ' + group.name + ' on approach to ' + systemById[group.run.to].short + '. ' +
    (leader.ship.captain?.name ?? leader.ship.name) + ' reports they are outmatched. They will act on your standing order while awaiting relief.';
  if(!s.comms?.enabled)Fleet.report(s,leader,message,false);
  Dispatch.broadcast(s,Dispatch.combatKey(group),group.run.to,message);
}

export function openDueContacts(s) {
  if (s.isOver) return;
  for (const group of s.fleetCommand.groups) {
    const run = group.run;
    const contact = run?.contact;
    if (!contact || contact.fight || s.day < contact.opens) continue;
    const lead = s.getFleetShip(group.commander);
    const ships = group.members.map(({ id }) => s.getFleetShip(id));
    if (!lead || !ships.every((entry) => entry && sameRoute(entry.ship, run) && !entry.rescue)) {
      delete run.contact;
      continue;
    }
    contact.lead = lead.id;
    contact.date = s.day;
    const context = delegatedSession(s, group, contact);
    const formation = {
      id: group.id, leadRole: group.members.find(({ id }) => id === lead.id).role,
      members: group.members.filter(({ id }) => id !== lead.id).map(({ id, role }) => ({
        id, role, startHull: s.getFleetShip(id).ship.integrity, order: 'hold', target: null
      }))
    };
    contact.fight = Combat.startCombat(context, contact.enemy, { threat: contact.threat, formation });
    s.stats.fleetCombatStarted = (s.stats.fleetCombatStarted ?? 0) + 1;
    if(!s.comms?.enabled||Dispatch.live(s,lead.ship))s.log(group.name + ' made hostile contact on approach to ' + systemById[run.to].short + '.');
    callForHelp(s, group, contact);
  }
}

function reliefBlocker(s, group) {
  if (s.fleetCommand.groups.some((other) => other !== group && other.run?.contact?.reply === 'respond')) return 'The flagship is assigned to another relief call.';
  if (s.ship.travelPlan && s.ship.travelPlan.to !== group.run.to) return 'Dock before setting a different relief course.';
  if (s.ship.activeContract || s.taskFleetFor('flagship')?.run) return 'Finish the flagship’s current commitment first.';
  if (!s.ship.captain?.isFit || s.activeCrew().length < s.ship.minCrew || s.ship.integrity <= COMBAT_RULES.beatenAt) return 'The flagship needs a fit crew and a working hull.';
  return null;
}

export function answerCall(s, group, choice, responderId) {
  const contact = group?.run?.contact;
  if (!contact?.fight || !contact.callDay) return s.say('That combat distress call has closed.', false);
  if(!Dispatch.heard(s,Dispatch.combatKey(group)))return s.say('The signal is still in transit.',false);
  if (choice === 'assist') return Relief.sendAssistance(s, group, responderId);
  if (choice === 'patrol-approve' || choice === 'patrol-decline') {
    return Relief.answerPatrolRequest(s, group, responderId, choice === 'patrol-approve');
  }
  if (contact.assistance && !contact.assistance.redirected) return s.say('This call already has a ship or fleet responding.', false);
  if (choice === 'delegate') {
    contact.reply = 'delegate';
    delete contact.patrolRequest;
    return s.say(group.name + ' will continue under its standing order.');
  }
  if (choice !== 'respond') return s.say('Choose a response to the combat distress call.', false);
  const blocker = reliefBlocker(s, group);
  if (blocker) return s.say(blocker, false);
  const port = group.run.to;
  if (s.ship.location !== port && !s.ship.travelPlan) {
    const result = s.setCourse(port);
    if (!result.ok) return result;
  }
  contact.reply = 'respond';
  delete contact.patrolRequest;
  return s.say('Relief ordered for ' + group.name + ' at ' + systemById[port].short + '. The fleet will continue fighting while you travel.');
}

function prepareResponse(s, group, contact, context) {
  if (contact.reply !== 'respond' || s.ship.travelPlan || s.ship.location !== group.run.to || s.pendingCombat || reliefBlocker(s, group)) return null;
  const fuel = Math.max(2, Math.round(s.getDailyFuelBurn() * 0.5));
  if (s.ship.fuel < fuel) return null;
  s.ship.fuel -= fuel;
  context.delegatedCombat.responder = s;
  if (!contact.helped) {
    contact.helped = s.day;
    contact.responderHull = s.ship.integrity;
    s.log(s.ship.name + ' reached ' + group.name + ' in time and joined the fight.');
  }
  const reinforcement = { id: 'response', role: 'strike', startHull: contact.responderHull, order: 'fire', target: null };
  contact.fight.formation.members.push(reinforcement);
  return reinforcement;
}

function assignActions(context, group, contact) {
  const fight = context.pendingCombat;
  const policy = group.battlePolicy;
  const roster = battleRoster(context);
  const cargo = roster.filter(({ role, view }) => role === 'cargo' && view.ship.integrity > COMBAT_RULES.beatenAt);
  const protectedShip = cargo.length ? cargo[(fight.round - 1) % cargo.length] : roster[0];
  const isHostile = inService.has(policy);
  const directives = new Map(group.members.map(({ id, battleOrder }) => [id, battleOrder]));
  let covering = false;
  for (const record of fight.formation.members) {
    const row = roster.find(({ id }) => id === record.id);
    const damaged = roster.find(({ view }) => ['engines', 'weaponsBay', 'sensors'].some((part) => view.ship.compartments[part] < 62));
    const role = row.role;
    let order = (!isHostile && !record.relief) || role === 'cargo' ? 'evade' : 'fire';
    let target = null;
    if (row.id === 'response' || (record.relief && !covering) || (policy === 'protect' && role === 'escort' && row !== protectedShip)) {
      if (!orderBlocker(row, 'screen', protectedShip)) { order = 'screen'; target = protectedShip; }
    }
    if ((isHostile || record.relief) && target === null && damaged && !orderBlocker(row, 'drone-repair', damaged)) { order = 'drone-repair'; target = damaged; }
    else if (isHostile && target === null && row !== protectedShip && policy === 'protect' && fight.round === 1
      && !orderBlocker(row, 'drone-screen', protectedShip)) { order = 'drone-screen'; target = protectedShip; }
    else if ((isHostile || record.relief) && target === null && role !== 'cargo' && !orderBlocker(row, 'drone-strike', null)) order = 'drone-strike';
    const direct = contact.direct?.[row.id];
    const directive = direct?.order ?? directives.get(row.id);
    if (directive) {
      const recipient = direct?.target ? roster.find((unit) => unit.id === battleId(contact, direct.target))
        : directive === 'screen' ? protectedShip : null;
      order = orderBlocker(row, directive, recipient) ? 'hold' : directive;
      target = targeted.has(order) ? recipient : null;
    }
    if (order === 'screen' && target === protectedShip) covering = true;
    Object.assign(record, { order, target: target?.id ?? null });
  }
  const lead = roster[0];
  const direct = contact.direct?.[context.fleetEntryId];
  const directive = direct?.order ?? directives.get(context.fleetEntryId);
  const leadRecipient = direct?.target ? roster.find((unit) => unit.id === battleId(contact, direct.target)) : protectedShip;
  const automaticScreen = !directive && policy === 'protect' && lead.role === 'escort'
    && !fight.formation.members.some(({ order, target }) => order === 'screen' && target === protectedShip.id);
  const leadScreens = (directive === 'screen' || automaticScreen) && !orderBlocker(lead, 'screen', leadRecipient);
  fight.formation.leadOrder = leadScreens ? 'screen' : 'hold';
  fight.formation.leadTarget = leadScreens ? leadRecipient.id : null;
  return { lead, leadScreens, directive };
}

export function advanceContact(s, group) {
  const contact = group.run?.contact;
  if (!contact?.fight || s.day <= contact.date || contact.lastRound === s.day) return;
  const context = delegatedSession(s, group, contact);
  if (!context) return;
  callForHelp(s, group, contact);
  const reinforcement = prepareResponse(s, group, contact, context);
  if (group.battlePolicy !== 'avoid' && context.ship.integrity > group.retreatHull && contact.fight.round === 1) {
    for (const craft of Sorties.sortieView(context).filter((item) => item.status === 'ready' && !item.blocker && item.carrier !== 'response')) {
      const launch = Sorties.launchSortie(context, craft.id, group.battlePolicy === 'engage' && craft.airframe === 'flint' ? 'intercept' : 'screen', craft.carrier);
      if (launch.ok) contact.log = linesOf([...(contact.log ?? []), launch.message]);
    }
  }
  const supporting = Relief.prepareSupportingShips(s, group, contact);
  contact.fight.formation.members.push(...supporting);
  const { lead, leadScreens, directive } = assignActions(context, group, contact);
  const policy = group.battlePolicy;
  const withdraw = policy === 'avoid' || context.ship.integrity <= group.retreatHull
    || (policy === 'protect' && contact.callDay && s.day > contact.callDay + 1 && !contact.helped);
  const options = Combat.combatView(context).tactics;
  let tactic = withdraw ? 'run' : leadScreens ? 'hold' : policy === 'engage' ? 'standoff' : 'guns';
  if (!withdraw && directive) tactic = directive === 'fire' ? 'standoff' : directive === 'screen' ? 'hold' : directive;
  if (!['run', 'evade', 'hold'].includes(tactic) && orderBlocker(lead, tactic === 'drone-strike' ? tactic : 'fire', null)) tactic = 'hold';
  if (options.find(({ id }) => id === tactic)?.disabled) tactic = 'hold';
  if (!withdraw && !directive && !leadScreens && tactic === 'hold' && options.some(({ id, disabled }) => id === 'drone-strike' && !disabled)) tactic = 'drone-strike';
  const result = Combat.combatRound(context, tactic);
  if (result.ok && group.run.contact) {
    contact.lastRound = s.day;
    contact.rng = context.rng.getState();
    contact.log = linesOf([...(contact.log ?? []), ...contact.fight.lines]);
  }
  if (supporting.length) {
    Relief.recordSupportingDamage(s, contact.assistance, supporting);
    contact.fight.formation.members.splice(-supporting.length);
  }
  if (reinforcement) contact.fight.formation.members.pop();
  // External responders only participate for the present round. Keep the
  // core roster until the final report has captured each ship's hull.
  const ids = supporting.map(member => member.id);
  if (reinforcement) ids.push('flagship');
  if (result.over) ids.push(...group.members.map(member => member.id));
  const lost = settleBattleLosses(s, ids, group.run.from, group.run.to);
  if (lost.length && result.over && group.battleReports[0]) {
    const report = group.battleReports[0];
    report.log = linesOf([...report.log, ...lost]);
  }
}

function finishContact(s, group, fight, outcome, lines) {
  const { run } = group;
  const contact = run.contact;
  const help = contact.assistance;
  const reply = contact.helped || help?.arrived ? 'arrived' : contact.reply === 'respond' || help ? 'late'
    : contact.reply === 'delegate' ? 'delegated' : contact.callDay ? 'unanswered' : 'none';
  if (outcome === 'beaten') {
    if (run.job) run.job.combatLoss = 2;
    standDown(group);
  }
  const damage = [{ id: contact.lead, startHull: fight.startHull }, ...fight.formation.members.filter(({ id, relief }) => id !== 'response' && !relief)]
    .map(({ id, startHull }) => {
      const { ship } = s.getFleetShip(id);
      return { name: ship.name, lost: Math.max(0, startHull - ship.integrity), hull: ship.integrity };
    });
  if (contact.helped && !help) damage.push({ name: s.ship.name, lost: Math.max(0, contact.responderHull - s.ship.integrity), hull: s.ship.integrity });
  group.battleReports.unshift({
    day: s.day, from: run.from, to: run.to, commander: s.getFleetShip(contact.lead)?.ship.captain?.name ?? 'Duty officer',
    policy: group.battlePolicy, outcome, reply, rounds: Math.min(fight.round, RULES.rounds), damage,
    log: linesOf([...(contact.log ?? []), ...lines]), loss: run.job?.combatLoss ?? 0,
    ...(help ? { assistance: help } : {}), ...(contact.enemy === 'trade-frigate' ? { interdiction: true } : {})
  });
  group.battleReports.length = Math.min(RULES.reports, group.battleReports.length);
  delete run.contact;
  s.stats.fleetCombatCompleted = (s.stats.fleetCombatCompleted ?? 0) + 1;
  if (contact.helped) s.stats.fleetCombatRelief = (s.stats.fleetCombatRelief ?? 0) + 1;
  const message = group.name + ' reported from ' + systemById[run.to].short + '. ' + outcomes[outcome] + '.' +
    (reply === 'unanswered' || reply === 'late' ? ' Relief did not arrive in time.' : contact.helped ? ' ' + (help?.name ?? 'The flagship') + ' joined the fight.'
      : help?.arrived ? ' ' + help.name + ' reached the rendezvous but could not join the fight.' : '');
  if (run.job) run.job.battleNote = message;
  Dispatch.report(s,run.to,message);
  return { ok: true, message, over: true, outcome };
}

export function contactView(s, group) {
  const contact = group.run?.contact;
  if (!contact?.fight) return null;
  if(s.comms?.enabled&&(!contact.callDay||!Dispatch.heard(s,Dispatch.combatKey(group)))&&
    (s.ship.travelPlan||s.ship.location!==group.run.to))return null;
  const port = group.run.to;
  const dockedHere = !s.ship.travelPlan && s.ship.location === port;
  const issue = reliefBlocker(s, group);
  const enRoute = s.ship.travelPlan?.to === port;
  const plot = !issue && !dockedHere && !enRoute ? s.plotCourse(port) : null;
  const days = dockedHere ? 0 : enRoute ? s.ship.travelPlan.daysRemaining : plot?.ok ? plot.days : null;
  return { port, opened: contact.date, deadline: contact.date + RULES.rounds, round: contact.fight.round, threat: contact.threat,
    called: Boolean(contact.callDay)&&Dispatch.heard(s,Dispatch.combatKey(group)), reply: contact.reply, helped: contact.helped, days,
    blocker: issue ?? (plot && !plot.ok ? plot.message : null), log: linesOf(contact.fight.lines),
    assistance: Relief.viewAssistance(s, contact.assistance, port),
    patrolRequest: Relief.patrolRequest(s, group), radio: radioView(s, group, contact),
    responders: contact.callDay && Dispatch.heard(s,Dispatch.combatKey(group)) && !contact.helped && contact.reply !== 'respond' && (!contact.assistance || contact.assistance.redirected) ? Relief.candidates(s, group) : [] };
}

export function loadContact(raw, s, run, group) {
  if (!raw || !numberIn(raw.opens, run.leftOn + 1, run.eta) || !numberIn(raw.threat, 0, 100)
    || !numberIn(raw.rng?.seed, 0, 0xffffffff) || !numberIn(raw.rng.state, 0, 0xffffffff)
    || !['raiders', 'convoy', 'trade-frigate'].includes(raw.enemy) || group.members.some(({ id }) => id === 'flagship')) return null;
  const contact = { opens: raw.opens, threat: raw.threat, enemy: raw.enemy, rng: { seed: raw.rng.seed, state: raw.rng.state },
    fight: null, date: null, callDay: null, reply: null, helped: null };
  if (!raw.fight) return contact;
  const fight = Combat.cleanCombat(raw.fight);
  const leader = group.members.find(({ id }) => id === raw.lead);
  if (!fight || !leader || fight.enemy !== raw.enemy || !numberIn(fight.round, 1, RULES.rounds) || !numberIn(raw.date, raw.opens, s.day) || s.day > raw.date + RULES.rounds) return null;
  fight.formation = {
    id: group.id, leadRole: leader.role, members: group.members.filter(({ id }) => id !== leader.id).map(({ id, role }) => ({
      id, role, startHull: fight.formation?.members.find((member) => member.id === id)?.startHull ?? s.getFleetShip(id).ship.integrity,
      order: 'hold', target: null
    }))
  };
  const context = delegatedSession(s, group, { ...contact, lead: leader.id, fight });
  Sorties.reconcileSorties(context);
  const ids = new Set(group.members.map(({ id }) => id));
  const direct = Object.fromEntries([...ids].flatMap((id) => {
    const row = raw.direct?.[id];
    if (!row || !Object.hasOwn(BATTLE_ORDERS, row.order) || (id === leader.id && !leadOrders.has(row.order))
      || targeted.has(row.order) && (!ids.has(row.target) || row.target === id && row.order === 'screen')) return [];
    return [[id, { order: row.order, ...(targeted.has(row.order) ? { target: row.target } : {}) }]];
  }));
  return { ...contact, fight, lead: leader.id, date: raw.date, log: linesOf(raw.log),
    lastRound: numberIn(raw.lastRound, raw.date + 1, s.day) ? raw.lastRound : null,
    callDay: numberIn(raw.callDay, raw.date, s.day) ? raw.callDay : null,
    helped: numberIn(raw.helped, raw.date, s.day) ? raw.helped : null,
    responderHull: numberIn(raw.responderHull, 0, 100) ? raw.responderHull : s.ship.integrity,
    reply: ['respond', 'delegate'].includes(raw.reply) ? raw.reply : null,
    assistance: Relief.loadAssistance(raw.assistance, s.day), ...(Object.keys(direct).length ? { direct } : {}),
    ...(typeof raw.patrolRequest === 'string' && /^FG-[1-9]\d{0,6}$/.test(raw.patrolRequest) ? { patrolRequest: raw.patrolRequest } : {}),
    ...(Array.isArray(raw.patrolDeclined) ? {
      patrolDeclined: [...new Set(raw.patrolDeclined.slice(0, 5).filter((id) => typeof id === 'string' && /^FG-[1-9]\d{0,6}$/.test(id)))]
    } : {}) };
}

export function loadBattleReports(raw, day) {
  return (Array.isArray(raw) ? raw : []).slice(0, RULES.reports)
    .filter((item) => item && numberIn(item.day, 1, day) && Object.hasOwn(systemById, item.from) && Object.hasOwn(systemById, item.to)
      && Object.hasOwn(outcomes, item.outcome) && Object.hasOwn(BATTLE_POLICIES, item.policy)
      && ['arrived', 'late', 'delegated', 'unanswered', 'none'].includes(item.reply) && numberIn(item.rounds, 1, RULES.rounds))
    .map((item) => ({ day: item.day, from: item.from, to: item.to, outcome: item.outcome, policy: item.policy, reply: item.reply, rounds: item.rounds,
      ...(item.assistance ? { assistance: Relief.loadAssistance(item.assistance, day) } : {}),
      ...(item.interdiction === true ? { interdiction: true } : {}),
      loss: numberIn(item.loss, 0, 2) ? item.loss : 0, commander: typeof item.commander === 'string' ? item.commander.slice(0, 140) : 'Duty officer',
      log: linesOf(item.log), damage: (Array.isArray(item.damage) ? item.damage : []).slice(0, TASK_FLEET_RULES.charterFormationPoints + 1).filter((row) => row && typeof row.name === 'string'
        && numberIn(row.lost, 0, 100) && numberIn(row.hull, 0, 100)).map(({ name, lost, hull }) => ({ name: name.slice(0, 32), lost, hull })) }));
}
