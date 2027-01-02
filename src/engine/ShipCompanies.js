import { COMPLEMENTS, MESS, WATCHES } from '../data/shipCompanies.js';
import { SMALL_CRAFT } from '../data/smallCraft.js';
import { crewArchetypes } from '../data/crewArchetypes.js';
import { traits } from '../data/traits.js';
import { systemById } from '../data/systems.js';
import { quote } from './Trade.js';
import { marketCashflow, marketRoute } from './Demand.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { spend, signFleetCrew } from './Fleet.js';
import CrewGenerator from './CrewGenerator.js';
import RNG from './RNG.js';

const limit = (v, max, fallback = 0) => Number.isSafeInteger(v) && v >= 0 && v <= max ? v : fallback;
const valid = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
const count = h => h.service + h.deck;
const rate = h => Math.ceil(count(h) / MESS.perLot);
export const complement = ship => COMPLEMENTS[ship.design?.frame] ?? null;
export const pay = h => h ? count(h) * WATCHES[h.policy ?? 'regular'].pay + 3 * h.deck : 0;
export const wages = ship => pay(ship.hands);
export const fleetPay = s => wages(s.ship) + s.fleet.reduce((n, e) => n + wages(e.ship), 0);
const fresh = () => ({ service: 0, deck: 0, policy: 'regular', morale: 75, auto: false,
  food: 0, water: 0, parts: 0, watches: 0, seed: 0, quit: 0, hungry: false });
export function restoreHands(ship) {
  const h = ship.hands, cap = complement(ship);
  if (!h || !cap) { delete ship.hands; return; }
  const max = rate(cap) * MESS.days;
  ship.hands = { service: limit(h.service, cap.service), deck: limit(h.deck, cap.deck),
    policy: valid(WATCHES, h.policy) ? h.policy : 'regular', auto: h.auto === true, hungry: h.hungry === true,
    morale: limit(h.morale, 100, 75), watches: limit(h.watches, MESS.review),
    seed: h.service ? limit(h.seed, 2147483647) : 0, quit: limit(h.quit, 999999),
    food: limit(h.food, max), water: limit(h.water, max), parts: limit(h.parts, MESS.spares) };
  if (!ship.hands.service) ship.hands.seed = 0;
}

export function shortage(ship) {
  const cap = complement(ship);
  if (!cap) return 0;
  const h = ship.hands;
  return Math.max(1 - (h?.service ?? 0) / cap.service, h?.hungry ? 1 : 0, (h?.morale ?? 75) < 35 ? 0.5 : 0);
}

function charge(s, e, cost) {
  if (!cost) return;
  if (e) spend(s, e, cost, 'otherExpense');
  else {
    s.company.cash -= cost;
    bookFlagshipFinance(s, { otherExpense: cost });
    s.recordTaskFleetCost('flagship', cost);
  }
}

function atPort(s, e, ship) {
  return !ship.travelPlan && !ship.laidUp && !systemById[ship.location]?.wild && !!s.market.stations[ship.location]
    && !(e && s.taskFleetFor(e.id)?.run);
}

function supply(s, ship, h, days, budget) {
  const port = ship.location, lines = [];
  let total = 0;
  for (const good of ['food', 'water', 'parts']) {
    const stock = s.market.stations[port][good]?.stock ?? 0;
    const target = good === 'parts' ? (h.deck ? MESS.spares : 0) : days * rate(h);
    const units = Math.min(stock, target - h[good]);
    if (units <= 0) continue;
    const cost = quote(s, port, good, units, 'buy', stock).total;
    if (cost + total > budget) continue;
    total += cost;
    lines.push({ good, units, cost });
  }
  return { lines, total };
}

function automaticOrder(s, ship, h) {
  const budget = Math.min(MESS.autoLimit, s.company.cash);
  // Shorten the order before spending the whole allowance on one commodity.
  for (let days = 7; days >= 1; days--) {
    const order = supply(s, ship, h, days, Infinity);
    const basics = order.lines.filter(line => line.good !== 'parts');
    const total = basics.reduce((n, line) => n + line.cost, 0);
    if (order.total <= budget) return order;
    if (total <= budget) return { lines: basics, total };
  }
  return { lines: [], total: 0 };
}

