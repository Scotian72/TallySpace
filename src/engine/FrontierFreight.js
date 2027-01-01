import {colonyManifest,colonyArrival} from './SignalRaids.js';
import { creditWork } from './CompanyRecord.js';
import { serviceExperience } from './CrewCareer.js';
import { COMPANIES, COMPANY_BY_ID, COMPANY_CARRIERS } from '../data/companies.js';
import { COLONY_RULES } from '../data/frontierColony.js';
import { OUTPOST_RULES } from '../data/frontierOutpost.js';
import { FRONTIER_TENDERS as R } from '../data/frontierTenders.js';
import { VOYAGE_STORES } from '../data/shipOperations.js';
import { systemById, laneDays } from '../data/systems.js';
import { GOODS, STATION_TRADE } from '../data/trade.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { formatTallies } from '../currency.js';
import { freeMetal } from './ClaimWorks.js';
import { ORE_FIELDS } from '../data/mining.js';
import * as Blockade from './Blockade.js';
import { exportFloor } from './ResourcePlan.js';
import { reserveBalance } from './CashPlan.js';
import { creditTransfer } from './CompanyEconomy.js';
import { companyCanPost } from './CompanyMarket.js';
import { chartKnown } from './Contacts.js';
import { inputMarket, marketAllowance, marketCashflow, marketRoute, receivePlayerInputs } from './Demand.js';
import * as Fleet from './Fleet.js';
import * as Backhaul from './FreightBackhaul.js';
import { record } from './FrontierAccounts.js';
import { commerceView } from './FrontierCommerce.js';
import { availableCash, cashReport, heldCash, loadCashRows, recordCash } from './FreightCash.js';
import { budgetView, spendRoutine } from './SupplyBudget.js';
import { freightRoom, receiveFreight, shipRoute } from './FrontierOutpost.js';
import { laneBlockedUntil, laneOpen, securityOf, travelDelay } from './Reach.js';
import { tollFor } from './Regions.js';
import * as Trade from './Trade.js';
import { consumeVoyageStores, loadProvisionOrder } from './VoyageStores.js';

const caps = { active: 12, archive: 24, units: 48, budget: 180000, bidDays: 14, grace: 12 };
const funds = [15000, 40000];
export const freightGoods = [...R.goods, 'fuel'];
export const freightLimit = caps.units;
const phases = ['open', 'pickup', 'transit', 'return'];
const carriers = COMPANIES.filter(({ id, types }) => types.includes('Freight') || Object.hasOwn(COMPANY_CARRIERS, id));
const carrierBerths = { local: 1, regional: 2, interregional: 3 };
const safeInt = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max ? value : 0;
const name = (port) => systemById[port].short;
const goodName = (good) => good === 'fuel' ? 'fuel drums' : GOODS[good].short.toLowerCase();
const projectAt = (s, port) => Object.hasOwn(s.outposts.projects, port) ? s.outposts.projects[port] : null;
const marketAt = (s, id) => Object.hasOwn(STATION_TRADE, id) && !systemById[id].wild && chartKnown(s, systemById[id].region);
export const freightEndpoint = (s, id) => Boolean(projectAt(s, id) || marketAt(s, id));
const paired = (s, from, to) => from !== to && freightEndpoint(s, from) && freightEndpoint(s, to) && Boolean(projectAt(s, from) || projectAt(s, to));
const legDays = (from, to) => laneDays(systemById[from], systemById[to]);
const label = (t) => `Freight ${t.id} · ${name(t.from)} to ${name(t.to)}`;
const carrierName = (t) => COMPANY_BY_ID[t.firm]?.name ?? t.shipName;
const sourceReserved = (t) => t.phase === 'pickup' && !t.staged ? t.units : 0;
const arrivalReserved = (t) => t.phase === 'transit' ? t.cargo : t.phase === 'pickup' ? t.units : 0;

export const newFreight = () => ({ cash: 0, emergencyCash: 0, cashRows: [], next: 1, active: [], history: [], markets: {} });
const wallet = (emergency) => emergency ? 'emergencyCash' : 'cash';
export const assignment = (s, id) => s.frontierFreight?.active.find((t) => t.ship === id) ?? null;
export const touches = (s, port) => s.frontierFreight?.active.some((t) => t.from === port || t.to === port) ?? false;
// One crewed charter berth for a named lane. The recurring fee reduction
// applies only to the award using that berth, never to other ships in parallel.
export const CHARTER_FEE=1800;
const covers=(l,t)=>l && t && l.from===t.from && l.to===t.to;
const reserved=(s,id)=>{
  const l=s.frontierFreight.lease;
  return l && l.firm===id && s.day<l.until &&
    !s.frontierFreight.active.some(t=>t.firm===id && t.leaseStart===l.start && !t.landed) ? l : null;
};
export function carrierBusy(s, id, route=null) {
  const committed = s.frontierFreight.active.filter((t) => t.firm === id).length
    + Object.values(s.outposts.projects).reduce((sum, { tenders }) =>
      sum + (tenders?.active.filter((t) => t.firm === id).length ?? 0), 0);
  const slot=reserved(s,id);
  return committed + Number(!!slot && !covers(slot,route)) >= (carrierBerths[COMPANY_BY_ID[id]?.tier] ?? 1);
}

function syncInbound(s) {
  for (const project of Object.values(s.outposts.projects)) project.networkInbound = {};
  for (const t of s.frontierFreight.active) {
    const reserve = (port, units) => {
      const project = projectAt(s, port);
      if (project && units) project.networkInbound[t.good] = (project.networkInbound[t.good] ?? 0) + units;
    };
    reserve(t.to, arrivalReserved(t));
    reserve(t.from, t.staged);
  }
}

function wildLegs(s) {
  const pairs = new Set();
  for (const { port } of Object.values(s.outposts.projects)) {
    const route = shipRoute(port);
    route.slice(1).forEach((to, index) => {
      pairs.add(route[index] + ':' + to);
      pairs.add(to + ':' + route[index]);
    });
  }
  return pairs;
}

function course(s, from, to, allowed = wildLegs(s)) {
  const hops = Fleet.fleetCourse(from, to, (a, b) => laneOpen(s, a, b)
    && ((!systemById[a].wild && !systemById[b].wild) || allowed.has(a + ':' + b)));
  return hops ? [from, ...hops] : null;
}

function marketCash(s, port) {
  return s.frontierFreight.markets[port] ?? 15000;
}

