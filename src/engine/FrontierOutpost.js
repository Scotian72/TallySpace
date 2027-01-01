import { report as sendStationReport, localName as stationName } from './Dispatches.js';
import { supplyWatch } from './ColonyWatch.js';
import * as Blockade from './Blockade.js';
import { cancelLostHaul } from './ShipmentLoss.js';
import { businessCycle } from './BusinessCycle.js';
import { demands } from './RivalSettlement.js';
import { requestPortFuel } from './FleetRelief.js';
import { serviceExperience } from './CrewCareer.js';
import { lifeFloor, plannedFloor, choosePolicy, stockPolicy } from './ResourcePlan.js';
import { OUTPOST_RULES as R, OUTPOST_SITES } from '../data/frontierOutpost.js';
import { UNCHARTED } from '../data/uncharted.js';
import { newScouts, loadScouts, publicRace } from './RivalSurvey.js';
import { VOYAGE_STORES } from '../data/shipOperations.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { systemById, laneDays } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { formatTallies } from '../currency.js';
import { reserveBalance } from './CashPlan.js';
import { marketCashflow, marketRoute, fleetAssignment } from './Demand.js';
import * as Fleet from './Fleet.js';
import { travelDelay, laneOpen } from './Reach.js';
import { onOreRoute } from './SupplyChain.js';
import { routeAssignment } from './ServiceRoutes.js';
import * as Trade from './Trade.js';
import { consumeVoyageStores } from './VoyageStores.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { escortReadiness } from './MiningPatrol.js';
import * as Station from './FrontierStation.js';
import { COLONY_RULES } from '../data/frontierColony.js';
import * as Colony from './FrontierColony.js';
import * as Exports from './FrontierExports.js';
import * as Commerce from './FrontierCommerce.js';
import * as Office from './PlanetaryOffice.js';
import * as Governor from './Governor.js';
import * as Accounts from './FrontierAccounts.js';
import { FRONTIER_COMMERCE } from '../data/frontierCommerce.js';
import * as Tenders from './FrontierTenders.js';
import * as Incidents from './FrontierIncidents.js';
import * as Industry from './FrontierIndustry.js';
import { tollFor } from './Regions.js';

const groups = Object.fromEntries(UNCHARTED.flatMap((spec) => Object.keys(spec.sites).map((port) => [port, spec])));
const goods = Object.keys(R.build);
const siteAt = (port) => Object.hasOwn(groups, port) ? groups[port] : null;
const dayValue = (value, last) => Number.isSafeInteger(value) && value > 0 && value <= last ? value : null;
const limit = (value, cap) => Number.isSafeInteger(value) ? Math.max(0, Math.min(cap, value)) : 0;
const blankStock = () => Object.fromEntries(goods.map((good) => [good, 0]));
const receiptLimit = 12;
const stockFrom = (raw, caps) => Object.fromEntries(goods.map((good) => [good, limit(raw?.[good], caps[good])]));
const nameOf = (port) => systemById[port].short;
const total = (stock) => Object.values(stock).reduce((sum, quantity) => sum + quantity, 0);
export const outpostGoodName = (good) => good === 'fuel' ? 'fuel drums' : GOODS[good].short.toLowerCase();

function blueprint(port) {
  const ground = OUTPOST_SITES[port];
  return { waterPerDay: ground.water, drinking: ground.drinking ?? 1,
    build: { ...R.build, metals: R.build.metals + ground.metals, water: ground.drinking ? 14 : R.build.water } };
}

export const newOutposts = () => ({
  races: {}, scouts:newScouts(), projects: {}, selected: null,
  get project() { return this.projects[this.selected] ?? null; }
});

export function saveOutposts({ races, scouts, projects, selected }) {
  return { races, scouts, projects: Object.fromEntries(Object.entries(projects).map(([port, { networkInbound, freightReturns, ...project }]) => [port, project])), selected };
}

export function loadOutposts(s, raw, toCrew) {
  const book = newOutposts();
  book.scouts=loadScouts(s,raw?.scouts);
  for (const [port, spec] of Object.entries(groups)) {
    const race = raw?.races?.[port];
    const scout=book.scouts.reports[spec.id];
    if(scout?.port===port){
      const filing=publicRace(scout);
      filing.claimed=Boolean(race?.claimed && filing.due<=s.day);
      book.races[port]=filing;
      continue;
    }
    const due = dayValue(race?.due, s.day + R.claimDays + R.rivalSpacing * Object.keys(spec.sites).length);
    if (due && spec.rivals.includes(race.rival) && s.uncharted.regions[spec.id].charted)
      book.races[port] = { due, rival: race.rival, claimed: Boolean(race.claimed && s.day >= due) };
  }
  const savedProjects = raw?.projects && typeof raw.projects === 'object'
    ? Object.values(raw.projects) : raw?.project ? [raw.project] : [];
  const seen = new Set([...s.company.crew,...s.fleet.flatMap(e=>e.crew),...(s.derelict?.crew??[])].map(x=>x.name));
  const assigned = new Set();
  for (const saved of savedProjects) {
    if (!saved || Object.hasOwn(book.projects, saved.port)) continue;
    const project = loadProject(s, book, saved, assigned);
    if (project) {
      if(project.colony?.opened)project.cabinet=Office.restore(project,s.day,saved.cabinet,toCrew,seen);
      book.projects[project.port] = project;
    }
  }
  book.selected = Object.hasOwn(book.projects, raw?.selected) ? raw.selected : Object.keys(book.projects)[0] ?? null;
  return book;
}

function loadProject(s, book, saved, assigned) {
  const spec = siteAt(saved?.port);
  if (!spec || !s.uncharted.regions[spec.id].surveyed[saved.port] || book.races[saved.port]?.claimed) return null;
  const filed = dayValue(saved.filed, s.day);
  if (!filed) return null;
  const port = saved.port;
  const started = dayValue(saved.started, s.day);
  const opened = started ? dayValue(saved.opened, s.day) : null;
  const project = { port, filed, started, opened,
    arrears: opened ? limit(saved.arrears, s.day * (STATION_RULES.upkeep + 480 + COLONY_RULES.upkeep + 400000)) : 0, online: Boolean(opened && saved.online && !saved.arrears),
    workDays: opened ? limit(saved.workDays, s.day) : 0, spending: limit(saved.spending, Number.MAX_SAFE_INTEGER),
    deliveries: limit(saved.deliveries, s.day * (R.supplierLimit + 6)), orders: {},
    receipts: Array.isArray(saved.receipts) ? saved.receipts.filter((line) => typeof line === 'string').slice(0, receiptLimit).map((line) => line.slice(0, 220)) : [] };
  if (saved.stockPolicy!=null) project.stockPolicy=stockPolicy(saved.stockPolicy);
  project.station = Station.loadStation(saved.station, project, s, spec.rivals);
  project.colony = Colony.loadColony(s, project, saved.colony);
  Blockade.restore(project,saved,s.day);
  if(project.colony?.opened && [5,9,15].includes(saved.shuttleFloor))project.shuttleFloor=saved.shuttleFloor;
  if (project.colony?.opened && saved.protectStores === true) project.protectStores = true;
  project.commerce = Commerce.loadCommerce(project, saved.commerce);
  project.incidents = Incidents.loadIncidents(project, saved.incidents, s.day);
  project.industry = Industry.loadIndustry(project, saved.industry, s.day);
  if(saved.industryRequest)project.industryRequest=Industry.restoreRequest(project,saved.industryRequest);
  project.accounts = Accounts.loadAccounts(saved.accounts, s.day);
  project.stores = stockFrom(saved.stores, targets(project));
  Exports.resetBuyerEscrow(project);
  for (const entry of s.fleet) {
    const order = saved.orders?.[entry.id];
    if (!order || assigned.has(entry.id) || s.getDevelopmentAssignment(entry.id)) continue;
    const duty = project.station && order.duty === 'guard' ? 'guard' : 'supply';
    if (ordersOf(project, duty) >= (duty === 'guard' ? STATION_RULES.guardSlots : R.supplierLimit)) continue;
    const phase = (duty === 'guard' ? ['load', 'deliver', 'watch', 'return'] : ['load', 'deliver', 'return']).includes(order.phase) ? order.phase : null;
    if (!phase) continue;
    const caps = Object.fromEntries(goods.map((good) => [good, missing(project, good)]));
    const manifest = phase === 'deliver' ? stockFrom(order.manifest, caps) : blankStock();
    if (total(manifest) > (project.commerce ? FRONTIER_COMMERCE.freightLimit : R.shipmentLimit)) continue;
    const sale = phase === 'return' && duty === 'supply' ? Exports.loadExport(order.sale, project) : null;
    const reserve = limit(order.reserve, R.auxiliaryDrums * R.fuelPerDrum);
    const capacity = Fleet.fleetView(s, entry).getCargoCapacity() - Math.ceil(reserve / R.fuelPerDrum);
    const shipment = !sale && duty === 'supply' && phase !== 'load' ? Commerce.loadShipment(order.shipment, project, capacity) : null;
    project.orders[entry.id] = { duty, phase, manifest, rate: limit(order.rate, VOYAGE_STORES.lockerCapacity),
      reserve, homeFuel: limit(order.homeFuel, 1000), shipment,
      sale, fed: dayValue(order.fed, s.day), stop: order.stop === true, tender: limit(order.tender, 1000000000) || null };
    assigned.add(entry.id);
  }
  project.tenders = Tenders.loadTenders(saved.tenders, project, s.day, shipRoute(port), (good) => missing(project, good));
  for (const order of Object.values(project.orders)) if (!Tenders.findTender(project, order.tender)) order.tender = null;
  return project;
}

