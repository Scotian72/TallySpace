import { COLONY_RULES } from '../data/frontierColony.js';
import { OUTPOST_RULES } from '../data/frontierOutpost.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { accountsView } from './FrontierAccounts.js';
import { reserveBalance } from './CashPlan.js';
import { freightAction, freightEndpoint, freightGoods, freightIncoming, freightLimit, freightView, supplyCapacity, supplyOffers } from './FrontierFreight.js';
import { localFreightIncoming, shipRoute, warehouseCapacity } from './FrontierOutpost.js';
import { officerOnDuty } from './OfficeDesk.js';
import { stationUpkeep } from './FrontierStation.js';

const maxRoutes = 30;
const maxBudget = 60000;
const roundInt = (value, max) => Number.isSafeInteger(value) && value > 0 && value <= max ? value : 0;
const getProject = (s, port) => Object.hasOwn(s.outposts.projects, port) ? s.outposts.projects[port] : null;
const allOrders = (s, route) => s.frontierFreight.active.filter(({ standing }) => standing === route.id);
const orderAction = (s, route, action, payload) => freightAction(s, action, payload,
  { standing: route.id, quiet: true, returnEnabled: route.returnEnabled });

export const newSupplyRoutes = () => ({ next: 1, routes: [] });

function supplyState(s, route) {
  const project = getProject(s, route.to);
  if (!project) return { project: null };
  const { good } = route;
  const { colony } = project;
  const current = project.stores[good];
  const inbound = localFreightIncoming(project, good) + freightIncoming(s, project.port, good);
  const vital = ['food', 'water', 'medicine'].includes(good);
  const residents = Math.max(1, Math.ceil((colony?.population ?? 0) / 9));
  const runway = vital && colony?.opened ? good === 'medicine'
    ? Math.floor(colony.stock.medicine * 3 / Math.max(1, Math.ceil(colony.population / 18)))
    : Math.floor(colony.stock[good] / residents) : null;
  const upkeepShort = ['metals', 'parts'].includes(good) && colony?.shortages.includes(good)
    && colony.habitat < 72 && current <= COLONY_RULES.orbitReserve[good];
  const urgent = good === 'fuel' ? current <= COLONY_RULES.shuttle.fuelReserve + 2
    : upkeepShort || good === 'parts' && project.station?.integrity < 65 && current < 8
      || vital && current <= (COLONY_RULES.orbitReserve[good] ?? 0) && (current === 0 || runway !== null && runway <= 3);
  const target = Math.min(route.target, warehouseCapacity(project, good));
  return { project, current, inbound, runway, urgent, target, gap: Math.max(0, target - current - inbound) };
}

function protectedSurplus(s, port, good, units) {
  const project = getProject(s, port);
  if (!project?.colony?.opened) return units;
  const daily = Math.ceil(project.colony.population / 9);
  const depot = good === 'food' ? 2 : good === 'water' ? 3 : 0;
  const residentNeed = good === 'medicine' ? Math.ceil(project.colony.population / 18) * 2
    : depot ? daily * 5 : 0;
  const runway = depot * 5 + Math.max(0, residentNeed - (project.colony.stock[good] ?? 0));
  return Math.min(units, Math.max(0, project.stores[good] - runway));
}

function chooseStock(s, route, state) {
  const maximum = Math.min(route.lot, state.gap);
  const minimum = Math.min(state.target, Math.max(3, Math.ceil(route.lot / (state.urgent ? 4 : 2.5))));
  const staging = route.fallback ? shipRoute(route.to)[0] : null;
  let choice = null;
  for (const from of new Set([route.from, staging])) {
    if (!from || from === route.to) continue;
    const units = protectedSurplus(s, from, route.good, Math.min(maximum, supplyCapacity(s, from, route.to, route.good)));
    if (units >= minimum && (!choice || units > choice.units)) choice = { from, units };
  }
  return choice;
}