function sourceUnits(s, from, good, except = null) {
  if (except?.mill) return freeMetal(s,except.mill,except);
  if (except?.staged) return except.staged;
  const project = projectAt(s, from);
  const floor = good === 'fuel' ? COLONY_RULES.shuttle.orbitFuel : COLONY_RULES.orbitReserve[good];
  const stock = project ? project.started ? Math.max(0, project.stores[good] - Math.max(floor,exportFloor(project,good))) : 0
    : good === 'fuel' ? caps.units : s.market.stations[from][good].stock;
  const reserved = s.frontierFreight.active.reduce((sum, t) => sum + (!t.mill && t !== except && t.from === from && t.good === good ? sourceReserved(t) : 0), 0);
  return Math.max(0, stock - reserved);
}

function purchase(s, t, units) {
  if (t.mill) return 0;
  const {from:port,good}=t;
  if (projectAt(s, port)) return 0;
  return good === 'fuel' ? s.fuelPriceAt(port) * OUTPOST_RULES.fuelPerDrum * units : Trade.quote(s, port, good, units, 'buy').total;
}

function saleQuote(s, port, good, quantity) {
  if (good === 'fuel') return { units: 0, value: 0 };
  const input = inputMarket(s, port, good);
  const route = marketRoute(s, port, good);
  const allowance = input?.cash ?? (route ? marketAllowance(s, route, port) : marketCash(s, port));
  const stock = s.market.stations[port][good].stock;
  const room = input?.room ?? (Trade.tagOf(port, good) === 'needs' || route?.to === port
    ? Math.max(0, Trade.normalStock(port, good) * 2 - stock) : 0);
  let units = Math.min(quantity, room);
  while (units && Trade.quote(s, port, good, units, 'sell').total > allowance) units--;
  return { units, value: Trade.quote(s, port, good, units, 'sell').total };
}

function receivingUnits(s, t) {
  const destination = projectAt(s, t.to);
  if (destination) return freightRoom(destination, t.good) + arrivalReserved(t);
  const other = s.frontierFreight.active.reduce((sum, row) => sum + (row !== t && row.to === t.to && row.good === t.good ? arrivalReserved(row) : 0), 0);
  return Math.max(0, saleQuote(s, t.to, t.good, caps.units).units - other);
}

const shippingDays = (route, pace = 1) => route.slice(1).reduce((sum, to, i) => sum + Math.ceil(legDays(route[i], to) * pace), 0);

function bids(s, t, { ceiling = Infinity, minimum = t.units } = {}) {
  if (t.phase !== 'open' || s.day <= t.posted) return [];
  const path = course(s, t.from, t.to);
  if (!path) return [];
  const service = [...new Set([t.from, t.to, ...[t.from, t.to].filter((port) => projectAt(s, port)).map((port) => shipRoute(port)[0])])];
  const localRegions = service.map((port) => systemById[port].region);
  const eligible=carriers.filter(({ id, home, regions }) => (service.includes(home) || regions.some((region) => localRegions.includes(region)))
    && companyCanPost(s, id, 'Freight') && !carrierBusy(s, id,t))
    .sort((a, b) => Number(service.includes(b.home)) - Number(service.includes(a.home)));
  const board=eligible.slice(0,R.bidders.length);
  const charter=eligible.find(c=>covers(reserved(s,c.id),t));
  if(charter && !board.includes(charter))board.push(charter);
  return board.flatMap(({ id, name: carrier }, pace) => {
      const slot=reserved(s,id);
      const leased=covers(slot,t);
      if(leased)pace=slot.pace;
      const model = R.bidders[pace];
      const days = shippingDays(path, model.speed);
      const offer = (units) => {
        const standard = Math.ceil((days * 295 + 45 * units) * model.fee);
        const saving=Math.floor(standard*.32);
        const fee=standard-(leased?saving:0);
        const material = purchase(s, t, units);
        return { id, carrier, pace, fee, days, units, leased:!!leased, saving, escrow: fee + Math.ceil(material * 1.25), quote: fee + material, protection: model.protection };
      };
      let candidate = offer(t.units);
      if (candidate.escrow <= ceiling) return [candidate];
      let low = minimum;
      let high = t.units - 1;
      let fit = null;
      while (low <= high) {
        const units = Math.floor((low + high) / 2);
        candidate = offer(units);
        if (candidate.escrow <= ceiling) { fit = candidate; low = units + 1; }
        else high = units - 1;
      }
      return fit ? [fit] : [];
    });
}

function tripQuote(s, t, carrier, hired) {
  const project = projectAt(s, t.to);
  const delivery = project ? 0 : saleQuote(s, t.to, t.good, hired ? carrier.units : t.units).value;
  const cost = hired ? carrier.quote : carrier.estimate;
  let backhaul = null;
  let returnDays = hired ? 0 : carrier.days - carrier.arrivalDays;
  if (t.returnEnabled) {
    const path = hired && project && course(s, t.to, shipRoute(t.to)[0]);
    if (hired && path) returnDays = shippingDays(path, R.bidders[carrier.pace].speed);
    backhaul = !project ? { blocker: 'The delivery ends at a public market.' } : (hired ? path?.length > 1 : returnDays > 0)
      ? Backhaul.quoteReturn(project, hired ? caps.units : carrier.capacity, returnDays, hired)
      : { blocker: 'No open return course to the cooperative.' };
  }
  return { cost, delivery, sale: backhaul?.sale ?? 0, commission: backhaul?.fee ?? 0, returnDays,
    returnDue: backhaul?.sale ? s.day + (hired ? carrier.days + 1 : carrier.arrivalDays) + returnDays + Backhaul.returnGrace : null,
    cargo: backhaul?.manifest?.map(({ good, units }) => `${units} ${goodName(good)}`).join(', ') ?? null,
    blocker: backhaul?.blocker ?? null };
}

function close(s, t, result) {
  const book = s.frontierFreight;
  if (t.staged) projectAt(s, t.from).stores[t.good] += t.staged;
  Backhaul.failReturn(s, projectAt(s, t.to), t, 'Carrier unavailable');
  recordCash(book, s.day, 'released', t.escrow);
  book[wallet(t.emergency)] += t.escrow;
  Object.assign(t, { result, escrow: 0, staged: 0, closed: s.day });
  book.active = book.active.filter((row) => row !== t);
  book.history.unshift(t);
  book.history.length = Math.min(caps.archive, book.history.length);
  syncInbound(s);
  if (t.standing) s.recordStandingSupply(t);
  s.log(`${label(t)} · ${result}. ${t.delivered}/${t.units} ${goodName(t.good)} delivered, ${formatTallies(t.spent)} spent${t.earned ? `, ${formatTallies(t.earned)} sales` : ''}.`);
}

function recordExpense(s, t, amount, field) {
  if (!amount) return;
  t.spent += amount;
  spendRoutine(s, t, amount);
  const project = projectAt(s, t.to) ?? projectAt(s, t.from);
  project.spending += amount;
  record(project, s.day, field, amount);
}