export function shipRoute(port) {
  const spec = siteAt(port);
  const local = Fleet.fleetCourse(spec.entry, port, (_, to) => systemById[to]?.region === spec.id);
  return [spec.staging, spec.entry, ...local];
}

export const assignedProject = (s, id) => Object.values(s.outposts.projects).find(({ orders }) => Object.hasOwn(orders, id));
export const assignment = (s, id) => assignedProject(s, id)?.orders[id] ?? null;

export function supplyPassage(s, id, from, to) {
  const project = assignedProject(s, id) ?? haulProject(s,id);
  const order = project?.orders[id];
  if (!order || !['deliver', 'return'].includes(order.phase)) return false;
  const path = shipRoute(project.port);
  const stop = path.indexOf(from);
  return stop >= 0 && path[stop + (order.phase === 'deliver' ? 1 : -1)] === to;
}

function note(s, project, line) {
  project.receipts.unshift(`Day ${s.day} · ${line}`);
  project.receipts.length = Math.min(project.receipts.length, receiptLimit);
  if(!s.comms?.enabled||(!s.ship.travelPlan&&s.ship.location===project.port))s.log(line);
  else if(/attack|lost|destroy|raid|opened|damage|resigned|evacuat|offline|completed|residents left/i.test(line)){
    sendStationReport(s,project.port,line,null,false,{kind:'Company',source:project.port,sender:stationName(project.port)+' station'});
  }
}

function pay(s, project, cost, field = 'capital') {
  s.company.cash -= cost;
  project.spending += cost;
  s.trackFinance({ otherExpense: cost });
  if (field) Accounts.record(project, s.day, field, cost);
}

function targets(project) {
  return Colony.orbitalCapacity(project, depotTargets(project));
}

function depotTargets(project) {
  return project.started ? Station.stationTargets(project, { metals: 0, ...R.pantry }) : blueprint(project.port).build;
}

function ordersOf(project, duty) {
  return Object.values(project.orders).filter((order) => (order.duty ?? 'supply') === duty).length;
}

function missing(project, good, restock = false, tender = null) {
  const inbound = Object.values(project.orders).reduce((count, order) => count + order.manifest[good], Tenders.inboundTender(project, good, tender));
  const useLocal = project.commerce?.enabled && (project.colony.isolation || project.colony.localFirst);
  const depot = restock && useLocal ? FRONTIER_COMMERCE.orbitalOrders : depotTargets(project);
  const desired = restock && project.colony ? Math.max(plannedFloor(project,good),depot[good]) + Colony.orbitalOrder(project, good) : targets(project)[good];
  return Math.max(0, desired - project.stores[good] - inbound);
}

export const freightRoom = (project, good) => missing(project, good);
export const warehouseCapacity = (project, good) => targets(project)[good];

export function localFreightIncoming(project, good) {
  return Object.values(project.orders).reduce((sum, { manifest }) => sum + manifest[good],
    Tenders.inboundTender({ tenders: project.tenders }, good));
}

export function receiveFreight(s, project, good, units) {
  project.stores[good] += units;
  Station.setAsideMaterials(project);
  project.deliveries++;
  note(s, project, `Received ${units} ${outpostGoodName(good)} from the freight network.`);
}

function filingBlocker(s, port) {
  const spec = siteAt(port);
  if (!spec || !s.uncharted.regions[spec.id].surveyed[port]) return 'Bring back a survey report first.';
  const race = s.outposts.races[port];
  if (race?.claimed) return `${race.rival} holds this site.`;
  if (Object.hasOwn(s.outposts.projects, port)) return 'Your company already holds this site.';
  if (s.company.cash - R.filing < reserveBalance(s)) return 'The filing fee would put company cash below its operating reserve.';
  return null;
}

function berthBlocker(s, project) {
  return s.ship.travelPlan || s.ship.location !== project.port ? 'Hold in orbit at the outpost to transfer cargo.' : null;
}

function buildBlocker(s, project) {
  if (project.started) return 'Construction has already been authorized.';
  if (goods.some((good) => project.stores[good] < targets(project)[good])) return 'Unload the construction manifest first.';
  if (s.company.cash - R.assembly < reserveBalance(s)) return 'Assembly would draw on the company operating reserve.';
  return null;
}

function supplierBlocker(s, project, entry, duty = 'supply') {
  const guard = duty === 'guard';
  if (!guard && Blockade.closed(s,project)) return Blockade.hold;
  if (guard && !project.station) return 'Plan a station before posting its guard watch.';
  if (!entry || entry.ship.travelPlan || entry.ship.activeContract || entry.rescue || systemById[entry.ship.location].wild)
    return 'Choose an idle ship at a serviced port.';
  const slots = guard ? STATION_RULES.guardSlots : R.supplierLimit;
  if (ordersOf(project, duty) >= slots) return guard ? `The watch has ${slots} guards already.` : `The outpost can dispatch ${slots} suppliers at once.`;
  if (s.getDevelopmentAssignment(entry.id) || s.taskFleetFor(entry.id) || s.getSurveyAssignment(entry.id) || s.getMiningAssignment(entry.id)
    || onOreRoute(s, entry) || routeAssignment(s, entry) || fleetAssignment(s, entry) || s.getFreightCircuit(entry.id) || entry.orders.sendTo
    || (entry.orders.dispatch && entry.orders.dispatch.mode !== 'hold')) return 'Release the ship from its existing assignment first.';
  if (smallCraftOf(entry.ship)) return 'A compact craft needs a carrier for the frontier passage.';
  const work = guard ? escortReadiness(s, entry) : Fleet.workBlocker(s, entry);
  if (work) return work;
  const view = Fleet.fleetView(s, entry);
  if (!guard && view.getCargoCapacity() < R.minimumHold) return `Needs at least ${R.minimumHold} cargo spaces.`;
  const path = shipRoute(project.port);
  const { fuel, longest } = roundTrip(view, path, fuelBuffer(project, guard));
  const drums = Math.ceil(Math.max(0, fuel - view.getFuelCapacity()) / R.fuelPerDrum);
  if (longest > view.getFuelCapacity() || drums > R.auxiliaryDrums || view.getCargoCapacity() - drums < (guard ? 0 : R.minimumHold))
    return guard ? 'This hull cannot carry the round-trip fuel.' : 'This hull cannot carry the round-trip fuel and a useful freight load.';
  return Fleet.fleetCourse(entry.ship.location, path[0], (a, b) => Fleet.fleetLaneOpen(s, entry.ship, a, b)) ? null : 'No open course to the staging port.';
}

