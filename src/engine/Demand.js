import { DEMAND_ROUTES as ROUTES, DEMAND_RULES as RULES } from '../data/demand.js';
import { systemById, laneDays } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { CONDITIONS } from '../data/reach.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import * as Fleet from './Fleet.js';
import * as Reach from './Reach.js';
import * as Factions from './Factions.js';
import { routeAssignment } from './ServiceRoutes.js';
import { onOreRoute } from './SupplyChain.js';
import { chartKnown } from './Contacts.js';
import { GOODS_NAME, receiveStock, see } from './Trade.js';
import { combatParts } from './Work.js';
import RNG from './RNG.js';

const short = (id) => systemById[id].short;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const validDay = (v) => Number.isSafeInteger(v) && v > 0;
const byId = Object.fromEntries(ROUTES.map((route) => [route.id, route]));
const phases = ['open', 'waiting', 'player', 'carrier'];
const routeState = (s, route) => s.demand[route.id];
const stockRow = (s, id, good) => s.market.stations[id][good];
const docked = (s, port) => !s.ship.travelPlan && s.ship.location === port;
const carrierOf = (s, route) => route.id === 'vesta' && s.reach.rival.status === 'gone' ? 'Vesta Freight Cooperative' : route.carrier;
const manifestId = (route, tender, role) => `DM-${route.id}-${tender.opened}-${role}`;
const matchContract = (id) => typeof id === 'string' && /^DM-([a-z]+)-([0-9]+)-(haul|escort)$/.exec(id);
export const isDemandContract = (contract) => Boolean(matchContract(contract?.id));
export const activeRoute = (s, route) => s.day >= route.starts && (!route.chart || chartKnown(s, route.chart));
export const advanceShare = (contract) => contract.depositRate;

export const newDemand = () => Object.fromEntries(ROUTES.map(({ id }) => [id, { lowDays: 0, retry: 0, tender: null, receipt: null }]));

function matchesVoyage(s, route, tender, role) {
  const { activeContract, travelPlan } = s.ship;
  const id = manifestId(route, tender, role);
  return activeContract?.id === id && activeContract.origin === route.from && activeContract.destination === route.to
    && activeContract.type === (role === 'escort' ? 'Escort' : 'Freight') && activeContract.cargoUnits === (role === 'escort' ? 0 : route.qty)
    && travelPlan?.contractId === id && travelPlan.from === route.from && travelPlan.to === route.to;
}

export function loadDemand(s, raw) {
  const demand = newDemand();
  for (const route of ROUTES) {
    const state = raw?.[route.id];
    if (!state || typeof state !== 'object') continue;
    const current = demand[route.id];
    if (Number.isSafeInteger(state.lowDays)) current.lowDays = clamp(state.lowDays, 0, RULES.lowDays);
    if (validDay(state.retry)) current.retry = Math.min(state.retry, s.day + RULES.retryDays);
    const receipt = state.receipt;
    if (receipt && validDay(receipt.day) && receipt.day <= s.day && ['delivered', 'partial', 'lost', 'missed'].includes(receipt.result)
      && Number.isSafeInteger(receipt.units) && receipt.units >= 0 && receipt.units <= route.qty) {
      current.receipt = { day: receipt.day, result: receipt.result, units: receipt.units, carrier: String(receipt.carrier ?? '').slice(0, 80) };
    }
    const tender = state.tender;
    if (!tender || !validDay(tender.opened) || tender.opened > s.day || !phases.includes(tender.phase)) continue;
    const open = { opened: tender.opened, phase: tender.phase, closes: tender.opened + RULES.offerDays };
    if (tender.phase === 'open') current.tender = open;
    if (tender.phase === 'waiting' && validDay(tender.since) && tender.since >= tender.opened && tender.since <= s.day) {
      current.tender = { ...open, since: tender.since };
    }
    if (['player', 'carrier'].includes(tender.phase) && validDay(tender.departed) && tender.departed <= s.day
      && validDay(tender.due) && tender.due > tender.departed && Number.isSafeInteger(tender.risk) && tender.risk >= 0 && tender.risk <= 100
      && Number.isSafeInteger(tender.units) && tender.units >= 1 && tender.units <= route.qty && typeof tender.carrier === 'string') {
      const role = tender.role === 'escort' ? 'escort' : 'haul';
      if (tender.phase === 'player' && !matchesVoyage(s, route, tender, role)) continue;
      current.tender = { ...open, departed: tender.departed, due: tender.due, risk: tender.risk, units: tender.units, role,
        carrier: tender.carrier.slice(0, 80), protection: typeof tender.protection === 'string' ? tender.protection.slice(0, 24) : null };
    }
  }
  const id = matchContract(s.ship.activeContract?.id)?.[1];
  if (id && demand[id]?.tender?.phase !== 'player') {
    s.ship.activeContract = null;
    if (s.ship.travelPlan) s.ship.travelPlan.contractId = null;
    s.saveRepairs.push('Unmatched supply tender cleared. The ship will continue to its destination.');
  }
  return demand;
}

