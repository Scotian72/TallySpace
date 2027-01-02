import { REGIONS } from '../data/regions.js';
import { systemById } from '../data/systems.js';
import * as Fleet from './Fleet.js';
import { chartKnown } from './Contacts.js';
import { officeReserve, officerOnDuty } from './OfficeDesk.js';
import { escortReadiness } from './MiningPatrol.js';
import { towQuote, tugView, dispatchTug } from './TugOperations.js';
import { orderSearch, searchQuote } from './SalvageCompany.js';
import { towEquipment, towSupportAction } from './TowCombat.js';
import { isGateLane } from './Regions.js';
import { formatTallies as money } from '../currency.js';

const monthDays = 30;
const maxBudget = 500000;
const maxRisk = 60;
const convoyCeiling = 62000;
const policies = ['hire', 'flex', 'own'];
const short = (port) => systemById[port]?.short ?? 'Unknown berth';
const month = (s) => Math.floor((s.day - 1) / monthDays);
const shipId = (id) => typeof id === 'string' && /^FS-[1-9]\d{0,6}$/.test(id);
const amount = (n, cap = 1e9) => Number.isSafeInteger(n) && n >= 0 ? Math.min(n, cap) : 0;
const freshMonth = (cycle) => ({ cycle, spent: 0, sidePaid: 0, sideCosts: 0, hires: 0, scouts: 0, recoveries: 0, sales: 0 });

export const newSalvageDesk = () => ({ order: null, enabled: false, side: null, convoyCash: convoyCeiling, current: freshMonth(0), history: [], notes: [], status: '' });
export const salvageSide = (s, id) => s.salvageDesk?.side?.ship === id ? s.salvageDesk.side : null;

function rollMonth(s) {
  const desk = s.salvageDesk;
  const cycle = month(s);
  if (desk.current.cycle === cycle) return;
  if (desk.order || desk.current.spent || desk.current.sidePaid) {
    desk.history.unshift(desk.current);
    desk.history.length = Math.min(8, desk.history.length);
  }
  desk.convoyCash = Math.min(convoyCeiling, desk.convoyCash + (cycle - desk.current.cycle) * 46000);
  desk.current = freshMonth(cycle);
}

export function spendBlocker(s, value) {
  if (value <= 0) return null;
  const desk = s.salvageDesk;
  const spent = desk.current.cycle === month(s) ? desk.current.spent : 0;
  if (!desk.order || value > desk.order.budget - spent) return 'Salvage desk purchasing limit reached.';
  return s.company.cash - value < officeReserve(s) ? 'Waiting for cash above the office operating reserve.' : null;
}

export function bookDeskCash(s, value) {
  if (value <= 0) return;
  rollMonth(s);
  s.salvageDesk.current.spent += value;
}

export function recordSide(s, id, type, value) {
  const side = salvageSide(s, id);
  if (!side?.contract || value <= 0) return;
  rollMonth(s);
  s.salvageDesk.current[type === 'income' ? 'sidePaid' : 'sideCosts'] += value;
  if (type === 'income') side.paid += value;
}

function write(s, text) {
  const desk = s.salvageDesk;
  desk.status = text;
  desk.notes.unshift({ day: s.day, text });
  desk.notes.length = Math.min(12, desk.notes.length);
  s.log(text);
}

const duty = (s) => officerOnDuty(s, 'dispatch') ?? officerOnDuty(s, 'deputy');