export function outpostAction(s, action, value) {
  const book = s.outposts;
  if (action === 'select') {
    if (!Object.hasOwn(book.projects, value)) return s.say('Choose a company frontier site.', false);
    book.selected = value;
    return s.say(`Managing ${nameOf(value)}.`);
  }
  if (action === 'stock-policy') {
    const [port,policy]=String(value).split(':');
    return choosePolicy(s,port,policy);
  }
  if (action === 'file') {
    const blocker = filingBlocker(s, value);
    if (blocker) return s.say(blocker, false);
    const project = { port: value, filed: s.day, started: null, opened: null, stores: blankStock(), tenders: Tenders.newTenderBook(), arrears: 0,
      online: false, workDays: 0, spending: 0, deliveries: 0, orders: {}, receipts: [] };
    pay(s, project, R.filing);
    book.projects[value] = project;
    book.selected = value;
    note(s, project, `Your company filed the outpost claim at ${nameOf(value)}.`);
    return s.say(`Claim registered at ${nameOf(value)}. Deliver materials yourself, assign a fleet supplier, or open the freight board.`);
  }
  const project = book.project;
  if (!project) return s.say('Choose a surveyed site first.', false);
  if (action === 'blockade-drill' || action === 'passage-counter' || action === 'safe-passage')
    return Blockade.order(s,project,action,value,Tenders.tradingPartners(s,project,shipRoute(project.port)),
      line => note(s,project,line), (amount,field) => pay(s,project,amount,field));
  if (['deliver','draw','station-collect','colony-collect','colony-land'].includes(action) && Blockade.closed(s,project))
    return s.say(Blockade.hold,false);
  if (typeof action === 'string' && action.startsWith('tender-'))
    return Tenders.tenderAction(s, project, action, value, shipRoute(project.port),
      (good) => missing(project, good), (tender, id) => assignTender(s, project, tender, id), (line) => note(s, project, line));
  if (action === 'council') return Office.order(s, project, value, line=>note(s,project,line), cost=>pay(s,project,cost,'colony'));
  if(action==='shuttle-floor'){
    if(!project.colony?.opened || !['0','5','9','15'].includes(String(value)) || !['number','string'].includes(typeof value))
      return s.say('Choose a shuttle reserve at a settled station.',false);
    project.shuttleFloor=Number(value);
    const line=project.shuttleFloor?'Station guards will leave '+project.shuttleFloor+' drums for shuttle traffic.':'Station guards may use all available fuel.';
    note(s,project,line);
    return s.say(line);
  }
  if (action === 'protect-stores' && project.colony?.opened) {
    project.protectStores = !project.protectStores;
    if (project.protectStores) project.colony.localFirst = true;
    const line = project.protectStores ? 'Essential reserves protected. Shuttles will lift local surplus for the station.' : 'Essential reserves released.';
    note(s, project, line);
    return s.say(line);
  }
  if (action === 'trade-agreement') return Commerce.changeCommerce(s, project, (line) => note(s, project, line));
  if (action === 'resolve-incident') return Incidents.incidentAction(s, project, value, (line) => note(s, project, line));
  if (action === 'industry-request') return Industry.request(s,project,value,line=>note(s,project,line));
  if (action === 'industry') return Industry.industryAction(s, project, value, (line) => note(s, project, line), (cost) => pay(s, project, cost));
  if (typeof action === 'string' && action.startsWith('station-'))
    return Station.stationAction(s, project, action, (line) => note(s, project, line), (cost, field) => pay(s, project, cost, field));
  if (typeof action === 'string' && action.startsWith('colony-'))
    return Colony.colonyAction(s, project, action, value, (line) => note(s, project, line), (cost) => pay(s, project, cost));
  if (action === 'start') {
    const blocker = buildBlocker(s, project);
    if (blocker) return s.say(blocker, false);
    pay(s, project, R.assembly);
    project.started = s.day;
    project.stores = blankStock();
    note(s, project, `Construction started at ${nameOf(project.port)}. Expected opening day ${s.day + R.buildDays}.`);
    return s.say('Construction authorized. Suppliers can now stock the operating pantry.');
  }
  if (action === 'assign' || action === 'guard') {
    const duty = action === 'guard' ? 'guard' : 'supply';
    const entry = Fleet.getFleetShip(s, value);
    const blocker = supplierBlocker(s, project, entry, duty);
    if (blocker) return s.say(blocker, false);
    startOrder(project, entry, duty);
    return s.say(`${entry.ship.name} will stage from ${nameOf(siteAt(project.port).staging)} and ${duty === 'guard' ? 'stand watch at' : 'make supply runs to'} ${nameOf(project.port)}.`);
  }
  if (action === 'recall' && Object.hasOwn(project.orders, value)) {
    const order = project.orders[value];
    if (order.phase === 'load') {
      const tender = Tenders.findTender(project, order.tender);
      if (tender) Tenders.settleTender(s, project, tender, 'Company carrier recalled before pickup', (line) => note(s, project, line));
      delete project.orders[value];
    }
    else order.stop = true;
    return s.say(order.stop ? order.duty === 'guard' ? 'Guard recalled. The ship will disengage and hold at the staging port.'
      : 'Supplier will unload the current shipment and release at the staging port.' : 'Ship released to hold position.');
  }
  if (action === 'relinquish') {
    if (Object.keys(project.cabinet?.staff??{}).length) return s.say('Recall or release planetary officials first.',false);
    if (project.cabinet && project.arrears) return s.say('Settle local arrears before relinquishing the colony.',false);
    if (Object.keys(project.orders).length || project.tenders?.active.length || s.hasFrontierFreight(project.port))
      return s.say('Release ships and close active freight orders before giving up the claim.', false);
    s.company.cash += project.tenders?.cash ?? 0;
    delete book.projects[project.port];
    book.selected = Object.keys(book.projects)[0] ?? null;
    return s.say(`Relinquished ${nameOf(project.port)}. Anything left at the site belongs to its next occupant.`);
  }
  if ((action === 'deliver' || action === 'draw') && goods.includes(value)) return transfer(s, project, action, value);
  return s.say('Choose an outpost order.', false);
}

function startOrder(project, entry, duty) {
  const order = { duty, phase: 'load', manifest: blankStock(), rate: 0, reserve: 0, homeFuel: 0,
    sale: null, shipment: null, fed: null, stop: false, tender: null };
  project.orders[entry.id] = order;
  Object.assign(entry.orders, { hold: true, dispatch: null, sendTo: null });
  entry.jobOffers = [];
  return order;
}

function tenderShipBlocker(s, project, entry) {
  if (Blockade.closed(s,project)) return Blockade.hold;
  const order = project.orders[entry?.id];
  if (!order) return supplierBlocker(s, project, entry);
  if (order.duty === 'supply' && order.phase === 'load' && !order.stop && !order.tender)
    return Fleet.workBlocker(s, entry);
  return 'Available after its current assignment or delivery.';
}

function assignTender(s, project, tender, id) {
  const entry = Fleet.getFleetShip(s, id);
  const blocker = tenderShipBlocker(s, project, entry);
  if (blocker || !missing(project, tender.good)) return s.say(blocker ?? 'The warehouse has no space for this freight.', false);
  let order = project.orders[id];
  if (!order) {
    order = startOrder(project, entry, 'supply');
    order.stop = true;
  }
  order.tender = tender.id;
  Object.assign(tender, { phase: 'own', ship: id, shipName: entry.ship.name, awarded: s.day });
  note(s, project, `${entry.ship.name} assigned to tender ${tender.id} on the company account.`);
  return s.say(`${entry.ship.name} will load the tender from staging, deliver it, and report the round-trip operating cost.`);
}

function quoteTenderShip(s, project, entry, tender, path) {
  const depot = path[0];
  const view = Fleet.fleetView(s, entry);
  const trip = roundTrip(view, path, fuelBuffer(project, false));
  const rationLots = trip.days * Math.max(1, Math.ceil(entry.crew.length / VOYAGE_STORES.peoplePerLot));
  const duty = trip.days * Fleet.crewPay(s, entry);
  const fuel = trip.fuel * s.fuelPriceAt(depot);
  const rations = ['food', 'water'].reduce((sum, good) => sum + Trade.quote(s, depot, good, rationLots, 'buy').total, 0);
  const tolls = path.slice(1).reduce((sum, to, index) => sum + tollFor(s, path[index], to, entry.ship) + tollFor(s, to, path[index], entry.ship), 0);
  const drums = Math.ceil(Math.max(0, trip.fuel - view.getFuelCapacity()) / R.fuelPerDrum);
  const units = Math.max(0, Math.min(tender.units, view.getCargoCapacity() - drums));
  const material = Trade.quote(s, depot, tender.good, units, 'buy').total;
  return { id: entry.id, name: entry.ship.name, units, days: trip.days, cost: duty + fuel + rations + tolls + material };
}

