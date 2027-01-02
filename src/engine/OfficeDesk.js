import * as Fleet from './Fleet.js';
import * as Command from './FleetCommand.js';
import { cashProjection } from './CashPlan.js';
import { inDefault } from './DebtRecovery.js';
import { officeBidQuote } from './Demand.js';
import { formatTallies } from '../currency.js';

const roles = {
  dispatch: { name: 'Dispatcher', skill: 'command', minimum: 50 },
  deputy: { name: 'Deputy dispatcher', skill: 'command', minimum: 50 },
  logistics: { name: 'Logistics officer', skill: 'engineering', minimum: 48 },
  agent: { name: 'Contract agent', skill: 'command', minimum: 55 }
};
const floors = [0, 250, 500, 1000];
const odds = [65, 75, 85];
const fillRoles = ['cargo', 'escort', 'survey', 'support'];
const logLimit = 12;
const validTarget = (id) => typeof id === 'string' && /^(ship|fleet):[\w-]{1,24}$/.test(id);
const recordDay = (day, current) => Number.isSafeInteger(day) && day >= 1 && day <= current;

export const newOfficeDesk = () => ({
  dispatch: null, deputy: null, logistics: null, agent: null, targets: [], chance: 75, margin: 250, fill: null, lane: null, reports: []
});

export function loadOfficeDesk(raw, crew, day) {
  const desk = newOfficeDesk();
  for (const role of Object.keys(roles)) {
    const name = raw?.[role];
    if (crew.some((person) => name === person.name) && !Object.keys(roles).some((other) => desk[other] === name)) desk[role] = name;
  }
  if (Array.isArray(raw?.targets)) desk.targets = [...new Set(raw.targets.filter(validTarget))].slice(0, 29);
  if (odds.includes(raw?.chance)) desk.chance = raw.chance;
  if (floors.includes(raw?.margin)) desk.margin = raw.margin;
  if (validTarget('fleet:' + raw?.fill?.id) && typeof raw?.fill?.id === 'string'
    && fillRoles.includes(raw.fill.role) && recordDay(raw.fill.day, day)) desk.fill = { id: raw.fill.id, role: raw.fill.role, day: raw.fill.day };
  if (typeof raw?.lane?.id === 'string' && /^[a-z]{1,20}$/.test(raw.lane.id) && validTarget('ship:' + raw.lane.ship)
    && typeof raw.lane.ship === 'string') desk.lane = { id: raw.lane.id, ship: raw.lane.ship };
  if (Array.isArray(raw?.reports)) desk.reports = raw.reports.filter((row) => recordDay(row?.day, day) && typeof row.text === 'string')
    .slice(0, logLimit).map(({ day: date, text }) => ({ day: date, text: text.slice(0, 240) }));
  return desk;
}

function dutyBlocker(person, role) {
  if (!person?.isFit || person.career?.course || person.wageArrears?.notice) return 'Needs a fit employee available for duty.';
  const { skill, minimum } = roles[role];
  return person.effectiveSkill(skill) >= minimum ? null : 'Needs ' + skill + ' ' + minimum + '.';
}

export function officerOnDuty(s, role) {
  const lease = s.companyHq.active;
  if (!lease || lease.missed || inDefault(s) || (lease.owned && !s.companyStationOnline(lease.port))) return null;
  const employee = lease.crew.find(({ name }) => name === lease.desk[role] && name !== lease.instructor);
  return dutyBlocker(employee, role) ? null : employee;
}

export function releaseDeskPost(lease, person) {
  for (const role of Object.keys(roles)) if (lease?.desk[role] === person.name) lease.desk[role] = null;
}

function candidates(s) {
  return [
    ...s.fleet.map(({ id, ship, orders }) => ({ id: 'ship:' + id, name: ship.name,
      note: s.taskFleetFor(id) ? 'Works with its formation' : orders.authority === 'approval' ? 'Asks for approval' : 'Captain already has authority' })),
    ...s.fleetCommand.groups.filter((group) => !group.members.some(({ id }) => id === 'flagship'))
      .map(({ id, name }) => ({ id: 'fleet:' + id, name, note: 'Uses its assigned duty' }))
  ];
}

export function officeDeskAction(s, action, key, value) {
  const lease = s.companyHq.active;
  if (!lease) return s.say('Lease an office first.', false);
  const { desk } = lease;
  if (action === 'post' && Object.hasOwn(roles, key)) {
    const person = lease.crew.find(({ name }) => name === value);
    if (!value) desk[key] = null;
    else if (!person || person.name === lease.instructor || Object.keys(roles).some((role) => role !== key && desk[role] === value)) {
      return s.say('Choose an available shore employee without another office duty.', false);
    } else {
      const blocker = dutyBlocker(person, key);
      if (blocker) return s.say(blocker, false);
      desk[key] = person.name;
    }
    return s.say(value ? value + ' assigned as ' + roles[key].name.toLowerCase() + '.' : roles[key].name + ' post vacant.');
  }
  if (action === 'target' && candidates(s).some(({ id }) => id === key)) {
    const wasCovered = desk.targets.includes(key);
    desk.targets = wasCovered ? desk.targets.filter((id) => id !== key) : [...desk.targets, key];
    return s.say(wasCovered ? 'Returned contract approval to the owner or captain.' : 'Dispatcher may approve eligible offers for this assignment.');
  }
  if (action === 'chance' && odds.includes(Number(key))) {
    desk.chance = Number(key);
    return s.say('Dispatcher minimum odds updated.');
  }
  if (action === 'margin' && floors.includes(Number(key))) {
    desk.margin = Number(key);
    return s.say('Dispatcher minimum expected margin updated.');
  }
  if (action === 'lane' && key === 'release') {
    desk.lane = null;
    return s.say('Contract agent stopped seeking the route. Existing agreements continue.');
  }
  if (action === 'lane' && s.getDemandView().some(({ id }) => id === key) && Fleet.getFleetShip(s, value)) {
    desk.lane = { id: key, ship: value };
    return s.say('Agent will seek first call with the nominated freighter at pickup.');
  }
  if (action === 'fill' && key === 'cancel') {
    desk.fill = null;
    return s.say('Reinforcement order cancelled.');
  }
  if (action === 'fill' && fillRoles.includes(value) && s.fleetCommand.groups.some(({ id }) => id === key)) {
    if (desk.fill) return s.say('Cancel the current reinforcement request first.', false);
    desk.fill = { id: key, role: value, day: s.day };
    return s.say('Dispatcher will look for one available ship at the formation’s berth.');
  }
  return s.say('Choose a valid office order.', false);
}