function riskOf(s, route) {
  const security = Reach.securityOf(s, route.to) * 0.8 + Reach.securityOf(s, route.from) * 0.2;
  return Math.round(clamp(100 - security, 10, 90));
}

function shortage(s, route) {
  return Math.max(0, RULES.reorder - stockRow(s, route.to, route.good).stock);
}

function priorityBlocker(s, route, tender) {
  const priority = s.day < tender.opened + RULES.priorityDays && shortage(s, route) < RULES.reorder / 2;
  const trusted = s.reputation >= RULES.priorityRep || s.standingAt(route.to) >= RULES.priorityStanding;
  return priority && !trusted ? `Preferred carriers have first call. Opens to all carriers on day ${tender.opened + RULES.priorityDays}.` : null;
}

function makeContract(s, route, tender, role) {
  const isEscort = role === 'escort';
  const risk = riskOf(s, route);
  const deficit = shortage(s, route);
  const base = isEscort ? 2200 + risk * 29 + deficit * 23 : route.base + risk * 14 + deficit * 50;
  const reputation = 0.94 + s.reputation * 0.002;
  const goodwill = (1 + (s.standingAt(route.to) - 50) / 500) * Factions.payMult(s, route.to);
  return { id: manifestId(route, tender, role), type: isEscort ? 'Escort' : 'Freight', origin: route.from, destination: route.to,
    durationDays: Math.max(2, laneDays(systemById[route.from], systemById[route.to])), requiredCrewMinimum: 2,
    payout: Math.round(base * reputation * goodwill / 10) * 10, risk, requires: (isEscort ? CONTRACT_TYPES.Escort : CONTRACT_TYPES.Freight).requires,
    depositRate: Math.round(16 + s.reputation * 0.16) / 100, expiryDay: tender.closes, cargoUnits: isEscort ? 0 : route.qty,
    description: isEscort ? `Protect ${carrierOf(s, route)} on the run to ${short(route.to)}.` : `Deliver ${route.qty} units of ${GOODS_NAME(route.good)} to ${short(route.to)}.`
  };
}

function eligibleEscort(s, entry, route) {
  return entry.ship.location === route.from && !entry.rescue && !s.taskFleetFor(entry.id) && !routeAssignment(s, entry)
    && !onOreRoute(s, entry) && !entry.orders.sendTo && (!entry.orders.dispatch || (entry.orders.dispatch.port === route.from && entry.orders.dispatch.mode === 'hold'))
    && (entry.ship.compartments.weaponsBay ?? 0) >= 50 && combatParts(Fleet.fleetView(s, entry)).guns >= 18;
}

function escortOptions(s, route, contract) {
  const duration = s.voyageDaysFor(route.to, contract.durationDays);
  return s.fleet.filter((entry) => eligibleEscort(s, entry, route)).flatMap((entry) => {
    const plan = Fleet.planFleetLeg(s, entry, route.to, contract.durationDays, duration);
    return plan.blocker ? [] : [{ id: entry.id, name: entry.ship.name, plan, wages: Fleet.crewPay(s, entry) * duration }];
  });
}

const hireCost = (risk) => 900 + risk * 14;

function passBlocker(s, route, tender) {
  if (!tender || tender.phase !== 'open' || s.day > tender.closes) return 'This tender is closed.';
  if (stockRow(s, route.to, route.good).stock >= RULES.reorder) return 'The receiving port has enough stock now.';
  return priorityBlocker(s, route, tender);
}

function baseBlocker(s, route, tender) {
  return passBlocker(s, route, tender)
    ?? (stockRow(s, route.from, route.good).stock < route.qty ? `The supplier needs ${route.qty} units to load a shipment.` : null);
}

export function prepareTender(s, id, requestedSupport = null) {
  const match = matchContract(id);
  const route = match && byId[match[1]];
  if (!route || !activeRoute(s, route)) return { blocker: 'This tender is unavailable.' };
  const tender = routeState(s, route).tender;
  const role = match[3];
  if (!tender || manifestId(route, tender, role) !== id) return { blocker: 'This tender has closed.' };
  const contract = makeContract(s, route, tender, role);
  const support = requestedSupport || null;
  const cost = support === 'hired' ? hireCost(contract.risk) : 0;
  const fleet = support && support !== 'hired' ? escortOptions(s, route, contract).find(({ id }) => id === support) : null;
  const blocker = baseBlocker(s, route, tender)
    ?? (role === 'escort' && (support || contract.risk < RULES.escortAt) ? 'The broker has no escort slot open.' : null)
    ?? (role === 'haul' && contract.risk >= RULES.protectionRequired && !support ? 'The broker requires an escort on this route.' : null)
    ?? (support && support !== 'hired' && !fleet ? 'That escort must be ready at the pickup port.' : null)
    ?? (s.company.cash < cost + (fleet?.plan.cost ?? 0) && support ? 'The account cannot cover escort departure.' : null)
    ?? s.getContractBlocker(contract);
  return { route, tender, contract, support, cost, fleet, blocker };
}

