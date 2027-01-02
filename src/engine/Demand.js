import { signature } from '../data/wardroom.js';
import {heard, report as sendDispatch} from './Dispatches.js';
import { formatTallies as money } from '../currency.js';
import { bargain, practice as practiseTrade } from './Professions.js';
import { COMPANY_OFFICES, COUNTER_RATE } from '../data/companyOffices.js';
import { CARRIER_BIDS, CARRIER_KEYS, DEMAND_CONNECTIONS as CONNECTIONS, DEMAND_ROUTES as ROUTES, DEMAND_RULES as RULES, PIVOT_SUPPLY } from '../data/demand.js';
import { systemById, laneDays } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { DIFFICULTIES } from '../data/rules.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { CONDITIONS } from '../data/reach.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import * as Fleet from './Fleet.js';
import * as Reach from './Reach.js';
import * as Factions from './Factions.js';
import { routeAssignment } from './ServiceRoutes.js';
import { onOreRoute } from './SupplyChain.js';
import { gateBetween, gateOnChart, isGateLane, tollFor } from './Regions.js';
import { chartKnown, destinationAccess } from './Contacts.js';
import { GOODS_NAME, midPrice, normalStock, quote, receiveStock, see } from './Trade.js';
import * as Accounts from './DemandAccounts.js';
import { patrolEscrow } from './PatrolContracts.js';
import { intelligenceEscrow } from './Intelligence.js';
import * as Competition from './CarrierCompetition.js';
import { combatParts } from './Work.js';
import { safetyBlocker } from './CrewSafety.js';
import { jobBlocker } from './Characters.js';
import RNG from './RNG.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { reserveStores } from './VoyageStores.js';
import { freightSeason } from '../data/freightCircuits.js';
import { collectProtection, patrolTerms, recordDiversion, watchedPassage } from './PirateProtection.js';

const buyerEscrow = (s, id) => patrolEscrow(s, id) + intelligenceEscrow(s, id);
const short = (id) => systemById[id].short;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const validDay = (v) => Number.isSafeInteger(v) && v > 0;
const byId = Object.fromEntries(ROUTES.map((route) => [route.id, route]));
const byMarket = new Map(ROUTES.flatMap((route) => [[`${route.to}|${route.good}`, route], [`${route.from}|${route.good}`, route]]));
const connectionsByPort = new Map(ROUTES.filter(({ id }) => CONNECTIONS[id]).map((route) => [`${route.from}|${CONNECTIONS[route.id].good}`, route]));
const connectionLimit = 48;
const exportLimit = 72;
const dispatchLot = 24;
const phases = ['open', 'waiting', 'player', 'carrier'];
const routeState = (s, route) => s.demand[route.id];
const stockRow = (s, id, good) => s.market.stations[id][good];
const docked = (s, port) => !s.ship.travelPlan && s.ship.location === port;
const carrierOf = (s, route) => {
  const { competition } = routeState(s, route);
  return Competition.firmName(route, Competition.freightFirms(s, route, competition)[0], competition);
};
const laneDuration = (route) => Math.max(2, laneDays(systemById[route.from], systemById[route.to]));
const offerDays = (route) => route.service?.offerDays ?? RULES.offerDays;
const manifestId = (route, tender, role) => `DM-${route.id}-${tender.opened}-${role}`;
const matchContract = (id) => typeof id === 'string' && /^DM-([a-z]+)-([0-9]+)-(haul|escort)$/.exec(id);
export const isDemandContract = (contract) => Boolean(matchContract(contract?.id));
export const activeRoute = (s, route) => {
  if (s.day < route.starts || (route.chart && !chartKnown(s, route.chart))) return false;
  if (!route.frontier) return true;
  const charted = s.uncharted?.regions[route.chart]?.charted;
  return Boolean(charted && s.day >= charted + route.frontier.setupDays);
};

export const frontierPassage = (s, from, to) => activeRoute(s, PIVOT_SUPPLY)
  && ((PIVOT_SUPPLY.from === from && PIVOT_SUPPLY.to === to) || (PIVOT_SUPPLY.to === from && PIVOT_SUPPLY.from === to));

export function frontierReturnQuote(s, entry) {
  const { from, to } = PIVOT_SUPPLY;
  if (entry.ship.location !== to) return null;
  return Fleet.planFleetLeg(s, entry, from, laneDays(systemById[to], systemById[from]), null, { frontier: true });
}

export function returnFrontierShip(s, entry) {
  const plan = frontierReturnQuote(s, entry);
  if (!plan) return;
  if (!plan.blocker) {
    Fleet.launchFleetLeg(s, entry, plan);
    Fleet.report(s, entry, 'Returning to Slag Hook with fuel carried from the outbound leg.');
  } else if ((entry.idleDays++ % 5) === 0) {
    Fleet.report(s, entry, 'Holding at Pivot. ' + plan.blocker);
  }
}
export const advanceShare = (contract) => contract.depositRate;
export function payout(s, contract) {
  const fee = Math.round(contract.payout * (contract.bonusMult ?? 1));
  const match = matchContract(contract.id);
  const tender = match && s.demand?.[match[1]]?.tender;
  return tender?.phase === 'player' && tender.opened === Number(match[2]) && tender.role === match[3] && tender.booking
    ? Math.min(fee, Accounts.maximumPlayerFee(tender.booking.playerFee)) : fee;
}
export function marketRoute(s, station, good) {
  const route = byMarket.get(`${station}|${good}`);
  return route && activeRoute(s, route) ? route : null;
}

export const marketAllowance = (s, route, station) => routeState(s, route).accounts[station === route.to ? 'cash' : 'supplier'];

export function marketCashflow(s, route, station, payment) {
  const { accounts, tender } = routeState(s, route);
  if (station === route.to) Accounts.receiveRevenue(accounts, route, tender?.booking, payment, buyerEscrow(s, route.id));
  else Accounts.supplierCashflow(accounts, route, payment);
}

// Leave enough working cash to produce a standard load and buy back into the lane.
const inputCash = (route, state) => Math.max(0, state.accounts.supplier - route.qty * productionCost(route));
const inputRoom = (inputs) => connectionLimit - inputs.stock - (inputs.shipment?.units ?? 0);

export function inputMarket(s, station, good) {
  const route = connectionsByPort.get(`${station}|${good}`);
  if (!route || !activeRoute(s, route)) return null;
  const state = routeState(s, route);
  return { cash: inputCash(route, state), room: inputRoom(state.inputs) };
}

export function receivePlayerInputs(s, station, good, units, cost) {
  const route = connectionsByPort.get(`${station}|${good}`);
  if (!route || !activeRoute(s, route)) return;
  const state = routeState(s, route);
  Accounts.supplierCashflow(state.accounts, route, -cost);
  stockRow(s, station, good).stock -= units;
  state.inputs.stock += units;
  state.inputs.receipt = { day: s.day, units, carrier: s.company.name };
}

function loadInputs(raw, day) {
  const inputs = { stock: 0, exports: 0, shipment: null, receipt: null, added: 0 };
  if (Number.isSafeInteger(raw?.stock)) inputs.stock = clamp(raw.stock, 0, connectionLimit);
  if (Number.isSafeInteger(raw?.exports)) inputs.exports = clamp(raw.exports, 0, exportLimit);
  if (Number.isSafeInteger(raw?.added) && raw.added >= 0) inputs.added = raw.added;
  const shipment = raw?.shipment;
  if (shipment && shipment.units === dispatchLot && inputs.stock + shipment.units <= connectionLimit
    && validDay(shipment.due) && shipment.due > day && shipment.due <= day + 365
    && typeof shipment.carrier === 'string') {
    inputs.shipment = { units: shipment.units, due: shipment.due, carrier: shipment.carrier.slice(0, 80) };
  }
  const receipt = raw?.receipt;
  if (receipt && validDay(receipt.day) && receipt.day <= day && Number.isSafeInteger(receipt.units)
    && receipt.units > 0 && receipt.units <= connectionLimit && typeof receipt.carrier === 'string') {
    inputs.receipt = { day: receipt.day, units: receipt.units, carrier: receipt.carrier.slice(0, 80) };
  }
  return inputs;
}

export const newDemand = () => Object.fromEntries(ROUTES.map((route) =>
  [route.id, { lowDays: 0, retry: 0, tender: null, receipt: null, inputs: loadInputs(null, 1), accounts: Accounts.openAccounts(route), competition: Competition.newCompetition(route), assignment: null, lastAssignment: null, ...(route.frontier ? { station: { opened: null, research: route.frontier.researchFund, offline: 0, workDays: 0 } } : {}) }]));

function matchesVoyage(s, route, tender, role) {
  const ship = tender.shipId ? Fleet.getFleetShip(s, tender.shipId)?.ship : s.ship;
  if (!ship) return false;
  const { activeContract, travelPlan } = ship;
  const id = manifestId(route, tender, role);
  return activeContract?.id === id && activeContract.origin === route.from && activeContract.destination === route.to
    && activeContract.type === (role === 'escort' ? 'Escort' : 'Freight') && activeContract.cargoUnits === (role === 'escort' ? 0 : route.qty)
    && travelPlan?.contractId === id && travelPlan.from === route.from && travelPlan.to === route.to;
}

