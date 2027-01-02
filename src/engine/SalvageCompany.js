import { serviceExperience } from './CrewCareer.js';
import { systemById } from '../data/systems.js';
import { REGIONS } from '../data/regions.js';
import { PLACES } from '../data/sectors.js';
import * as Fleet from './Fleet.js';
import { lanePlaces } from './Course.js';
import { chartKnown } from './Contacts.js';
import { canMeasure } from './SurveyCharts.js';
import { isGateLane } from './Regions.js';
import { isHostile } from './Factions.js';
import { travelDelay } from './Reach.js';
import { surveyBearing } from './SalvageRegistry.js';
import { stores, spendStore, storePrices } from './FlightEquipment.js';
import { tradeInValue } from './ShipBuilder.js';
import { formatTallies as money } from '../currency.js';
import { bookDeskCash, spendBlocker } from './SalvageDesk.js';

const maxSearches = 3;
const coolingDays = 35;
const buyerLimit = 160000;
const historyLimit = 20;
const surveyFuel = 3;
export const refitTarget = 82;
const known = (port) => typeof port === 'string' && Object.hasOwn(systemById, port);
const short = (port) => systemById[port]?.short ?? 'Unknown berth';
const laneKey = (a, b) => [a, b].sort().join('|');
const count = (n, max = 1e8) => Number.isSafeInteger(n) && n >= 0 ? Math.min(max, n) : 0;
const limit = (n, low, high) => Math.max(low, Math.min(high, n));

export const newSalvageCompany = () => ({ searches: [], attempts: [], cooldowns: {}, sales: [], buyers: {} });
export const salvageSearch = (s, id) => s.salvageCompany?.searches.find(({ ship }) => ship === id) ?? null;
export const accountCost = (a) => a.survey + a.tow + a.title + a.repair + a.upkeep;

function openLane(s, a, b, region) {
  return systemById[a].region === region && systemById[b].region === region && !isGateLane(a, b)
    && !isHostile(s, b) && Fleet.fleetLaneOpen(s, null, a, b);
}

function reachable(s, start, end, region) {
  return Fleet.fleetCourse(start, end, (a, b) => openLane(s, a, b, region));
}

const signal = (a, b) => lanePlaces(a, b).some((id) => PLACES[id]?.kind === 'wrecks');
const risk = (s, a, b) => Math.min(s.securityOf(a), s.securityOf(b));
const voyageDays = (s, view, a, b) => view.getVoyageDays(s.laneDays(systemById[a], systemById[b])) + travelDelay(s, a, b);

function searchTarget(s, entry, region) {
  const home = entry.ship.location;
  const view = Fleet.fleetView(s, entry);
  const work = [];
  for (const p of Object.values(systemById)) {
    if (p.region !== region || p.wild || isHostile(s, p.id)) continue;
    const path = reachable(s, home, p.id, region);
    if (!path) continue;
    for (const to of p.connectedSystems) {
      const from = p.id;
      const key = laneKey(from, to);
      if (!openLane(s, from, to, region) || (s.salvageCompany.cooldowns[key] ?? 0) > s.day
        || s.salvageCompany.searches.some((row) => row.key === key)) continue;
      const scanDays = voyageDays(s, view, from, to) + 1;
      if (view.getVoyageFuel(scanDays) + surveyFuel > view.getFuelCapacity()) continue;
      const days = path.reduce((n, stop, i) => n + voyageDays(s, view, i ? path[i - 1] : home, stop), 0) + scanDays;
      work.push({ from, to, key, days, score: days * 10 + (signal(from, to) ? -30 : 0) });
    }
  }
  return work.sort((a, b) => a.score - b.score || a.key.localeCompare(b.key))[0];
}

function searchBlocker(s, entry, region) {
  if (!entry) return 'Choose a survey ship.';
  if (s.salvageCompany.searches.length >= maxSearches) return `Coordinate up to ${maxSearches} wreck searches at once.`;
  if (systemById[entry.ship.location]?.region !== region) return 'Send the scout to this region first.';
  if (entry.ship.travelPlan || entry.ship.activeContract || entry.rescue || s.getOtherRegularDuty(entry.id) || s.getSurveyAssignment(entry.id)
    || s.getMiningAssignment(entry.id) || s.taskFleetFor(entry.id)) return 'Finish the ship’s other orders first.';
  const { ship } = entry;
  const fitted = ['array', 'passive'].includes(ship.design?.sensors) || ['probes', 'lab'].includes(ship.design?.mission)
    || ship.quirks?.includes('Free Fleet survey suite');
  return Fleet.workBlocker(s, entry) ?? (!fitted ? 'Fit a survey array, passive sensors, probe rack or field laboratory.'
    : !canMeasure(Fleet.fleetView(s, entry)) ? 'Needs working sensors and a fit survey observer.' : null);
}

