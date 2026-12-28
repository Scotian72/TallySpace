import { serviceExperience } from './CrewCareer.js';
import { outputReserve } from './ResourcePlan.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { COLONY_RULES } from '../data/frontierColony.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { earn, report } from './Fleet.js';
import * as Trade from './Trade.js';
import { record } from './FrontierAccounts.js';
import { commerceParts } from './FrontierCommerce.js';

function seller(project, good) {
  return good === 'ore' ? project.colony : project.station;
}

function terms(good) {
  return good === 'ore' ? COLONY_RULES.export : STATION_RULES.export;
}

const exportedGood = (sale) => sale.good ?? 'parts';

function pending(project, good) {
  return Object.values(project.orders).flatMap(({ sale }) => sale && exportedGood(sale) === good ? [sale] : []);
}

function bookLot(s, project, entry, depot, good, capacity) {
  const account = seller(project, good);
  const rules = terms(good);
  const outstanding = pending(project, good).reduce((sum, sale) => sum + sale.units, 0);
  const stock = s.market.stations[depot][good].stock;
  const room = Math.max(0, Trade.normalStock(depot, good) + rules.stockRoom - stock - outstanding);
  const reserve = outputReserve(project,good);
  let units = Math.min(capacity, rules.lot, room, Math.max(0, account[good] - reserve));
  const quote = (qty) => Trade.quote(s, depot, good, qty, 'sell', stock + outstanding).total;
  while (units > 0 && quote(units) > account.buyer) units--;
  if (units <= 0) return null;
  const value = quote(units);
  account[good] -= units;
  account.buyer -= value;
  account.lastBooked = s.day;
  report(s, entry, `Booked ${units} surplus ${good} for sale at ${systemById[depot].short} for ${formatTallies(value)}.`, false);
  return { good, units, value };
}

export function bookExport(s, project, entry, depot, capacity) {
  if (!project.station?.opened || project.station.integrity < STATION_RULES.minimumIntegrity) return null;
  const available = ['parts', 'ore'].filter((good) => {
    const account = seller(project, good);
    return account?.opened && account.exportEnabled;
  }).sort((a, b) => seller(project, a).lastBooked - seller(project, b).lastBooked);
  for (const good of available) {
    const sale = bookLot(s, project, entry, depot, good, capacity);
    if (sale) return sale;
  }
  return null;
}

export function loadExport(raw, project) {
  if (!raw) return null;
  const good = exportedGood(raw);
  if (good !== 'parts' && good !== 'ore') return null;
  const account = seller(project, good);
  const rules = terms(good);
  if (!account?.opened || !Number.isSafeInteger(raw.units) || raw.units < 1 || raw.units > rules.lot
    || !Number.isSafeInteger(raw.value) || raw.value < 1 || raw.value > account.buyer) return null;
  const outgoing = pending(project, good).reduce((sum, sale) => sum + sale.units, 0);
  const produced = good === 'parts' ? account.made : account.produced - account.surfaceOre;
  const commissioned = good === 'parts' ? commerceParts(project) : (account.oreUsed ?? 0);
  if (account[good] + account.manual + account.sold + outgoing + commissioned + raw.units > produced) return null;
  account.buyer -= raw.value;
  return { good, units: raw.units, value: raw.value };
}

export function resetBuyerEscrow(project) {
  for (const good of ['parts', 'ore']) {
    const account = seller(project, good);
    if (account?.opened) account.buyer = terms(good).budget - account.income;
  }
}

export function releaseExport(project, sale) {
  seller(project, exportedGood(sale)).buyer += sale.value;
}

export function finishExport(s, project, entry, order, depot, note) {
  const { units, value } = order.sale;
  const good = exportedGood(order.sale);
  const account = seller(project, good);
  Trade.receiveStock(s, depot, good, units);
  earn(s, entry, value);
  record(project, s.day, 'sales', value);
  account.sold += units;
  if (units) serviceExperience(s, s.fleetView(entry), 'returns');
  account.income += value;
  const cargo = good === 'ore' ? 'colony ore' : 'factory parts';
  note(`${entry.ship.name} sold ${units} ${cargo} at ${systemById[depot].short}. ${formatTallies(value)} paid.`);
  order.sale = null;
}