export function loadDemand(s, raw) {
  const demand = newDemand();
  const assigned = new Set();
  for (const route of ROUTES) {
    const state = raw?.[route.id];
    if (!state || typeof state !== 'object') continue;
    const current = demand[route.id];
    current.inputs = loadInputs(state.inputs, s.day);
    if (route.frontier && validDay(state.station?.opened) && state.station.opened <= s.day) {
      current.station.opened = state.station.opened;
      for (const key of ['research', 'offline', 'workDays']) {
        const value = state.station[key];
        if (Number.isSafeInteger(value)) current.station[key] = clamp(value, 0, key === 'research' ? route.frontier.researchFund : s.day);
      }
    }
    current.accounts = Accounts.loadAccounts(state.accounts, route, null, buyerEscrow(s, route.id));
    current.competition = Competition.loadCompetition(state.competition, route, s.day);
    current.lastAssignment = loadAssignment(state.lastAssignment, s.day, true);
    const assignment = loadAssignment(state.assignment, s.day);
    const ship = assignment && Fleet.getFleetShip(s, assignment.shipId)?.ship;
    if (ship && !assigned.has(assignment.shipId)) {
      current.assignment = assignment;
      assigned.add(assignment.shipId);
    } else if (assignment) {
      current.lastAssignment = { ...assignment, ended: s.day, closingFuel: assignment.openingFuel, reason: 'Assigned ship unavailable.' };
    }
    if (Number.isSafeInteger(state.lowDays)) current.lowDays = clamp(state.lowDays, 0, RULES.lowDays);
    if (validDay(state.retry)) current.retry = Math.min(state.retry, s.day + RULES.retryDays);
    const receipt = state.receipt;
    if (receipt && validDay(receipt.day) && receipt.day <= s.day && ['delivered', 'partial', 'lost', 'missed'].includes(receipt.result)
      && Number.isSafeInteger(receipt.units) && receipt.units >= 0 && receipt.units <= route.qty) {
      current.receipt = { day: receipt.day, result: receipt.result, units: receipt.units, carrier: String(receipt.carrier ?? '').slice(0, 80) };
      if (Number.isSafeInteger(receipt.brokerSpent) && receipt.brokerSpent >= 0) current.receipt.brokerSpent = receipt.brokerSpent;
      if (receipt.carrierNet === null || Number.isSafeInteger(receipt.carrierNet)) current.receipt.carrierNet = receipt.carrierNet;
      if (receipt.trial === true) current.receipt.trial = true;
      if (typeof receipt.escort === 'string') current.receipt.escort = receipt.escort.slice(0, 80);
      const diversion = savedDiversion(route, receipt.detour);
      if (diversion) current.receipt.detour = diversion;
    }
    const tender = state.tender;
    if (!tender || !validDay(tender.opened) || tender.opened > s.day || !phases.includes(tender.phase)) continue;
    const open = { opened: tender.opened, phase: tender.phase, closes: tender.opened + offerDays(route) };
    if (tender.reserved === true) open.reserved = true;
    if (tender.phase === 'open') {
      current.tender = open;
      if (COMPANY_OFFICES[route.id] && validDay(tender.directCallDay) && tender.directCallDay >= open.opened && tender.directCallDay <= Math.min(open.closes, s.day)) {
        open.directCallDay = tender.directCallDay;
        if(tender.sentByRadio===true)open.sentByRadio=true;
      }
      const quote = tender.directQuote;
      if (COMPANY_OFFICES[route.id] && quote && validDay(quote.day) && quote.day >= open.opened && quote.day <= Math.min(open.closes, s.day)
        && Number.isSafeInteger(quote.fee) && quote.fee > 0 && Accounts.maximumPlayerFee(quote.fee) <= route.reserve - RULES.localPurchasesReserve
        && typeof quote.depositRate === 'number' && quote.depositRate >= 0.16 && quote.depositRate <= 0.35) {
        open.directQuote = { day: quote.day, fee: quote.fee, depositRate: quote.depositRate };
      }
    }
    if (tender.phase === 'waiting' && validDay(tender.since) && tender.since >= tender.opened && tender.since <= s.day) {
      current.tender = { ...open, since: tender.since };
    }
    if (['player', 'carrier'].includes(tender.phase) && validDay(tender.departed) && tender.departed <= s.day
      && validDay(tender.due) && tender.due > tender.departed && Number.isSafeInteger(tender.risk) && tender.risk >= 0 && tender.risk <= 100
      && Number.isSafeInteger(tender.units) && tender.units >= 1 && tender.units <= route.qty && typeof tender.carrier === 'string') {
      const role = tender.role === 'escort' ? 'escort' : 'haul';
      if (tender.shipId && (tender.phase !== 'player' || role !== 'haul' || tender.shipId !== current.assignment?.shipId)) continue;
      if (tender.phase === 'player' && !matchesVoyage(s, route, tender, role)) continue;
      const booking = Accounts.loadBooking(tender.booking, route, tender);
      if ((tender.booking || tender.shipId) && !booking) continue;
      current.tender = { ...open, departed: tender.departed, due: tender.due, risk: tender.risk, units: tender.units, role,
        carrier: tender.carrier.slice(0, 80), protection: typeof tender.protection === 'string' ? tender.protection.slice(0, 24) : null };
      if (tender.trial === true && tender.phase === 'carrier') current.tender.trial = true;
      if (tender.shipId) current.tender.shipId = tender.shipId;
      if (typeof tender.escort === 'string') current.tender.escort = tender.escort.slice(0, 80);
      if (tender.phase === 'carrier') {
        const diversion = savedDiversion(route, tender.detour);
        if (diversion && diversion.reduce((sum, leg) => sum + leg.days, 0) === tender.due - tender.departed) current.tender.detour = diversion;
      }
      if (validDay(tender.term) && tender.term === current.competition.expiry) current.tender.term = tender.term;
      if (booking) {
        current.tender.booking = booking;
        current.accounts = Accounts.loadAccounts(state.accounts, route, booking, buyerEscrow(s, route.id));
        if (tender.phase === 'player') {
          const ship = tender.shipId ? Fleet.getFleetShip(s, tender.shipId).ship : s.ship;
          ship.activeContract.payout = booking.playerFee;
          ship.activeContract.advance = clamp(Math.round(ship.activeContract.advance || 0), 0, booking.playerFee);
        }
      }
    }
  }
  const reconcile = (ship, shipId = null) => {
    const match = matchContract(ship.activeContract?.id);
    if (!match) return;
    const tender = demand[match[1]]?.tender;
    if (tender?.phase === 'player' && (tender.shipId ?? null) === shipId
      && ship.activeContract.id === manifestId(byId[match[1]], tender, tender.role)) return;
    ship.activeContract = null;
    if (ship.travelPlan) ship.travelPlan.contractId = null;
    s.saveRepairs.push(`Unmatched supply tender cleared aboard the ${ship.name}. The ship will continue to its destination.`);
  };
  reconcile(s.ship);
  s.fleet.forEach(({ ship, id }) => reconcile(ship, id));
  return demand;
}

function riskOf(s, route) {
  const security = Reach.securityOf(s, route.to) * 0.8 + Reach.securityOf(s, route.from) * 0.2;
  return Math.round(clamp(100 - security, 10, 90));
}

const reorder = (route) => route.frontier?.reorder ?? RULES.reorder;

function shortage(s, route) {
  return Math.max(0, reorder(route) - stockRow(s, route.to, route.good).stock);
}

function incumbentWindow(s, route, tender) {
  const { competition } = routeState(s, route);
  return tender.reserved && shortage(s, route) < reorder(route) / 2 && Competition.freightFirms(s, route, competition).includes(competition.owner);
}

function priorityBlocker(s, route, tender, role) {
  const { competition } = routeState(s, route);
  const { owner } = competition;
  if (owner === 'company') return null;
  if (role !== 'escort' && incumbentWindow(s, route, tender)) {
    return `${Competition.firmName(route, owner, competition)} has first call on this load under its standing agreement.`;
  }
  const priority = s.day < tender.opened + RULES.priorityDays && shortage(s, route) < reorder(route) / 2;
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
  const { competition } = routeState(s, route);
  const standingTerm = !isEscort && competition.owner === 'company';
  const rate = standingTerm ? CARRIER_BIDS[competition.terms].rate : 1;
  const payout = (standingTerm ? competition.fee : null) ?? Math.round(base * reputation * goodwill * rate / 10) * 10;
  return { id: manifestId(route, tender, role), type: isEscort ? 'Escort' : 'Freight', origin: route.from, destination: route.to,
    durationDays: laneDuration(route), requiredCrewMinimum: 2,
    payout, risk, requires: (isEscort ? CONTRACT_TYPES.Escort : CONTRACT_TYPES.Freight).requires,
    depositRate: Math.round(16 + s.reputation * 0.16) / 100, expiryDay: tender.closes, cargoUnits: isEscort ? 0 : route.qty,
    description: isEscort ? `Protect the freighter on the run to ${short(route.to)}.` : `Deliver ${route.qty} units of ${GOODS_NAME(route.good)} to ${short(route.to)}.`
  };
}

function eligibleEscort(s, entry, route) {
  const group = s.taskFleetFor(entry.id);
  const available = !group || (route.frontier && group === s.taskFleetFor('flagship') && !group.order && !group.run && !group.patrol
    && group.members.find(({ id }) => id === entry.id)?.role === 'escort');
  return entry.ship.location === route.from && available && !safetyBlocker(entry.crew, entry.ship, { type: 'Escort' }, s.day)
    && !jobBlocker(entry.crew, 'Escort') && !entry.rescue && !s.getDevelopmentAssignment(entry.id) && !routeAssignment(s, entry)
    && !onOreRoute(s, entry) && !fleetAssignment(s, entry) && !s.getMiningAssignment(entry.id) && !s.getSurveyAssignment(entry.id) && !entry.orders.sendTo && (!entry.orders.dispatch || (entry.orders.dispatch.port === route.from && entry.orders.dispatch.mode === 'hold'))
    && (entry.ship.compartments.weaponsBay ?? 0) >= 50 && combatParts(Fleet.fleetView(s, entry)).guns >= 18;
}