function transfer(s, project, action, good) {
  const blocker = berthBlocker(s, project);
  if (blocker) return s.say(blocker, false);
  if (action === 'deliver') {
    const aboard = good === 'fuel' ? Math.floor(s.uncharted.reserve / R.fuelPerDrum) : s.market.hold[good]?.qty ?? 0;
    const amount = Math.min(missing(project, good), aboard);
    if (!amount) return s.say('No open order for these goods aboard.', false);
    if (good === 'fuel') s.uncharted.reserve -= amount * R.fuelPerDrum;
    else {
      const { cost, qty } = s.market.hold[good];
      Accounts.record(project, s.day, 'supplies', Math.round(cost * amount / qty));
      Trade.consumeCargo(s, good, amount);
    }
    project.stores[good] += amount;
    Station.setAsideMaterials(project);
    project.deliveries++;
    note(s, project, `${s.ship.name} unloaded ${amount} ${outpostGoodName(good)} from its hold.`);
    return s.say('Cargo delivered to the outpost.');
  }
  if (action !== 'draw' || !project.online) return s.say('The depot has to be operating to issue stores.', false);
  if (project.protectStores && project.stores[good] <= lifeFloor(project,good)) return s.say('That stock is protected for essential use.',false);
  if (good === 'fuel' && project.stores.fuel > lifeFloor(project,'fuel') && s.getFuelCapacity() - s.ship.fuel >= R.fuelPerDrum) {
    s.ship.refuel(R.fuelPerDrum, s.getFuelCapacity());
    project.stores.fuel--;
    return s.say(`Transferred one drum. ${R.fuelPerDrum} fuel loaded.`);
  }
  if (good !== 'food' && good !== 'water') return s.say('Only food, water and full fuel drums are issued to arriving ships.', false);
  const units = Math.min(Math.max(0, project.stores[good] - Math.max(4,lifeFloor(project,good))), Trade.holdFree(s), 12);
  if (!units) return s.say('The station needs four units on hand and your ship needs cargo space.', false);
  project.stores[good] -= units;
  Trade.recoverCargo(s, good, units);
  return s.say(`Issued ${units} ${outpostGoodName(good)} from the company stores.`);
}

const fuelBuffer = (project, guard) => !guard && project.commerce?.enabled ? FRONTIER_COMMERCE.returnBuffer : R.returnBuffer;

function roundTrip(view, path, buffer) {
  const itinerary = [...path, ...path.slice(0, -1).reverse()];
  let fuel = buffer * view.getDailyFuelBurn();
  let days = buffer + 1;
  let longest = 0;
  let homeFuel = buffer * view.getDailyFuelBurn();
  for (let i = 1; i < itinerary.length; i++) {
    const from = itinerary[i - 1];
    const to = itinerary[i];
    const leg = view.getVoyageDays(laneDays(systemById[from], systemById[to])) + travelDelay(view, from, to);
    const burn = view.getVoyageFuel(leg);
    fuel += burn;
    if (i >= path.length) homeFuel += burn;
    longest = Math.max(longest, burn);
    days += leg;
  }
  return { fuel, days, longest, homeFuel };
}

function issueReturnFuel(s, project, entry, order, path, note) {
  if (!project.commerce?.enabled && !order.shipment) return;
  const view = Fleet.fleetView(s, entry);
  const { homeFuel } = roundTrip(view, path, FRONTIER_COMMERCE.returnBuffer);
  const available = Math.max(0, project.stores.fuel - Math.max(COLONY_RULES.shuttle.fuelReserve,lifeFloor(project,'fuel')));
  const needed = Math.ceil(Math.max(0, homeFuel - entry.ship.fuel - order.reserve) / R.fuelPerDrum);
  const drumRoom = Math.floor((view.getFuelCapacity() - entry.ship.fuel) / R.fuelPerDrum);
  const drums = Math.min(available, needed, drumRoom);
  if (!drums) return;
  project.stores.fuel -= drums;
  entry.ship.refuel(drums * R.fuelPerDrum, view.getFuelCapacity());
  note(s, project, `${entry.ship.name} drew ${drums} return fuel drums from orbital stores.`);
}

function transferAuxiliary(s, entry, order) {
  const view = Fleet.fleetView(s, entry);
  const gap = Math.max(0, view.getFuelCapacity() - entry.ship.fuel);
  const units = Math.min(gap, order.reserve);
  if (units) order.reserve -= entry.ship.refuel(units, view.getFuelCapacity());
}

