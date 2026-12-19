import { formatTallies } from '../currency.js';
import { UNCHARTED_BY_REGION } from '../data/uncharted.js';
import { BORDER, CONTACTS, EXCHANGE } from '../data/contact.js';
import { systemById } from '../data/systems.js';
import { REACH_RULES } from '../data/reach.js';
import { deliverGoods, receiveStock } from './Trade.js';

const safeDay = (day, limit) => Number.isSafeInteger(day) && day > 0 && day <= limit;
const docked = (s, id) => !s.ship.travelPlan && s.ship.location === id;
const hasGoods = (s, good, qty) => (s.market.hold[good]?.qty ?? 0) >= qty;
const regionOf = (id) => systemById[id]?.region;
const border = (s) => s.contacts?.border;
const exchange = (s) => s.contacts?.exchange;
export const newContacts = () => ({ border: null, exchange: null });

export function loadContacts(s, raw) {
  const state = newContacts();
  const { day } = s;
  const b = raw?.border;
  if (safeDay(b?.start, day)) {
    const due = b.start + BORDER.days;
    const status = ['held', 'occupied'].includes(b.status) ? b.status : 'open';
    const held = status === 'held';
    state.border = {
      start: b.start, due, status,
      courierDue: status === 'open' && safeDay(b.courierDue, due) && b.courierDue > b.start ? b.courierDue : null,
      finished: status === 'open' ? null : safeDay(b.finished, day) ? b.finished : day,
      blockadeUntil: status === 'occupied' ? (safeDay(b.finished, day) ? b.finished : day) + BORDER.blockadeDays : null,
      cleared: safeDay(b.cleared, day) ? b.cleared : null,
      deliveredBy: held && b.deliveredBy === 'courier' ? 'courier' : held ? 'player' : null
    };
  }
  const t = raw?.exchange;
  if (safeDay(t?.start, day)) {
    const due = t.start + EXCHANGE.days;
    const status = ['rival-en-route', 'rival', 'player'].includes(t.status) ? t.status : 'open';
    state.exchange = {
      start: t.start, due, status,
      rivalDue: status === 'rival-en-route' && safeDay(t.rivalDue, due + EXCHANGE.rivalDays) ? t.rivalDue : status === 'rival-en-route' ? due + EXCHANGE.rivalDays : null,
      delivered: ['rival', 'player'].includes(status) ? safeDay(t.delivered, day) ? t.delivered : day : null,
      permit: safeDay(t.permit, day) ? t.permit : status === 'player' ? day : null
    };
  }
  return state;
}

export const isContactRegion = (id) => CONTACTS.some(({ region }) => region === id);
export function chartKnown(s, region) {
  if (Object.hasOwn(UNCHARTED_BY_REGION, region)) return Boolean(s.uncharted?.regions[region]?.charted);
  if (region === BORDER.region) return Boolean(border(s));
  if (region === EXCHANGE.region) return Boolean(exchange(s));
  return true;
}

function report(s, message, tone = 'info') {
  s.log(message);
  s.reach.news.unshift({ day: s.day, text: message, tone });
  s.reach.news.length = Math.min(s.reach.news.length, REACH_RULES.newsKept);
}

export function notePort(s, port) {
  if (!border(s) && (port === BORDER.staging || regionOf(port) === BORDER.region)) {
    s.contacts.border = { start: s.day, due: s.day + BORDER.days, status: 'open',
      courierDue: null, finished: null, blockadeUntil: null, cleared: null, deliveredBy: null };
    report(s, 'Last Survey confirms the Red Verge chart. An Orthean picket fired on the first survey ship. Dry Beacon is asking for medicine.', 'bad');
  }
  if (!exchange(s) && (port === EXCHANGE.staging || regionOf(port) === EXCHANGE.region)) {
    s.contacts.exchange = { start: s.day, due: s.day + EXCHANGE.days, status: 'open',
      rivalDue: null, delivered: null, permit: null };
    report(s, 'Line Three has translated the Exchange’s approach codes. Mooring Nine is offering a first shipment of parts and an inner-port permit.');
  }
}

// Coming back from the interior never requires a new crossing authorization.
export function destinationAccess(s, from, to) {
  if (from === to) return null;
  const target = regionOf(to);
  if (!isContactRegion(target)) return null;
  if (!chartKnown(s, target) && regionOf(from) !== target) {
    const staging = CONTACTS.find(({ region }) => region === target).staging;
    return `Confirm the local chart at ${systemById[staging].short} before crossing.`;
  }
  if (target === BORDER.region) {
    const state = border(s);
    if (to === BORDER.outpost) {
      if (regionOf(from) !== target && state?.status === 'occupied' && s.day < state.blockadeUntil) {
        return `Dry Beacon is screening inbound traffic until day ${state.blockadeUntil}. Ships can still leave for Longward.`;
      }
      return null;
    }
    if (!state?.cleared) return 'The Orthean picket is holding the interior lanes. Approach it from Dry Beacon.';
  }
  if (target === EXCHANGE.region && to !== EXCHANGE.port && !exchange(s)?.permit) {
    return 'The Exchange requires an inner-port permit. Apply at Mooring Nine.';
  }
  return null;
}