function escortOptions(s, route, contract) {
  const duration = s.voyageDaysFor(route.to, contract.durationDays);
  return s.fleet.filter((entry) => eligibleEscort(s, entry, route)).flatMap((entry) => {
    const view = Fleet.fleetView(s, entry);
    const frontier = Boolean(route.frontier);
    const outbound = view.getVoyageDays(contract.durationDays) + Reach.travelDelay(s, route.from, route.to);
    const togetherDays = frontier ? Math.max(outbound, duration) : duration;
    const homeDays = frontier ? view.getVoyageDays(laneDuration(route)) + Reach.travelDelay(s, route.to, route.from) : 0;
    const requiredFuel = homeDays ? view.getVoyageFuel(homeDays + 2) : 0;
    const provisions = homeDays ? Math.ceil(entry.crew.length / 4) * (togetherDays + homeDays + 2) * 65 : 0;
    const reservedStores = { [route.good]: route.qty };
    const flagshipStores = s.ship.location === route.from ? s.getProvisionQuote(route.to, togetherDays, reservedStores) : null;
    reserveStores(reservedStores, flagshipStores);
    const plan = Fleet.planFleetLeg(s, entry, route.to, contract.durationDays, togetherDays, { requiredFuel, extraCost: provisions, frontier, reservedStores });
    const wages = Fleet.crewPay(s, entry) * (togetherDays + homeDays);
    const fuelCost = (view.getVoyageFuel(togetherDays) + (homeDays ? view.getVoyageFuel(homeDays) : 0)) * s.fuelPriceAt(route.from);
    return plan.blocker ? [] : [{ id: entry.id, name: entry.ship.name, plan, wages, provisions,
      homeDays, operating: (homeDays ? fuelCost : plan.cost) + wages + provisions }];
  });
}

const hireCost = (route, risk) => 900 + risk * 14 + (route.frontier?.escortPremium ?? 0);
export const HIRED_ESCORT_BONUS = 13;

function marketTerms(s, route, risk = riskOf(s, route), days = laneDuration(route) + Reach.travelDelay(s, route.from, route.to), hiresEscort = risk >= RULES.escortAt) {
  const season = seasonOf(s, route);
  return { cargo: midPrice(s, route.from, route.good) * route.qty, risk,
    referenceFee: Math.round((route.base * 0.65 + risk * 16 + shortage(s, route) * 40) * (season?.fee ?? 1)),
    carrierCost: days * (640 + s.fuelPriceAt(route.from) * 8) + risk * 24 + (hiresEscort ? hireCost(route, risk) : 0) };
}

const seasonOf = (s, route) => s.campaignPace === 'long' && !route.frontier ? freightSeason(s.day, route.starts * 3) : null;

function planBooking(s, route, risk, player = null, days = laneDuration(route) + Reach.travelDelay(s, route.from, route.to), incumbent = null, patrol = false) {
  const state = routeState(s, route);
  const npcHauls = !player || player.type === 'Escort';
  const hiresEscort = !player && risk >= RULES.escortAt && !patrol;
  const market = { ...marketTerms(s, route, risk, days, hiresEscort), playerFee: player?.payout ?? 0 };
  const firms = npcHauls ? Competition.carrierBids(s, route, state, market, incumbent) : [{ key: null, fee: 0, cost: 0 }];
  let reason = null;
  let carrierFailed = false;
  for (const { key, fee, cost, trial } of firms) {
    const booking = { cargo: market.cargo, playerFee: market.playerFee, carrierAccount: key, carrierFee: fee, carrierCost: cost };
    const escort = hiresEscort ? Competition.escortFirm(s, route, state, key, risk, days, hireCost(route, risk)) : null;
    const blocker = Accounts.fundingBlocker(state.accounts, booking)
      ?? (route.frontier && !player && risk >= RULES.protectionRequired && !escort ? 'No escort company can cover the passage.' : null)
      ?? (key ? Competition.freightRiskBlocker(s, route, state, key, risk, Boolean(player)) : null);
    if (!blocker) return { booking, trial, escort, blocker: null };
    reason ??= blocker;
    if (key && Accounts.canFundBooking(state.accounts, booking)) carrierFailed = true;
  }
  return { booking: null, blocker: reason ?? 'No freight carrier is available for this run.', carrierFailed };
}

function tenderBooking(s, route, contract = null) {
  const days = contract ? s.voyageDaysFor(route.to, contract.durationDays) : undefined;
  return planBooking(s, route, contract?.risk ?? riskOf(s, route), contract, days);
}

function passBlocker(s, route, tender, role) {
  if (!tender || tender.phase !== 'open' || s.day > tender.closes) return 'This tender is closed.';
  if (stockRow(s, route.to, route.good).stock >= reorder(route)) return 'The receiving port has enough stock now.';
  return priorityBlocker(s, route, tender, role);
}

function baseBlocker(s, route, tender, role) {
  return passBlocker(s, route, tender, role)
    ?? (stockRow(s, route.from, route.good).stock < route.qty ? `The supplier needs ${route.qty} units to load a shipment.` : null);
}

// A yard can price a local public tender without booking the load.
export function yardTenders(s, port) {
  return ROUTES.flatMap((route) => {
    if (route.from !== port || route.frontier || !activeRoute(s, route)) return [];
    const { tender } = routeState(s, route);
    if (tender?.phase !== 'open' || tender.closes < s.day) return [];
    const contract = makeContract(s, route, tender, 'haul');
    const blocker = baseBlocker(s, route, tender, 'haul') ?? tenderBooking(s, route, contract).blocker;
    const hire = contract.risk >= RULES.protectionRequired ? hireCost(route, contract.risk) : 0;
    return [{ contract, blocker, hire, source: route.broker }];
  });
}

function directAccess(s, route) {
  const office = COMPANY_OFFICES[route.id];
  const onSite = office && docked(s, office.port);
  const nearPickup = office && (onSite || docked(s, route.from));
  const trusted = office && (s.reputation >= office.minimumRep || s.standingAt(route.to) >= office.minimumStanding);
  const urgent = shortage(s, route) >= reorder(route) / 2;
  return { office, onSite, nearPickup, trusted, urgent };
}

const callToken=(route,tender)=>'broker-'+route.id+'-'+tender.opened;
const called=(s,route,tender)=>Boolean(tender?.directCallDay&&(!tender.sentByRadio||heard(s,callToken(route,tender))));
function directOfficeBlocker(s, route, tender, access) {
  const { office, nearPickup, onSite, trusted, urgent } = access;
  if (!office || !nearPickup) return 'Contact the broker at its office or at the pickup port.';
  if (!trusted && !urgent && !tender?.directQuote) {
    return `The office deals directly at reputation ${office.minimumRep} or ${office.minimumStanding} standing at ${short(route.to)}. The public board is open to new carriers.`;
  }
  if (!onSite && !called(s,route,tender) && !tender?.directQuote) return 'Visit the company office to discuss this load.';
  return baseBlocker(s, route, tender, 'haul');
}

function brokerTerms(s){
  const {speaker,bonus}=bargain(s.activeCrew(),s.ship.captain);
  return {speaker,rate:COUNTER_RATE+bonus/100,bonus};
}

function directCounterBlocker(s, route, tender, access) {
  if (!access.urgent && !(access.trusted && s.stats.missionsSucceeded >= 3)) {
    return 'The broker pays extra for urgent cover or a trusted carrier with three completed jobs.';
  }
  if (routeState(s, route).competition.owner === 'company') return 'Your standing agreement sets the rate on this load.';
  const haul = makeContract(s, route, tender, 'haul');
  const payout = Math.round(haul.payout * brokerTerms(s).rate);
  return tenderBooking(s, route, { ...haul, payout }).blocker;
}

export function directWorkView(s) {
  const rows = [];
  for (const route of ROUTES) {
    if (!COMPANY_OFFICES[route.id]) continue;
    const { tender, receipt } = routeState(s, route);
    const access = directAccess(s, route);
    const call = tender?.phase === 'open' && called(s,route,tender) && s.day <= tender.closes;
    if (!access.onSite && !(access.nearPickup && (call || (tender?.phase === 'open' && tender.directQuote && s.day <= tender.closes)))) continue;
    const { office, trusted, urgent, onSite } = access;
    const available = activeRoute(s, route) && tender?.phase === 'open' && s.day <= tender.closes;
    const unavailable = tender?.phase === 'carrier' ? `${tender.carrier} is hauling this load. Expected at ${short(route.to)} on day ${tender.due}.`
      : tender?.phase === 'player' ? 'This load is already underway with your company.'
      : tender?.phase === 'waiting' ? 'The broker is looking for another carrier.' : 'No load is open for direct booking.';
    const blocker = available ? directOfficeBlocker(s, route, tender, access) : unavailable;
    const contract = available ? makeContract(s, route, tender, 'haul') : null;
    const quote = available ? tender.directQuote ?? null : null;
    const atPickup = docked(s, route.from);
    const preparation = quote && atPickup && !blocker ? prepareTender(s, contract.id, null, true) : null;
    const protectedPreparation = quote && atPickup && !blocker && contract.risk >= RULES.protectionRequired
      ? prepareTender(s, contract.id, 'hired', true) : null;
    const terms=brokerTerms(s);
    rows.push({speaker:terms.speaker?.name,rate:terms.rate,bonus:terms.bonus,id: route.id, opened: available ? tender.opened : null, broker: route.broker, contact: office.contact, pickup: route.from, destination: route.to,
      trusted, urgent, onSite, callDay: call ? tender.directCallDay : null, contract, quote, receipt, atPickup, blocker,
      counterBlocker: !blocker && !quote ? directCounterBlocker(s, route, tender, access) : null,
      bookingBlocker: preparation?.blocker ?? null,
      protectedBooking: protectedPreparation ? { blocker: protectedPreparation.blocker, cost: protectedPreparation.cost } : null });
  }
  return rows;
}