export function recordShipCost(s, id, amount, field) {
  const t = assignment(s, id);
  if (t) recordExpense(s, t, amount, field ?? 'freight');
}

function charge(s, t, amount, field) {
  recordCash(s.frontierFreight, s.day, field === 'supplies' ? 'cargo' : 'carrier', amount);
  t.escrow -= amount;
  recordExpense(s, t, amount, field);
  s.trackFinance({ otherExpense: amount });
}

function buyCargo(s, t, qty, price) {
  const { from, good } = t;
  const project = projectAt(s, from);
  if (t.mill) {
    const w=s.mining.claims[t.mill].works;
    w.stock-=qty;
    w.shipped+=qty;
  } else if (project) {
    project.stores[good] += t.staged - qty;
  } else if (good !== 'fuel') {
    s.market.stations[from][good].stock -= qty;
    const route = marketRoute(s, from, good);
    if (route) marketCashflow(s, route, from, price);
    else s.frontierFreight.markets[from] = Math.min(15000, marketCash(s, from) + price);
  }
  Object.assign(t, { loaded: qty, cargo: qty, phase: 'transit', staged: 0 });
  colonyManifest(s,t,t.firm&&R.bidders[t.pace].protection>=.5);
  syncInbound(s);
}

function unload(s, t, entry = null) {
  colonyArrival(s,t,entry,t.firm?R.bidders[t.pace].protection:0);
  const project = projectAt(s, t.to);
  const { good, to, cargo } = t;
  const quote = project ? { units: Math.min(receivingUnits(s, t), cargo), value: 0 } : saleQuote(s, to, good, cargo);
  if (quote.units && project) receiveFreight(s, project, good, quote.units);
  if (quote.units && !project) {
    const input = inputMarket(s, to, good);
    const route = marketRoute(s, to, good);
    Trade.receiveStock(s, to, good, quote.units);
    if (input) receivePlayerInputs(s, to, good, quote.units, quote.value);
    else if (route) marketCashflow(s, route, to, -quote.value);
    else s.frontierFreight.markets[to] = marketCash(s, to) - quote.value;
    if (entry) Fleet.earn(s, entry, quote.value);
    else { s.company.cash += quote.value; s.trackFinance({ income: quote.value }); }
    record(projectAt(s, t.from), s.day, 'sales', quote.value);
  }
  if (s.day <= t.due) creditWork(s, 'frontier', quote.units);
  Object.assign(t, { delivered: quote.units, cargo: 0, earned: quote.value, landed: s.day, phase: 'return', refused: cargo - quote.units });
  syncInbound(s);
}

const outcome = (s, t) => t.delivered === t.units ? (t.landed > t.due ? 'Late delivery' : 'Delivered')
  : t.delivered ? 'Partial delivery' : t.refused ? 'Buyer declined the cargo' : 'Cargo lost';

function outsideDay(s, t) {
  if (t.phase === 'return') {
    outsideReturnDay(s, t);
    return;
  }
  if (s.day < t.eta) return;
  if (t.phase === 'pickup') {
    const max = Math.min(sourceUnits(s, t.from, t.good, t), receivingUnits(s, t), t.units);
    const price = (n) => purchase(s, t, n);
    let units = max;
    while (units && price(units) + t.fee > t.escrow) units--;
    if (!units || !laneOpen(s, t.from, t.path[1])) {
      if (s.day >= t.awarded + R.pickupDays) close(s, t, 'Pickup failed');
      return;
    }
    const paid = price(units);
    charge(s, t, paid, 'supplies');
    buyCargo(s, t, units, paid);
    t.eta = s.day + Math.ceil(legDays(t.from, t.path[1]) * R.bidders[t.pace].speed);
    return;
  }
  if (s.day > t.due + caps.grace) { close(s, t, 'Carrier lost the delivery window'); return; }
  const from = t.path[t.step], next = t.path[t.step + 1];
  if (!next || !laneOpen(s, from, next)) return;
  t.step++;
  if (t.step < t.drop) {
    t.eta = s.day + Math.ceil(legDays(next, t.path[t.step + 1]) * R.bidders[t.pace].speed);
    return;
  }
  const danger = Math.max(0, (55 - securityOf(s, t.to)) / 100) * (1 - R.bidders[t.pace].protection);
  if (s.rng.next() < danger) {
    t.cargo -= s.rng.int(1, Math.max(1, Math.ceil(t.cargo * 0.55)));
    syncInbound(s);
  }
  unload(s, t);
  const fee = Math.floor(t.fee * t.delivered / t.units * (s.day > t.due ? 0.8 : 1));
  charge(s, t, fee, 'freight');
  const lease=s.frontierFreight.lease;
  if(lease && t.leaseStart===lease.start && lease.firm===t.firm && t.delivered){
    lease.loads++;
    lease.saved+=Math.floor((t.fee+t.discount)*t.delivered/t.units*(s.day>t.due ? .8 : 1))-fee;
  }
  t.spentAtLanding = t.spent;
  const carrier = COMPANY_CARRIERS[t.firm];
  if (carrier && s.demand[carrier.route]?.accounts[carrier.key] !== undefined) s.demand[carrier.route].accounts[carrier.key] += Math.floor(fee * 0.25);
  const project = t.returnEnabled && projectAt(s, t.to);
  const path = project && course(s, t.to, shipRoute(t.to)[0]);
  if (path?.length > 1) {
    t.path = [...t.path, ...path.slice(1)];
    const pace = R.bidders[t.pace].speed;
    if (Backhaul.bookReturn(s, project, t, caps.units, shippingDays(path, pace))) {
      t.eta = s.day + Math.ceil(legDays(path[0], path[1]) * pace);
      return;
    }
  } else if (t.returnEnabled && t.delivered) t.returnNote = 'No open return course to the cooperative.';
  close(s, t, outcome(s, t));
}

function outsideReturnDay(s, t) {
  const project = projectAt(s, t.to);
  Backhaul.expireReturn(s, project, t);
  if (!Backhaul.returnPending(t)) { close(s, t, outcome(s, t)); return; }
  if (s.day < t.eta) return;
  const next = t.path[t.step + 1];
  if (!next || !laneOpen(s, t.path[t.step], next)) return;
  t.step++;
  if (t.step < t.path.length - 1) {
    t.eta = s.day + Math.ceil(legDays(next, t.path[t.step + 1]) * R.bidders[t.pace].speed);
    return;
  }
  const commission = Backhaul.settleReturn(s, project, t, R.bidders[t.pace].protection);
  if (commission) {
    s.company.cash -= commission;
    s.trackFinance({ otherExpense: commission });
    recordExpense(s, t, commission, 'freight');
    const carrier = COMPANY_CARRIERS[t.firm];
    if (carrier && s.demand[carrier.route]?.accounts[carrier.key] !== undefined)
      s.demand[carrier.route].accounts[carrier.key] += Math.floor(commission * 0.25);
  }
  close(s, t, outcome(s, t));
}