function loadAndLeave(s, project, entry, order, path) {
  const guard = order.duty === 'guard';
  if (!guard && !order.tender && Blockade.closed(s,project)) return Blockade.hold;
  const tender = Tenders.findTender(project, order.tender);
  const view = Fleet.fleetView(s, entry);
  const depot = path[0];
  if (path.slice(1).some((port, i) => !laneOpen(s,path[i],port,!!project.haul) || !laneOpen(s,port,path[i],!!project.haul))) return 'Waiting for the frontier return corridor to clear.';
  const orderNeeds = project.haul ? wish(currentTown(s,order).town) : Object.fromEntries(goods.map((good) => [good, tender
    ? good === tender.good ? Math.min(missing(project, good), tender.units) : 0 : missing(project, good, true)]));
  const outstanding = total(orderNeeds);
  const { fuel: voyageFuel, days, longest, homeFuel } = roundTrip(view, path, fuelBuffer(project, guard));
  const fuel = voyageFuel + (guard ? view.getDailyFuelBurn() * 2 : 0);
  const mainFuel = Math.min(fuel, view.getFuelCapacity());
  const reserve = Math.max(order.reserve, fuel - mainFuel);
  const drums = Math.ceil(reserve / R.fuelPerDrum);
  if (longest > mainFuel || drums > R.auxiliaryDrums || view.getCargoCapacity() - drums < (guard ? 0 : R.minimumHold))
    return guard ? 'This hull cannot carry the round-trip and patrol fuel.' : 'This hull cannot carry the round-trip fuel and a useful freight load.';
  const rate = Math.max(1, Math.ceil(entry.crew.length / VOYAGE_STORES.peoplePerLot));
  const target = days * rate;
  if (target > VOYAGE_STORES.lockerCapacity) return 'The round trip exceeds the provision lockers.';
  const stores = entry.ship.stores ?? { food: 0, water: 0, returnTo: null };
  const market = s.market.stations[depot];
  const price = (good, quantity) => Trade.quote(s, depot, good, quantity, 'buy').total;
  const fuelPrice = s.fuelPriceAt(depot);
  const rations = ['food', 'water'].map((good) => ({ good, quantity: Math.max(0, target - stores[good]) }));
  if (rations.some(({ good, quantity }) => quantity > market[good].stock)) return 'The staging port is short of food or water for the crew.';
  const rationCost = rations.reduce((sum, { good, quantity }) => sum + price(good, quantity), 0);
  const stockUsed = Object.fromEntries(rations.map(({ good, quantity }) => [good, quantity]));
  const floor = reserveBalance(s);
  const reserveCost = (reserve - order.reserve) * fuelPrice;
  const topUp = Math.max(0, mainFuel - entry.ship.fuel) * fuelPrice;
  let budget = Math.min(Fleet.fundsToday(s, entry), s.company.cash - floor) - rationCost - topUp - reserveCost;
  if (budget < 0) return 'The spending limit or cash reserve cannot cover provisions and fuel for departure.';
  const manifest = blankStock();
  const hold = view.getCargoCapacity() - drums;
  const shipment = guard ? [] : Commerce.quoteShipment(project, hold);
  const pickupMinimum = Math.max(FRONTIER_COMMERCE.minimumPickup, rationCost + fuel * fuelPrice + days * Fleet.crewPay(s, entry));
  const canPickup = !tender && shipment.length && Commerce.deliveryValue(shipment) >= pickupMinimum;
  if (!guard && !outstanding && !canPickup) return 'Waiting for enough paid return cargo or a station supply order.';
  if(!guard && !project.haul && !tender && !canPickup && project.station?.opened && project.online &&
      outstanding<32 && !Object.entries({food:12,water:10,medicine:3,parts:6,fuel:6})
        .some(([g,floor])=>orderNeeds[g] && project.stores[g]<=floor))
    return 'Consolidating orders until 32 units or a critical shortage.';
  if (!guard && !tender && project.commerce?.enabled && project.colony.isolation && !canPickup && outstanding < FRONTIER_COMMERCE.consolidatedLoad
    && !Object.entries(FRONTIER_COMMERCE.urgentStores).some(([good, floor]) => project.stores[good] < floor && orderNeeds[good]))
    return 'Consolidating small orders while the station has enough supplies.';
  let capacity = guard ? 0 : Math.min(hold, project.haul?96:project.commerce?.enabled ? FRONTIER_COMMERCE.freightLimit : R.shipmentLimit);
  if(project.haul)budget=Math.min(budget,currentTown(s,order).limit);
  const purchases = [];
  const priorities = project.haul?['medicine','parts','food','water']:['food', 'water', 'parts', 'medicine', 'fuel', 'metals'];
  const quotas = project.colony ? Colony.freightQuotas(project)
    : project.station && (project.station.opened ? project.station.running : !project.station.started) ? STATION_RULES.freightQuotas : {};
  const loading = [...Object.entries(quotas), ...priorities.map((good) => [good, Infinity])];
  for (const [good, cap] of loading) {
    const startingStock = good === 'fuel' ? capacity : Math.max(0, market[good].stock - (stockUsed[good] ?? 0));
    const cost = (qty) => good === 'fuel' ? R.fuelPerDrum * fuelPrice * qty : Trade.quote(s, depot, good, qty, 'buy', startingStock).total;
    let quantity = Math.min(capacity, startingStock, orderNeeds[good] - manifest[good], cap);
    while (quantity > 0 && cost(quantity) > budget) quantity--;
    if (!quantity) continue;
    const paid = cost(quantity);
    purchases.push({ good, quantity, paid });
    capacity -= quantity;
    budget -= paid;
    manifest[good] += quantity;
    stockUsed[good] = (stockUsed[good] ?? 0) + quantity;
  }
  // A half-empty relief ship can eat more than it delivers. Let stock recover
  // for the next laden sailing instead of stripping the staging market.
  const works = project.colony?.construction || project.colony?.growRoom;
  if (works && !guard && !tender && !canPickup &&
      orderNeeds.food >= 10 && manifest.food < 10 && project.stores.food <= 12)
    return 'Conserving crew provisions until the staging market can ship ten food.';
  const consolidate = works && project.online && !tender && !canPickup &&
    !Object.entries({food:10,water:9,parts:4,medicine:2,fuel:5}).some(([k,floor])=>orderNeeds[k] && project.stores[k]<=floor);
  const usefulLoad = Math.min(tender || project.haul ? 1 : consolidate ? Math.min(hold,36) : 12, outstanding);
  if (!guard && total(manifest) < usefulLoad && !canPickup) return `Waiting for stock or budget to load at least ${usefulLoad} cargo units.`;
  const expense = purchases.reduce((sum, item) => sum + item.paid, rationCost);
  const baseline = laneDays(systemById[depot], systemById[path[1]]);
  order.phase = 'deliver';
  const plan = Fleet.planFleetLeg(s, entry, path[1], baseline, null, { frontier: true, extraCost: expense + reserveCost, reserveFloor: floor,
    requiredFuel: mainFuel - view.getVoyageFuel(view.voyageDaysFor(path[1], baseline)) });
  if (plan.blocker) { order.phase = 'load'; return plan.blocker; }
  if (expense + reserveCost + plan.cost > s.company.cash - floor) { order.phase = 'load'; return 'Waiting for cash above the operating reserve.'; }
  for (const { good, quantity, paid } of [...rations.map((item) => ({ ...item, paid: price(item.good, item.quantity) })), ...purchases]) {
    if (!quantity || good === 'fuel') continue;
    market[good].stock -= quantity;
    const route = marketRoute(s, depot, good);
    if (route) marketCashflow(s, route, depot, paid);
  }
  for (const { good, quantity } of rations) stores[good] += quantity;
  stores.returnTo = depot;
  entry.ship.stores = stores;
  order.manifest = manifest;
  order.rate = rate;
  order.reserve = reserve;
  order.homeFuel = homeFuel;
  if (tender) { tender.cargo = manifest[tender.good]; tender.eta = s.day + Math.max(1, Math.ceil(days / 2)); }
  if (shipment.length) {
    Commerce.reserveShipment(project, shipment);
    order.shipment = shipment;
    note(s, project, `${entry.ship.name} reserved ${Commerce.shipmentText(shipment)} for a return sale worth ${formatTallies(Commerce.deliveryValue(shipment))}.`);
  }
  Fleet.operatingSpend(s, entry, rationCost, 'tradeBuy');
  Fleet.operatingSpend(s, entry, expense - rationCost, 'tradeBuy', 'supplies');
  Fleet.operatingSpend(s, entry, reserveCost, 'fuel');
  Fleet.launchFleetLeg(s, entry, plan);
  project.spending += expense + reserveCost + plan.cost;
  note(s, project, `${entry.ship.name} departed ${guard ? 'for station watch' : `with ${total(manifest)} cargo units`} and ${fuel} fuel${drums ? `, including ${reserve} in auxiliary drums` : ''}.`);
  return null;
}

// Quote the burn still owed on the active leg, then every leg back to staging.
export function remainingSupplyFuel(s, entry) {
  const plan = entry.ship.travelPlan;
  const project = assignedProject(s, entry.id) ?? haulProject(s,entry.id);
  const order = project?.orders[entry.id];
  if (!plan || !['deliver','return'].includes(order?.phase)) return null;
  const path = shipRoute(project.port);
  const i = path.indexOf(plan.to);
  if (i < 0) return null;
  const view = Fleet.fleetView(s, entry);
  const rest = order.phase === 'return' ? path.slice(0,i+1).reverse()
    : [...path.slice(i), ...path.slice(0,-1).reverse()];
  let cost = plan.daysRemaining * view.getDailyFuelBurn();
  for (let j = 1; j < rest.length; j++) {
    const from = rest[j-1], to = rest[j];
    cost += view.getVoyageFuel(view.getVoyageDays(laneDays(systemById[from],systemById[to])) + travelDelay(view,from,to));
  }
  return { cost, aboard: entry.ship.fuel + (order.reserve || 0) };
}