export function negotiateDirect(s, id, opened, ask) {
  const guard = s.guard();
  if (guard) return guard;
  const route = Object.hasOwn(byId, id) && byId[id];
  if (!route || !COMPANY_OFFICES[id] || !activeRoute(s, route) || !['listed', 'counter'].includes(ask)) {
    return s.say('That broker is unavailable.', false);
  }
  const { tender } = routeState(s, route);
  if (tender?.opened !== opened) return s.say('The broker has moved on from that load.', false);
  const access = directAccess(s, route);
  const blocker = directOfficeBlocker(s, route, tender, access) ?? (tender.directQuote ? 'You already agreed terms for this load.' : null);
  if (blocker) return s.say(blocker, false);
  const haul = makeContract(s, route, tender, 'haul');
  const counter = ask === 'counter';
  const terms=brokerTerms(s);
  const fee = Math.round(haul.payout * (counter ? terms.rate : 1));
  const refusal = counter ? directCounterBlocker(s, route, tender, access) : tenderBooking(s, route, haul).blocker;
  if (refusal) return s.say(refusal, false);
  const depositRate = counter ? haul.depositRate : 0.35;
  tender.directQuote = { day: s.day, fee, depositRate };
  if(terms.speaker)practiseTrade(terms.speaker,'negotiation',counter?12:6);
  return s.say(`${route.broker} agreed to ${money(fee)} with ${Math.round(depositRate * 100)}% paid on departure. Load at ${short(route.from)} by day ${tender.closes}.`);
}

function callCarrier(s, route) {
  if (!COMPANY_OFFICES[route.id] || s.guard() || s.ship.activeContract) return;
  const { tender } = routeState(s, route);
  const access = directAccess(s, route);
  if (!access.nearPickup || !tender || tender.directQuote || tender.directCallDay || (!access.urgent && !access.trusted)) return;
  if (baseBlocker(s, route, tender, 'haul') || tenderBooking(s, route, makeContract(s, route, tender, 'haul')).blocker) return;
  tender.directCallDay = s.day;
  if(s.comms.enabled)tender.sentByRadio=true;
  sendDispatch(s,access.office.port,`${COMPANY_OFFICES[route.id].contact} called from ${route.broker}. ${access.urgent ? 'They need a ship quickly.' : 'They want to discuss a load with you.'} Pickup at ${short(route.from)} by day ${tender.closes}.`,
    callToken(route,tender),false,{kind:'Contract',sender:access.office.contact,...signature({name:access.office.contact}),source:access.office.port,expires:tender.closes,urgent:access.urgent});
}

export function prepareTender(s, id, requestedSupport = null, direct = false) {
  const match = matchContract(id);
  const route = match && byId[match[1]];
  if (!route || !activeRoute(s, route)) return { blocker: 'This tender is unavailable.' };
  const tender = routeState(s, route).tender;
  const role = match[3];
  if (!tender || manifestId(route, tender, role) !== id) return { blocker: 'This tender has closed.' };
  const contract = makeContract(s, route, tender, role);
  if (direct) {
    const quote = role === 'haul' && tender.directQuote;
    if (!quote) return { blocker: 'Agree on direct terms with the broker first.' };
    Object.assign(contract, { payout: quote.fee, depositRate: quote.depositRate, description: `${route.broker}, direct booking. ${contract.description}` });
  }
  const support = requestedSupport || null;
  const cost = support === 'hired' ? hireCost(route, contract.risk) : 0;
  const fleet = support && support !== 'hired' ? escortOptions(s, route, contract).find(({ id }) => id === support) : null;
  const days = fleet?.plan.days ?? s.voyageDaysFor(route.to, contract.durationDays);
  const provisioning = s.getProvisionQuote(route.to, days, { [route.good]: route.qty });
  const flagshipLoading = provisioning ? provisioning.cost + Math.max(0, provisioning.fuel - s.ship.fuel) * s.fuelPriceAt(route.from) : 0;
  const oreEscort = s.mining.hand?.hired ? s.getMiningEscortQuote(route.to, days)?.fee ?? 0 : 0;
  const plan = planBooking(s, route, contract.risk, contract, days);
  const provider = cost ? Competition.escortFirm(s, route, routeState(s, route), null, contract.risk, days, cost) : null;
  const blocker = baseBlocker(s, route, tender, role)
    ?? (role === 'escort' && (support || contract.risk < RULES.escortAt) ? 'The broker has no escort slot open.' : null)
    ?? plan.blocker
    ?? (role === 'haul' && contract.risk >= RULES.protectionRequired && !support ? 'The broker requires an escort on this route.' : null)
    ?? (cost && route.frontier && !provider ? 'No escort company can cover the passage.' : null)
    ?? (support && support !== 'hired' && !fleet ? 'That escort must be ready at the pickup port.' : null)
    ?? (support && s.company.cash < cost + (fleet ? fleet.plan.cost + fleet.provisions : 0) + oreEscort + flagshipLoading
      + (oreEscort || provisioning ? tollFor(s, contract.origin, route.to) : 0) ? 'The account cannot cover escort and voyage loading.' : null)
    ?? s.getContractBlocker(contract)
    ?? ((fleet || provisioning) && s.getLaunchBlocker(s.getVoyageFuel(days), route.to, days, provisioning));
  return { route, tender, contract, support, cost, fleet, provider, booking: plan.booking, days, provisioning, blocker };
}

function report(s, text, tone = 'info') {
  Reach.news(s, text, tone);
  s.log(text);
}

function loadShipment(s, route, booking) {
  const { accounts } = routeState(s, route);
  Accounts.commitBooking(accounts, booking);
  Accounts.supplierCashflow(accounts, route, booking.cargo);
  stockRow(s, route.from, route.good).stock -= route.qty;
}

export function loadTender(s, { route, booking }) {
  loadShipment(s, route, booking);
}

export function departTender(s, choice, days) {
  const { route, tender, contract, support, cost, fleet, provider, booking } = choice;
  const role = contract.id.endsWith('-escort') ? 'escort' : 'haul';
  const state = routeState(s, route);
  see(s, route.from);
  if (cost) {
    s.company.cash -= cost;
    bookFlagshipFinance(s, { otherExpense: cost });
    Competition.hireEscort(s, state, provider);
    if (provider) tender.escort = provider.name;
  }
  if (fleet) {
    const entry = s.getFleetShip(fleet.id);
    Fleet.operatingSpend(s, entry, fleet.provisions, 'otherExpense');
    Fleet.launchFleetLeg(s, entry, fleet.plan);
    tender.escort = fleet.name;
  }
  Object.assign(tender, { phase: 'player', departed: s.day, due: s.day + days, risk: contract.risk, role,
    units: route.qty, carrier: role === 'escort' ? Competition.firmName(route, booking.carrierAccount, state.competition) : s.ship.name, protection: support, booking });
  if (role === 'haul' && state.competition.owner === 'company') tender.term = state.competition.expiry;
}

export function protectionBonus(s, contract) {
  const match = matchContract(contract?.id);
  const tender = match && s.demand?.[match[1]]?.tender;
  if (!tender || tender.phase !== 'player' || !tender.protection || tender.opened !== Number(match[2])) return 0;
  if (tender.protection === 'hired') return HIRED_ESCORT_BONUS;
  const ship = s.getFleetShip(tender.protection)?.ship;
  if (!ship) return 0;
  const together = ship.travelPlan?.to === contract.destination && ship.travelPlan.daysRemaining <= (s.ship.travelPlan?.daysRemaining ?? 0) + 1;
  return together || (!ship.travelPlan && ship.location === contract.destination) ? 18 : 4;
}

function settle(s, route, tender, result, playerPaid = 0) {
  const state = routeState(s, route);
  const units = result === 'delivered' ? tender.units : result === 'partial' ? Math.floor(tender.units / 2) : 0;
  if (units) receiveStock(s, route.to, route.good, units);
  const carrier = tender.carrier ?? carrierOf(s, route) ?? 'The broker';
  const payment = Accounts.settleBooking(state.accounts, tender.booking, result, playerPaid);
  state.receipt = { day: s.day, result, units, carrier, ...payment };
  if (tender.escort) state.receipt.escort = tender.escort;
  if (tender.detour) state.receipt.detour = tender.detour;
  if (tender.trial) state.receipt.trial = true;
  if (tender.booking?.carrierAccount) Competition.recordFreight(s, state, tender.booking.carrierAccount, payment.carrierNet, result);
  if (tender.phase === 'player' && tender.role === 'haul') {
    const onTime = result === 'delivered' && s.day <= tender.due;
    Competition.recordCompanyHaul(state.competition, onTime, tender.term === state.competition.expiry);
    if (tender.shipId && state.assignment?.shipId === tender.shipId) {
      const ledger = state.assignment;
      ledger.units += units;
      if (onTime) ledger.onTime += 1;
      else if (result === 'delivered') ledger.late += 1;
      else if (result === 'partial') ledger.partial += 1;
      else ledger.lost += 1;
    }
  }
  state.tender = null;
  state.lowDays = 0;
  state.retry = s.day + (route.service?.retryDays ?? RULES.retryDays);
  const text = units ? `${carrier} delivered ${units} units of ${GOODS_NAME(route.good)} to ${short(route.to)}.`
    : `${carrier} ${result === 'missed' ? 'missed its pickup window' : 'lost the shipment'} to ${short(route.to)}. The shortage continues.`;
  report(s, text, units ? 'good' : 'bad');
}