const fleetDays = (s, view, from, to) => view.getVoyageDays(legDays(from, to)) + travelDelay(s, from, to);
const rationRate = (entry) => Math.max(1, Math.ceil(entry.crew.length / VOYAGE_STORES.peoplePerLot));

function wildRange(s, view, path, step) {
  if (systemById[path[step]].wild || !systemById[path[step + 1]]?.wild) return null;
  let rations = OUTPOST_RULES.returnBuffer;
  let fuel = OUTPOST_RULES.returnBuffer * view.getDailyFuelBurn();
  for (let i = step; i + 1 < path.length; i++) {
    const days = fleetDays(s, view, path[i], path[i + 1]);
    const berth = systemById[path[i + 1]].wild;
    fuel += view.getVoyageFuel(days);
    rations += days + (berth ? 1 : 0);
    if (!berth) break;
  }
  return { fuel, rations };
}

function ownQuote(s, t, entry, cargoPath = course(s, t.from, t.to)) {
  if (!entry) return { blocker: 'Choose a company ship.' };
  const { id, ship } = entry;
  const blocked = (blocker) => ({ id, name: ship.name, blocker });
  if (ship.travelPlan || ship.activeContract || entry.rescue || systemById[ship.location].wild) return blocked('Needs an idle ship at a serviced port.');
  if (entry.orders.sendTo || (entry.orders.dispatch && entry.orders.dispatch.mode !== 'hold') || Fleet.yardDutyBlocker(s, entry)) {
    return blocked('Release its current work before assigning freight.');
  }
  if (smallCraftOf(ship)) return blocked('Compact craft need a carrier for this freight network.');
  const blocker = Fleet.workBlocker(s, entry);
  if (blocker) return blocked(blocker);
  const view = Fleet.fleetView(s, entry);
  if (view.getCargoCapacity() < t.units) return blocked(`Needs ${t.units} units of cargo space.`);
  const approach = course(s, ship.location, t.from);
  const depart = systemById[t.to].wild ? course(s, t.to, shipRoute(t.to)[0]) : [t.to];
  if (!approach || !cargoPath || !depart) return blocked('No complete course to pickup, delivery and safe harbor.');
  const path = [...approach, ...cargoPath.slice(1), ...depart.slice(1)];
  let days = 1; // The first port watch books wages before departure.
  let arrivalDays = 0;
  let fuel = 0;
  let rations = 0;
  let tolls = 0;
  for (const [i, from] of path.slice(0, -1).entries()) {
    const to = path[i + 1];
    const duration = fleetDays(s, view, from, to);
    const range = wildRange(s, view, path, i);
    if (range) {
      if (range.fuel > view.getFuelCapacity() || range.rations * rationRate(entry) > VOYAGE_STORES.lockerCapacity)
        return blocked('This tank or provisions locker cannot cover the frontier stretch and safe return.');
      rations += ['food', 'water'].reduce((sum, good) => sum + Trade.quote(s, from, good, range.rations * rationRate(entry), 'buy').total, 0);
    }
    if (view.getVoyageFuel(duration) > view.getFuelCapacity()) return blocked('This tank cannot cover a leg of the route.');
    days += duration + 1;
    if (i + 1 === approach.length + cargoPath.length - 2) arrivalDays = days;
    fuel += view.getVoyageFuel(duration) * s.fuelPriceAt(from);
    tolls += tollFor(s, from, to, ship);
  }
  const material = purchase(s, t, t.units);
  return { id, name: ship.name, path, pickup: approach.length - 1, drop: approach.length + cargoPath.length - 2, capacity: view.getCargoCapacity(),
    days, arrivalDays, payroll: days * Fleet.crewPay(s, entry), fuel, tolls, material, rations,
    estimate: days * Fleet.crewPay(s, entry) + fuel + tolls + material + rations };
}

function provisions(s, entry, target) {
  const from = entry.ship.location;
  const lines = ['food', 'water'].map((good) => {
    const units = Math.max(0, target - (entry.ship.stores?.[good] ?? 0));
    return { good, units, cost: Trade.quote(s, from, good, units, 'buy').total };
  }).filter(({ units }) => units > 0);
  const short = lines.find(({ good, units }) => units > s.market.stations[from][good].stock);
  return { from, lines, stayPort: null, cost: lines.reduce((sum, { cost }) => sum + cost, 0),
    blocker: short ? `Staging needs more ${goodName(short.good)} for the planned frontier passage.` : null };
}

export function passage(s, id, from, to) {
  const t = assignment(s, id);
  return Boolean(t && t.path[t.step] === from && t.path[t.step + 1] === to);
}

export function feedAtBerth(s, entry) {
  const t = assignment(s, entry.id);
  if (!t || entry.ship.travelPlan || !systemById[entry.ship.location].wild) return;
  consumeVoyageStores(s, entry.ship, entry.crew, (line) => Fleet.report(s, entry, line), rationRate(entry));
}

