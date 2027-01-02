import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { standingOf, securityOf } from './Reach.js';
import { destinationAccess } from './Contacts.js';
import { dispatchGroup, reliefRoute } from './FleetCommand.js';
import { fleetView, report as fleetReport, workBlocker } from './Fleet.js';
import { combatRating } from './Work.js';
import { holdFree } from './Trade.js';

const short = (port) => systemById[port].short;
const port = (id) => typeof id === 'string' && Object.hasOwn(systemById, id) && !systemById[id].wild;
const dayNumber = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;
const clampChance = (value) => Math.max(10, Math.min(90, Math.round(value)));
const missing = (record) => record.people.filter((row) => row.fate === 'missing' && row.person);
const active = (record) => ['missing', 'untraced'].includes(record.phase) && missing(record).length > 0;
const emptySearch = () => ({ hired: false, flown: false, investigator: null, lead: null, mission: null });

export const searchAssignment = (s, id) => s.crewDisasters.cases.find((record) => record.search?.mission?.fleet === id) ?? null;
export const searching = (record) => Boolean(record.search && (record.search.investigator || record.search.lead || record.search.mission));

function investigatorQuote(s, record) {
  const standing = standingOf(s, record.port);
  const count = missing(record).length;
  const threat = 100 - securityOf(s, record.port);
  const stale = Math.min(25, Math.floor((s.day - record.searchSince) / 3));
  const fee = 2000 + 330 * count + 20 * threat;
  return { fee, due: s.day + (threat >= 60 ? 6 : 4), chance: clampChance(67 + (standing - 50) / 2 - threat / 4 - stale),
    blocker: s.company.cash < fee ? `The investigator needs ${formatTallies(fee)} up front.` : null };
}

function matchingOrder(group, mission) {
  return group?.order?.mode === 'hold' && group.order.port === mission.port && !group.order.itinerary && !group.patrol;
}

function capacityAndChance(s, record, group, target, verified, eta) {
  const views = group.members.map(({ id }) => fleetView(s, s.getFleetShip(id)));
  const firepower = views.map(combatRating).sort((a, b) => b - a);
  const nav = Math.max(...views.map((view) => view.getBestCrew('navigation')?.effectiveSkill('navigation') ?? 35));
  const command = s.getFleetShip(group.commander)?.ship.captain?.effectiveSkill('command') ?? 35;
  const age = Math.max(0, eta - record.searchSince);
  const force = firepower[0] * 0.6 + firepower.slice(1).reduce((total, value) => total + value * 0.16, 0);
  const threat = 100 - securityOf(s, target);
  const chance = clampChance(25 + force + (command - 45) * 0.22 + (nav - 45) * 0.23
    - threat * 0.28 - Math.min(24, age * 0.65) + (verified ? 29 : 0));
  return { chance, capacity: views.reduce((sum, view) => sum + holdFree(view), 0) };
}

function fleetQuote(s, record, group, lead) {
  const target = lead?.port ?? record.port;
  const base = { id: group.id, name: group.name };
  const block = (blocker) => ({ ...base, blocker });
  if (!group.members.length || group.members.some(({ id }) => id === 'flagship')) return block('Assign an auxiliary fleet away from the flagship.');
  if (searchAssignment(s, group.id)) return block('This fleet is already looking for missing crew.');
  if (group.run || group.patrol || group.order && (group.order.mode !== 'hold' || !group.order.arrived)) return block('Finish or stand down the current fleet orders.');
  if (group.members.some(({ id }) => s.getOtherRegularDuty(id) || s.getMiningAssignment(id) || s.getSurveyAssignment(id))) {
    return block('Release the ships from their other assignments.');
  }
  const route = reliefRoute(s, group.id, target, { departNow: false });
  if (route.blocker) return block(route.blocker);
  const eta = s.day + Math.max(1, route.days);
  const until = lead?.until ?? s.day + 14;
  if (eta > until) return block(`The fleet would miss the day ${until} window.`);
  const { capacity, chance } = capacityAndChance(s, record, group, target, Boolean(lead), eta);
  if (capacity < missing(record).length * 2) return block('Free two units of fleet hold space per missing crew member.');
  return { ...base, target, eta, until, chance, verified: Boolean(lead), blocker: null };
}

export function pursuitView(s, record) {
  if (!active(record)) return null;
  const search = record.search ?? emptySearch();
  const lead = search.lead?.until >= s.day ? search.lead : null;
  const fleets = search.mission || search.flown && !lead ? [] : s.fleetCommand.groups.map((group) => fleetQuote(s, record, group, lead));
  return { ...search, lead, fleets, hire: search.hired || search.mission ? null : investigatorQuote(s, record), lastPort: record.port };
}