function report(s, text, tone = 'info') {
  Reach.news(s, text, tone);
  s.log(text);
}

export function departTender(s, choice, days) {
  const { route, tender, contract, support, cost, fleet } = choice;
  const role = contract.id.endsWith('-escort') ? 'escort' : 'haul';
  stockRow(s, route.from, route.good).stock -= route.qty;
  see(s, route.from);
  if (cost) {
    s.company.cash -= cost;
    s.trackFinance({ otherExpense: cost });
  }
  if (fleet) Fleet.launchFleetLeg(s, s.getFleetShip(fleet.id), fleet.plan);
  Object.assign(tender, { phase: 'player', departed: s.day, due: s.day + days, risk: contract.risk, role,
    units: route.qty, carrier: role === 'escort' ? carrierOf(s, route) : s.ship.name, protection: support });
}

export function protectionBonus(s, contract) {
  const match = matchContract(contract?.id);
  const tender = match && s.demand?.[match[1]]?.tender;
  if (!tender || tender.phase !== 'player' || !tender.protection || tender.opened !== Number(match[2])) return 0;
  if (tender.protection === 'hired') return 13;
  const ship = s.getFleetShip(tender.protection)?.ship;
  if (!ship) return 0;
  const together = ship.travelPlan?.to === contract.destination && ship.travelPlan.daysRemaining <= (s.ship.travelPlan?.daysRemaining ?? 0) + 1;
  return together || (!ship.travelPlan && ship.location === contract.destination) ? 18 : 4;
}

function settle(s, route, tender, result) {
  const state = routeState(s, route);
  const units = result === 'delivered' ? tender.units : result === 'partial' ? Math.floor(tender.units / 2) : 0;
  if (units) receiveStock(s, route.to, route.good, units);
  const carrier = tender.carrier ?? carrierOf(s, route);
  state.receipt = { day: s.day, result, units, carrier };
  state.tender = null;
  state.lowDays = 0;
  state.retry = s.day + RULES.retryDays;
  const text = units ? `${carrier} delivered ${units} units of ${GOODS_NAME(route.good)} to ${short(route.to)}.`
    : `${carrier} ${result === 'missed' ? 'missed its pickup window' : 'lost the shipment'} to ${short(route.to)}. The shortage continues.`;
  report(s, text, units ? 'good' : 'bad');
}

export function finishTender(s, contract, result) {
  const match = matchContract(contract.id);
  const route = match && byId[match[1]];
  if (!route) return;
  const tender = routeState(s, route).tender;
  if (tender?.phase !== 'player' || manifestId(route, tender, tender.role) !== contract.id) return;
  settle(s, route, tender, result === 'SUCCESS' ? 'delivered' : result === 'PARTIAL' ? 'partial' : 'lost');
  if (s.ship.location === route.to) see(s, route.to);
}

function dispatchRival(s, route, tender) {
  const closed = Reach.conditionsOnLane(s, route.from, route.to).some(({ type }) => CONDITIONS[type].closed);
  const stock = stockRow(s, route.from, route.good);
  if (closed || stock.stock < route.qty) return false;
  stock.stock -= route.qty;
  if (docked(s, route.from)) see(s, route.from);
  const days = Math.max(2, laneDays(systemById[route.from], systemById[route.to])) + Reach.travelDelay(s, route.from, route.to);
  const risk = riskOf(s, route);
  const carrier = carrierOf(s, route);
  Object.assign(tender, { phase: 'carrier', carrier, departed: s.day, due: s.day + days, risk, units: route.qty,
    role: 'haul', protection: risk >= RULES.escortAt ? 'hired' : null });
  delete tender.since;
  report(s, `${carrier} departed ${short(route.from)} for ${short(route.to)} with ${route.qty} units of ${GOODS_NAME(route.good)}${tender.protection ? ' under escort' : ''}.`);
  return true;
}