export function setSalvageDesk(s, form) {
  if (!s.companyHq.active) return s.say('Lease a company office first.', false);
  const { scout, tug, escort: optional } = form ?? {};
  const escort = optional || null;
  const { region, cover } = form ?? {};
  const budget = Number(form?.budget);
  const minMargin = Number(form?.minMargin);
  const sideWork = form?.sideWork === true || form?.sideWork === 'yes';
  const ships = [scout, tug, ...(escort ? [escort] : [])];
  if (!Object.hasOwn(REGIONS, region) || !chartKnown(s, region) || !policies.includes(cover)
    || new Set(ships).size !== ships.length || ships.some((id) => !shipId(id) || !s.getFleetShip(id))
    || (cover === 'own' && !escort) || (sideWork && !escort)
    || !Number.isSafeInteger(budget) || budget < 0 || budget > maxBudget
    || !Number.isSafeInteger(minMargin) || minMargin < 0 || minMargin > 15000) return s.say('Choose a charted sector, distinct ships and a valid budget.', false);
  if (sideWork && Fleet.workBlocker(s, s.getFleetShip(escort)) && !s.getFleetShip(escort).ship.salvageDisabled)
    return s.say('Appoint a crewed escort before authorizing side contracts.', false);
  const desk = s.salvageDesk;
  desk.order = { scout, tug, escort, region, cover, budget, sideWork, minMargin };
  desk.enabled = true;
  for (const id of ships) {
    const entry = s.getFleetShip(id);
    if (!entry.ship.travelPlan && !entry.ship.activeContract && !s.getOtherRegularDuty(id) && !s.taskFleetFor(id)
      && !s.getSurveyAssignment(id) && !s.getMiningAssignment(id) && !entry.rescue) {
      Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
      entry.jobOffers = [];
    }
  }
  write(s, 'Salvage desk ordered to work ' + REGIONS[region].name + ' with a monthly purchasing ceiling of ' + money(budget) + '.');
  return s.say(duty(s) ? 'Salvage dispatch authorized.' : 'Salvage orders saved. Post a dispatcher to put them into effect.');
}

export function pauseSalvageDesk(s) {
  s.salvageDesk.enabled = false;
  return s.say('Salvage desk paused. Booked work is still in progress.');
}

function returnSide(s) {
  const desk = s.salvageDesk;
  const side = desk.side;
  if (!side) return;
  const ship = Fleet.getFleetShip(s, side.ship);
  const releaseFee = () => {
    desk.convoyCash = Math.min(convoyCeiling, desk.convoyCash + Math.max(0, side.reserved - side.paid));
    side.reserved = 0;
  };
  if (!ship) { releaseFee(); desk.side = null; write(s, 'Side contract closed when its ship left the roster.'); return; }
  if (ship.ship.travelPlan || ship.ship.activeContract) return;
  releaseFee();
  if (ship.ship.location === side.home) {
    desk.side = null;
    write(s, ship.ship.name + ' is back at ' + short(side.home) + ' and available for recovery cover.');
    return;
  }
  const next = Fleet.nextHop(ship.ship.location, side.home, (a, b) => !isGateLane(a, b) && Fleet.fleetLaneOpen(s, ship.ship, a, b));
  if (!next) { desk.status = 'The escort’s return lane is closed.'; return; }
  const leg = Fleet.planFleetLeg(s, ship, next, s.laneDays(systemById[ship.ship.location], systemById[next]), null, { reserveDays: 1 });
  const blocked = leg.blocker ?? spendBlocker(s, leg.cost);
  if (blocked) { desk.status = blocked; return; }
  Fleet.launchFleetLeg(s, ship, leg);
  bookDeskCash(s, leg.cost);
}

function purchase(s, cost, action) {
  const blocker = spendBlocker(s, cost);
  if (blocker) { s.salvageDesk.status = blocker; return null; }
  const result = action();
  if (!result.ok) { s.salvageDesk.status = result.message; return null; }
  bookDeskCash(s, cost);
  return result;
}