export function runShip(s, entry) {
  const t = assignment(s, entry.id);
  if (!t) return false;
  const { ship } = entry;
  const from = ship.location;
  const hold = (message) => {
    t.note = message;
    entry.supplyBlocker = { day: s.day, text: message };
    return true;
  };
  if (t.path[t.step + 1] === from) t.step++;
  if (t.path[t.step] !== from) return hold('Waiting to reconcile the freight itinerary.');
  if (t.phase === 'pickup' && t.step === t.pickup) {
    const units = Math.min(sourceUnits(s, t.from, t.good, t), receivingUnits(s, t), t.units);
    const cost = purchase(s, t, units);
    if (!units || Fleet.workBlocker(s, entry) || (cost > 0 && cost > Math.min(Fleet.fundsToday(s, entry), s.company.cash - reserveBalance(s)))) {
      if (s.day <= t.due) return hold('Waiting for cargo, buyer space or the captain’s loading budget.');
      if (t.staged) projectAt(s, t.from).stores[t.good] += t.staged;
      t.phase = 'return';
      t.staged = 0;
      t.note = 'No cargo loaded before the deadline.';
      syncInbound(s);
    } else {
      Fleet.operatingSpend(s, entry, cost, 'tradeBuy', 'supplies');
      buyCargo(s, t, units, cost);
      Fleet.report(s, entry, `Loaded ${units} ${goodName(t.good)} for freight ${t.id} at ${name(t.from)}.`);
    }
  }
  if (t.phase === 'pickup' && s.day > t.due && !systemById[from].wild) {
    close(s, t, 'Pickup missed');
    return true;
  }
  if (t.phase === 'transit' && t.step === t.drop) {
    unload(s, t, entry);
    serviceExperience(s, s.fleetView(entry), 'supplies', t.delivered >= t.units ? 'SUCCESS' : t.delivered ? 'PARTIAL' : 'FAILURE');
    t.spentAtLanding = t.spent;
    Fleet.report(s, entry, `Landed ${t.delivered}/${t.units} ${goodName(t.good)} at ${name(t.to)}.`);
    if (t.returnEnabled) {
      const view = Fleet.fleetView(s, entry);
      const days = t.path.slice(t.drop + 1).reduce((sum, port, i) => sum + fleetDays(s, view, t.path[t.drop + i], port) + 1, 0);
      Backhaul.bookReturn(s, projectAt(s, t.to), t, view.getCargoCapacity(), days);
    }
  }
  Backhaul.expireReturn(s, projectAt(s, t.to), t);
  if (t.step === t.path.length - 1) {
    if (Backhaul.returnPending(t))
      Backhaul.settleReturn(s, projectAt(s, t.to), t, Math.min(0.85, Fleet.fleetView(s, entry).getCombatRating() / 150), entry);
    close(s, t, !t.loaded ? 'Pickup missed' : outcome(s, t));
    if (ship.stores) ship.stores.returnTo = null;
    return true;
  }
  const to = t.path[t.step + 1];
  const view = Fleet.fleetView(s, entry);
  const days = fleetDays(s, view, from, to);
  const range = wildRange(s, view, t.path, t.step);
  const provision = range ? provisions(s, entry, range.rations * rationRate(entry)) : null;
  if (provision?.blocker) return hold(provision.blocker);
  if (range && range.rations * rationRate(entry) > VOYAGE_STORES.lockerCapacity) return hold('Provisions locker cannot cover the current frontier schedule.');
  const requiredFuel = range ? range.fuel - view.getVoyageFuel(days) : 0;
  const departureDepot = projectAt(s, from);
  if (departureDepot?.opened && ship.fuel < view.getVoyageFuel(days)) {
    const unit = OUTPOST_RULES.fuelPerDrum;
    const usable = Math.max(0, departureDepot.stores.fuel - COLONY_RULES.shuttle.fuelReserve - 1);
    const drums = Math.min(usable, Math.ceil((view.getVoyageFuel(days) - ship.fuel) / unit),
      Math.floor((view.getFuelCapacity() - ship.fuel) / unit));
    if (drums > 0) {
      departureDepot.stores.fuel -= drums;
      ship.refuel(drums * unit, view.getFuelCapacity());
      Fleet.report(s, entry, `Drew ${drums} emergency fuel drums from ${name(from)} orbital stores.`);
    }
  }
  const plan = Fleet.planFleetLeg(s, entry, to, legDays(from, to), days,
    { extraCost: provision?.cost ?? 0, requiredFuel, frontier: true, reserveFloor: reserveBalance(s) });
  if (plan.blocker) return hold(plan.blocker);
  if (provision && (s.company.cash - provision.cost - plan.cost < reserveBalance(s) || provision.cost + plan.cost > Fleet.fundsToday(s, entry)))
    return hold('Waiting for cash above the reserve or a higher captain spending limit.');
  if (provision) loadProvisionOrder(s, ship, provision, (amount) => Fleet.operatingSpend(s, entry, amount, 'tradeBuy'));
  Fleet.launchFleetLeg(s, entry, plan);
  if (systemById[from].wild || systemById[to].wild) ship.travelPlan.rationRate = rationRate(entry);
  t.note = null;
  return true;
}

export function freightStatus(s, entry) {
  const t = assignment(s, entry.id);
  if (!t) return null;
  if (t.note) return t.note;
  return entry.ship.travelPlan ? `Freight ${t.id} to ${name(entry.ship.travelPlan.to)} · ${entry.ship.travelPlan.daysRemaining} days.`
    : t.phase === 'return' ? `Freight ${t.id} · returning to safe harbor.`
      : `Freight ${t.id} · ${t.phase === 'pickup' ? 'heading for ' + name(t.from) : 'carrying ' + t.cargo + ' ' + goodName(t.good)}.`;
}

export function advanceFreight(s) {
  for (const t of [...s.frontierFreight.active]) {
    if (t.phase === 'open' && s.day > t.posted + caps.bidDays) close(s, t, 'Expired without award');
    else if (t.ship && !Fleet.getFleetShip(s, t.ship)) close(s, t, t.delivered ? 'Delivered before carrier loss' : 'Company carrier unavailable');
    else if (t.firm) outsideDay(s, t);
    else if (t.ship) Backhaul.expireReturn(s, projectAt(s, t.to), t);
  }
}

function availability(s, t) {
  if (!paired(s, t.from, t.to)) return 'Choose two different charted ports. At least one must be your frontier site.';
  if (Blockade.closed(s,projectAt(s,t.from)) || Blockade.closed(s,projectAt(s,t.to))) return Blockade.hold;
  if (!freightGoods.includes(t.good) || !safeInt(t.units, caps.units)) return `Choose supported cargo and 1–${caps.units} units.`;
  if (sourceUnits(s, t.from, t.good, t) < t.units) return 'The sender has less uncommitted stock above its operating reserve.';
  if (receivingUnits(s, t) < t.units) return 'The destination has less free space or funded demand.';
  if (!course(s, t.from, t.to)) return 'There is no open cargo course between these ports.';
  return null;
}