export function rationEstimate(s, ship, days) {
  const h = ship.hands;
  if (!h || !count(h)) return 0;
  const lots = rate(h) * days;
  return ['food', 'water'].reduce((sum, good) => sum + quote(s, ship.location, good, lots, 'buy').total, 0);
}

function load(s, ship, h, e, order) {
  charge(s, e, order.total);
  for (const { good, units, cost } of order.lines) {
    s.market.stations[ship.location][good].stock -= units;
    const route = marketRoute(s, ship.location, good);
    if (route) marketCashflow(s, route, ship.location, cost);
    h[good] += units;
  }
}

function nominee(s, h) {
  if (!h.seed || !h.service) return null;
  const generator = new CrewGenerator({ rng: new RNG(h.seed), archetypes: crewArchetypes, traits });
  const person = generator.generateCandidate(['Pressure Technician', 'Convoy Gunnery Chief', 'Veteran Pilot', 'Salvage Rat']);
  person.personalHistory = 'Recommended for a permanent berth after serving on the maintenance watch.';
  return person;
}

export function watchView(s, id) {
  const e = id === 'flagship' ? null : s.getFleetShip(id);
  const ship = e ? e.ship : id === 'flagship' ? s.ship : null;
  const cap = ship && complement(ship);
  if (!cap) return null;
  const h = ship.hands ?? fresh(), docked = atPort(s, e, ship);
  const order = docked ? supply(s, ship, h, MESS.days, Infinity) : null;
  const person = nominee(s, h);
  const named = (e?.crew ?? s.company.crew).length;
  return { h, cap, named, total: named + count(h), dayPay: pay(h), rate: rate(h), order, docked,
    short: Math.round(shortage(ship) * 100), full: pay({ ...cap, policy: h.policy }),
    jobs: ['service', 'deck'].map(job => {
      const number = cap[job] - h[job];
      return { job, number, cost: 2 * (pay({ ...h, [job]: cap[job] }) - pay(h)) };
    }), person, nomineePay: person && s.crewDailyPay(person, e),
    canPromote: !!person && named < ship.maxCrew && docked && !s.reservedCrewNames().has(person.name) };
}

export function watchAction(s, id, action) {
  const v = watchView(s, id);
  if (!v) return s.say('Choose a large hull.', false);
  const { h, order, docked, person } = v;
  const e = id === 'flagship' ? null : s.getFleetShip(id), ship = e?.ship ?? s.ship;
  const job = v.jobs.find(j => j.job === action);
  if (job) {
    if (!docked || !job.number || job.cost > s.company.cash) return s.say('Need vacancies, a staffed port and signing pay.', false);
    charge(s, e, job.cost);
    if (!count(h)) h.morale = 75;
    h[action] += job.number;
  } else if (action === 'load') {
    if (!order?.total || order.total > s.company.cash) return s.say('Check the port stock and cash balance.', false);
    load(s, ship, h, e, order);
  } else if (action === 'auto') h.auto = !h.auto;
  else if (valid(WATCHES, action)) h.policy = action;
  else if (person && ['promote', 'pass'].includes(action)) {
    if (action === 'promote') {
      if (!v.canPromote) return s.say('Dock with an open named berth and a unique candidate.', false);
      const result = e ? signFleetCrew(s, e, person, { signing: 0 }) : s.signCrew(person, null, 0);
      if (!result.ok) return result;
      h.service--;
    }
    h.seed = h.watches = 0;
  } else return s.say('No such watch order.', false);
  ship.hands = h;
  return s.say(ship.name + ' · ' + (job ? job.number + ' volunteers signed on. Check mess supplies.'
    : action === 'promote' ? person.name + ' joined the named roster.' : 'Watch orders updated.'));
}