function workYard(s, plan) {
  const desk = s.salvageDesk;
  const prize = s.getPrizeRecovery().prize;
  if (prize?.licensed && prize.recovery?.desk && !prize.titleBlocker) {
    const result = purchase(s, prize.fee, () => s.recoverPrize('claim-company', prize.id));
    if (result) write(s, 'HQ registered ' + prize.name + ' for ' + money(prize.fee) + '.');
  }
  for (const row of s.getSalvageCompany(plan.region).projects) {
    if (!row.account.desk || row.crew || row.quote.blocker || row.yard.blocker || row.yard.work) continue;
    const { refit, quote, yard } = row;
    const gain = refit.projected - quote.value - refit.cost - yard.berth * refit.days;
    if (refit.points && gain >= plan.minMargin) {
      const result = purchase(s, refit.cost, () => s.serviceHull(row.id, 'salvage-refit'));
      if (result) { write(s, 'HQ ordered a ' + money(refit.cost) + ' refit for ' + row.ship.name + '.'); continue; }
    }
    const result = s.sellFleetShip(row.id, { retain: [] });
    if (result.ok) {
      desk.current.sales++;
      write(s, 'HQ sold ' + row.ship.name + ' for ' + money(quote.value) + '.');
    }
  }
}

function recoveryQuote(s, plan) {
  const offers = tugView(s, plan.region).wrecks.filter((row) => row.mode === 'tow'
    && s.salvageRegistry.sites.some((wreck) => wreck.id === row.wreck && !wreck.registered && !wreck.capture));
  const options = plan.cover === 'hire' ? ['hire'] : plan.cover === 'own' ? [plan.escort] : [plan.escort, 'hire'].filter(Boolean);
  for (const offer of offers) {
    for (const cover of options) {
      const q = towQuote(s, offer.key, plan.tug, cover);
      if (!q.blocker && q.risk <= maxRisk && !spendBlocker(s, q.hireFee)) return { offer, cover, quote: q };
    }
  }
  return null;
}

function available(s, entry) {
  return entry && !entry.ship.travelPlan && !entry.ship.activeContract && !entry.rescue
    && !s.getOtherRegularDuty(entry.id) && !s.getSurveyAssignment(entry.id) && !s.getMiningAssignment(entry.id) && !s.taskFleetFor(entry.id);
}

function workEscort(s, plan) {
  const desk = s.salvageDesk;
  const entry = s.getFleetShip(plan.escort);
  if (!available(s, entry) || escortReadiness(s, entry)) return;
  const gear = towEquipment(s, entry);
  if (gear.cost && !gear.blocker) purchase(s, gear.cost, () => towSupportAction(s, 'rearm', entry.id));
  const tug = s.getFleetShip(plan.tug);
  if (!tug || tug.ship.travelPlan) return;
  if (entry.ship.location !== tug.ship.location) {
    if (plan.cover !== 'hire' && !desk.side && systemById[entry.ship.location].region === plan.region
      && systemById[tug.ship.location].region === plan.region) {
      desk.side = { ship: entry.id, home: tug.ship.location, day: s.day, reserved: 0, paid: 0, contract: null, fee: 0 };
      returnSide(s);
    }
    return;
  }
  if (!plan.sideWork || desk.side || s.getTugAssignment(tug.id) || desk.notes.some((row) => row.day === s.day && row.text.startsWith('HQ sent the escort'))) return;
  const offer = Fleet.salvageEscortOffer(s, entry, plan.region, plan.minMargin, desk.convoyCash);
  if (!offer || spendBlocker(s, offer.leg.cost + offer.returnCost)) return;
  desk.convoyCash -= offer.fee;
  desk.side = { ship: entry.id, home: entry.ship.location, day: s.day, reserved: offer.fee, paid: 0, contract: offer.contract.id, fee: offer.fee };
  Fleet.launchSalvageEscortJob(s, entry, offer);
  bookDeskCash(s, offer.leg.cost);
  desk.current.hires++;
  write(s, 'HQ sent the escort ' + entry.ship.name + ' on paid ' + offer.contract.type.toLowerCase() + ' work to ' + short(offer.contract.destination) + '.');
}