function updateRoute(s, route, state, officer) {
  const open = allOrders(s, route).find(({ phase }) => phase === 'open');
  const notify = (text) => { route.note = text; };
  let order = open;
  if (order) {
    const { blocker } = supplyOffers(s, order, null);
    if (blocker || state.gap < order.units || protectedSurplus(s, order.from, route.good, order.units) < order.units) {
      orderAction(s, route, 'cancel', { id: order.id });
      order = null;
    }
  }
  if (!order) {
    if (!state.project) return notify('The destination is no longer a company site.');
    if (!state.gap) return notify('Orbital target covered by stock and incoming cargo.');
    if (!state.urgent && route.next > s.day) return notify(`Next review on day ${route.next}.`);
    const stock = chooseStock(s, route, state);
    if (!stock) return notify('Waiting for enough uncommitted stock, warehouse room or an open lane.');
    if (!route.ship && !route.maxBid) return notify('Choose a company ship or authorize outside bids.');
    if (s.frontierFreight.active.some((t) => t.phase === 'open' && t.to === route.to && t.good === route.good)) {
      return notify('Another order for this stock is waiting for an award.');
    }
    const result = orderAction(s, route, 'post', { ...stock, to: route.to, good: route.good });
    if (!result.ok) return notify(result.message);
    order = s.frontierFreight.active.find(({ id }) => id === result.id);
  }
  const { own, outside, blocker } = supplyOffers(s, order, route.ship, {
    ceiling: Math.min(route.maxBid, s.frontierFreight.cash),
    minimum: Math.min(order.units, Math.max(3, Math.ceil(route.lot / 3)))
  });
  if (blocker) return notify(blocker);
  const bid = outside.sort((a, b) => state.urgent ? a.days - b.days || b.units - a.units || a.quote - b.quote
    : b.units - a.units || a.quote - b.quote || a.days - b.days)[0];
  const ready = own && !own.blocker;
  const waitForFastBid = state.urgent && route.maxBid > 0 && s.frontierFreight.cash > 0 && ready
    && own.arrivalDays > 4 && order.posted >= s.day;
  const useBid = bid && (!ready || (state.urgent && bid.days + 1 < own.arrivalDays));
  if (!useBid && (!ready || waitForFastBid)) {
    return notify(order.posted === s.day && route.maxBid ? 'Posted. Outside bids arrive tomorrow.'
      : route.maxBid && supplyOffers(s, order, null).outside.length ? 'Waiting for a bid within the route ceiling and freight account.'
        : own?.blocker ?? 'Waiting for an eligible outside carrier.');
  }
  const result = orderAction(s, route, useBid ? 'award' : 'own', { id: order.id, carrier: useBid ? bid.id : own.id, units: bid?.units });
  if (!result.ok) return notify(result.message);
  route.next = s.day + route.interval;
  route.note = `${officer.name} booked ${order.units} from ${systemById[order.from].short} with ${useBid ? bid.carrier : own.name}.`;
  route[useBid ? 'hired' : 'own']++;
  s.log(route.note);
}

export function advanceSupplyRoutes(s) {
  const officer = officerOnDuty(s, 'logistics');
  if (!officer) return;
  const priorities = s.colonySupply.routes.filter(({ paused }) => !paused).map((route) => ({ route, state: supplyState(s, route) }));
  priorities.sort((a, b) => Number(Boolean(b.state.urgent)) - Number(Boolean(a.state.urgent))
    || (a.state.runway ?? Infinity) - (b.state.runway ?? Infinity) || a.route.next - b.route.next);
  for (const { route } of priorities) updateRoute(s, route, supplyState(s, route), officer);
}

export function recordSupply(s, tender) {
  const route = s.colonySupply.routes.find(({ id }) => id === tender.standing);
  if (!route || !(tender.ship || tender.firm)) return;
  route.delivered += tender.delivered;
  if (tender.from !== route.from) route.stagingDelivered += tender.delivered;
  route.cost += tender.spent;
  route.returnSales += tender.returnLoad?.sale ?? 0;
  if (tender.returnLoad && tender.returnLoad.result !== 'Sold' && tender.returnLoad.result !== 'Partial sale after raid')
    route.failedReturns++;
  route.last = tender.closed;
}

