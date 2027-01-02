import { serviceExperience } from './CrewCareer.js';
import { COMPANY_SITE as SITE } from '../data/companyDevelopment.js';
import { systemById, laneDays } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { formatTallies } from '../currency.js';
import * as Fleet from './Fleet.js';
import * as Trade from './Trade.js';
import { onOreRoute } from './SupplyChain.js';
import { routeAssignment } from './ServiceRoutes.js';
import { fleetAssignment, marketCashflow, marketRoute } from './Demand.js';
import { inDefault } from './DebtRecovery.js';
import { officeReserve, officerOnDuty } from './OfficeDesk.js';

const goods = Object.keys(SITE.suppliers);
const dayOf = (value, ceiling) => Number.isSafeInteger(value) && value > 0 && value <= ceiling;
const amount = (value, cap = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 ? Math.min(value, cap) : 0;
const stockBook = () => Object.fromEntries(goods.map((good) => [good, 0]));
const reportLimit = 12;
const staffTarget = book => book.stage < SITE.stationStage ? 0 : book.stage === SITE.work.length ? SITE.yardStaff : SITE.stationStaff;
const staffed = book => (book.staff ?? staffTarget(book)) >= staffTarget(book) * 0.8;
const staged = (s) => !s.ship.travelPlan && s.ship.location === SITE.port;

export function newDevelopment() {
  return { filed: null, stage: 0, stores: stockBook(), work: null, supply: null, receipts: [], spent: 0, due: null, arrears: 0 };
}

export function loadDevelopment(s, raw) {
  const book = newDevelopment();
  if (!dayOf(raw?.filed, s.day)) return book;
  book.filed = raw.filed;
  book.stage = amount(raw.stage, SITE.work.length);
  book.stores = Object.fromEntries(goods.map((good) => [good, amount(raw.stores?.[good], SITE.work[book.stage]?.needs[good] ?? 0)]));
  book.spent = amount(raw.spent);
  if (book.stage >= SITE.stationStage) {
    book.due = dayOf(raw.due, s.day + SITE.cycle) ? raw.due : s.day + SITE.cycle;
    book.arrears = amount(raw.arrears);
    book.staff = raw.staff == null ? staffTarget(book) : amount(raw.staff, staffTarget(book));
  }
  if (book.stage < SITE.work.length && dayOf(raw.work?.opened, s.day)) {
    book.work = { opened: raw.work.opened, elapsed: amount(raw.work.elapsed, SITE.work[book.stage].days - 1) };
  }
  const order = raw.supply;
  const entry = Fleet.getFleetShip(s, order?.id);
  if (entry && book.stage < SITE.work.length) {
    const shipment = order.shipment;
    const carriesCargo = shipment && goods.includes(shipment.good) && shipment.units > 0 && Number.isSafeInteger(shipment.units)
      && shipment.units <= SITE.lot && shipment.units <= (SITE.work[book.stage].needs[shipment.good] ?? 0) - book.stores[shipment.good]
      && shipment.units <= Fleet.fleetView(s, entry).getCargoCapacity()
      && !systemById[entry.ship.location].wild;
    book.supply = { id: entry.id, stop: order.stop === true, shipment: carriesCargo
      ? { good: shipment.good, units: shipment.units, paid: amount(shipment.paid) } : null };
  }
  if (Array.isArray(raw.receipts)) book.receipts = raw.receipts.filter((row) => dayOf(row?.day, s.day) && typeof row.text === 'string')
    .slice(0, reportLimit).map(({ day, text }) => ({ day, text: text.slice(0, 240) }));
  return book;
}

export const developmentAssignment = (s, id) => s.development?.supply?.id === id ? s.development.supply : null;
export const ownsStation = (s, port) => port === SITE.port && s.development?.stage >= SITE.stationStage;
export const stationUpkeep = (s) => s.development?.stage === SITE.work.length ? SITE.yardUpkeep : SITE.upkeep;
export const ownsShipyard = (s, port) => ownsStation(s, port) && s.development.stage === SITE.work.length && staffed(s.development) && !s.development.arrears;
export const stationOnline = (s, port) => ownsStation(s, port) && staffed(s.development) && !s.development.arrears;

function note(s, text) {
  s.development.receipts.unshift({ day: s.day, text });
  s.development.receipts.length = Math.min(reportLimit, s.development.receipts.length);
  s.log(text);
}

function spend(s, fee) {
  s.company.cash -= fee;
  s.development.spent += fee;
  s.trackFinance({ otherExpense: fee });
}

function needs(book) {
  if (!book.filed || book.work || book.stage >= SITE.work.length) return {};
  const stage = SITE.work[book.stage];
  return Object.fromEntries(goods.map((good) => [good, Math.max(0, (stage.needs[good] ?? 0) - book.stores[good])]));
}

function transferable(book, good) {
  const pending = book.supply?.shipment;
  return Math.max(0, (needs(book)[good] ?? 0) - (pending?.good === good ? pending.units : 0));
}

function readyForFiling(s) {
  if (s.development.filed) return 'This company already holds the project lease.';
  if (inDefault(s)) return 'Bring the company loan current first.';
  if (!s.companyHq.active || s.companyHq.active.missed) return 'Open a company office with rent current first.';
  if (!staged(s)) return 'Meet the registry at Kiln Anchorage.';
  return s.company.cash < SITE.filingFee ? 'The company cannot cover the registry fee.' : null;
}

function workBlocker(s) {
  const book = s.development;
  if (!book.filed || book.stage >= SITE.work.length || book.work) return 'There is no new construction package to start.';
  if (!staged(s) && !officerOnDuty(s, 'logistics')) return 'Visit Kiln Anchorage or post a logistics officer to manage the project.';
  if (Object.values(needs(book)).some((qty) => qty > 0)) return 'Deliver the materials first.';
  if (s.company.cash - SITE.work[book.stage].fee < (staged(s) ? 0 : officeReserve(s))) return 'The company cannot cover the build from available funds.';
  return null;
}

function eligible(s, entry) {
  if (!entry || entry.ship.travelPlan || entry.ship.activeContract || entry.rescue || systemById[entry.ship.location].wild) return 'Choose an idle ship at a serviced port.';
  if (s.getOutpostAssignment(entry.id)) return 'Release the frontier supplier first.';
  if (s.taskFleetFor(entry.id) || s.getMiningAssignment(entry.id) || s.getSurveyAssignment(entry.id)
    || routeAssignment(s, entry) || fleetAssignment(s, entry) || onOreRoute(s, entry)) return 'Release this ship from its existing assignment first.';
  if (Fleet.fleetView(s, entry).getCargoCapacity() < 16) return 'Needs room for at least 16 units of goods.';
  if (entry.orders.sendTo || (entry.orders.dispatch && entry.orders.dispatch.mode !== 'hold')) return 'Set this ship to hold before assigning it to construction.';
  const stops = Fleet.fleetCourse(entry.ship.location, SITE.port, (a, b) => Fleet.fleetLaneOpen(s, entry.ship, a, b));
  if (!stops) return 'No open course to Kiln Anchorage.';
  return Fleet.workBlocker(s, entry);
}

export function developmentAction(s, action, value) {
  const book = s.development;
  if (action === 'file') {
    const blocker = readyForFiling(s);
    if (blocker) return s.say(blocker, false);
    spend(s, SITE.filingFee);
    book.filed = s.day;
    note(s, 'The company took a berth lease on the empty truss at Kiln Anchorage.');
    return s.say('Project berth leased. Deliver materials to the registry pier.');
  }
  if (action === 'start') {
    const blocker = workBlocker(s);
    if (blocker) return s.say(blocker, false);
    const stage = SITE.work[book.stage];
    spend(s, stage.fee);
    book.work = { opened: s.day, elapsed: 0 };
    book.stores = stockBook();
    note(s, stage.name + ' assembly paid for and started at Kiln Anchorage.');
    return s.say('Assembly underway. The yard has ' + stage.days + ' days of work.');
  }
  if (action === 'deliver' && staged(s) && goods.includes(value)) {
    const qty = Math.min(transferable(book, value), s.market.hold[value]?.qty ?? 0);
    if (!qty) return s.say('There are no unfilled orders for these goods aboard.', false);
    Trade.consumeCargo(s, value, qty);
    book.stores[value] += qty;
    note(s, s.ship.name + ' delivered ' + qty + ' units of ' + GOODS[value].short.toLowerCase() + ' to the company project.');
    return s.say('Materials unloaded into the company project stores.');
  }
  if (action === 'reclaim') {
    const blocker = reclaimBlocker(s);
    if (blocker) return s.say(blocker, false);
    const salvage = s.market.hold.salvage;
    const embedded = Math.round(salvage.cost * 4 / salvage.qty) + 180;
    spend(s, 180);
    Trade.consumeCargo(s, 'salvage', 4);
    const partsCost = Math.round(embedded * 0.75);
    Trade.recoverCargo(s, 'parts', 2, partsCost);
    Trade.recoverCargo(s, 'metals', 1, embedded - partsCost);
    note(s, 'The company yard stripped four units of salvaged tech into two parts and one metal.');
    return s.say('Recovered two parts and one metal from the salvage batch.');
  }
  if (action === 'hire-watch') {
    const open = staffTarget(book) - (book.staff ?? 0);
    if (open <= 0 || book.arrears || s.company.cash < open * SITE.signing) return s.say('Clear arrears and cover signing pay for the vacancies.', false);
    spend(s, open * SITE.signing);
    book.staff = staffTarget(book);
    note(s, open + ' workers joined the Kiln watch.');
    return s.say('Kiln Anchorage fully staffed.');
  }
  if (action === 'pay-upkeep') {
    if (!book.arrears || s.company.cash < book.arrears) return s.say('The company cannot clear a maintenance balance right now.', false);
    spend(s, book.arrears);
    book.arrears = 0;
    note(s, 'Station maintenance caught up. The company berths are operating again.');
    return s.say('Station maintenance current.');
  }
  if (action === 'supply' && value === 'stop' && book.supply) {
    const order = book.supply;
    const entry = Fleet.getFleetShip(s, order.id);
    if (entry?.ship.travelPlan || order.shipment) order.stop = true;
    else book.supply = null;
    return s.say(book.supply ? 'The ship will finish this leg and unload any project materials before release.' : 'Supply ship released to your orders.');
  }
  if (action === 'supply') {
    if (!officerOnDuty(s, 'logistics') || !book.filed || book.stage >= SITE.work.length || book.supply) {
      return s.say('Open a project and post an available logistics officer first. Only one build supply ship can be assigned.', false);
    }
    const entry = Fleet.getFleetShip(s, value);
    const blocker = eligible(s, entry);
    if (blocker) return s.say(blocker, false);
    book.supply = { id: entry.id, stop: false, shipment: null };
    entry.jobOffers = [];
    Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
    return s.say(entry.ship.name + ' assigned to buy and carry project materials.');
  }
  return s.say('Choose a construction order.', false);
}

function quoteSupply(s, entry, to, floor, cargo = 0, reservedStores = {}) {
  const from = entry.ship.location;
  const hop = Fleet.nextHop(from, to, (a, b) => Fleet.fleetLaneOpen(s, entry.ship, a, b));
  if (!hop) return { blocker: 'Waiting for an open course.' };
  const plan = Fleet.planFleetLeg(s, entry, hop, laneDays(systemById[from], systemById[hop]),
    null, { extraCost: cargo, reserveDays: 1, reserveFloor: floor, reservedStores });
  return plan.blocker ? plan : { ...plan, blocker: plan.cost + cargo > 0 && s.company.cash - plan.cost - cargo < floor ? 'Waiting for cash above the operating reserve.' : null };
}

function trySupply(s, entry, order, good, floor) {
  const from = entry.ship.location;
  const supplier = SITE.suppliers[good];
  const units = Math.min(transferable(s.development, good), SITE.lot, s.market.stations[supplier][good].stock,
    Fleet.fleetView(s, entry).getCargoCapacity());
  if (!units) return false;
  const cost = Trade.quote(s, supplier, good, units, 'buy').total;
  const plan = quoteSupply(s, entry, supplier === from ? SITE.port : supplier, floor, cost, supplier === from ? { [good]: units } : {});
  if (plan.blocker) return false;
  if (supplier === from) {
    Fleet.operatingSpend(s, entry, cost, 'tradeBuy');
    s.development.spent += cost;
    s.market.stations[supplier][good].stock -= units;
    const route = marketRoute(s, supplier, good);
    if (route) marketCashflow(s, route, supplier, cost);
    order.shipment = { good, units, paid: cost };
    note(s, entry.ship.name + ' bought and loaded ' + units + ' units of ' + GOODS[good].short.toLowerCase() + ' at ' + systemById[from].short + '.');
  }
  Fleet.launchFleetLeg(s, entry, plan);
  return true;
}

export function runDevelopmentShip(s, entry) {
  const order = developmentAssignment(s, entry.id);
  if (!order) return false;
  const book = s.development;
  if (order.shipment && entry.ship.location === SITE.port) {
    const { good, units } = order.shipment;
    book.stores[good] += units;
    note(s, entry.ship.name + ' unloaded ' + units + ' units of ' + GOODS[good].short.toLowerCase() + ' into the company project.');
    if (units > 0) serviceExperience(s, s.fleetView(entry), 'construction');
    order.shipment = null;
  }
  if (!order.shipment && (order.stop || book.stage >= SITE.work.length)) {
    book.supply = null;
    return true;
  }
  if (entry.holdUntil > s.day || Fleet.workBlocker(s, entry)) return true;
  const floor = officeReserve(s);
  if (order.shipment) {
    // The purchase desk is no longer needed once the cargo is aboard.
    const plan = quoteSupply(s, entry, SITE.port, floor);
    if (!plan.blocker) Fleet.launchFleetLeg(s, entry, plan);
    return true;
  }
  if (officerOnDuty(s, 'logistics')) {
    for (const good of goods) if (trySupply(s, entry, order, good, floor)) break;
  }
  return true;
}

export function advanceDevelopment(s) {
  const book = s.development;
  if (book.supply && !Fleet.getFleetShip(s, book.supply.id)) {
    if (book.supply.shipment) note(s, 'The project lost its supply ship and the shipment aboard it.');
    book.supply = null;
  }
  if (book.work && book.work.opened < s.day && ++book.work.elapsed >= SITE.work[book.stage].days) {
    const stage = SITE.work[book.stage];
    const vacancies = staffTarget(book) - (book.staff ?? staffTarget(book));
    book.stage++;
    if (staffTarget(book)) book.staff = staffTarget(book) - vacancies;
    book.work = null;
    if (ownsStation(s, SITE.port) && !book.due) book.due = s.day + SITE.cycle;
    note(s, stage.name + ' opened at Kiln Anchorage.');
  }
  if (book.due && book.due <= s.day) {
    book.due += SITE.cycle;
    book.arrears += stationUpkeep(s);
    if (s.company.cash >= book.arrears) {
      spend(s, book.arrears);
      book.arrears = 0;
    } else {
      const current = book.staff ?? staffTarget(book);
      book.staff = Math.max(0, current - Math.ceil(staffTarget(book) / 8));
      note(s, 'Maintenance bill unpaid. ' + (current - book.staff) + ' workers left Kiln Anchorage.');
    }
  }
}

function reclaimBlocker(s) {
  if (!staged(s) || !ownsShipyard(s, SITE.port)) return 'Use the operating company yard at Kiln Anchorage.';
  if ((s.market.hold.salvage?.qty ?? 0) < 4) return 'Bring four units of salvaged tech.';
  if (s.company.cash < 180) return 'The yard needs 180 GT for labour and test supplies.';
  return null;
}

export function developmentView(s) {
  const book = s.development;
  const stand = staged(s);
  const logistics = officerOnDuty(s, 'logistics');
  return { ...book, port: SITE.port, stages: SITE.work, suppliers: SITE.suppliers, stand, filingFee: SITE.filingFee,
    fileBlocker: readyForFiling(s), buildBlocker: workBlocker(s), logistics: logistics?.name ?? null,
    staff: book.staff ?? staffTarget(book), complement: staffTarget(book), signing: SITE.signing,
    upkeep: stationUpkeep(s), ownsStation: ownsStation(s, SITE.port), yardOnline: ownsShipyard(s, SITE.port), reclaimBlocker: reclaimBlocker(s), needs: needs(book),
    cargo: goods.map((good) => ({ good, quantity: stand ? Math.min(transferable(book, good), s.market.hold[good]?.qty ?? 0) : 0 })),
    candidates: book.filed && !book.supply && logistics ? s.fleet.map((entry) => ({ id: entry.id, name: entry.ship.name, blocker: eligible(s, entry) })) : [] };
}

export function developmentProblems(s) {
  const book = s.development;
  const stage = SITE.work[book.stage];
  const order = book.supply;
  if (book.stage < 0 || book.stage > SITE.work.length || (book.work && !stage)
    || (order?.shipment && ((!stage || !goods.includes(order.shipment.good))
      || order.shipment.units + book.stores[order.shipment.good] > (stage.needs[order.shipment.good] ?? 0)))) {
    return ['Invalid company development stage or material manifest'];
  }
  return [];
}