export function runOutpostShip(s, entry) {
  const project = assignedProject(s, entry.id);
  const order = project?.orders[entry.id];
  if (!order) return false;
  const path = shipRoute(project.port);
  const tender = Tenders.findTender(project, order.tender);
  const { location: from } = entry.ship;
  const at = path.indexOf(from);
  if (from === project.port && order.phase === 'deliver') {
    if (total(order.manifest)) {
      for (const good of goods) project.stores[good] += order.manifest[good];
      Station.setAsideMaterials(project);
      note(s, project, `${entry.ship.name} delivered ${goods.filter((good) => order.manifest[good]).map((good) => `${order.manifest[good]} ${outpostGoodName(good)}`).join(', ')}.`);
      project.deliveries++;
      serviceExperience(s, s.fleetView(entry), 'supplies', tender && order.manifest[tender.good] < tender.units ? 'PARTIAL' : 'SUCCESS');
    }
    if (tender) {
      tender.delivered = order.manifest[tender.good];
      tender.cargo = 0;
      tender.landed = s.day;
      note(s, project, `Tender ${tender.id} received ${tender.delivered}/${tender.units}. The captain will close out costs after returning to staging.`);
    }
    order.phase = order.duty === 'guard' && !order.stop ? 'watch' : 'return';
    order.manifest = blankStock();
    if (order.phase === 'watch') note(s, project, `${entry.ship.name} took up station watch.`);
    if (order.duty !== 'guard') {
      issueReturnFuel(s, project, entry, order, path, note);
      const capacity = Fleet.fleetView(s, entry).getCargoCapacity() - Math.ceil(order.reserve / R.fuelPerDrum);
      if (!Blockade.closed(s,project)) Commerce.fillReturnHold(project, order, capacity);
      if (order.shipment) {
        note(s, project, `${entry.ship.name} took aboard ${Commerce.shipmentText(order.shipment)} for the return sale.`);
      } else if (!Blockade.closed(s,project)) {
        order.sale = Exports.bookExport(s, project, entry, path[0], capacity);
        if (order.sale) note(s, project, `${entry.ship.name} loaded ${order.sale.units} surplus ${order.sale.good} for a booked sale at ${nameOf(path[0])}.`);
      }
    }
  }
  if (order.phase === 'watch' && !order.stop) return true;
  if (order.phase === 'watch') order.phase = 'return';
  if (from === path[0] && order.phase === 'return') {
    if (order.sale) Exports.finishExport(s, project, entry, order, path[0], (line) => note(s, project, line));
    if (order.shipment) Commerce.finishShipment(s, project, entry, order, path[0], (line) => note(s, project, line));
    if (tender) {
      Tenders.settleTender(s, project, tender, tender.delivered < tender.units ? 'Partial delivery' : tender.landed > tender.due
        ? 'Late delivery' : 'Delivered', (line) => note(s, project, line));
      order.tender = null;
    }
    order.phase = 'load';
    order.rate = 0;
    if (entry.ship.stores?.returnTo === from) entry.ship.stores.returnTo = null;
    if (order.stop) { delete project.orders[entry.id]; return true; }
  }
  if (tender && order.phase === 'load' && (s.day > tender.due || !missing(project, tender.good))) {
    Tenders.settleTender(s, project, tender, 'Tender closed before pickup', (line) => note(s, project, line));
    order.tender = null;
    if (order.stop) { delete project.orders[entry.id]; return true; }
  }
  const hold = (text) => { entry.supplyBlocker = { day: s.day, text }; return true; };
  const blocker = Fleet.workBlocker(s, entry);
  if (blocker) return hold(blocker);
  if (order.phase === 'load' && from === path[0]) {
    const reason = loadAndLeave(s, project, entry, order, path);
    return reason ? hold(reason) : true;
  }
  const to = order.phase === 'load' ? Fleet.nextHop(from, path[0], (a, b) => Fleet.fleetLaneOpen(s, entry.ship, a, b))
    : path[at + (order.phase === 'deliver' ? 1 : -1)];
  if (!to) return hold('Waiting for an open course to the staging port.');
  const plan = Fleet.planFleetLeg(s, entry, to, laneDays(systemById[from], systemById[to]), null,
    { frontier: order.phase !== 'load', reserveFloor: reserveBalance(s) });
  if (plan.shortFuel) requestPortFuel(s, entry, plan.shortFuel);
  if (plan.blocker) return hold(plan.blocker);
  Fleet.launchFleetLeg(s, entry, plan);
  project.spending += plan.cost;
  return true;
}

export function feedOutpostCrew(s, entry) {
  const project = assignedProject(s, entry.id) ?? haulProject(s,entry.id);
  const order = project?.orders[entry.id];
  if (!order?.rate || (!entry.ship.travelPlan && !systemById[entry.ship.location].wild)) return;
  if (order.reserve) transferAuxiliary(s, entry, order);
  if (order.phase === 'watch') { Station.guardFood(s, project, entry, order); return; }
  consumeVoyageStores(s, entry.ship, entry.crew, (message) => Fleet.report(s, entry, message), order.rate);
}

export function openSiteRace(s, spec) {
  if (!s.uncharted.regions[spec.id].charted) return;
  const ports = Object.keys(spec.sites);
  const firstContact = ports.find(port=>!s.outposts.races[port]);
  ports.forEach((port, index) => {
    s.outposts.races[port] ??= { rival: spec.rivals[index % spec.rivals.length], due: s.day + R.claimDays + index * R.rivalSpacing, claimed: false };
  });
  if (firstContact) s.log(`${s.outposts.races[firstContact].rival} is scouting ${nameOf(firstContact)}. Filing on day ${s.outposts.races[firstContact].due}.`);
}

export function supplyRegionalYards(s) {
  const active = Object.values(s.outposts.projects).filter(p => p.commerce?.sold.parts > p.commerce?.fitted);
  // Rotate first refusal when two colonies use the same staging port.
  for (let i = 0; i < active.length; i++) {
    const project = active[(s.day + i) % active.length];
    Commerce.supplyYards(s, project, siteAt(project.port).staging);
  }
}

export function advanceOutposts(s) {
  const book = s.outposts;
  for (const spec of UNCHARTED) {
    if (!s.uncharted.regions[spec.id].charted && !book.scouts.reports[spec.id]) continue;
    openSiteRace(s, spec);
    Object.keys(spec.sites).forEach((port) => {
      const race = book.races[port];
      if (!race) return;
      if (!race.claimed && race.due <= s.day && !Object.hasOwn(book.projects, port)) {
        race.claimed = true;
        s.log(`${race.rival} registered the frontier site at ${nameOf(port)}.`);
      }
    });
  }
  for (const project of Object.values(book.projects)) advanceProject(s, project);
}

function advanceProject(s, project) {
  for (const [id, order] of Object.entries(project.orders)) {
    if (Fleet.getFleetShip(s, id)) continue;
    if (total(order.manifest)) note(s, project, 'A ship left the company with an outpost shipment aboard.');
    if (order.sale) {
      Exports.releaseExport(project, order.sale);
      note(s, project, 'A surplus shipment was lost with its ship. The buyer’s escrow was released.');
    }
    if (order.shipment) {
      Commerce.releaseShipment(project, order.shipment, order.phase === 'return');
      note(s, project, order.phase === 'return' ? 'A booked supply sale was lost with its cargo. Buyer funds were released.'
        : 'Reserved export stock was released after its carrier left the company.');
    }
    delete project.orders[id];
  }
  if (!project.opened && project.started && s.day >= project.started + R.buildDays) {
    project.opened = s.day;
    note(s, project, `${nameOf(project.port)} outpost opened. Keep its depot stocked to operate.`);
  }
  if (project.tenders?.active.length) {
    Tenders.advanceTenders(s, project, shipRoute(project.port), (good, tender) => missing(project, good, false, tender),
      (good, units) => {
        project.stores[good] += units;
        Station.setAsideMaterials(project);
        project.deliveries++;
      }, (line) => note(s, project, line));
  }
  if (!project.opened || project.opened === s.day) return;
  Blockade.advance(s,project,line=>note(s,project,line));
  Accounts.trackUpkeep(project, s.day);
  const caps = targets(project);
  Commerce.feedStationReserve(project, caps);
  Commerce.stageExchange(s,project,caps);
  Station.advanceStation(s, project, siteAt(project.port).rivals, (line) => note(s, project, line));
  if ((s.day - project.opened) % R.cycle === 0) {
    const upkeep = Station.stationUpkeep(project);
    const surface = project.colony?.opened ? COLONY_RULES.upkeep : 0;
    project.arrears += upkeep + surface;
    Accounts.record(project, s.day, 'station', upkeep);
    Accounts.record(project, s.day, 'colony', surface);
  }
  const salaries=Office.salaries(project);
  project.arrears+=salaries;
  Accounts.record(project,s.day,'colony',salaries);
  if (project.arrears && s.company.cash >= Math.max(project.arrears,reserveBalance(s))) {
    pay(s, project, project.arrears, 'upkeepPaid');
    project.arrears = 0;
  }
  const before = project.online;
  const { waterPerDay } = blueprint(project.port);
  const needed = Colony.depotNeeds(project);
  project.online = !project.arrears && Object.entries(needed).every(([good, count]) => project.stores[good] >= count);
  if (project.online) {
    for (const [good, count] of Object.entries(needed)) project.stores[good] -= count;
    const inboundWater = Object.values(project.orders).reduce((sum, order) => sum + order.manifest.water, Tenders.inboundTender(project, 'water'));
    project.stores.water = Math.min(caps.water - inboundWater, project.stores.water + waterPerDay);
    project.workDays++;
    if (project.station?.opened && project.station.integrity >= STATION_RULES.minimumIntegrity) {
      project.station.operatingDays = (project.station.operatingDays ?? 0) + 1;
    }
  }
  if (before !== project.online) note(s, project, project.online ? 'The depot watch is operating.' : 'The depot is on standby. Check supplies and maintenance funds.');
  Industry.advanceIndustry(s, project, caps, (line) => note(s, project, line));
  Incidents.advanceIncidents(s, project, (line) => note(s, project, line));
  Colony.advanceColony(s, project, (line) => note(s, project, line), caps,
    Station.constructionWatch(s, project), cost => pay(s, project, cost));
  if(project.colony?.opened)Governor.advance(s,project,Colony.profile(project).melt,
    line=>note(s,project,line),(cost,field)=>pay(s,project,cost,field),good=>missing(project,good));
  if(project.cabinet?.supplies.limit) Tenders.governorSupply(s,project,shipRoute(project.port),
    good=>missing(project,good),line=>note(s,project,line));
}