function chanceOf(s, view, from, to, probe) {
  const profile = view.getSensorProfile();
  return limit(Math.round(29 + (profile.score - 45) * 0.65 + (signal(from, to) ? 20 : 0) + (probe ? 18 : 0)
    + (78 - risk(s, from, to)) / 3), 15, 92);
}

export function searchQuote(s, id, region) {
  if (!Object.hasOwn(REGIONS, region) || !chartKnown(s, region)) return { blocker: 'Choose a charted region.' };
  const entry = s.getFleetShip(id);
  const blocker = searchBlocker(s, entry, region);
  if (blocker) return { blocker };
  const target = searchTarget(s, entry, region);
  if (!target) return { blocker: 'No reachable lane is due for another wreck sweep.' };
  const view = Fleet.fleetView(s, entry);
  return { ...target, chance: chanceOf(s, view, target.from, target.to, stores(entry.ship, 'probes') > 0) };
}

export function orderSearch(s, id, region, { desk = false } = {}) {
  const quote = searchQuote(s, id, region);
  if (quote.blocker) return s.say(quote.blocker, false);
  const entry = s.getFleetShip(id);
  Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
  entry.jobOffers = [];
  const { from, to, key } = quote;
  s.salvageCompany.searches.push({ ship: id, name: entry.ship.name, region, from, to, key, launched: false,
    started: s.day, eta: s.day + quote.days + 1, fuel: entry.ship.fuel, fuelPrice: s.fuelPriceAt(entry.ship.location),
    fuelPaid: 0, expense: 0, paused: null, chance: null, recall: false, ...(desk ? { desk: true } : {}) });
  return s.say(`${entry.ship.name} will sweep the ${short(from)}–${short(to)} lane for wrecks.`);
}

export function recordSalvageCost(s, entry, key, amount) {
  const search = salvageSearch(s, entry.id);
  if (search) search[key === 'fuel' ? 'fuelPaid' : 'expense'] += amount;
  const account = entry.ship.salvageAccount;
  if (account) account[key === 'repair' ? 'repair' : 'upkeep'] += amount;
}

function closeSearch(s, order, entry, status) {
  const used = Math.max(0, order.fuelPaid + (order.fuel - (entry?.ship.fuel ?? 0)) * order.fuelPrice);
  const cost = order.expense + used;
  let bearing = null;
  if (status === 'complete') {
    s.salvageCompany.cooldowns[order.key] = s.day + coolingDays;
    if (s.rng.int(1, 100) <= order.chance) {
      const roll = s.rng.int(1, 100);
      const large = roll <= 26;
      const seed = s.rng.int(1, 0x7fffffff);
      const names = large ? ['Cairn Mule', 'Quiet Market', 'Barrow Star', 'Salt Ledger'] : ['Second Light', 'Lantern Finch', 'Copper Wake', 'Grey Parcel'];
      bearing = surveyBearing(s, { from: order.from, to: order.to, scout: order.name, seed, cost, large,
        hull: s.rng.int(39, 77), drive: s.rng.int(19, 54), name: names[seed % names.length] + ' ' + (seed % 99 + 1) });
    }
  }
  if (status === 'complete') serviceExperience(s, s.fleetView(entry), 'sweep', bearing ? 'SUCCESS' : 'PARTIAL');
  const result = bearing ? `Found ${bearing.name}. The bearing is live through day ${bearing.expires}.`
    : status === 'complete' ? 'Sweep yielded no recoverable hull.' : status;
  s.salvageCompany.attempts.unshift({ name: order.name, from: order.from, to: order.to, day: s.day, cost,
    wreck: bearing?.id ?? null, result });
  s.salvageCompany.attempts.length = Math.min(historyLimit, s.salvageCompany.attempts.length);
  s.salvageCompany.searches = s.salvageCompany.searches.filter((row) => row !== order);
  if (entry) Fleet.report(s, entry, result);
}