function settings(s, raw) {
  const project = getProject(s, raw?.to);
  const from = raw?.from;
  const good = raw?.good;
  const ship = /^FS-\d+$/.test(raw?.ship ?? '') ? raw.ship : null;
  if (!project?.opened || from === project.port || !Object.hasOwn(systemById, from) || !freightGoods.includes(good)) return null;
  const target = roundInt(Number(raw.target), 150);
  const lot = roundInt(Number(raw.lot), freightLimit);
  const interval = roundInt(Number(raw.interval), 14);
  const maxBid = Number(raw.maxBid ?? 0);
  if (!Number.isSafeInteger(maxBid) || maxBid < 0 || maxBid > maxBudget || !target || !lot || !interval || !(ship || maxBid)) return null;
  return { from, to: project.port, good, target, lot, interval, ship, maxBid, fallback: raw.fallback === true || raw.fallback === 'on',
    returnEnabled: raw.returnEnabled === true || raw.returnEnabled === 'on' };
}

export function supplyAction(s, action, payload = {}) {
  const book = s.colonySupply;
  if (action === 'save') {
    if (!s.companyHq.active) return s.say('Lease an HQ office before creating regular supply routes.', false);
    const config = settings(s, payload);
    if (!config) return s.say('Choose an open company destination, a valid stock target, and a ship or outside bid ceiling.', false);
    if (!freightEndpoint(s, config.from)) return s.say('Choose a pickup on the chart with an accessible freight depot.', false);
    const editing = book.routes.find(({ id }) => id === Number(payload.id));
    if (payload.id && !editing) return s.say('That regular route no longer exists.', false);
    if (editing && ['from', 'to', 'good'].some((key) => config[key] !== editing[key])
      && allOrders(s, editing).some(({ phase }) => phase !== 'open'))
      return s.say('Let awarded shipments settle before changing the ports or cargo.', false);
    if (book.routes.some((route) => route !== editing && route.from === config.from && route.to === config.to && route.good === config.good))
      return s.say('This pickup, destination and cargo already has a regular route.', false);
    if (!editing && book.routes.length >= maxRoutes) return s.say('Remove a regular route before creating another.', false);
    if (editing) {
      for (const t of allOrders(s, editing)) if (t.phase === 'open') orderAction(s, editing, 'cancel', { id: t.id });
      Object.assign(editing, config, { next: s.day, note: '' });
    } else book.routes.push({ ...config, id: book.next++, paused: false, next: s.day, delivered: 0, stagingDelivered: 0,
      cost: 0, returnSales: 0, failedReturns: 0, hired: 0, own: 0, last: 0, note: '' });
    return s.say(`Regular ${systemById[config.from].short} to ${systemById[config.to].short} supply route saved.`);
  }
  const route = book.routes.find(({ id }) => id === Number(payload.id));
  if (!route) return s.say('Choose a regular supply route.', false);
  if (action === 'resume') {
    Object.assign(route, { paused: false, next: s.day, note: '' });
    return s.say('Regular supply route resumed.');
  }
  if (action !== 'pause' && action !== 'remove') return s.say('Choose a regular route action.', false);
  for (const t of allOrders(s, route)) if (t.phase === 'open') orderAction(s, route, 'cancel', { id: t.id });
  if (action === 'remove') book.routes = book.routes.filter((entry) => entry !== route);
  else route.paused = true;
  return s.say(action === 'remove' ? 'Regular route removed. Awarded cargo will still run.' : 'Regular route paused. Awarded cargo will still run.');
}

export function loadSupplyRoutes(s, raw) {
  const book = newSupplyRoutes();
  const ids = new Set();
  for (const row of Array.isArray(raw?.routes) ? raw.routes.slice(0, maxRoutes) : []) {
    const config = settings(s, row);
    if (!config || !roundInt(row.id, 1000000000) || ids.has(row.id)) continue;
    ids.add(row.id);
    book.routes.push({ ...config, id: row.id, paused: row.paused === true,
      next: roundInt(row.next, s.day + 14) || s.day, delivered: roundInt(row.delivered, Number.MAX_SAFE_INTEGER),
      stagingDelivered: roundInt(row.stagingDelivered, row.delivered) || 0,
      returnSales: roundInt(row.returnSales, Number.MAX_SAFE_INTEGER), failedReturns: roundInt(row.failedReturns, Number.MAX_SAFE_INTEGER),
      cost: roundInt(row.cost, Number.MAX_SAFE_INTEGER), hired: roundInt(row.hired, Number.MAX_SAFE_INTEGER),
      own: roundInt(row.own, Number.MAX_SAFE_INTEGER), last: roundInt(row.last, s.day), note: typeof row.note === 'string' ? row.note.slice(0, 220) : '' });
  }
  book.next = Math.max(1, roundInt(raw?.next, 1000000000), ...[...ids].map((id) => id + 1));
  return book;
}