export function seizeShipment(s,route,tender){
  if(routeState(s,route).tender!==tender||tender.phase!=='carrier'||tender.due<=s.day)return false;
  settle(s,route,tender,'lost');
  return true;
}

export function finishTender(s, contract, result, paid, entry = null) {
  const match = matchContract(contract.id);
  const route = match && byId[match[1]];
  if (!route) return;
  const tender = routeState(s, route).tender;
  if (tender?.phase !== 'player' || (tender.shipId ?? null) !== (entry?.id ?? null)
    || manifestId(route, tender, tender.role) !== contract.id) return;
  settle(s, route, tender, result === 'SUCCESS' ? 'delivered' : result === 'PARTIAL' ? 'partial' : 'lost', paid);
  if (s.ship.location === route.to) see(s, route.to);
}

function laneOrStockBlocker(s, route) {
  if (Reach.conditionsOnLane(s, route.from, route.to).some(({ type }) => CONDITIONS[type].closed)) return 'The carrier is waiting for the lane to reopen.';
  if (stockRow(s, route.from, route.good).stock < route.qty) return 'The carrier is waiting for supplier stock.';
  return null;
}

function rivalBlocker(s, route) {
  return laneOrStockBlocker(s, route) ?? tenderBooking(s, route).blocker;
}

function savedDiversion(route, raw) {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > 6 || raw.at(-1)?.port !== route.to) return null;
  const seen = new Set([route.from]);
  let from = route.from;
  for (const leg of raw) {
    if (!leg || seen.has(leg.port) || !systemById[from].connectedSystems.includes(leg.port)
      || !Number.isInteger(leg.days) || leg.days < 1 || leg.days > 15) return null;
    seen.add(leg.port);
    from = leg.port;
  }
  return raw.map(({ port, days }) => ({ port, days }));
}

function patrolResponse(s, route, state, booking, days, risk, tariff) {
  const key = booking.carrierAccount;
  const spare = Math.min(state.accounts[key] - booking.carrierCost, booking.carrierFee - booking.carrierCost - 1);
  const contested = risk + 20;
  const escort = Competition.escortFirm(s, route, state, key, contested, days, hireCost(route, contested));
  const region = systemById[route.from].region;
  const course = Fleet.fleetCourse(route.from, route.to, (a, b) => systemById[b].region === region
    && Reach.laneOpen(s, a, b) && !watchedPassage(s, a, b));
  const path = savedDiversion(route, course?.map((port, index) => {
    const from = course[index - 1] ?? route.from;
    return { port, days: laneDays(systemById[from], systemById[port]) + Reach.travelDelay(s, from, port) };
  }));
  const duration = path?.reduce((sum, leg) => sum + leg.days, 0) ?? days;
  const cost = path ? Math.max(0, duration - days) * (520 + 6 * s.fuelPriceAt(route.from)) + (path.length - 1) * 380 : Infinity;
  const expectedToll = tariff.willDemand && tariff.fee <= spare ? tariff.fee : Math.round(booking.carrierFee * 0.22);
  const affordEscort = escort && escort.fee <= spare && escort.fee <= expectedToll;
  if (cost <= spare && cost <= Math.min(expectedToll, affordEscort ? escort.fee : Infinity)) return { path, cost, duration };
  return affordEscort ? { escort, cost: escort.fee, duration: days } : null;
}

function dispatchRival(s, route, tender, incumbent = null) {
  if (laneOrStockBlocker(s, route)) return false;
  const risk = riskOf(s, route);
  const days = laneDuration(route) + Reach.travelDelay(s, route.from, route.to);
  const state = routeState(s, route);
  const patrol = patrolTerms(s, route, 0);
  const { booking, carrierFailed, trial, escort } = planBooking(s, route, risk, null, days, incumbent, Boolean(patrol));
  if (!booking) {
    if (incumbent && carrierFailed) Competition.missedPickup(state.competition, incumbent);
    return false;
  }
  const response = patrol && patrolResponse(s, route, state, booking, days, risk, patrolTerms(s, route, booking.carrierFee));
  booking.carrierCost += response?.cost ?? 0;
  loadShipment(s, route, booking);
  if (docked(s, route.from)) see(s, route.from);
  const carrier = Competition.firmName(route, booking.carrierAccount, state.competition);
  const hiresEscort = patrol ? Boolean(response?.escort) : risk >= RULES.escortAt;
  if (hiresEscort) {
    const guard = response?.escort ?? escort;
    Competition.hireEscort(s, state, guard);
    if (guard) tender.escort = guard.name;
  }
  if (response?.path) {
    tender.detour = response.path;
    recordDiversion(s, route, carrier, response.path, response.cost);
  }
  const protection = response?.path ? null : collectProtection(s, route, state, booking, carrier, hiresEscort);
  Object.assign(tender, { phase: 'carrier', carrier, departed: s.day, due: s.day + (response?.duration ?? days), risk: Math.min(100, risk + (protection?.risk ?? 0)), units: route.qty,
    role: 'haul', protection: hiresEscort ? 'hired' : null, booking });
  if (trial) tender.trial = true;
  delete tender.since;
  report(s, `${carrier}${trial ? ' won a trial load and' : ''} departed ${short(route.from)} for ${short(route.to)} with ${route.qty} units of ${GOODS_NAME(route.good)}${tender.escort ? ` under escort by ${tender.escort}` : hiresEscort ? ' under escort' : ''}.`);
  return true;
}

export function passTender(s, id, opened = null) {
  const guard = s.guard();
  if (guard) return guard;
  const route = Object.hasOwn(byId, id) && byId[id];
  const tender = route && routeState(s, route).tender;
  if (!route) return s.say('This tender is unavailable.', false);
  if (opened !== null && (tender?.opened !== opened || directOfficeBlocker(s, route, tender, directAccess(s, route)))) {
    return s.say('That direct offer has already moved on.', false);
  }
  const blocker = passBlocker(s, route, tender);
  if (blocker) return s.say(blocker, false);
  missedCompanyLoad(s, route, tender);
  Object.assign(tender, { phase: 'waiting', since: s.day });
  const departed = dispatchRival(s, route, tender);
  return s.say(departed ? `You passed. ${tender.carrier} took the shipment.` : `You passed. ${rivalBlocker(s, route)}`);
}

function tenderFundingBlocker(s, route, tender) {
  const haul = makeContract(s, route, tender, 'haul');
  if (tenderBooking(s, route, haul).booking || tenderBooking(s, route).booking) return null;
  if (haul.risk >= RULES.escortAt && tenderBooking(s, route, makeContract(s, route, tender, 'escort')).booking) return null;
  return 'The broker is short of funds for another shipment.';
}

function missedCompanyLoad(s, route, tender) {
  const { competition } = routeState(s, route);
  if (competition.owner === 'company' && !laneOrStockBlocker(s, route) && tenderBooking(s, route, makeContract(s, route, tender, 'haul')).booking) {
    Competition.recordCompanyHaul(competition, false, true);
    const assignment = routeState(s, route).assignment;
    if (assignment && !assignment.stopping) assignment.missed += 1;
  }
}

export function bidDemandRoute(s, id, terms) {
  const guard = s.guard();
  if (guard) return guard;
  const route = Object.hasOwn(byId, id) && byId[id];
  if (!route || !activeRoute(s, route)) return s.say('This route is unavailable.', false);
  const state = routeState(s, route);
  const result = Competition.placeBid(s, route, state, terms, marketTerms(s, route));
  if (result.ok && terms === 'release' && state.assignment) endAssignment(s, route, 'First call was released.');
  return result;
}

const costKeys = ['wages', 'fuel', 'fees', 'repair', 'otherExpense'];

function loadAssignment(raw, day, closed = false) {
  if (!raw || !/^FS-\d+$/.test(raw.shipId) || !validDay(raw.started) || raw.started > day) return null;
  if (closed && (!validDay(raw.ended) || raw.ended < raw.started || raw.ended > day)) return null;
  const positive = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const ledger = {
    shipId: raw.shipId, name: typeof raw.name === 'string' ? raw.name.slice(0, 80) : 'Freighter',
    started: raw.started, openingFuel: positive(raw.openingFuel), fuelPrice: positive(raw.fuelPrice),
    income: positive(raw.income), costs: Object.fromEntries(costKeys.map((key) => [key, positive(raw.costs?.[key])])),
    onTime: positive(raw.onTime), late: positive(raw.late), partial: positive(raw.partial),
    lost: positive(raw.lost), missed: positive(raw.missed), units: positive(raw.units),
    stopping: raw.stopping === true,
    stopReason: typeof raw.stopReason === 'string' ? raw.stopReason.slice(0, 120) : null
  };
  if (closed) Object.assign(ledger, { ended: raw.ended, closingFuel: positive(raw.closingFuel), reason: String(raw.reason ?? '').slice(0, 120) });
  return ledger;
}

