import * as Dispatch from './Dispatches.js';
import { creditWork } from './CompanyRecord.js';
import RNG from './RNG.js';
import { PUBLIC_DISTRESS as RULES } from '../data/fleetCommand.js';
import { COMPANY_BY_ID, COMPANY_CARRIERS, COMPANIES } from '../data/companies.js';
import { REGIONS } from '../data/regions.js';
import { systemById } from '../data/systems.js';
import { companyCanPost } from './CompanyMarket.js';
import { destinationAccess } from './Contacts.js';
import * as Relief from './CombatRelief.js';
import * as Reach from './Reach.js';
import { payPatrolRescue } from './PatrolContracts.js';

const regions = Object.keys(REGIONS);
const isFleetId = (id) => typeof id === 'string' && /^FG-[1-9]\d{0,6}$/.test(id);
const validDay = (day, max) => Number.isSafeInteger(day) && day >= 1 && day <= max;
const inTransit = (order) => order && !order.arrived && !order.redirected;

export function newPublicDistress() {
  return { calls: [], nextId: 1, nextBySector: {} };
}

function localPatrolPorts(s) {
  const sectors = new Map();
  for (const group of s.fleetCommand.groups) {
    const base = Relief.distressWatchPort(s, group);
    if (!base) continue;
    const region = systemById[base].region;
    const ships = group.members.map(({ id }) => s.getFleetShip(id)?.ship);
    const port = group.run?.to ?? ships[0]?.location;
    if (systemById[port]?.region !== region) continue;
    if (!sectors.has(region)) sectors.set(region, new Set());
    const addresses = sectors.get(region);
    addresses.add(port);
    for (const to of Reach.openNeighbours(s, port)) {
      if (systemById[to].region === region && !destinationAccess(s, port, to)) addresses.add(to);
    }
  }
  return sectors;
}

export function openPublicDistress(s) {
  if (s.isOver) return;
  const book = s.publicDistress;
  for (const [region, ports] of localPatrolPorts(s)) {
    const rng = new RNG((s.rng.seed ^ Math.imul(s.day, 0x9e3779b9) ^ (regions.indexOf(region) + 1)) >>> 0);
    if (!book.nextBySector[region]) book.nextBySector[region] = s.day + rng.int(...RULES.initialDelay);
    if (s.day < book.nextBySector[region] || book.calls.some((call) => !call.outcome && systemById[call.port].region === region)) continue;
    const port = rng.pick([...ports].sort());
    const companies = COMPANIES.filter((company) => company.regions.includes(region)
      && (Object.hasOwn(COMPANY_CARRIERS, company.id) || company.types.includes('Freight') || company.types.includes('Passenger'))
      && companyCanPost(s, company.id, 'Freight'));
    const company = rng.next() < 0.5 ? rng.pick(companies)?.id ?? null : null;
    const kind = rng.int(1, 100) > Reach.securityOf(s, port) ? 'raiders' : 'drive';
    const names = RULES.names.map((name) => 'MV ' + name);
    const unused = names.filter((name) => !book.calls.some((call) => call.ship === name));
    const ship = rng.pick(unused.length ? unused : names);
    book.calls.unshift({
      id: 'PD-' + book.nextId++, ship, company, kind, port, opened: s.day, deadline: s.day + RULES.responseDays[kind],
      assistance: null, outcome: null, closed: null
    });
    book.nextBySector[region] = s.day + rng.int(...RULES.interval);
    Dispatch.broadcast(s,book.calls[0].id,port,ship + (company ? ' of ' + COMPANY_BY_ID[company].name : ' (independent)') + ' sent a distress call near ' + systemById[port].short + '.');
  }
}

function closeCall(s, call, outcome) {
  call.outcome = outcome;
  call.closed = s.day;
  delete call.patrolRequest;
  if (outcome === 'rescued') {
    creditWork(s, 'security');
    call.gain = Reach.recordPatrolRescue(s, call.port);
    const sponsorPaid = payPatrolRescue(s, call);
    if (sponsorPaid) call.sponsorPaid = sponsorPaid;
    const message = call.assistance.name + ' brought ' + call.ship + ' safely into ' + systemById[call.port].short + '.';
    Dispatch.report(s,call.port,message,'end-'+call.id);
    if(!s.comms?.enabled)Reach.news(s, message, 'good');
    return;
  }
  Dispatch.report(s,call.port,call.ship + (outcome === 'failed' ? ': patrol arrived but could not complete the rescue.' : ': distress window closed without a company rescue.'),'end-'+call.id);
}

function trackCall(s, call) {
  const order = call.assistance;
  const arrival = order && Relief.watchResponder(s, order, call.port);
  if (arrival === 'redirected') s.log(order.name + ' was redirected from ' + call.ship + '.');
  if (call.outcome) {
    if (arrival === 'arrived') s.log(order.name + ' reached ' + call.ship + ' after the rescue window closed.');
    return;
  }
  if (order?.arrived && order.arrived <= call.deadline) {
    closeCall(s, call, Relief.escortPublicShip(s, call) ? 'rescued' : 'failed');
  } else if (s.day >= call.deadline) closeCall(s, call, 'missed');
}