export function orderPursuit(s, record, action, fleet) {
  const view = pursuitView(s, record);
  if (!view) return { blocker: 'There are no traceable missing crew in this case.' };
  const search = record.search ??= emptySearch();
  if (action === 'hire-tracer') {
    const quote = view.hire;
    if (!quote || quote.blocker) return { blocker: quote?.blocker ?? 'An investigator is already booked or has reported back.' };
    s.company.cash -= quote.fee;
    bookFlagshipFinance(s, { otherExpense: quote.fee });
    search.hired = true;
    search.investigator = { due: quote.due, chance: quote.chance };
    return { text: `A local investigator is tracing ${record.name}’s crew from ${short(record.port)} for ${formatTallies(quote.fee)}. Report due day ${quote.due}.` };
  }
  if (action === 'abort-search') {
    if (!search.mission) return { blocker: 'No fleet search is under way.' };
    const group = s.fleetCommand.groups.find(({ id }) => id === search.mission.fleet);
    if (matchingOrder(group, search.mission)) group.order = null;
    search.mission = null;
    return { text: 'Fleet search called off. Any ships underway will finish their current passage.' };
  }
  const quote = view.fleets.find(({ id }) => id === fleet);
  if (!quote || quote.blocker) return { blocker: quote?.blocker ?? 'Choose an available fleet and a live search opportunity.' };
  const order = dispatchGroup(s, quote.id, quote.target, 'hold');
  if (!order.ok) return { blocker: order.message };
  search.flown = true;
  if (quote.verified) search.lead = null;
  search.mission = { fleet: quote.id, port: quote.target, eta: quote.eta, until: quote.until, verified: quote.verified };
  return { text: `${quote.name} is searching near ${short(quote.target)}. ETA day ${quote.eta}, last usable day ${quote.until}.` };
}

function leadPort(s, record) {
  const origin = systemById[record.port];
  const nearby = origin.connectedSystems.filter((id) => port(id) && systemById[id].region === origin.region
    && !destinationAccess(s, origin.id, id));
  return [origin.id, ...nearby][s.rng.int(0, nearby.length)];
}

export function advancePursuit(s, record, { report, release, death }) {
  if (!active(record) || !record.search) return;
  const search = record.search;
  if (search.investigator && s.day >= search.investigator.due) {
    const located = s.rng.int(1, 100) <= search.investigator.chance;
    search.investigator = null;
    if (located) {
      const target = leadPort(s, record);
      search.lead = { port: target, until: s.day + 12 };
      report(`The investigator verified a sighting near ${short(target)}. The lead is usable through day ${search.lead.until}.`);
    } else report('The investigator came back empty. The fee was spent and the crew are still missing.');
  }
  if (search.lead && s.day > search.lead.until) {
    report(`The lead near ${short(search.lead.port)} has gone cold.`);
    search.lead = null;
  }
  const mission = search.mission;
  if (!mission) return;
  const group = s.fleetCommand.groups.find(({ id }) => id === mission.fleet);
  const end = () => { search.mission = null; };
  if (!matchingOrder(group, mission) || !group.members.length || group.members.some(({ id }) => id === 'flagship')) {
    end();
    report('The fleet was reassigned or broken up before the crew could be located.');
    return;
  }
  if (s.day > mission.until) {
    end();
    group.order = null;
    report(`${group.name} missed the search window. The crew are still missing.`);
    return;
  }
  const entries = group.members.map(({ id }) => s.getFleetShip(id));
  if (group.run || entries.some((entry) => !entry || entry.ship.travelPlan || entry.ship.location !== mission.port)) return;
  end();
  const { chance, capacity } = capacityAndChance(s, record, group, mission.port, mission.verified, s.day);
  if (entries.some((entry) => workBlocker(s, entry)) || capacity < missing(record).length * 2) {
    report(`${group.name} reached ${short(mission.port)} but lacked the crew or hold space to bring anyone back.`);
    return;
  }
  const roll = s.rng.int(1, 100);
  if (roll <= chance) {
    const count = missing(record).length;
    for (const row of missing(record)) release(row, mission.port);
    search.investigator = null;
    search.lead = null;
    report(`${group.name} recovered ${count} missing crew at ${short(mission.port)}. Find them in Former crew.`);
    return;
  }
  const commander = s.getFleetShip(group.commander) ?? entries[0];
  const damage = commander.ship.applyDamage(s.rng.int(4, 12));
  fleetReport(s, commander, `Fell back from the crew search at ${short(mission.port)} with ${damage} hull damage.`);
  Object.assign(record, { phase: 'untraced', due: null });
  report(`${group.name} failed to recover the crew at ${short(mission.port)} and withdrew with ${damage} hull damage.`);
  if (roll >= 95) death(missing(record)[0], 'during the failed recovery');
}

export function loadPursuit(raw, day) {
  if (!raw || typeof raw !== 'object') return null;
  const result = emptySearch();
  result.hired = raw.hired === true;
  result.flown = raw.flown === true;
  const future = (value) => dayNumber(value, day + 14);
  const { investigator, lead, mission } = raw;
  if (result.hired && future(investigator?.due) && dayNumber(investigator.chance, 90)) result.investigator = { due: investigator.due, chance: investigator.chance };
  if (port(lead?.port) && future(lead.until)) result.lead = { port: lead.port, until: lead.until, ...(lead.talked ? { talked: true } : {}) };
  if (result.flown && /^FG-[1-9]\d{0,6}$/.test(mission?.fleet) && port(mission.port)
    && future(mission.eta) && future(mission.until) && mission.eta <= mission.until) {
    result.mission = { fleet: mission.fleet, port: mission.port, eta: mission.eta, until: mission.until, verified: mission.verified === true };
  }
  return result;
}