export function advanceSearches(s) {
  for (const order of [...s.salvageCompany.searches]) {
    const entry = s.getFleetShip(order.ship);
    if (!entry) { closeSearch(s, order, null, 'The scout left the fleet.'); continue; }
    if (entry.ship.travelPlan) continue;
    if (order.recall || s.day > order.started + 24) { closeSearch(s, order, entry, order.recall ? 'Survey recalled.' : 'Survey deadline passed.'); continue; }
    const from = entry.ship.location;
    if (order.launched && from === order.to) { closeSearch(s, order, entry, 'complete'); continue; }
    const view = Fleet.fleetView(s, entry);
    const blocker = Fleet.workBlocker(s, entry) ?? (!canMeasure(view) ? 'Waiting for sensors or a fit survey observer.' : null);
    const scanning = from === order.from;
    const next = scanning ? order.to : reachable(s, from, order.from, order.region)?.[0];
    if (blocker || !next || !openLane(s, from, next, order.region)) { order.paused = blocker ?? 'The search lane is closed.'; continue; }
    const days = voyageDays(s, view, from, next) + (scanning ? 1 : 0);
    const plan = Fleet.planFleetLeg(s, entry, next, s.laneDays(systemById[from], systemById[next]), days,
      { reserveDays: 1, requiredFuel: scanning ? surveyFuel : 0 });
    const budget = order.desk ? spendBlocker(s, plan.cost) : null;
    if (plan.blocker || budget || plan.cost > s.company.cash) { order.paused = plan.blocker ?? budget ?? 'The scout is waiting for departure funds.'; continue; }
    Fleet.launchFleetLeg(s, entry, plan);
    if (order.desk) bookDeskCash(s, plan.cost);
    order.paused = null;
    if (!scanning) continue;
    const probe = stores(entry.ship, 'probes') > 0;
    if (probe) {
      spendStore(entry.ship, 'probes');
      order.expense += storePrices.probes;
    }
    entry.ship.fuel -= surveyFuel;
    order.chance = chanceOf(s, view, from, next, probe);
    order.launched = true;
  }
}

export function recallSearch(s, id) {
  const order = salvageSearch(s, id);
  if (!order) return s.say('Choose a current wreck survey.', false);
  order.recall = true;
  return s.say(`${order.name} will hold after the current passage.`);
}

export function validSalvageAccount(raw) {
  if (!count(raw?.wreck) || !['survey', 'tow', 'title', 'repair', 'upkeep'].every((key) => Number.isSafeInteger(raw[key]) && raw[key] >= 0)) return null;
  return { wreck: raw.wreck, scout: String(raw.scout ?? '').slice(0, 80),
    ...(raw.desk ? { desk: true } : {}),
    ...Object.fromEntries(['survey', 'tow', 'title', 'repair', 'upkeep'].map((key) => [key, count(raw[key])])) };
}

export function buyerView(s, port) {
  const current = s.salvageCompany.buyers[port];
  const epoch = Math.floor((s.day - 1) / 30);
  if (!current) return { cash: buyerLimit, epoch };
  return { cash: Math.min(buyerLimit, current.cash + (epoch - current.epoch) * 24000), epoch };
}

export function salvageBuyerBlocker(s, ship, value) {
  if (!ship.salvageAccount) return null;
  if (ship.prizeTitle !== 'registered-salvage' || !s.hasShipyard(ship.location)) return 'A licensed yard must buy the hull.';
  return buyerView(s, ship.location).cash < value ? 'This yard’s used-hull fund cannot cover the sale.' : null;
}

export function recordSalvageSale(s, ship, quote, sold) {
  const account = ship.salvageAccount;
  if (!account) return;
  if (sold) {
    const buyer = buyerView(s, ship.location);
    buyer.cash -= quote.value;
    s.salvageCompany.buyers[ship.location] = buyer;
  }
  const cash = sold ? quote.cash : 0;
  const value = sold ? quote.value : 0;
  const saleCosts = sold ? quote.severancePaid + quote.fee : 0;
  s.salvageCompany.sales.unshift({ ...account, name: ship.name, day: s.day, value, cash,
    saleCosts, toLender: sold ? quote.toLender : 0, net: value - saleCosts - accountCost(account), cashNet: cash - accountCost(account),
    port: ship.location, sold });
  s.salvageCompany.sales.length = Math.min(historyLimit, s.salvageCompany.sales.length);
}