export function watchPublicDistress(s) {
  if (s.isOver) return;
  const { calls } = s.publicDistress;
  let archived = 0;
  s.publicDistress.calls = calls.filter((call) => {
    trackCall(s, call);
    return !call.outcome || inTransit(call.assistance) || archived++ < RULES.reports;
  });
}

export function publicDistressAction(s, id, choice, fleetId) {
  if (!['approve', 'decline'].includes(choice)) return s.say('Choose whether to approve the patrol response.', false);
  const call = s.publicDistress.calls.find((item) => item.id === id);
  if(call&&!Dispatch.heard(s,id))return s.say('The signal has not reached you.',false);
  const result = Relief.answerPublicPatrolRequest(s, call, fleetId, choice === 'approve');
  if (result.ok && choice === 'approve' && call.assistance.arrived) trackCall(s, call);
  return result;
}

export function publicDistressView(s) {
  return s.publicDistress.calls.filter(call=>Dispatch.heard(s,call.outcome?'end-'+call.id:call.id)).map((call) => ({
    ...call, owner: COMPANY_BY_ID[call.company]?.name ?? 'Independent civilian',
    request: Relief.publicPatrolRequest(s, call), assistance: Relief.viewAssistance(s, call.assistance, call.port)
  }));
}

export function loadPublicDistress(raw, day) {
  const book = newPublicDistress();
  const ids = new Set();
  const openSectors = new Set();
  const calls = Array.isArray(raw?.calls) ? raw.calls.slice(0, RULES.reports + regions.length * 2) : [];
  for (const item of calls) {
    if (!item || typeof item.id !== 'string' || !/^PD-[1-9]\d{0,7}$/.test(item.id) || ids.has(item.id)
      || !Object.hasOwn(systemById, item.port) || !Object.hasOwn(RULES.responseDays, item.kind)
      || !validDay(item.opened, day) || item.deadline !== item.opened + RULES.responseDays[item.kind]
      || typeof item.ship !== 'string' || !item.ship.trim()) continue;
    const region = systemById[item.port].region;
    const assistance = Relief.loadAssistance(item.assistance, day);
    const order = assistance?.kind === 'fleet' && assistance.authorization && assistance.ordered >= item.opened ? assistance : null;
    let outcome = validDay(item.closed, day) && item.closed >= item.opened && ['rescued', 'missed', 'failed'].includes(item.outcome)
      ? item.outcome : day > item.deadline ? 'missed' : null;
    if (!outcome && openSectors.has(region)) continue;
    ids.add(item.id);
    if (!outcome) openSectors.add(region);
    const gain = outcome === 'rescued' && Number.isFinite(item.gain?.security) && Number.isFinite(item.gain?.standing)
      ? { security: Math.max(0, Math.min(RULES.securityPerRescue, item.gain.security)), standing: Math.max(0, Math.min(RULES.portStanding, item.gain.standing)) } : null;
    if (outcome === 'rescued' && (!order?.arrived || order.arrived > item.deadline || !gain)) outcome = 'failed';
    book.calls.push({
      id: item.id, ship: item.ship.trim().slice(0, 32), company: COMPANIES.some(({ id, regions }) => id === item.company && regions.includes(region)) ? item.company : null,
      kind: item.kind, port: item.port, opened: item.opened, deadline: item.deadline, assistance: order,
      outcome, closed: outcome ? (validDay(item.closed, day) && item.closed >= item.opened ? item.closed : item.deadline) : null,
      ...(!outcome && isFleetId(item.patrolRequest) ? { patrolRequest: item.patrolRequest } : {}),
      ...(Array.isArray(item.patrolDeclined) ? { patrolDeclined: [...new Set(item.patrolDeclined.slice(0, 5).filter(isFleetId))] } : {}),
      ...(gain && outcome === 'rescued' ? { gain, ...(Number.isSafeInteger(item.sponsorPaid) && item.sponsorPaid > 0 && item.sponsorPaid <= 5120 ? { sponsorPaid: item.sponsorPaid } : {}) } : {})
    });
    book.nextId = Math.max(book.nextId, Number(item.id.slice(3)) + 1);
  }
  if (validDay(raw?.nextId, 99999999)) book.nextId = Math.max(book.nextId, raw.nextId);
  book.nextBySector = Object.fromEntries(regions.filter((region) => validDay(raw?.nextBySector?.[region], day + RULES.interval[1]))
    .map((region) => [region, raw.nextBySector[region]]));
  return book;
}

export function publicDistressProblems(s) {
  const { calls } = s.publicDistress;
  const open = calls.filter(({ outcome }) => !outcome).map(({ port }) => systemById[port]?.region);
  const valid = new Set(calls.map(({ id }) => id)).size === calls.length && new Set(open).size === open.length
    && calls.every(({ assistance, outcome, gain }) => (!assistance || (assistance.kind === 'fleet' && assistance.authorization))
      && (outcome !== 'rescued' || Boolean(assistance?.arrived && gain)));
  return valid ? [] : ['Public distress calls or rescue records are inconsistent'];
}