export function freightAction(s, action, payload = {}, { standing = null, quiet = false, returnEnabled = false, emergency = false } = {}) {
  const book = s.frontierFreight;
  const reply = quiet ? (message, ok = true) => ({ ok, message }) : (message, ok) => s.say(message, ok);
  if (action === 'fund' || action === 'fund-emergency') {
    const amount = Number(payload.amount);
    const held = heldCash(book);
    const reserve = Math.max(reserveBalance(s), s.colonySupply.budget.floor);
    if (!funds.includes(amount) || availableCash(book) + held + amount > caps.budget || s.company.cash - amount < reserve)
      return reply('The transfer exceeds the operating reserve or freight account limit.', false);
    const pocket = wallet(action === 'fund-emergency');
    s.company.cash -= amount;
    recordCash(book, s.day, 'funded', amount);
    book[pocket] += amount;
    return reply(`${formatTallies(amount)} moved to the ${pocket === 'cash' ? 'network freight account' : 'emergency freight reserve'}.`);
  }
  if (action === 'withdraw' || action === 'withdraw-emergency') {
    const pocket = wallet(action === 'withdraw-emergency');
    recordCash(book, s.day, 'withdrawn', book[pocket]);
    s.company.cash += book[pocket];
    book[pocket] = 0;
    return reply('Uncommitted funds returned to the company.');
  }
  if (action === 'post') {
    const { from, to, good } = payload;
    const units = Number(payload.units);
    const t = { id: book.next, from, to, good, units, phase: 'open', posted: s.day, loaded: 0, cargo: 0, delivered: 0, spent: 0,
      earned: 0, refused: 0, escrow: 0, fee: 0, pace: 0, step: 0, pickup: 0, drop: 0, awarded: 0, eta: 0, landed: 0,
      ship: null, shipName: null, firm: null, path: [], note: null, staged: 0, standing,
      emergency: false, returnEnabled: returnEnabled || payload.returnEnabled === 'on' || payload.returnEnabled === true,
      returnLoad: null, quote: null, spentAtLanding: null };
    if (payload.mill!=null) {
      if (typeof payload.mill!=='string' || !Object.hasOwn(ORE_FIELDS,payload.mill) ||
        ORE_FIELDS[payload.mill].port!==from || good!=='metals' || !projectAt(s,to) || standing)
        return reply('Select a claim mill and one of your own sites.',false);
      t.mill=payload.mill;
    }
    const blocker = availability(s, t);
    if (blocker) return reply(blocker, false);
    if (book.active.length >= caps.active) return reply('Close a freight order before posting another.', false);
    t.due = s.day + caps.bidDays + shippingDays(course(s, from, to), R.bidders[0].speed);
    book.next++;
    book.active.push(t);
    return { ...reply(`${label(t)} posted for ${units} ${goodName(good)}.`), id: t.id };
  }
  const t = book.active.find(({ id }) => id === Number(payload.id));
  const entry = t?.ship ? Fleet.getFleetShip(s, t.ship) : null;
  if (action === 'cancel' && t && (t.phase === 'open' || t.phase === 'pickup' &&
    (!t.ship || entry && !entry.ship.travelPlan && !systemById[entry.ship.location].wild))) {
    close(s, t, 'Canceled before loading');
    return reply(`${label(t)} canceled.`);
  }
  if (!t || t.phase !== 'open') return reply('Choose an open freight order.', false);
  if(action==='lease'){
    if(book.lease && (book.lease.until>s.day || book.active.some(x=>x.leaseStart===book.lease.start && !x.landed)))
      return reply('Finish the current charter first.',false);
    const bid=!availability(s,t) && bids(s,t).find(x=>x.id===payload.carrier);
    if(!bid || budgetView(s).outside<CHARTER_FEE+bid.escrow-bid.saving)
      return reply('Check the bid, freight funds and HQ spending limit before leasing.',false);
    const site=projectAt(s,t.to)??projectAt(s,t.from);
    book.lease={start:s.day,until:s.day+28,from:t.from,to:t.to,firm:bid.id,pace:bid.pace,loads:0,saved:0};
    recordCash(book,s.day,'lease',CHARTER_FEE);
    book.cash-=CHARTER_FEE;
    spendRoutine(s,{standing:true},CHARTER_FEE);
    site.spending+=CHARTER_FEE;
    record(site,s.day,'freight',CHARTER_FEE);
    s.trackFinance({otherExpense:CHARTER_FEE});
    if(COMPANY_CARRIERS[bid.id])creditTransfer(s,bid.id,CHARTER_FEE);
    else {const r=s.firmBooks[bid.id];r.cash+=CHARTER_FEE;r.sales+=CHARTER_FEE;}
    return reply(bid.carrier+' reserved a crewed berth for 28 days. Award the cargo separately.');
  }
  if (t.standing && t.standing !== standing) return reply('Let HQ award this route or pause it and post a manual order.', false);
  const blocker = availability(s, t);
  if (blocker) return reply(blocker, false);
  const budget = t.standing ? budgetView(s) : null;
  if (action === 'own') {
    const ship = Fleet.getFleetShip(s, payload.carrier);
    const quote = ownQuote(s, t, ship);
    if (quote.blocker) return reply(quote.blocker, false);
    if (budget && (budget.protectedCash || quote.estimate > budget.ownCap)) return reply('The company ship exceeds HQ’s available routine freight budget.', false);
    const { path, pickup, drop, days } = quote;
    Object.assign(t, { ship: ship.id, shipName: ship.ship.name, phase: 'pickup', awarded: s.day,
      path, pickup, drop, due: s.day + days + caps.grace, quote: tripQuote(s, t, quote, false) });
    Object.assign(ship.orders, { hold: true, dispatch: null, sendTo: null });
    ship.jobOffers = [];
  } else if (action === 'award') {
    const urgentAward = emergency && standing && t.standing === standing;
    const units = standing && standing === t.standing && payload.units ? safeInt(payload.units, t.units) : t.units;
    if (!units) return reply('The approved shipment quantity is unavailable.', false);
    const bid = bids(s, { ...t, units }).find(({ id }) => id === payload.carrier);
    const pocket = wallet(urgentAward);
    const ceiling = budget && !urgentAward ? budget.outside : book[pocket];
    if (!bid || bid.escrow > ceiling) return reply('The carrier bid or freight cash cover is unavailable.', false);
    const path = course(s, t.from, t.to);
    recordCash(book, s.day, 'reserved', bid.escrow);
    Object.assign(t, { units, firm: bid.id, emergency: Boolean(urgentAward), phase: 'pickup', awarded: s.day, eta: s.day + 1,
      path, drop: path.length - 1, escrow: bid.escrow, fee: bid.fee, pace: bid.pace, due: s.day + bid.days + R.pickupDays + 2,
      quote: tripQuote(s, t, bid, true) });
    if(bid.leased)Object.assign(t,{leaseStart:book.lease.start,discount:bid.saving});
    book[pocket] -= bid.escrow;
  } else return reply('Choose a freight action.', false);
  const sender = projectAt(s, t.from);
  if (sender) {
    sender.stores[t.good] -= t.units;
    t.staged = t.units;
  }
  syncInbound(s);
  return reply(`${label(t)} awarded to ${carrierName(t)}.`);
}

export function millCapacity(s,id,to) {
  const from=ORE_FIELDS[id].port;
  if (!freeMetal(s,id) || !projectAt(s,to) || !paired(s,from,to) || !course(s,from,to)) return 0;
  const open=s.frontierFreight.active.reduce((sum,t)=>sum+(t.phase==='open' && t.to===to && t.good==='metals'?t.units:0),0);
  return Math.max(0,Math.min(caps.units,freeMetal(s,id),receivingUnits(s,{from,to,good:'metals'})-open));
}

export function supplyCapacity(s, from, to, good) {
  if (Blockade.closed(s,projectAt(s,from)) || Blockade.closed(s,projectAt(s,to))) return 0;
  if (!paired(s, from, to) || !freightGoods.includes(good) || !course(s, from, to)) return 0;
  return Math.min(caps.units, sourceUnits(s, from, good), receivingUnits(s, { from, to, good }));
}