export function advanceSalvageDesk(s) {
  rollMonth(s);
  returnSide(s);
  const desk = s.salvageDesk;
  if (!desk.enabled || !desk.order || s.guard()) return;
  if (!duty(s)) { desk.status = 'Waiting for an on-duty dispatcher at the company office.'; return; }
  const plan = desk.order;
  if (!s.getFleetShip(plan.scout) || !s.getFleetShip(plan.tug) || (plan.cover === 'own' && !s.getFleetShip(plan.escort))) {
    desk.status = 'Replace the missing ship in the salvage orders.';
    return;
  }
  workYard(s, plan);
  const ready = recoveryQuote(s, plan);
  if (ready) {
    const result = dispatchTug(s, ready.offer.key, plan.tug, ready.cover, { desk: true });
    if (result.ok) { desk.current.recoveries++; write(s, 'HQ booked recovery of ' + ready.offer.name + '.'); }
    return;
  }
  const scouting = searchQuote(s, plan.scout, plan.region);
  const waiting = s.salvageRegistry.sites.some((row) => !row.registered && !row.capture && !row.recovered && row.hull >= 18
    && row.expires >= s.day && systemById[row.from].region === plan.region && !s.tugHasWreck(row.id));
  if (!waiting && !scouting.blocker && !s.getPrizeRecovery().prize && !spendBlocker(s, 1)) {
    const result = orderSearch(s, plan.scout, plan.region, { desk: true });
    if (result.ok) { desk.current.scouts++; write(s, 'HQ dispatched a wreck sweep near ' + short(scouting.from) + '.'); }
  }
  workEscort(s, plan);
}

export function salvageDeskView(s) {
  const desk = s.salvageDesk;
  return { ...desk, officer: duty(s)?.name, cap: maxBudget, reserve: officeReserve(s), lease: Boolean(s.companyHq.active),
    regions: Object.values(REGIONS).filter(({ id }) => chartKnown(s, id)), next: (month(s) + 1) * monthDays + 1 };
}

export function loadSalvageDesk(raw, day) {
  const desk = newSalvageDesk();
  const order = raw?.order;
  if (shipId(order?.scout) && shipId(order?.tug) && order.scout !== order.tug && Object.hasOwn(REGIONS, order.region) && policies.includes(order.cover)) {
    const escort = shipId(order.escort) && ![order.scout, order.tug].includes(order.escort) ? order.escort : null;
    desk.order = { scout: order.scout, tug: order.tug, escort, region: order.region, cover: order.cover,
      budget: amount(order.budget, maxBudget), minMargin: amount(order.minMargin, 15000), sideWork: order.sideWork === true && !!escort };
    desk.enabled = raw.enabled === true;
  }
  const side = raw?.side;
  if (shipId(side?.ship) && Object.hasOwn(systemById, side.home) && amount(side.day, day) === side.day) desk.side = {
    ship: side.ship, home: side.home, day: side.day, reserved: amount(side.reserved, convoyCeiling), paid: amount(side.paid, convoyCeiling),
    contract: /^CT-\d+$/.test(side.contract) ? side.contract : null, fee: amount(side.fee, convoyCeiling)
  };
  if (Number.isSafeInteger(raw?.convoyCash) && raw.convoyCash >= 0) desk.convoyCash = amount(raw.convoyCash, convoyCeiling);
  const now = Math.floor((day - 1) / monthDays);
  const clean = (row) => Object.fromEntries(Object.keys(freshMonth(now)).map((key) => [key, amount(row?.[key], key === 'cycle' ? now : 1e9)]));
  desk.current = raw?.current ? clean(raw.current) : freshMonth(now);
  desk.history = (Array.isArray(raw?.history) ? raw.history : []).slice(0, 8).map(clean);
  desk.notes = (Array.isArray(raw?.notes) ? raw.notes : []).filter((row) => amount(row?.day, day) === row?.day && typeof row.text === 'string')
    .slice(0, 12).map(({ day: date, text }) => ({ day: date, text: text.slice(0, 180) }));
  desk.status = typeof raw?.status === 'string' ? raw.status.slice(0, 180) : '';
  return desk;
}
