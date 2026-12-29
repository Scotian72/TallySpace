import { MESS_PACKS } from '../data/processing.js';
import { VOYAGE_STORES as RULES } from '../data/shipOperations.js';
import { laneDays, systemById } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { formatTallies } from '../currency.js';
import { isGateLane } from './Regions.js';
import { travelDelay } from './Reach.js';
import { marketCashflow, marketRoute } from './Demand.js';
import { quote as marketQuote } from './Trade.js';

const goods = ['food', 'water'];
const stored = (raw) => Number.isSafeInteger(raw) ? Math.max(0, Math.min(RULES.lockerCapacity, raw)) : 0;

export function restoreVoyageStores(ship) {
  const p=ship.pantry;
  if (p && (!Object.hasOwn(MESS_PACKS,p.kind) || !Number.isSafeInteger(p.units) || p.units<1
    || p.units>10 || !Number.isSafeInteger(p.until) || p.until<1)) delete ship.pantry;
  if (ship.stores) {
    const { food, water, returnTo } = ship.stores;
    ship.stores = { food: stored(food), water: stored(water), returnTo: Object.hasOwn(systemById, returnTo) ? returnTo : null };
  }
  const plan = ship.travelPlan;
  if (plan && Object.hasOwn(plan, 'rationRate') &&
    (!Number.isSafeInteger(plan.rationRate) || plan.rationRate < 1 || plan.rationRate > RULES.lockerCapacity)) delete plan.rationRate;
}

export function provisionQuote(s, view, to, days, reserved = {}) {
  const { ship } = view;
  const from = ship.location;
  if (!Number.isSafeInteger(days) || days < 1 || !systemById[to] || systemById[from]?.wild || systemById[to].wild) return null;
  const returning = ship.stores?.returnTo === to;
  if (!returning && days < RULES.longDays && !(days >= RULES.gateDays && isGateLane(from, to))) return null;
  const homeDays = returning ? 0 : view.getVoyageDays(laneDays(systemById[to], systemById[from])) + travelDelay(s, to, from);
  const returnFuel = returning ? 0 : view.getVoyageFuel(homeDays + RULES.reserveDays);
  const fuel = view.getVoyageFuel(days) + returnFuel;
  const rate = Math.max(1, Math.ceil(view.company.crew.length / RULES.peoplePerLot));
  const target = (days + homeDays + RULES.reserveDays) * rate;
  let blocker = fuel > view.getFuelCapacity() ? `Needs ${fuel} fuel for passage and reserve. The tank holds ${view.getFuelCapacity()}.`
    : target > RULES.lockerCapacity ? 'The voyage exceeds the provision locker’s capacity.' : null;
  const lines = [];
  for (const good of goods) {
    const packed=good==='food'?Math.min(ship.pantry?.units??0,rate*Math.max(0,(ship.pantry?.until??0)-s.day)):0;
    const units = Math.max(0, target - (ship.stores?.[good] ?? 0) - packed);
    const stock = (s.market.stations[from]?.[good]?.stock ?? 0) - (reserved[good] ?? 0);
    if (units > 0 && units > stock) blocker ??= `${systemById[from].short} has ${Math.max(0, stock)} ${GOODS[good].short.toLowerCase()} available. This ship needs ${units} more.`;
    if (units) lines.push({ good, units, cost: marketQuote(s, from, good, units, 'buy', stock).total });
  }
  return { from, to, rate, target, homeDays, returnFuel, fuel, lines, blocker,
    returning, stayPort: returning ? null : from, cost: lines.reduce((sum, line) => sum + line.cost, 0) };
}

export function reserveStores(reserved, provision) {
  for (const { good, units } of provision?.lines ?? []) reserved[good] = (reserved[good] ?? 0) + units;
}

export function loadProvisionOrder(s, ship, provision, spend) {
  if (!provision) return;
  const stores = ship.stores ??= { food: 0, water: 0, returnTo: null };
  for (const { good, units, cost } of provision.lines) {
    s.market.stations[provision.from][good].stock -= units;
    const route = marketRoute(s, provision.from, good);
    if (route) marketCashflow(s, route, provision.from, cost);
    stores[good] += units;
  }
  if (provision.cost) spend(provision.cost);
  stores.returnTo = provision.stayPort;
}

export function provisionNote(provision) {
  return provision ? ` Stores loaded for ${provision.target} food and ${provision.target} water${provision.cost ? ' · ' + formatTallies(provision.cost) : ''}.${provision.returnFuel ? ' ' + provision.returnFuel + ' fuel allowed for the return.' : ''}` : '';
}

export function consumeVoyageStores(s, ship, crew, announce, rate = ship.travelPlan?.rationRate) {
  const pack=ship.pantry;
  let eaten=0;
  if (pack && pack.until<s.day) {
    announce(pack.units+' unused meal packs expired aboard '+ship.name+'.');
    delete ship.pantry;
  } else if (pack) {
    const need=rate || Math.max(1,Math.ceil(crew.length/RULES.peoplePerLot));
    eaten=Math.min(need,pack.units);
    pack.units-=eaten;
    if (eaten===need) for (const person of crew) {
      if (pack.kind!=='dry') person.morale=Math.min(100,person.morale+1);
      if (pack.kind==='galley') person.fatigue=Math.max(0,person.fatigue-2);
    }
    if (!pack.units) delete ship.pantry;
  }
  if (!rate) return;
  const stores = ship.stores ??= { food: 0, water: 0, returnTo: null };
  const missing = goods.filter((good) => stores[good] < (good==='food'?rate-eaten:rate));
  stores.food=Math.max(0,stores.food-rate+eaten);
  stores.water=Math.max(0,stores.water-rate);
  if (!missing.length) return;
  for (const person of crew) {
    person.morale = Math.max(0, person.morale - RULES.shortageMorale);
    person.fatigue = Math.min(100, person.fatigue + RULES.shortageFatigue);
  }
  announce('Short on ' + missing.join(' and ') + ' underway. The crew is tiring and losing morale.');
}