export function supplyOffers(s, order, ship, bidLimits) {
  const blocker = availability(s, order);
  if (blocker) return { blocker, outside: [], own: null };
  return { outside: bidLimits ? bids(s, order, bidLimits) : bids(s, order), own: ship ? ownQuote(s, order, Fleet.getFleetShip(s, ship)) : null };
}

export function freightIncoming(s, port, good) {
  return s.frontierFreight.active.reduce((sum, t) => sum + (t.to === port && t.good === good ? arrivalReserved(t) : 0), 0);
}

function nextOpen(s, from, to, day) {
  if (laneOpen(s, from, to)) return day;
  const reopen = laneBlockedUntil(s, from, to);
  return reopen ? Math.max(day, reopen + 1) : Infinity;
}

function deliveryDay(s, t, path, drop) {
  if (t.firm) {
    const pace = R.bidders[t.pace].speed;
    let day = Math.max(s.day + 1, t.eta);
    for (let i = t.step; i < drop; i++) {
      const next = nextOpen(s, path[i], path[i + 1], day);
      day = i === t.step && t.phase === 'transit' ? next : next + Math.ceil(legDays(path[i], path[i + 1]) * pace);
    }
    return day + 1; // Allow a day for transfer and schedule uncertainty.
  }
  const entry = Fleet.getFleetShip(s, t.ship);
  if (!entry || entry.rescue || entry.disabled || t.note) return Infinity;
  const view = Fleet.fleetView(s, entry);
  const plan = entry.ship.travelPlan;
  const marked = t.step ?? path.indexOf(entry.ship.location);
  const step = !plan && path[marked + 1] === entry.ship.location ? marked + 1 : marked;
  if (step < 0) return Infinity;
  let day = s.day + 1;
  for (let i = step; i < drop; i++) {
    if (i === step && plan?.to === path[i + 1]) day += plan.daysRemaining;
    else day = nextOpen(s, path[i], path[i + 1], day) + fleetDays(s, view, path[i], path[i + 1]);
    day++;
  }
  return day;
}

export function scheduledFreight(s, project) {
  const path = shipRoute(project.port);
  const network = s.frontierFreight.active.flatMap((t) => {
    if (t.to !== project.port || t.phase !== 'pickup' && t.phase !== 'transit') return [];
    return [{ good: t.good, units: arrivalReserved(t), day: deliveryDay(s, t, t.path, t.drop), loaded: t.phase === 'transit' }];
  });
  for (const t of project.tenders?.active ?? []) {
    if (t.firm && (t.phase === 'pickup' || t.phase === 'transit'))
      network.push({ good: t.good, units: arrivalReserved(t), day: deliveryDay(s, t, path, path.length - 1), loaded: t.phase === 'transit' });
  }
  for (const [ship, order] of Object.entries(project.orders)) {
    if (order.phase !== 'deliver') continue;
    const day = deliveryDay(s, { ship }, path, path.length - 1);
    for (const [good, units] of Object.entries(order.manifest)) if (units) network.push({ good, units, day, loaded: true });
  }
  return network.filter(({ day, units }) => Number.isFinite(day) && units);
}

export function freightLead(s, from, to) {
  const path = course(s, from, to);
  return path ? Math.min(...R.bidders.map(({ speed }) => shippingDays(path, speed))) + 3 : null;
}

export function freightView(s, withOffers = true) {
  const { cash, active, history } = s.frontierFreight;
  const owned = Object.values(s.outposts.projects).map(({ port }) => ({ id: port, name: systemById[port].name, owned: true }));
  const stations = Object.keys(STATION_TRADE).filter((id) => marketAt(s, id)).map((id) => ({ id, name: systemById[id].name }));
  const render = (t) => ({
    ...t, fromName: name(t.from), toName: name(t.to), carrier: carrierName(t),
    location: systemById[t.path[t.step]]?.short ?? null,
    returnText: t.returnLoad ? t.returnLoad.manifest.map(({ good, units }) => `${units} ${goodName(good)}`).join(', ') : null
  });
  return {
    lease:s.frontierFreight.lease??null,owned, stations, cash, emergencyCash: s.frontierFreight.emergencyCash, funds, limit: caps.units, goods: freightGoods, held: heldCash(s.frontierFreight),
    cashReport: cashReport(s.frontierFreight, s.day),
    active: active.map((t) => {
      const view = render(t);
      if (!withOffers || t.phase !== 'open') return view;
      const path = course(s, t.from, t.to);
      const blocker = availability(s, t);
      const destination = projectAt(s, t.to);
      const project = t.returnEnabled && destination;
      // Current orbital pantry only. Incoming freight, surface exports, shuttle
      // demand and missed work days can all change the actual date.
      const foodDays = destination?.opened
        ? Math.floor(destination.stores.food / (destination.station?.opened ? 2 : 1)) : null;
      const arrival = days => ({ etaDay: s.day + days, foodDays, foodGap: foodDays == null ? 0 : Math.max(0, days - 1 - foodDays) });
      return { ...view, blocker, buyer: project ? commerceView(project, shipRoute(project.port)[0]) : null,
        bids: blocker ? [] : bids(s, t).map((bid) => ({ ...bid, ...arrival(bid.days + 1), trip: tripQuote(s, t, bid, true) })),
        own: blocker ? [] : s.fleet.map((entry) => {
          const ship = ownQuote(s, t, entry, path);
          return ship.blocker ? ship : { ...ship, ...arrival(ship.arrivalDays), trip: tripQuote(s, t, ship, false) };
        }),
        sale: projectAt(s, t.to) ? 0 : saleQuote(s, t.to, t.good, t.units).value };
    }),
    history: history.map(render)
  };
}