export function passTender(s, id) {
  const guard = s.guard();
  if (guard) return guard;
  const route = Object.hasOwn(byId, id) && byId[id];
  const tender = route && routeState(s, route).tender;
  if (!route) return s.say('This tender is unavailable.', false);
  const blocker = passBlocker(s, route, tender);
  if (blocker) return s.say(blocker, false);
  Object.assign(tender, { phase: 'waiting', since: s.day });
  const departed = dispatchRival(s, route, tender);
  return s.say(departed ? `You passed. ${tender.carrier} took the shipment.` : 'You passed. The broker is arranging pickup.');
}

export function demandDay(s) {
  for (const route of ROUTES) {
    if (!activeRoute(s, route)) continue;
    const state = routeState(s, route);
    const stock = stockRow(s, route.to, route.good);
    stock.stock = Math.max(0, stock.stock - route.draw);
    if (docked(s, route.to)) see(s, route.to);
    const tender = state.tender;
    if (tender?.phase === 'player') continue;
    if (tender?.phase === 'carrier') {
      if (s.day < tender.due) continue;
      const seed = (s.rng.seed ^ Math.imul(tender.departed, 0x45d9f3b) ^ ROUTES.indexOf(route)) >>> 0;
      const chance = 96 - tender.risk * 0.32 + (tender.protection ? 12 : 0);
      const roll = new RNG(seed).int(1, 100);
      settle(s, route, tender, roll <= chance ? 'delivered' : roll <= chance + 12 ? 'partial' : 'lost');
    } else if (tender && stock.stock >= RULES.reorder) {
      state.tender = null;
      state.lowDays = 0;
      report(s, `${route.broker} closed its tender after supplies recovered at ${short(route.to)}.`);
    } else if (tender?.phase === 'waiting' || (tender?.phase === 'open' && s.day > tender.closes)) {
      if (tender.phase === 'open') Object.assign(tender, { phase: 'waiting', since: s.day });
      if (!dispatchRival(s, route, tender) && s.day >= tender.since + RULES.delayLimit) settle(s, route, tender, 'missed');
    } else if (!tender && s.day >= state.retry) {
      state.lowDays = stock.stock < RULES.reorder ? Math.min(RULES.lowDays, state.lowDays + 1) : 0;
      if (state.lowDays >= RULES.lowDays) {
        state.tender = { phase: 'open', opened: s.day, closes: s.day + RULES.offerDays };
        report(s, `${route.broker} is short of ${GOODS_NAME(route.good)}. A tender is open at ${short(route.from)} through day ${state.tender.closes}.`);
      }
    }
  }
}

export function demandView(s) {
  return ROUTES.filter((route) => activeRoute(s, route)).map((route) => {
    const { tender, receipt } = routeState(s, route);
    const stock = stockRow(s, route.to, route.good).stock;
    const risk = riskOf(s, route);
    const open = tender?.phase === 'open' ? tender : null;
    const haul = open ? makeContract(s, route, open, 'haul') : null;
    const escort = open && risk >= RULES.escortAt ? makeContract(s, route, open, 'escort') : null;
    const routeBlocker = open ? baseBlocker(s, route, open) : null;
    const atPickup = docked(s, route.from);
    const haulQuote = haul && atPickup ? s.getContractQuote(haul) : null;
    return { ...route, carrier: carrierOf(s, route), tender, receipt, stock, risk, shortage: shortage(s, route), atPickup, haul, escort,
      protectedOnly: risk >= RULES.protectionRequired, hire: hireCost(risk), routeBlocker, passBlocker: open && passBlocker(s, route, open), haulQuote,
      haulBlocker: haulQuote?.blocker ?? null,
      escortBlocker: escort && atPickup ? s.getContractBlocker(escort) : null,
      escorts: haul && atPickup ? escortOptions(s, route, haul).map(({ id, name, plan, wages }) => ({ id, name, cost: plan.cost + wages })) : [] };
  });
}

export function demandTraffic(s, view) {
  return view.filter(({ tender }) => tender?.phase === 'carrier' || (tender?.phase === 'player' && tender.role === 'escort'))
    .map(({ from, to, tender }) => ({ from, to, name: tender.carrier,
      progress: clamp((s.day - tender.departed + 0.5) / (tender.due - tender.departed), 0.04, 0.96) }));
}

export function demandProblems(s) {
  const problems = ROUTES.flatMap((route) => {
    const { tender } = routeState(s, route);
    if (tender?.phase === 'player' && !matchesVoyage(s, route, tender, tender.role)) return [`No matching voyage for ${route.id} tender`];
    if (tender?.phase === 'carrier' && (!tender.units || tender.due <= tender.departed)) return [`Invalid carrier shipment on ${route.id}`];
    return [];
  });
  const id = matchContract(s.ship.activeContract?.id)?.[1];
  if (id && s.demand[id]?.tender?.phase !== 'player') problems.push(`No matching tender for ${id} voyage`);
  return problems;
}