export function fleetAssignment(s, entry) {
  return entry && ROUTES.find((route) => routeState(s, route)?.assignment?.shipId === entry.id);
}

export function recordFleetCost(s, entry, key, amount) {
  const route = fleetAssignment(s, entry);
  if (!route) return;
  const { costs } = routeState(s, route).assignment;
  costs[Object.hasOwn(costs, key) ? key : 'otherExpense'] += amount;
}

export function recordFleetIncome(s, entry, amount) {
  const route = fleetAssignment(s, entry);
  if (route) routeState(s, route).assignment.income += amount;
}

function assignmentBlocker(s, route, entry, { bidding = false } = {}) {
  if (!bidding && routeState(s, route).competition.owner !== 'company') return 'Win first call on this lane before assigning a ship.';
  if (routeState(s, route).assignment) return 'A ship is already assigned to this route.';
  if (!entry) return 'Add a second ship at a shipyard first.';
  if (smallCraftOf(entry.ship)) return 'This route requires a freighter.';
  if (s.taskFleetFor(entry.id)) return 'Remove the ship from its fleet first.';
  if (s.getOtherRegularDuty(entry.id) || s.getMiningAssignment(entry.id) || s.getSurveyAssignment(entry.id)) return 'This ship already has a regular assignment.';
  if (entry.ship.travelPlan || entry.ship.activeContract || entry.rescue) return 'Wait for this ship to dock.';
  if (!entry.ship.captain?.isFit) return 'Appoint a fit captain first.';
  const view = Fleet.fleetView(s, entry);
  if (view.getCargoCapacity() < route.qty) return `This ship needs space for ${route.qty} units.`;
  if (view.activeCrew().length < Math.max(2, entry.ship.minCrew) && entry.orders.staffing === 'manual') return 'Hire the required crew or let the captain recruit.';
  if (!Fleet.fleetCourse(entry.ship.location, route.from, (a, b) => Fleet.fleetLaneOpen(s, entry.ship, a, b))) return 'No open course to the pickup under current gate and border rules.';
  return null;
}

function endAssignment(s, route, reason) {
  const state = routeState(s, route);
  const ledger = state.assignment;
  const entry = Fleet.getFleetShip(s, ledger.shipId);
  if (entry?.ship.travelPlan) {
    ledger.stopping = true;
    ledger.stopReason ??= reason;
    return false;
  }
  if (entry) Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
  state.lastAssignment = { ...ledger, ended: s.day, closingFuel: entry?.ship.fuel ?? 0, reason };
  state.assignment = null;
  report(s, `${entry?.ship.name ?? ledger.name} ended its freight assignment to ${short(route.to)}. ${reason}`);
  return true;
}

export function setAssignment(s, id, shipId) {
  const guard = s.guard();
  if (guard) return guard;
  const route = Object.hasOwn(byId, id) && byId[id];
  if (!route || !activeRoute(s, route)) return s.say('This supply lane is unavailable.', false);
  const state = routeState(s, route);
  if (shipId === 'end') {
    if (!state.assignment) return s.say('No ship is assigned to this lane.', false);
    const ended = endAssignment(s, route, 'Assignment ended by the company.');
    return s.say(ended ? 'Assignment ended. The ship is holding.' : 'The ship will hold after its current voyage.');
  }
  const entry = Fleet.getFleetShip(s, shipId);
  const why = assignmentBlocker(s, route, entry);
  if (why) return s.say(why, false);
  state.assignment = loadAssignment({
    shipId: entry.id, name: entry.ship.name, started: s.day,
    openingFuel: Math.round(entry.ship.fuel), fuelPrice: s.fuelPriceAt(entry.ship.location)
  }, s.day);
  Object.assign(entry.orders, { hold: false, sendTo: null, dispatch: null });
  entry.jobOffers = [];
  return s.say(`${entry.ship.name} is assigned to ${short(route.from)} → ${short(route.to)}. The captain checks for freight on the way back when authorized.`);
}

export function officeBidQuote(s, routeId, entryId) {
  const route = Object.hasOwn(byId, routeId) ? byId[routeId] : null;
  const entry = Fleet.getFleetShip(s, entryId);
  if (!route || !activeRoute(s, route)) return { blocker: 'The route is unavailable.' };
  const state = routeState(s, route);
  if (state.competition.owner === 'company') return { blocker: 'First call already held by the company.' };
  const blocked = assignmentBlocker(s, route, entry, { bidding: true });
  if (blocked) return { blocker: blocked };
  if (entry.ship.location !== route.from) return { blocker: 'Hold the nominated freighter at pickup.' };
  if (state.tender && ['player', 'carrier'].includes(state.tender.phase)) return { blocker: 'Waiting for the current booking to settle.' };
  const market = marketTerms(s, route);
  const competition = Competition.competitionView(s, route, state, market);
  if (competition.blocker) return { blocker: competition.blocker };
  const bid = competition.bids.filter(({ reason, fundingBlocker }) => !reason && !fundingBlocker)
    .sort((a, b) => b.fee - a.fee)[0];
  if (!bid) return { blocker: 'No winning rate within the broker’s budget.' };
  const view = Fleet.fleetView(s, entry);
  const cargo = makeContract(s, route, { opened: s.day, closes: s.day + 1 }, 'haul');
  const refusal = jobBlocker(entry.crew, 'Freight') ?? safetyBlocker(entry.crew, entry.ship, cargo, s.day);
  if (refusal) return { blocker: refusal };
  if (view.activeCrew().length < 2 || Object.entries(cargo.requires ?? {}).some(([key, need]) => (entry.ship.compartments[key] ?? 0) < need))
    return { blocker: 'The freighter needs crew and working cargo systems.' };
  const out = view.voyageDaysFor(route.to, laneDuration(route));
  const back = view.getVoyageDays(laneDuration(route)) + Reach.travelDelay(s, route.to, route.from);
  const coverage = cargo.risk >= RULES.protectionRequired ? hireCost(route, cargo.risk) : 0;
  const provider = coverage && route.frontier ? Competition.escortFirm(s, route, state, null, cargo.risk, out, coverage) : true;
  if (!provider) return { blocker: 'No escort company can cover the passage.' };
  const requiredFuel = route.frontier ? view.getVoyageFuel(back + 2) : 0;
  const plan = Fleet.planFleetLeg(s, entry, route.to, laneDuration(route), out, { requiredFuel, extraCost: coverage, frontier: Boolean(route.frontier),
    reservedStores: { [route.good]: route.qty } });
  if (plan.blocker) return { blocker: plan.blocker };
  const reservePrice = s.fuelPriceAt(route.frontier ? route.from : route.to);
  const fuel = view.getVoyageFuel(out) * s.fuelPriceAt(route.from) + view.getVoyageFuel(back) * reservePrice;
  const wages = Fleet.crewPay(s, entry) * (out + back + 1);
  const fees = tollFor(s, route.from, route.to, entry.ship) + tollFor(s, route.to, route.from, entry.ship)
    + s.getFleetDockFee(route.from) + s.getFleetDockFee(route.to);
  const provisions = route.frontier ? Math.ceil(entry.crew.length / 4) * (out + back + 2) * 65 : 0;
  const chance = Math.min(96, view.getSuccessChance(cargo) + (coverage ? 13 : 0));
  const partial = Math.min(20, 100 - chance);
  const advance = 100 - chance - partial;
  const expected = bid.fee * (chance + partial * 0.55 + advance * cargo.depositRate) / 100;
  const net = Math.round(expected - fuel - wages - fees - coverage - provisions - (plan.stores?.cost ?? 0));
  return { net, chance, days: out + back + 1, departure: plan.cost + coverage + provisions, fee: bid.fee, broker: route.broker,
    launch: () => {
      const result = bidDemandRoute(s, route.id, bid.terms);
      if (!result.ok || state.competition.owner !== 'company') return result;
      return setAssignment(s, route.id, entry.id);
    } };
}

export function finishAssignmentVoyage(s, entry) {
  const route = fleetAssignment(s, entry);
  if (!route) return;
  const { assignment } = routeState(s, route);
  if (assignment.stopping) endAssignment(s, route, assignment.stopReason ?? 'Assignment ended by the company.');
}