function restore(s, row, closed) {
  if (!row || !Object.hasOwn(systemById, row.from) || !Object.hasOwn(systemById, row.to) || row.from === row.to
    || (!closed && !paired(s, row.from, row.to)) || !freightGoods.includes(row.good) || !safeInt(row.units, caps.units)
    || !safeInt(row.id, 1000000000) || !safeInt(row.posted, s.day) || !safeInt(row.due, s.day + 365) || row.due < row.posted
    || !phases.includes(row.phase)) return null;
  const nameText = (value, max) => typeof value === 'string' ? value.slice(0, max) : null;
  const q = row.quote;
  const quote = q && Number.isSafeInteger(q.cost) && q.cost >= 0 ? {
    cost: q.cost, delivery: safeInt(q.delivery), sale: safeInt(q.sale), commission: safeInt(q.commission, safeInt(q.sale)),
    returnDays: safeInt(q.returnDays, 365), returnDue: safeInt(q.returnDue, s.day + 365) || null,
    cargo: nameText(q.cargo, 120), blocker: nameText(q.blocker, 120)
  } : null;
  const t = { id: row.id, from: row.from, to: row.to, phase: row.phase, units: row.units, good: row.good, posted: row.posted, due: row.due,
    firm: carriers.some(({ id }) => id === row.firm) ? row.firm : null,
    ship: /^FS-\d+$/.test(row.ship ?? '') ? row.ship : null, shipName: nameText(row.shipName, 70),
    loaded: safeInt(row.loaded, row.units), cargo: safeInt(row.cargo, row.units), delivered: safeInt(row.delivered, row.units),
    refused: safeInt(row.refused, row.units), spent: safeInt(row.spent), earned: safeInt(row.earned), eta: safeInt(row.eta, s.day + 365),
    fee: safeInt(row.fee, caps.budget), pace: safeInt(row.pace, R.bidders.length - 1), escrow: closed ? 0 : safeInt(row.escrow, caps.budget),
    awarded: safeInt(row.awarded, s.day), landed: safeInt(row.landed, s.day), closed: safeInt(row.closed, s.day),
    result: nameText(row.result, 120), note: nameText(row.note, 120), staged: safeInt(row.staged, row.units), standing: safeInt(row.standing, 1000000000) || null,
    emergency: Boolean(row.emergency && row.standing && row.firm),
    returnEnabled: row.returnEnabled === true, returnLoad: Backhaul.restoreReturn(row.returnLoad, s), returnNote: nameText(row.returnNote, 140), quote,
    spentAtLanding: Number.isSafeInteger(row.spentAtLanding) && row.spentAtLanding >= 0 && row.spentAtLanding <= safeInt(row.spent)
      ? row.spentAtLanding : null,
    path: [], step: 0, pickup: 0, drop: 0 };
  if(t.firm && safeInt(row.leaseStart,s.day) && safeInt(row.discount,caps.budget))
    Object.assign(t,{leaseStart:row.leaseStart,discount:row.discount});
  if (row.mill!=null) {
    if (typeof row.mill!=='string' || !Object.hasOwn(ORE_FIELDS,row.mill) || ORE_FIELDS[row.mill].port!==t.from ||
      t.good!=='metals' || t.staged || t.standing || (!closed && (!projectAt(s,t.to) ||
      (['open','pickup'].includes(t.phase) && freeMetal(s,row.mill)<t.units)))) return null;
    t.mill=row.mill;
  }
  if (closed || row.phase === 'open') return { ...t, staged: 0, escrow: 0 };
  const { path, drop, pickup, step } = row;
  if (!Array.isArray(path) || path.length > 360 || !Number.isSafeInteger(pickup) || !Number.isSafeInteger(drop) || !Number.isSafeInteger(step)
    || pickup < 0 || step < 0 || step >= path.length || drop <= pickup || path[pickup] !== t.from || path[drop] !== t.to
    || path.some((port, i) => !Object.hasOwn(systemById, port) || (i && !systemById[path[i - 1]].connectedSystems.includes(port)))
    || Boolean(t.firm) === Boolean(t.ship) || t.firm && (pickup !== 0 || (row.phase === 'return'
      ? !t.returnLoad || step < drop || drop >= path.length - 1
      : step >= drop || t.escrow < t.fee))) return null;
  if (t.ship) {
    const entry = Fleet.getFleetShip(s, t.ship);
    if (!entry || s.getDevelopmentAssignment(entry.id) || t.escrow || systemById[path.at(-1)].wild
      || ![path[step], path[step + 1]].includes(entry.ship.location)
      || entry.ship.travelPlan && (entry.ship.travelPlan.from !== path[step] || entry.ship.travelPlan.to !== path[step + 1])) return null;
  }
  return Object.assign(t, { path: [...path], step, pickup, drop });
}

export function loadFreight(s, raw) {
  const book = s.frontierFreight;
  book.cash = safeInt(raw?.cash, caps.budget);
  book.emergencyCash = safeInt(raw?.emergencyCash, caps.budget - book.cash);
  book.cashRows = loadCashRows(raw?.cashRows, s.day);
  const l=raw?.lease;
  if(l && safeInt(l.start,s.day) && l.until===l.start+28 && paired(s,l.from,l.to) &&
      carriers.some(c=>c.id===l.firm) && R.bidders[l.pace] && Number.isSafeInteger(l.pace))
    book.lease={firm:l.firm,start:l.start,until:l.until,from:l.from,to:l.to,pace:l.pace,
      loads:safeInt(l.loads,28),saved:safeInt(l.saved,28*caps.budget)};
  for (const [port, cash] of Object.entries(raw?.markets ?? {})) if (marketAt(s, port)) book.markets[port] = safeInt(cash, 15000);
  book.history = (Array.isArray(raw?.history) ? raw.history.slice(0, caps.archive) : []).flatMap((row) => restore(s, row, true) ?? []);
  const ids = new Set(book.history.map(({ id }) => id));
  let held = 0;
  for (const row of Array.isArray(raw?.active) ? raw.active.slice(0, caps.active) : []) {
    const t = restore(s, row, false);
    const destination = t && projectAt(s, t.to);
    const sender = t && projectAt(s, t.from);
    if (t && !ids.has(t.id) && t.escrow + held <= caps.budget
      && (!destination || arrivalReserved(t) <= freightRoom(destination, t.good))
      && (!t.staged || sender && t.phase === 'pickup' && t.staged <= freightRoom(sender, t.good))) {
      ids.add(t.id);
      held += t.escrow;
      book.active.push(t);
      Backhaul.restoreReturnReservation(s, destination, t);
      syncInbound(s);
    } else {
      const pocket = wallet(Boolean(row?.emergency && row?.standing && row?.firm));
      book[pocket] += Math.min(caps.budget - availableCash(book), safeInt(row?.escrow, caps.budget));
    }
  }
  book.cash = Math.min(caps.budget - held, book.cash);
  book.emergencyCash = Math.min(caps.budget - held - book.cash, book.emergencyCash);
  book.next = Math.max(1, safeInt(raw?.next, 1000000000), ...[...ids].map((id) => id + 1));
}

export function freightProblems(s) {
  const { active, cash } = s.frontierFreight;
  if (cash < 0 || s.frontierFreight.emergencyCash < 0 || active.length > caps.active
    || heldCash(s.frontierFreight) + availableCash(s.frontierFreight) > caps.budget
    || new Set(active.map(({ id }) => id)).size !== active.length
    || active.some(t=>t.mill && (t.good!=='metals' || ORE_FIELDS[t.mill]?.port!==t.from ||
      (['open','pickup'].includes(t.phase) && freeMetal(s,t.mill,t)<t.units)))
    || active.some((t) => !paired(s, t.from, t.to) || t.delivered + t.cargo > t.units || t.escrow < 0)) return ['Invalid frontier network freight'];
  return [];
}