export function refitQuote(s, ship) {
  if (!ship.salvageAccount || ship.prizeTitle !== 'registered-salvage') return null;
  const points = Object.values(ship.compartments).reduce((n, health) => n + Math.max(0, refitTarget - health), 0);
  const cost = points ? 1500 + Math.round(points * 46 * systemById[ship.location].repairCostModifier) : 0;
  const days = points ? limit(2 + Math.ceil(points / 100), 3, 7) : 0;
  const forecast = { ...ship, compartments: Object.fromEntries(Object.entries(ship.compartments).map(([key, n]) => [key, Math.max(n, refitTarget)])) };
  return { points, cost, days, projected: tradeInValue(forecast, s.day + days) };
}

export function salvageView(s, region) {
  const here = chartKnown(s, region);
  const scouts = !here ? [] : s.fleet.filter(({ ship }) => systemById[ship.location].region === region)
    .map((entry) => ({ id: entry.id, name: entry.ship.name, ...searchQuote(s, entry.id, region) }));
  const projects = s.fleet.filter(({ ship }) => ship.salvageAccount).map((entry) => ({ id: entry.id, ship: entry.ship,
    account: entry.ship.salvageAccount, quote: s.getFleetSaleQuote(entry), yard: s.getHullService(entry.id),
    refit: refitQuote(s, entry.ship), buyers: buyerView(s, entry.ship.location).cash, wages: Fleet.crewPay(s, entry), crew: entry.crew.length }));
  return { ...s.salvageCompany, scouts, projects };
}

export function loadSalvageCompany(raw, day) {
  const book = newSalvageCompany();
  if (!raw) return book;
  const list = (key, max) => (Array.isArray(raw[key]) ? raw[key] : []).slice(0, max);
  const validLane = (row) => known(row?.from) && known(row?.to) && systemById[row.from].connectedSystems.includes(row.to);
  const names = new Set();
  for (const row of list('searches', maxSearches)) {
    if (!validLane(row) || !/^FS-\d+$/.test(row.ship) || names.has(row.ship) || !count(row.started, day) || row.started > day
      || !(systemById[row.from].region === row.region && systemById[row.to].region === row.region)) continue;
    names.add(row.ship);
    book.searches.push({ ship: row.ship, name: String(row.name ?? 'Scout').slice(0, 80), region: row.region, from: row.from, to: row.to,
      key: laneKey(row.from, row.to), started: row.started, eta: count(row.eta), launched: row.launched === true, recall: row.recall === true,
      fuel: count(row.fuel), fuelPrice: count(row.fuelPrice), fuelPaid: count(row.fuelPaid), expense: count(row.expense),
      chance: count(row.chance, 92), paused: typeof row.paused === 'string' ? row.paused.slice(0, 160) : null,
      ...(row.desk ? { desk: true } : {}) });
  }
  book.attempts = list('attempts', historyLimit).filter((row) => validLane(row) && count(row.day, day) && row.day <= day).map((row) => ({
    name: String(row.name ?? 'Scout').slice(0, 80), from: row.from, to: row.to, day: row.day, cost: count(row.cost),
    wreck: count(row.wreck) || null, result: String(row.result ?? '').slice(0, 180) }));
  for (const [key, until] of Object.entries(raw.cooldowns ?? {})) {
    const [from, to] = key.split('|');
    if (validLane({ from, to }) && until > day && Number.isSafeInteger(until) && until <= day + coolingDays) book.cooldowns[laneKey(from, to)] = until;
  }
  for (const [port, row] of Object.entries(raw.buyers ?? {})) {
    if (known(port)) book.buyers[port] = { cash: count(row?.cash, buyerLimit), epoch: count(row?.epoch, Math.floor((day - 1) / 30)) };
  }
  book.sales = list('sales', historyLimit).flatMap((row) => {
    const account = validSalvageAccount(row);
    if (!account || !known(row.port) || !count(row.day, day) || row.day > day) return [];
    const cash = Number.isSafeInteger(row.cash) ? limit(row.cash, -1e8, 1e8) : 0;
    const value = count(row.value), saleCosts = count(row.saleCosts);
    return [{ ...account, name: String(row.name ?? 'Recovered hull').slice(0, 80), day: row.day, port: row.port, cash,
      value, saleCosts, toLender: count(row.toLender), net: value - saleCosts - accountCost(account), cashNet: cash - accountCost(account), sold: row.sold === true }];
  });
  return book;
}