function planAssignedLeg(s, route, entry) {
  const state = routeState(s, route);
  const { ship } = entry;
  if (state.assignment.stopping) return { blocker: 'Holding after the current voyage.' };
  if (state.competition.owner !== 'company') return { blocker: 'The company no longer holds first call.' };
  if (ship.travelPlan) {
    const { to, daysRemaining } = ship.travelPlan;
    return { blocker: `${ship.activeContract ? 'Hauling to' : 'Flying empty to'} ${short(to)} · ${daysRemaining} day(s).` };
  }
  const work = Fleet.workBlocker(s, entry);
  if (work) return { blocker: work };
  if (route.frontier && ship.location === route.to) return frontierReturnQuote(s, entry);
  if (ship.location !== route.from) {
    const hop = Fleet.nextHop(ship.location, route.from, (a, b) => Fleet.fleetLaneOpen(s, ship, a, b));
    if (!hop) return { blocker: 'Waiting for an open course to pickup.' };
    const plan = Fleet.planFleetLeg(s, entry, hop, laneDays(systemById[ship.location], systemById[hop]), null, { reserveDays: 2 });
    return checkFunds(s, plan, 0);
  }
  const { tender } = state;
  if (!tender || tender.phase !== 'open') return { blocker: tender ? 'Another shipment is underway.' : 'Waiting for the broker to post a funded load.' };
  const why = baseBlocker(s, route, tender, 'haul');
  if (why) return { blocker: why };
  const contract = makeContract(s, route, tender, 'haul');
  const refusal = safetyBlocker(entry.crew, ship, contract, s.day);
  if (refusal) return { blocker: refusal };
  if (Fleet.fleetView(s, entry).getCargoCapacity() < route.qty) return { blocker: `Needs space for ${route.qty} units.` };
  if (entry.crew.filter((c) => c.isFit).length < 2) return { blocker: 'Needs two fit crew to take the load.' };
  const escortCost = contract.risk >= RULES.protectionRequired ? hireCost(route, contract.risk) : 0;
  const view = Fleet.fleetView(s, entry);
  const frontier = Boolean(route.frontier);
  const homeDays = frontier ? view.getVoyageDays(laneDuration(route)) + Reach.travelDelay(s, route.to, route.from) : 0;
  const requiredFuel = homeDays ? view.getVoyageFuel(homeDays) : 0;
  const provisions = homeDays ? Math.ceil(entry.crew.length / 4) * (view.voyageDaysFor(route.to, contract.durationDays) + homeDays + 2) * 65 : 0;
  const plan = Fleet.planFleetLeg(s, entry, route.to, contract.durationDays, null, { extraCost: escortCost + provisions, reserveDays: 2, requiredFuel, frontier,
    reservedStores: { [route.good]: route.qty } });
  const funded = checkFunds(s, plan, escortCost + provisions);
  if (funded.blocker) return funded;
  const { booking, blocker } = planBooking(s, route, contract.risk, contract, plan.days);
  const escort = escortCost ? Competition.escortFirm(s, route, state, null, contract.risk, plan.days, escortCost) : null;
  const availability = route.frontier && escortCost && !escort ? 'No escort company can cover the passage.' : null;
  return { ...funded, blocker: blocker ?? availability, contract, tender, booking, escortCost, escort, provisions };
}

function checkFunds(s, plan, escortCost) {
  const blocker = plan.blocker ?? (plan.cost + escortCost > Math.max(0, s.company.cash + DIFFICULTIES[s.difficulty].creditLimit)
    ? 'The company account cannot cover departure.' : null);
  return { ...plan, blocker };
}

export function dispatchAssigned(s, route, entry) {
  const plan = planAssignedLeg(s, route, entry);
  if (plan.blocker) return;
  const { contract, booking, tender, escortCost, escort, provisions } = plan;
  if (!contract) {
    Fleet.launchFleetLeg(s, entry, plan);
    if (Fleet.bookOnWay(s, entry)) return;
    Fleet.report(s, entry, `Flying empty to ${short(plan.to)} for the ${short(route.to)} freight route.`, false);
    return;
  }
  const state = routeState(s, route);
  loadShipment(s, route, booking);
  if (docked(s, route.from)) see(s, route.from);
  if (escort) {
    Competition.hireEscort(s, state, escort);
    tender.escort = escort.name;
  }
  Object.assign(tender, { phase: 'player', shipId: entry.id, carrier: entry.ship.name,
    departed: s.day, due: s.day + plan.days, risk: contract.risk, units: route.qty, role: 'haul',
    protection: escortCost ? 'hired' : null, booking, term: state.competition.expiry });
  Fleet.operatingSpend(s, entry, provisions ?? 0, 'otherExpense');
  Fleet.launchDemandFreight(s, entry, plan, contract, escortCost);
  report(s, `${entry.ship.name} loaded ${route.qty} units of ${GOODS_NAME(route.good)} for ${short(route.to)}. Expected day ${tender.due}.`);
}

export function assignmentStatus(s, entry) {
  const route = fleetAssignment(s, entry);
  return route ? planAssignedLeg(s, route, entry).blocker ?? `Ready for the ${short(route.to)} freight route.` : null;
}

function assignmentView(s, route, state) {
  const { assignment, lastAssignment } = state;
  const entry = assignment && Fleet.getFleetShip(s, assignment.shipId);
  const accounts = (ledger, fuel) => {
    if (!ledger) return null;
    const costs = Object.values(ledger.costs).reduce((sum, amount) => sum + amount, 0);
    const cash = ledger.income - costs;
    return { ...ledger, cash, operating: cash + Math.round((fuel - ledger.openingFuel) * ledger.fuelPrice) };
  };
  return {
    current: entry && { ...accounts(assignment, entry.ship.fuel), name: entry.ship.name,
      status: planAssignedLeg(s, route, entry).blocker ?? (entry.ship.location === route.from ? 'Ready to load on the next day.' : 'Ready to sail toward pickup.') },
    previous: lastAssignment && accounts(lastAssignment, lastAssignment.closingFuel),
    candidates: state.competition.owner === 'company' && !assignment
      ? s.fleet.map((entry) => ({ id: entry.id, name: entry.ship.name, blocker: assignmentBlocker(s, route, entry) })) : []
  };
}

const productionCost = (route) => Math.ceil(GOODS[route.good].base * 0.56);

function produceSupplies(s, route, state) {
  const { accounts, inputs } = state;
  const supplier = stockRow(s, route.from, route.good);
  const cost = productionCost(route);
  const space = Math.max(0, normalStock(route.from, route.good) - supplier.stock);
  const base = Math.min(route.produce, Math.floor(accounts.supplier / cost), space);
  const extra = inputs.stock > 0 ? Math.max(0, Math.min(3, space - base, Math.floor(inputCash(route, state) / cost) - base)) : 0;
  const units = base + extra;
  if (!units) return;
  if (extra) {
    inputs.stock -= 1;
    inputs.added += extra;
  }
  Accounts.supplierCashflow(accounts, route, -units * cost);
  supplier.stock += units;
  if (docked(s, route.from)) see(s, route.from);
}

function connectionDay(s, route, state) {
  const { inputs } = state;
  if (inputs.shipment) {
    if (s.day >= inputs.shipment.due) {
      const { units, carrier } = inputs.shipment;
      inputs.stock += units;
      inputs.receipt = { day: s.day, units, carrier };
      inputs.shipment = null;
      report(s, `${carrier} delivered ${units} units of ${GOODS_NAME(CONNECTIONS[route.id].good)} to ${short(route.from)} for its ${GOODS_NAME(route.good)} works.`, 'good');
    }
    return;
  }
  if (inputRoom(inputs) < dispatchLot || inputs.stock > 5) return;
  const link = CONNECTIONS[route.id];
  const source = byId[link.source];
  if (!activeRoute(s, source)) return;
  const from = source.to;
  const sourceState = routeState(s, source);
  const exportStock = stockRow(s, from, link.good);
  if (sourceState.inputs.exports < dispatchLot || exportStock.stock < dispatchLot) return;
  // Independent carriers have their own gate licences and Tessaran permits.
  const stops = Fleet.fleetCourse(from, route.from, (a, b) => {
    const access = destinationAccess(s, a, b);
    return gateOnChart(s, gateBetween(a, b)) && (!access || systemById[b].region === 'tessaran-roads' && chartKnown(s, 'tessaran-roads'))
      && !Reach.conditionsOnLane(s, a, b).some(({ type }) => CONDITIONS[type].closed);
  });
  if (!stops) return;
  let days = 0;
  let transport = 0;
  stops.forEach((to, index) => {
    const start = index ? stops[index - 1] : from;
    const leg = laneDays(systemById[start], systemById[to]) + Reach.travelDelay(s, start, to);
    days += leg;
    // Consolidated freight pays for one part of the carrier's fuel, crew and gate tolls.
    transport += Math.ceil(leg * (Reach.fuelPriceOf(s, start) * 4 + 350) / 4) + (isGateLane(start, to) ? 350 : 0);
  });
  const purchase = quote(s, from, link.good, dispatchLot, 'buy').total;
  if (purchase + transport > inputCash(route, state)) return;
  Accounts.supplierCashflow(state.accounts, route, -purchase - transport);
  Accounts.receiveRevenue(sourceState.accounts, source, sourceState.tender?.booking, purchase, buyerEscrow(s, source.id));
  sourceState.inputs.exports -= dispatchLot;
  exportStock.stock -= dispatchLot;
  if (docked(s, from)) see(s, from);
  inputs.shipment = { units: dispatchLot, due: s.day + days, carrier: 'Gate Freight Pool' };
}