function note(s, desk, text) {
  desk.reports.unshift({ day: s.day, text });
  desk.reports.length = Math.min(logLimit, desk.reports.length);
  s.log(text);
}

export const officeReserve = (s) => cashProjection(s, Math.max(7, s.cashReserveDays)).total;

function quote(s, target, floor) {
  const [kind, id] = target.split(':');
  if (kind === 'ship') {
    const entry = Fleet.getFleetShip(s, id);
    return entry ? Fleet.shipJobOffers(s, entry,true).map((offer) => ({
      ...offer, label: entry.ship.name, destination: offer.contract.destination,
      launch: () => Fleet.approveShipJob(s, id, offer.contract.id, { staff: true, reserveFloor: floor })
    })) : [];
  }
  return Command.deskOffers(s, id, floor);
}

export function advanceOfficeDesk(s) {
  const agent = officerOnDuty(s, 'agent');
  if (agent) workAgent(s, agent);
  for (const role of ['dispatch', 'deputy']) {
    const person = officerOnDuty(s, role);
    if (person) workDesk(s, person);
  }
}

function workAgent(s, person) {
  const desk = s.companyHq.active.desk;
  if (!desk.lane || s.guard()) return;
  const offer = officeBidQuote(s, desk.lane.id, desk.lane.ship);
  if (offer.blocker || offer.chance < desk.chance || offer.net / offer.days < desk.margin
    || s.company.cash - offer.departure < officeReserve(s)) return;
  const result = offer.launch();
  if (!result.ok) return;
  note(s, desk, person.name + ' secured ' + offer.broker + ' first call at ' + formatTallies(offer.fee) + ' per full load. ' + result.message);
  desk.lane = null;
}

function workDesk(s, person) {
  const desk = s.companyHq.active.desk;
  if (desk.fill) {
    const { id, role } = desk.fill;
    const result = Command.fillDeskBerth(s, id, role);
    if (result.ok || result.closed) {
      note(s, desk, person.name + ': ' + result.message);
      desk.fill = null;
      return;
    }
  }
  const floor = officeReserve(s);
  if (s.company.cash < floor) return;
  const offers = desk.targets.flatMap((target) => quote(s, target, floor))
    .filter((offer) => offer.chance >= desk.chance && offer.net / offer.days >= desk.margin)
    .sort((a, b) => b.net / b.days - a.net / a.days);
  for (const offer of offers) {
    if (!offer.launch().ok) continue;
    note(s, desk, person.name + ' booked work for ' + offer.label + ' (' + offer.chance + '% quoted).');
    return;
  }
}

export function officeDeskView(s) {
  const lease = s.companyHq.active;
  if (!lease) return null;
  const { desk } = lease;
  const lanes = s.getDemandView().map(({ id, broker, from, to }) => ({ id, broker, from, to }));
  const quote = desk.lane && officeBidQuote(s, desk.lane.id, desk.lane.ship);
  const reserve = officeReserve(s);
  const marginPerDay = Number.isFinite(quote?.net) ? Math.round(quote.net / quote.days) : null;
  const blocker = quote?.blocker ?? (quote?.chance < desk.chance ? 'Forecast odds fall below your minimum.' : null)
    ?? (quote && quote.net / quote.days < desk.margin ? 'Forecast margin falls below your minimum.' : null)
    ?? (quote && s.company.cash - quote.departure < reserve ? 'Departure would fall below the company reserve.' : null);
  const lane = desk.lane && { ...desk.lane, ...(lanes.find(({ id }) => id === desk.lane.id) ?? {}),
    hull: Fleet.getFleetShip(s, desk.lane.ship)?.ship.name, blocker, fee: quote?.fee, marginPerDay };
  return { ...desk, lane, lanes, odds, floors, fillRoles, reserve,
    roles: Object.entries(roles).map(([id, rule]) => ({ id, ...rule, active: officerOnDuty(s, id)?.name,
      crew: lease.crew.map((member) => ({ name: member.name,
        blocker: member.name === lease.instructor || Object.keys(roles).some((other) => other !== id && desk[other] === member.name)
          ? 'Already posted' : dutyBlocker(member, id) })) })),
    targets: candidates(s).map((target) => ({ ...target, covered: desk.targets.includes(target.id) })) };
}