function siteForecast(s, project) {
  const colony = project.colony?.opened ? project.colony : null;
  const cycle = OUTPOST_RULES.cycle;
  const bill = stationUpkeep(project) + (colony ? COLONY_RULES.upkeep : 0);
  const due = project.opened + (Math.floor((s.day - project.opened) / cycle) + 1) * cycle;
  const orbit = Object.fromEntries(['food', 'water', 'medicine', 'fuel', 'parts', 'metals'].map((good) => [good, project.stores[good]]));
  if (!colony) return { bill, due, orbit, surface: null, needs: [] };
  const { stock, nextClinic, nextService, population } = colony;
  const nextDay = s.day + 1;
  const daily = Math.ceil(population / 9);
  const medicalUse = Math.max(1, Math.ceil(population / 18));
  const clinicDay = Math.max(nextDay, nextClinic);
  const serviceDay = Math.max(nextDay, nextService);
  const needs = [
    ...['food', 'water'].map((good) => ({ good, day: nextDay + Math.floor(stock[good] / Math.max(1, daily)) })),
    { good: 'medicine', day: clinicDay + 3 * Math.floor(stock.medicine / medicalUse) },
    ...['parts', 'metals'].map((good) => ({ good, day: serviceDay + 7 * stock[good] }))
  ].sort((a, b) => a.day - b.day);
  return { bill, due, orbit, needs, surface: stock };
}

export function supplyView(s) {
  const freight = freightView(s, false);
  const officer = officerOnDuty(s, 'logistics')?.name;
  const sites = freight.owned.filter(({ id }) => getProject(s, id).opened).map(({ id, name }) => {
    const p = getProject(s, id);
    return { id, name, arrears: p.arrears, health: p.colony?.opened ? p.colony.health : null,
      online: p.online, integrity: p.station?.integrity, shortages: p.colony?.shortages ?? [],
      bills: accountsView(p, s.day), forecast: siteForecast(s, p) };
  });
  const nextBillDay = sites.length ? Math.min(...sites.map(({ forecast }) => forecast.due)) : null;
  const overdue = sites.reduce((total, site) => total + site.arrears, 0);
  const due = overdue + sites.reduce((total, site) => total + (site.forecast.due === nextBillDay ? site.forecast.bill : 0), 0);
  const recurring = sites.reduce((total, site) => total + site.forecast.bill, 0);
  const maintenance = Math.max(0, s.company.cash - reserveBalance(s));
  return { officer, sites, sources: [...freight.owned, ...freight.stations], cash: freight.cash, held: freight.held,
    cashReport: freight.cashReport, upkeep: { maintenance, nextBillDay, due, runway: recurring
      ? Math.floor(Math.max(0, maintenance - overdue) / recurring) * OUTPOST_RULES.cycle : null },
    funds: freight.funds, maxBudget, goods: freightGoods, limit: freightLimit, routes: s.colonySupply.routes.map((route) => {
      const { current, inbound, urgent, target } = supplyState(s, route);
      const jobs = freight.active.filter(({ standing }) => standing === route.id)
        .map(({ id, phase, units, carrier, returnLoad, returnText, quote }) => ({ id, phase, units, carrier, returnLoad, returnText, quote }));
      return { ...route, current, inbound, urgent, jobs, effectiveTarget: target, fromName: systemById[route.from].short, toName: systemById[route.to].short,
        costLabel: formatTallies(route.cost) };
    }) };
}