export function applyOccupation(s) {
  if (border(s)?.status !== 'occupied') return;
  s.factions.owners[BORDER.outpost] = BORDER.faction;
  s.factions.effects.security[BORDER.outpost] = -14;
  s.factions.effects.fuel[BORDER.outpost] = 1.45;
}

function reliefCompleted(s, carrier) {
  const state = border(s);
  Object.assign(state, { status: 'held', finished: s.day, deliveredBy: carrier, courierDue: null });
  report(s, `${carrier === 'courier' ? 'The Longward relief tender' : s.ship.name} delivered ${BORDER.reliefUnits} units of medicine to Dry Beacon. The civilian crews kept the berth open.`, 'good');
}

function startRivalDelivery(s) {
  const state = exchange(s);
  Object.assign(state, { status: 'rival-en-route', rivalDue: Math.min(s.day, state.due) + EXCHANGE.rivalDays });
  report(s, `${EXCHANGE.rival} accepted the Exchange tender at Line Three. Its shipment is due at Mooring Nine on day ${state.rivalDue}.`);
}

export function contactDay(s) {
  if (!s.ship.travelPlan) notePort(s, s.ship.location);
  const b = border(s);
  if (b?.status === 'open') {
    if (b.courierDue && s.day >= b.courierDue) {
      receiveStock(s, BORDER.outpost, BORDER.reliefGood, BORDER.reliefUnits);
      reliefCompleted(s, 'courier');
    } else if (s.day > b.due) {
      Object.assign(b, { status: 'occupied', finished: s.day, blockadeUntil: s.day + BORDER.blockadeDays });
      applyOccupation(s);
      report(s, `Dry Beacon fell to the Directorate. Inbound traffic from Longward is closed until day ${b.blockadeUntil}. The depot’s fuel price rose.`, 'bad');
    }
  }
  const t = exchange(s);
  if (t?.status === 'open' && s.day > t.due) startRivalDelivery(s);
  if (t?.status === 'rival-en-route' && s.day >= t.rivalDue) {
    receiveStock(s, EXCHANGE.port, EXCHANGE.good, EXCHANGE.units);
    Object.assign(t, { status: 'rival', delivered: s.day, rivalDue: null });
    report(s, `${EXCHANGE.rival} delivered ${EXCHANGE.units} units of parts to Mooring Nine. The Exchange issued the first permit to its captain.`, 'good');
  }
}

function reliefBlocker(s) {
  const state = border(s);
  if (state?.status !== 'open' || s.day > state.due) return 'The relief request has closed.';
  if (state.courierDue) return 'A funded tender is already bringing this shipment.';
  if (!docked(s, BORDER.outpost)) return 'Dock at Dry Beacon with the medicine.';
  return hasGoods(s, BORDER.reliefGood, BORDER.reliefUnits) ? null : `Bring ${BORDER.reliefUnits} units of medicine in your hold.`;
}

function courierBlocker(s) {
  const state = border(s);
  if (state?.status !== 'open' || s.day > state.due) return 'The relief request has closed.';
  if (state.courierDue) return 'A funded tender is already underway.';
  if (s.day + BORDER.courierDays > state.due) return 'A tender can no longer reach Dry Beacon by the deadline.';
  return s.company.cash < BORDER.courierCost ? 'The company account cannot cover the tender.' : null;
}

function exchangeBlocker(s) {
  const state = exchange(s);
  if (state?.status !== 'open' || s.day > state.due) return 'The first tender has closed.';
  if (!docked(s, EXCHANGE.port)) return 'Dock at Mooring Nine with the shipment.';
  return hasGoods(s, EXCHANGE.good, EXCHANGE.units) ? null : `Bring ${EXCHANGE.units} units of parts in your hold.`;
}

function permitBlocker(s) {
  const state = exchange(s);
  if (!state || !['rival', 'player'].includes(state.status)) return 'The registry opens general applications after the first parcel arrives.';
  if (state.permit) return 'Your company already holds permission for the inner ports.';
  if (!docked(s, EXCHANGE.port)) return 'Apply at Mooring Nine.';
  return s.company.cash < EXCHANGE.permitFee ? 'The company account cannot cover the permit.' : null;
}

function challengeBlocker(s) {
  const state = border(s);
  if (!state || !docked(s, BORDER.outpost)) return 'Dock at Dry Beacon to approach the picket.';
  if (state.cleared) return 'The picket has already withdrawn.';
  return s.ship.integrity < 35 ? 'Repair the flagship hull to at least 35% before approaching.' : null;
}

function pay(s, amount) {
  s.company.cash -= amount;
  s.trackFinance({ fees: amount });
}