// Estimate the gross value of one collection without reserving goods or cash.
// Avoid counting escrow, orders already booked, or resident stores as new sales.
export function siteStatements(s) {
  return Object.values(s.outposts.projects).filter(project => project.opened).map(project => {
    const book = Accounts.accountsView(project, s.day);
    const cargo = Commerce.quoteShipment(project, 48);
    const offer = Commerce.deliveryValue(cargo);
    const health = project.colony?.opened ? project.colony.health : null;
    let advice;
    if (project.arrears) advice = 'Clear overdue upkeep to restore service.';
    else if (!project.online) advice = 'Restore service before dispatching another load.';
    else if (project.colony?.shortages?.length) advice = 'Restock ' + project.colony.shortages.join(', ') + ' before expanding.';
    else if (!project.station?.opened) advice = 'Budget for the depot until orbital production opens.';
    else if (!project.colony?.opened) advice = 'Use the orbital factory to sell surplus parts before settlement.';
    else if (!project.commerce?.enabled) advice = 'Check the supply agreement before sending a ship.';
    else if (!Commerce.buyerAvailable(project)) advice = 'Buyer funds are committed. Look for a different outlet.';
    else if (!offer) advice = 'No saleable surplus matches current demand. Combine the trip with an inbound delivery.';
    else advice = 'Compare the gross order with freight costs before dispatching.';
    return { name: systemById[project.port].short, port: project.port, book, health, advice,
      arrears: project.arrears, offer, cargo: Commerce.shipmentText(cargo) };
  }).sort((a,b) => b.arrears - a.arrears || a.book.net - b.book.net);
}

export function outpostView(s) {
  const project = s.outposts.project;
  const owned = Object.values(s.outposts.projects).map((p) => ({
    port: p.port, name: siteAt(p.port).sites[p.port].name, opened: p.opened, station: p.station?.opened,
    colony: p.colony?.opened, population: p.colony?.population ?? 0, health: p.colony?.health, online: p.online
  }));
  const sites = UNCHARTED.filter(({ id }) => s.uncharted.regions[id].charted).flatMap((spec) => Object.entries(spec.sites).map(([port, site]) => {
    const state = s.uncharted.regions[spec.id];
    return { port, name: site.name, region: spec.name, survey: state.surveyed[port], pinned: state.base === port, race: s.outposts.races[port],
      blocker: filingBlocker(s, port), ...blueprint(port) };
  }));
  if (!project) return { sites, owned, filing: R.filing, active: null };
  const path = shipRoute(project.port);
  const tenderBoard = Tenders.tenderView(s, project, path, (good, tender) => missing(project, good, false, tender));
  if (tenderBoard?.active.some(({ phase }) => phase === 'open')) {
    const available = s.fleet.filter((entry) => !tenderShipBlocker(s, project, entry));
    for (const tender of tenderBoard.active) if (tender.phase === 'open')
      tender.ownQuotes = available.map((entry) => quoteTenderShip(s, project, entry, tender, path));
  }
  const colony=Colony.colonyView(s,project,Station.constructionWatch(s,project));
  return { sites, owned, filing: R.filing, active: { ...project, name: siteAt(project.port).sites[project.port].name,
    path, assembly: R.assembly, upkeep: Station.stationUpkeep(project), cycle: R.cycle, buildDays: R.buildDays, target: targets(project),
    inbound: Object.fromEntries(goods.map((good) => [good, Object.values(project.orders).reduce((sum, order) => sum + order.manifest[good], Tenders.inboundTender(project, good))])),
    model: blueprint(project.port), buildBlocker: buildBlocker(s, project), transferBlocker: Blockade.closed(s,project) ? Blockade.hold : berthBlocker(s, project),
    trend: project.colony?.opened ? Accounts.operatingTrend(project,s.day) : null,
    accounts: Accounts.accountsView(project, s.day), commerce: Commerce.commerceView(project, path[0]),
    blockade: Blockade.view(s,project,Blockade.closed(s,project) ? Tenders.tradingPartners(s,project,path) : []),
    tenders: tenderBoard,
    supplyDays: Tenders.reliefDays(project,path),
    supplyWatch: supplyWatch(project,good=>localFreightIncoming(project,good)+(project.networkInbound?.[good]??0),Tenders.reliefDays(project,path)),
    incidents: Incidents.incidentView(project), industry: Industry.industryView(s, project, targets(project)),
    canDeliver: goods.filter((good) => missing(project, good) && (good === 'fuel' ? s.uncharted.reserve >= R.fuelPerDrum : s.market.hold[good]?.qty > 0)),
    station: Station.stationView(s, project), colony, council:colony?.opened && project.cabinet?Governor.desk(s,project,colony.zoning,colony.profile.melt):null, supplierCount: ordersOf(project, 'supply'),
    ships: s.fleet.map((entry) => ({ id: entry.id, name: entry.ship.name, blocker: supplierBlocker(s, project, entry),
      guardBlocker: supplierBlocker(s, project, entry, 'guard'),
      status: project.orders[entry.id] ? s.fleetStatus(entry).text : null, order: project.orders[entry.id],
      booked: project.orders[entry.id]?.shipment ? { cargo: Commerce.shipmentText(project.orders[entry.id].shipment),
        value: Commerce.deliveryValue(project.orders[entry.id].shipment) } : null })) } };
}

export function outpostProblems(s) {
  const { projects, selected } = s.outposts;
  const all = Object.values(projects);
  const assignments = all.flatMap(({ orders }) => Object.keys(orders));
  const invalid = selected !== null && !Object.hasOwn(projects, selected) || new Set(assignments).size !== assignments.length;
  return [...(invalid ? ['Invalid frontier site selection or duplicate assignment'] : []), ...all.flatMap((project) => projectProblems(s, project))];
}

function projectProblems(s, project) {
  const spec = siteAt(project.port);
  if ((project.stockPolicy!=null && stockPolicy(project.stockPolicy)!==project.stockPolicy) ||
    !spec || !s.uncharted.regions[spec.id].surveyed[project.port] || s.outposts.races[project.port]?.claimed
    || ordersOf(project, 'supply') > R.supplierLimit || ordersOf(project, 'guard') > STATION_RULES.guardSlots || (project.opened && !project.started)
    || goods.some((good) => !Number.isSafeInteger(project.stores[good]) || project.stores[good] < 0
      || project.stores[good] + Tenders.inboundTender(project, good) > targets(project)[good]))
    return ['Invalid frontier outpost claim, supplier count or stores'];
  if (project.cabinet && !Office.validCabinet(project,s.day))return ['Invalid planetary office or construction limit'];
  return [...Blockade.problems(project,s.day), ...Station.stationProblems(project), ...Colony.colonyProblems(project, s.day), ...Commerce.commerceProblems(project), ...Tenders.tenderProblems(project)];
}