export function demandDay(s) {
  const active = ROUTES.filter((route) => activeRoute(s, route));
  for (const route of active) {
    const state = routeState(s, route);
    const tender = state.tender;
    const companyHauling = tender?.phase === 'player' && tender.term === state.competition.expiry;
    if (!route.frontier || state.station.opened) Competition.review(s, route, state, companyHauling, marketTerms(s, route));
    if (state.assignment) {
      if (!Fleet.getFleetShip(s, state.assignment.shipId)) endAssignment(s, route, 'Assigned ship unavailable.');
      else if (state.assignment.stopping) endAssignment(s, route, state.assignment.stopReason ?? 'Assignment ended by the company.');
      else if (state.competition.owner !== 'company') endAssignment(s, route, 'The broker reopened the route.');
    }
    if (CONNECTIONS[route.id]) connectionDay(s, route, state);
    produceSupplies(s, route, state);
    const stock = stockRow(s, route.to, route.good);
    if (route.frontier && !state.station.opened) {
      stock.stock = route.frontier.startingStock;
      state.station.opened = s.day;
      state.competition.bidDay = s.day + 18;
      state.competition.firms.primary.review = s.day + 14;
      report(s, 'Pivot Research Station is staffed. Its parts tenders load at Slag Hook.');
    }
    const used = Math.min(stock.stock, route.draw + (seasonOf(s, route)?.draw ?? 0));
    stock.stock -= used;
    if (route.frontier) {
      const { station, accounts } = state;
      if (used < route.draw) station.offline += 1;
      else {
        const before = accounts.cash;
        Accounts.receiveRevenue(accounts, route, tender?.booking, Math.min(station.research, used * route.incomePerUnit), buyerEscrow(s, route.id));
        station.research -= accounts.cash - before;
        station.workDays += 1;
      }
    } else if (used) {
      Accounts.receiveRevenue(state.accounts, route, tender?.booking, used * route.incomePerUnit, buyerEscrow(s, route.id));
      state.inputs.exports = Math.min(exportLimit, state.inputs.exports + used);
    }
    if (docked(s, route.to)) see(s, route.to);
    if (tender?.phase === 'player') continue;
    if (tender?.phase === 'carrier') {
      if (s.day < tender.due) continue;
      const seed = (s.rng.seed ^ Math.imul(tender.departed, 0x45d9f3b) ^ ROUTES.indexOf(route)) >>> 0;
      const chance = 96 - tender.risk * 0.32 + (tender.protection ? 12 : 0);
      const roll = new RNG(seed).int(1, 100);
      settle(s, route, tender, roll <= chance ? 'delivered' : roll <= chance + 12 ? 'partial' : 'lost');
    } else if (tender && stock.stock >= reorder(route)) {
      state.tender = null;
      state.lowDays = 0;
      report(s, `${route.broker} closed its tender after supplies recovered at ${short(route.to)}.`);
    } else if (tender?.phase === 'waiting' || (tender?.phase === 'open' && s.day > tender.closes)) {
      if (tender.phase === 'open') {
        missedCompanyLoad(s, route, tender);
        Object.assign(tender, { phase: 'waiting', since: s.day });
      }
      if (!dispatchRival(s, route, tender) && s.day >= tender.since + RULES.delayLimit) settle(s, route, tender, 'missed');
    } else if (tender?.phase === 'open' && tender.reserved && s.day >= tender.opened + RULES.priorityDays) {
      if (!incumbentWindow(s, route, tender) || !dispatchRival(s, route, tender, state.competition.owner)) delete tender.reserved;
    } else if (!tender && s.day >= state.retry) {
      state.lowDays = stock.stock < reorder(route) ? Math.min(RULES.lowDays, state.lowDays + 1) : 0;
      if (state.lowDays >= RULES.lowDays) {
        const open = { phase: 'open', opened: s.day, closes: s.day + offerDays(route) };
        if (tenderFundingBlocker(s, route, open)) continue;
        state.competition.offers += 1;
        if (state.competition.offers % 2 === 0) open.reserved = true;
        state.tender = open;
        report(s, `${route.broker} is short of ${GOODS_NAME(route.good)}. A tender is open at ${short(route.from)} through day ${state.tender.closes}.`);
      }
    }
    callCarrier(s, route);
  }
  Competition.investInBranches(s, active);
}

export function vestaBidView(s) {
  const route = byId.vesta;
  return Competition.competitionView(s, route, routeState(s, route), marketTerms(s, route));
}

export function demandView(s) {
  return ROUTES.filter((route) => activeRoute(s, route)).map((route) => {
    const state = routeState(s, route);
    const { tender, receipt, accounts, lowDays } = state;
    const assignment = assignmentView(s, route, state);
    const link = CONNECTIONS[route.id];
    const source = byId[link?.source];
    const connection = !source ? null : !source.chart || chartKnown(s, source.chart)
      ? { ...link, from: source.to, ...state.inputs } : { ...state.inputs, good: link.good };
    const stock = stockRow(s, route.to, route.good).stock;
    const risk = riskOf(s, route);
    const open = tender?.phase === 'open' ? tender : null;
    const haul = open ? makeContract(s, route, open, 'haul') : null;
    const escort = open && risk >= RULES.escortAt ? makeContract(s, route, open, 'escort') : null;
    const escortPlan = escort ? tenderBooking(s, route, escort) : null;
    const routeBlocker = open ? baseBlocker(s, route, open) : null;
    const atPickup = docked(s, route.from);
    const haulQuote = haul && atPickup ? s.getContractQuote(haul) : null;
    const hire = hireCost(route, risk);
    const hireBlocker = route.frontier && haul && !Competition.escortFirm(s, route, state, null, risk, haulQuote?.days ?? laneDuration(route), hire)
      ? 'No escort company can cover the passage.' : null;
    const season = seasonOf(s, route);
    return { ...route, connection, assignment, season, carrier: Competition.firmName(route, escortPlan?.booking?.carrierAccount, state.competition) ?? carrierOf(s, route), tender, receipt, stock, risk, shortage: shortage(s, route), atPickup, haul, escort,
      station: state.station, protectedOnly: risk >= RULES.protectionRequired, hire, hireBlocker, routeBlocker, passBlocker: open && passBlocker(s, route, open), haulQuote,
      competition: Competition.competitionView(s, route, state, marketTerms(s, route, risk)),
      funds: accounts.cash, patrolHeld: patrolEscrow(s, route.id), fundingBlocker: !tender && shortage(s, route) && lowDays >= RULES.lowDays ? tenderFundingBlocker(s, route, { opened: s.day, closes: s.day }) : null,
      pickupStock: stockRow(s, route.from, route.good).stock, supplierStalled: accounts.supplier < productionCost(route),
      pickupBlocker: tender?.phase === 'waiting' ? rivalBlocker(s, route) : null,
      haulBlocker: haul && (tenderBooking(s, route, haul).blocker ?? haulQuote?.blocker),
      escortBlocker: escort && (baseBlocker(s, route, open, 'escort') ?? escortPlan.blocker ?? (atPickup ? s.getContractBlocker(escort) : null)),
      escorts: haul && atPickup ? escortOptions(s, route, haul).map(({ id, name, plan, operating, homeDays }) => ({ id, name, cost: operating, outDays: plan.days, homeDays })) : [] };
  });
}

export function demandTraffic(s, view) {
  return view.filter(({ tender }) => tender?.phase === 'carrier' || (tender?.phase === 'player' && tender.role === 'escort'))
    .map(({ from, to, tender }) => {
      let elapsed = s.day - tender.departed + 0.5;
      for (const leg of tender.detour ?? [{ port: to, days: tender.due - tender.departed }]) {
        if (elapsed < leg.days || leg.port === to) return { from, to: leg.port, name: tender.carrier, progress: clamp(elapsed / leg.days, 0.04, 0.96) };
        elapsed -= leg.days;
        from = leg.port;
      }
    });
}

export function demandProblems(s) {
  const problems = ROUTES.flatMap((route) => {
    const { tender, accounts, competition, inputs } = routeState(s, route);
    if (inputs.stock < 0 || inputRoom(inputs) < 0 || inputs.exports < 0 || inputs.exports > exportLimit) {
      return [`Invalid input inventory on ${route.id} supply lane`];
    }
    const held = Accounts.maximumPlayerFee(tender?.booking?.playerFee ?? 0) + (tender?.booking?.carrierFee ?? 0);
    if (accounts.cash < 0 || accounts.cash + held + buyerEscrow(s, route.id) > route.reserve || accounts.supplier < 0 || accounts.supplier > route.reserve
      || CARRIER_KEYS.some((key) => !Number.isSafeInteger(accounts[key]) || accounts[key] < 0)) return [`Unbalanced accounts on ${route.id} supply lane`];
    if (competition.owner === 'company' && (!validDay(competition.expiry) || !Object.hasOwn(CARRIER_BIDS, competition.terms))) {
      return [`Invalid standing agreement on ${route.id}`];
    }
    if (tender?.phase === 'player' && (tender.shipId && tender.shipId !== routeState(s, route).assignment?.shipId
      || !matchesVoyage(s, route, tender, tender.role))) return [`No matching voyage for ${route.id} tender`];
    if (tender?.phase === 'carrier' && (!tender.units || tender.due <= tender.departed)) return [`Invalid carrier shipment on ${route.id}`];
    return [];
  });
  const id = matchContract(s.ship.activeContract?.id)?.[1];
  if (id && (s.demand[id]?.tender?.phase !== 'player' || s.demand[id].tender.shipId)) problems.push(`No matching tender for ${id} voyage`);
  for (const entry of s.fleet) {
    const routeId = matchContract(entry.ship.activeContract?.id)?.[1];
    if (routeId && s.demand[routeId]?.tender?.shipId !== entry.id) problems.push(`No matching tender for ${entry.id} on ${routeId}`);
  }
  return problems;
}
export function counterDemandBid(s, id) {
  const guard = s.guard();
  if (guard) return guard;
  const route = Object.hasOwn(byId, id) ? byId[id] : null;
  if (!route || !activeRoute(s, route)) return s.say('This supply lane is unavailable.', false);
  return Competition.authorizeCounter(s, route, routeState(s, route), marketTerms(s, route));
}

export function contestedRenewals(s) {
  if (s.campaignPace !== 'long') return [];
  return ROUTES.flatMap((route) => {
    const lane = routeState(s, route);
    const { owner, counterFloor, expiry } = lane.competition;
    if (owner !== 'company' || counterFloor !== null || expiry > s.day + 4 || !activeRoute(s, route)) return [];
    const bid = Competition.challenger(s, route, lane, marketTerms(s, route));
    return bid ? [{ id: route.id, port: route.to, expiry, lane: route.broker, name: bid.name, fee: bid.fee }] : [];
  });
}