export function contactAction(s, action) {
  const held = s.guard();
  if (held) return held;
  const b = border(s);
  const t = exchange(s);
  if (action === 'listen') {
    if (s.ship.travelPlan || !CONTACTS.some(({ staging }) => staging === s.ship.location)) return s.say('Confirm the report at its relay.', false);
    notePort(s, s.ship.location);
    return s.say('The relay chart is available on the Bridge.');
  }
  if (action === 'relief') {
    const blocker = reliefBlocker(s);
    if (blocker) return s.say(blocker, false);
    deliverGoods(s, BORDER.reliefGood, BORDER.reliefUnits, BORDER.reliefPay);
    reliefCompleted(s, 'player');
    return s.say(`Dry Beacon received the medicine and paid ${formatTallies(BORDER.reliefPay)}.`);
  }
  if (action === 'courier') {
    const blocker = courierBlocker(s);
    if (blocker) return s.say(blocker, false);
    pay(s, BORDER.courierCost);
    b.courierDue = s.day + BORDER.courierDays;
    return s.say(`Longward tender booked. Dry Beacon expects its medicine on day ${b.courierDue}.`);
  }
  if (action === 'first-tender') {
    const blocker = exchangeBlocker(s);
    if (blocker) return s.say(blocker, false);
    deliverGoods(s, EXCHANGE.good, EXCHANGE.units, EXCHANGE.payout);
    Object.assign(t, { status: 'player', delivered: s.day, permit: s.day });
    report(s, `${s.ship.name} delivered the first shipment of parts to Mooring Nine. The Exchange granted your company access to its inner ports.`, 'good');
    return s.say(`Shipment accepted. Received ${formatTallies(EXCHANGE.payout)} and an inner-port permit.`);
  }
  if (action === 'pass-tender') {
    if (t?.status !== 'open' || s.day > t.due) return s.say('The first tender has closed.', false);
    startRivalDelivery(s);
    return s.say(`You passed. ${EXCHANGE.rival} is carrying the shipment.`);
  }
  if (action === 'permit') {
    const blocker = permitBlocker(s);
    if (blocker) return s.say(blocker, false);
    pay(s, EXCHANGE.permitFee);
    t.permit = s.day;
    return s.say('The Exchange registered every ship in your company for the inner ports.');
  }
  if (action === 'approach-picket') {
    const blocker = challengeBlocker(s);
    if (blocker) return s.say(blocker, false);
    s.startContactCombat(BORDER.enemy, b.status === 'occupied' ? 66 : 54);
    return s.say('The Orthean picket ignored the approach signal and opened fire.');
  }
  return s.say('Unknown first-contact action.', false);
}

export function recordBattle(s, enemy, outcome) {
  const state = border(s);
  if (enemy !== BORDER.enemy || !state || state.cleared || !['won', 'surrendered'].includes(outcome)) return null;
  state.cleared = s.day;
  const text = 'The Orthean picket withdrew. Interior corridors in the Red Verge are open to your company.';
  report(s, text, 'good');
  return text;
}

export function contactView(s) {
  const b = border(s);
  const t = exchange(s);
  return {
    border: b ? { ...b, reliefBlocker: reliefBlocker(s), courierBlocker: courierBlocker(s), challengeBlocker: challengeBlocker(s) } : null,
    exchange: t ? { ...t, deliveryBlocker: exchangeBlocker(s), permitBlocker: permitBlocker(s) } : null
  };
}

export function contactTraffic(s) {
  const b = border(s);
  const t = exchange(s);
  const passage = (name, from, to, due, days) => ({
    name, from, to, progress: Math.max(0.04, Math.min(0.96, (days - (due - s.day) + 0.5) / days))
  });
  return [
    ...(b?.courierDue ? [passage('Longward relief tender', BORDER.staging, BORDER.outpost, b.courierDue, BORDER.courierDays)] : []),
    ...(t?.rivalDue ? [passage(EXCHANGE.rival, EXCHANGE.staging, EXCHANGE.port, t.rivalDue, EXCHANGE.rivalDays)] : [])
  ];
}

export function contactProblems(s) {
  const b = border(s);
  const t = exchange(s);
  if (b && (b.due !== b.start + BORDER.days || (b.status !== 'open') !== Boolean(b.finished)
    || (b.status === 'held') !== Boolean(b.deliveredBy) || (b.status === 'occupied' && s.factions.owners[BORDER.outpost] !== BORDER.faction)
    || (b.courierDue && (b.status !== 'open' || b.courierDue > b.due)))) return ['Invalid Dry Beacon dispatch'];
  if (t && (t.due !== t.start + EXCHANGE.days || ['player', 'rival'].includes(t.status) !== Boolean(t.delivered)
    || (t.status === 'rival-en-route') !== Boolean(t.rivalDue) || (t.status === 'player' && !t.permit))) return ['Invalid Mooring Nine tender'];
  return [];
}