function repairDeck(ship, h, cap, crew) {
  if (!h.parts || !h.deck || !ship.hangar || ship.compartments.engineeringBay < 40) return;
  if (ship.design.frame === 'carrier' && !crew.some(p => p.name === ship.hangar.deck?.technician && p.isFit && p.fatigue < 90)) return;
  for (const item of ship.hangar.craft) {
    if (!item.stored || item.wing || item.state !== 'berthed') continue;
    const systems = item.stored.compartments;
    const baseline = SMALL_CRAFT[item.templateId].compartments;
    const worst = Object.keys(baseline).filter(k => systems[k] > 0 && systems[k] < baseline[k])
      .sort((a, b) => systems[a] - systems[b])[0];
    if (!worst) continue;
    systems[worst] = Math.min(baseline[worst], systems[worst] + Math.ceil(12 * h.deck / cap.deck));
    h.parts--;
    break;
  }
}

export function advanceWatch(s, ship, e = null) {
  const h = ship.hands;
  if (!h || !count(h)) return;
  const cap = complement(ship), docked = atPort(s, e, ship);
  const bill = pay(h), paid = s.company.cash >= bill;
  // Contract pay falls due even in a cash crisis. Never erase the debt on departure.
  charge(s, e, bill);
  const use = rate(h);
  if (h.auto && docked && Math.min(h.food, h.water) < 3 * use) {
    load(s, ship, h, e, automaticOrder(s, ship, h));
  }
  const hungry = Math.min(h.food, h.water) < use;
  if (hungry && !h.hungry) s.log(ship.name + ' · Mess short of food or water. Watch performance is down.');
  h.hungry = hungry;
  for (const key of ['food', 'water']) h[key] = Math.max(0, h[key] - use);
  const change = WATCHES[h.policy].morale - (paid ? 0 : 12) - (hungry ? 10 : 0);
  h.morale = Math.max(0, Math.min(100, h.morale + change));
  if (!hungry && paid && !ship.laidUp) {
    repairDeck(ship, h, cap, e?.crew ?? s.company.crew);
    if (ship.captain && h.service && h.morale >= 60 && !h.seed && ++h.watches >= MESS.review) {
      h.watches = MESS.review;
      const taken = s.reservedCrewNames();
      for (let i = 0; i < 10; i++) {
        h.seed = s.rng.int(1, 2147483646);
        const candidate = nominee(s, h);
        if (taken.has(candidate.name)) { h.seed = 0; continue; }
        s.log(ship.name + ' · ' + ship.captain.name + ' recommends ' + candidate.name + ' for a named berth.');
        break;
      }
    }
  }
  if (h.morale <= 25 && docked) {
    const left = count(h);
    for (const job of ['service', 'deck']) h[job] -= Math.ceil(h[job] / 5);
    h.quit += left - count(h);
    h.morale += 12;
    if (!h.service) h.seed = h.watches = 0;
    s.log(ship.name + ' · ' + (left - count(h)) + ' hands resigned. Review rotations, pay and supplies.');
  }
}

export function watchAlert(ship) {
  const cap = complement(ship);
  if (!cap) return null;
  const h = ship.hands;
  if (!h?.service) return ship.name + ' needs maintenance hands. Contract odds and wear are affected.';
  if (Math.min(h.food, h.water) < rate(h) * 3) return ship.name + ' has under three days of mess supplies. Check the ship’s company.';
  if (h.morale <= 35) return ship.name + ' has low watch morale. Expect resignations in port.';
  if (h.seed) return ship.name + ' has a promotion recommendation. Review the ship’s company.';
  return null;
}

export function watchProblems(ship) {
  if (!ship.hands) return [];
  const copy = { ...ship };
  restoreHands(copy);
  return !copy.hands || Object.keys(copy.hands).some(k => copy.hands[k] !== ship.hands[k])
    ? [ship.name + ' has invalid watch numbers or stores'] : [];
}