// A concession owns no public dock. Its supplier uses the same charted
// staging lane, provision lockers and sealed fuel drums as an outpost.
export const haulFor=(s,id)=>s.powers?.haul?.shipId===id?s.powers.haul:null;
const currentTown=(s,h)=>{
  const d=s.powers.concession;
  return d?.town.port===h.port && d.town.transferred===h.since?d:null;
};
const haulProject=(s,id)=>{
  const h=haulFor(s,id);
  return h && {port:h.port,orders:{[id]:h},receipts:[],spending:0,haul:h};
};
function wish(c){
  const need=demands(c);
  const due=Object.keys(need).some(g=>c.stores[g]<2*need[g]);
  return Object.fromEntries(goods.map(g=>[g,due && need[g]?Math.max(0,4*need[g]-c.stores[g]):0]));
}
export function loadHaul(s,b,raw){
  const h=raw.haul;
  b.haul=null;
  const owner=h?.owner ?? (b.concession?.town.port===h?.port?b.concession?.id:null);
  if(!h || !Object.hasOwn(b.accounts,owner) || !siteAt(h.port) || !s.outposts.races[h.port]?.claimed || !dayValue(h.since,s.day)
    || !['load','deliver','return'].includes(h.phase))return;
  const e=s.getFleetShip(h.shipId);
  if(!e || smallCraftOf(e.ship) || assignedProject(s,e.id))return;
  const manifest=stockFrom(h.manifest,{food:60,water:60,medicine:16,parts:24,metals:0,fuel:0});
  if(total(manifest)>96 || (h.phase!=='deliver' && total(manifest)))return;
  b.haul={owner,...(h.phase==='return' && Object.hasOwn(b.accounts,h.buyer)?{buyer:h.buyer}:{}),shipId:e.id,port:h.port,since:h.since,phase:h.phase,manifest,
    rate:limit(h.rate,VOYAGE_STORES.lockerCapacity),reserve:limit(h.reserve,R.auxiliaryDrums*R.fuelPerDrum),
    homeFuel:limit(h.homeFuel,10000),cases:limit(h.cases,24),price:limit(h.price,3600),stop:!!h.stop,
    spent:limit(h.spent,1e12),message:String(h.message??'').slice(0,180)};
}

export function haulView(s){
  const d=s.powers.concession,h=s.powers.haul;
  if(!d && !h)return null;
  const port=h?.port??d.town.port;
  const depot=shipRoute(port)[0];
  const ships=h || !d?[]:s.fleet.map(e=>({id:e.id,name:e.ship.name,
    blocker:supplierBlocker(s,{port,orders:{}},e) || (!d.limit?'Restore the budget first.':null)}));
  return {depot,port,ships,h,bid:d?caseBid(s,d):null,name:h && s.getFleetShip(h.shipId)?.ship.name,need:d?total(wish(d.town)):0};
}

// The workshop sells a whole batch where possible. A solvent carrier
// can buy cases without dipping into its wage and maintenance reserve.
export function caseBid(s,d,room=24) {
  const price=Math.round(3600*(1-businessCycle(s).cut/100));
  const orders=Object.entries(s.powers.accounts)
    .filter(([id,a])=>id===d.id || (a.ships && (s.factions.standing[id]??0)>=45))
    .map(([id,a])=>({id,a,price,qty:Math.max(0,Math.min(room,d.cases,
      Math.floor((a.cash-130000-a.claims)/price)))}));
  return orders.sort((x,y)=>y.qty-x.qty || y.a.cash-x.a.cash)[0];
}
function orderDue(s,d) {
  if(!total(wish(d.town)))return false;
  return !d.paidOnly || d.town.hardship>0 || caseBid(s,d).qty>=20;
}

function dispatchHaul(s,d,e){
  s.powers.haul={owner:d.id,port:d.town.port,shipId:e.id,since:d.town.transferred,phase:'load',
    manifest:blankStock(),reserve:0,rate:0,homeFuel:0,cases:0,price:0,stop:false,spent:0,message:'Routing to staging.'};
}
export function haulAction(s,action,id,port,receipt){
  const d=s.powers.concession,h=s.powers.haul;
  if(action==='recall-supply' && h && h.port===port && receipt===h.since+'.'+h.shipId){
    if(d && currentTown(s,h))d.preferred=null;
    if(h.phase==='load')s.powers.haul=null;
    else h.stop=true;
    return s.say('Standing order cancelled. Any loaded shipment will finish and return.');
  }
  if(!d || d.id!==id || d.town.port!==port || h)return s.say('Review the current concession first.',false);
  const c=d.town;
  if(action==='batch-supply' && receipt===String(c.transferred)){
    d.paidOnly=!d.paidOnly;
    return s.say(d.paidOnly?'Hold for twenty funded cases unless hardship strikes.':'Run on every shortage.');
  }
  if(action==='end-supply' && receipt===String(c.transferred)){
    d.preferred=null;
    return s.say('Standing order cancelled.');
  }
  const e=s.fleet.find(e=>receipt===c.transferred+'.'+e.id);
  if(!e)return s.say('Choose a company ship.',false);
  const issue=haulView(s).ships.find(x=>x.id===e.id)?.blocker;
  if(issue)return s.say(issue,false);
  d.preferred=e.id;
  if(orderDue(s,d))dispatchHaul(s,d,e);
  return s.say(e.ship.name+' will deliver when stores run low and resume regular work between runs.');
}
export function haulDay(s){
  const b=s.powers,d=b.concession,h=b.haul;
  if(h && !s.getFleetShip(h.shipId)){
    cancelLostHaul(s,h.shipId);
  }
  if(!d?.preferred)return;
  const e=s.getFleetShip(d.preferred);
  if(!e){d.preferred=null;return;}
  if(!b.haul && d.limit && orderDue(s,d) && !supplierBlocker(s,{port:d.town.port,orders:{}},e))dispatchHaul(s,d,e);
}

export function haulCost(s,id,value){
  const h=haulFor(s,id);
  if(!h)return;
  h.spent+=value;
  const d=currentTown(s,h);
  if(d){d.town.spent+=value;d.freight+=value;}
}

export function runHaul(s,e){
  const h=haulFor(s,e.id);
  if(!h)return false;
  const d=currentTown(s,h),path=shipRoute(h.port),from=e.ship.location;
  const at=path.indexOf(from);
  const hold=reason=>{h.message=reason;e.supplyBlocker={day:s.day,text:reason};return true;};
  if(h.phase==='load' && (!d || !d.limit || !total(wish(d.town)))){
    s.powers.haul=null;
    return true;
  }
  if(from===h.port && h.phase==='deliver'){
    if(d){
      const c=d.town,units=total(h.manifest);
      for(const g of Object.keys(c.stores))c.stores[g]+=h.manifest[g];
      c.shipped+=units;
      d.delivered+=units;
      d.trips++;
      const bid=caseBid(s,d,Fleet.fleetView(s,e).getCargoCapacity()-Math.ceil(h.reserve/R.fuelPerDrum));
      const buyer=bid.a;
      h.buyer=bid.id;
      h.price=bid.price;
      h.cases=bid.qty;
      const escrow=h.price*h.cases;
      buyer.cash-=escrow;
      buyer.spending+=escrow;
      d.cases-=h.cases;
      Fleet.report(s,e,'Delivered '+units+' units to '+nameOf(h.port)+' · '+h.cases+' cases booked for the return.');
      serviceExperience(s,Fleet.fleetView(s,e),'supplies','SUCCESS');
    }else Fleet.report(s,e,'The town closed. Relief stores were handed to evacuees.');
    h.manifest=blankStock();
    h.phase='return';
  }
  if(from===path[0] && h.phase==='return'){
    const sale=h.price*h.cases;
    if(sale){
      Fleet.earn(s,e,sale);
      if(d){d.town.earned+=sale;d.sales+=sale;}
    }
    Fleet.report(s,e,'Concession run closed · '+formatTallies(sale)+' return sales · '+formatTallies(h.spent)+' ship costs and purchases.');
    if(e.ship.stores?.returnTo===from)e.ship.stores.returnTo=null;
    s.powers.haul=null;
    return true;
  }
  const issue=Fleet.workBlocker(s,e);
  if(issue)return hold(issue);
  if(h.phase==='load' && from===path[0]){
    const why=loadAndLeave(s,haulProject(s,e.id),e,h,path);
    if(why)return hold(why);
    h.message='Stores aboard. Outbound.';
    return true;
  }
  const to=h.phase==='load'?Fleet.nextHop(from,path[0],(a,b)=>Fleet.fleetLaneOpen(s,e.ship,a,b)):
    path[at+(h.phase==='deliver'?1:-1)];
  if(!to)return hold('Waiting for an open supply lane.');
  const plan=Fleet.planFleetLeg(s,e,to,laneDays(systemById[from],systemById[to]),null,
    {frontier:h.phase!=='load',reserveFloor:reserveBalance(s)});
  if(plan.shortFuel)requestPortFuel(s,e,plan.shortFuel);
  if(plan.blocker)return hold(plan.blocker);
  Fleet.launchFleetLeg(s,e,plan);
  h.message='Underway to '+nameOf(to)+'.';
  return true;
}
