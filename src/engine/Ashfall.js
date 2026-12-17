import { ASHFALL as RULES, ASHFALL_RIVALS, ASHFALL_SITES } from '../data/ashfall.js';
import { DIFFICULTIES } from '../data/rules.js';
import { laneDays, systemById } from '../data/systems.js';
import { isSurveyCharted } from '../data/surveyRoutes.js';
import { formatTallies } from '../currency.js';
import { startCombat } from './Combat.js';
import { travelDelay } from './Reach.js';
import { buy, buyBlocker, consumeCargo, holdFree, quote, recoverCargo } from './Trade.js';

const staging = RULES.staging;
const rationGoods = ['food', 'water'];
const label = (id) => systemById[id].short;
const hold = (s, good) => s.market.hold[good]?.qty ?? 0;
const inPort = (s, id) => !s.ship.travelPlan && s.ship.location === id;
export const isWildPort = (id) => systemById[id]?.wild === true;
export const isWildLeg = (from, to) => isWildPort(from) || isWildPort(to);
export const supplyRate = (s) => Math.max(1, Math.ceil(s.company.crew.length / 4));
const dayOf = (value, cap) => Number.isSafeInteger(value) && value >= 1 && value <= cap ? value : null;

export function newAshfall() {
  return { charted: null, reserve: 0, cacheUsed: false, shortageDays: 0, returned: null,
    rival: null, rivalDue: null, wreck: null, ambush: null, surveyed: {}, base: null, tow: null };
}

export function loadAshfall(raw, s) {
  const state = newAshfall();
  state.charted = dayOf(raw?.charted, s.day) ?? (isWildPort(s.ship.location) ? s.day : null);
  state.reserve = Number.isSafeInteger(raw?.reserve) ? Math.max(0, Math.min(RULES.reserveFuel, raw.reserve)) : 0;
  state.cacheUsed = raw?.cacheUsed === true;
  state.returned = dayOf(raw?.returned, s.day);
  state.shortageDays = Number.isSafeInteger(raw?.shortageDays) ? Math.max(0, Math.min(raw.shortageDays, s.day)) : 0;
  state.rival = ASHFALL_RIVALS.includes(raw?.rival) ? raw.rival : null;
  state.rivalDue = state.rival ? dayOf(raw.rivalDue, s.day + 25) : null;
  state.wreck = ['player', 'rival', 'raiders'].includes(raw?.wreck) ? raw.wreck : null;
  state.ambush = !state.wreck && (raw?.ambush === 'clear' || (raw?.ambush === 'engaged' && s.pendingCombat?.enemy === 'raiders'))
    ? raw.ambush : null;
  state.tow = !s.ship.travelPlan && isWildPort(s.ship.location) ? dayOf(raw?.tow, s.day + 3) : null;
  for (const id of Object.keys(ASHFALL_SITES)) {
    const tested = dayOf(raw?.surveyed?.[id], s.day);
    if (tested) state.surveyed[id] = tested;
  }
  state.base = Object.hasOwn(state.surveyed, raw?.base) ? raw.base : null;
  return state;
}

export function fuelCargo(s) {
  return s.isFleetView ? 0 : Math.ceil((s.ashfall?.reserve ?? 0) / RULES.fuelPerBerth);
}

function flightDays(s, from, to) {
  return s.getVoyageDays(laneDays(systemById[from], systemById[to])) + travelDelay(s, from, to);
}

function returnQuote(s, from) {
  if (!isWildPort(from)) return { days: 0, fuel: 0 };
  const todo = [{ port: from, days: 0, fuel: 0 }];
  const seen = new Set();
  while (todo.length) {
    todo.sort((a, b) => a.fuel - b.fuel);
    const step = todo.shift();
    if (step.port === staging) return step;
    if (seen.has(step.port)) continue;
    seen.add(step.port);
    for (const next of systemById[step.port].connectedSystems) {
      if (seen.has(next) || (!isWildPort(next) && next !== staging)) continue;
      const days = flightDays(s, step.port, next);
      todo.push({ port: next, days: step.days + days, fuel: step.fuel + s.getVoyageFuel(days) });
    }
  }
  return null;
}

export function launchBlocker(s, to, days, needed) {
  if (s.ashfall?.tow) return 'Hold for the recovery tender.';
  if (s.ship.location !== staging || to !== RULES.entry) return null;
  const home = returnQuote(s, to);
  if (!home) return 'No return bearing is available.';
  const supply = supplyRate(s) * ((days ?? flightDays(s, staging, to)) + home.days + RULES.returnBuffer);
  if (rationGoods.some((good) => hold(s, good) < supply)) return `Bring at least ${supply} food and ${supply} water for the jump and return reserve.`;
  if (s.ship.fuel + s.ashfall.reserve < needed + home.fuel) return `Bring at least ${needed + home.fuel} total fuel for the jump and return.`;
  return null;
}

function packOrder(s) {
  const days = RULES.packedDays * supplyRate(s);
  const request = { food: days, water: days, parts: 4, medicine: 2 };
  const lines = Object.entries(request).map(([good, target]) => [good, Math.max(0, target - hold(s, good))]).filter(([, qty]) => qty);
  let fee = 0;
  for (const [good, qty] of lines) {
    const blocker = buyBlocker(s, good, qty);
    if (blocker) return { blocker, fee, lines };
    fee += quote(s, staging, good, qty, 'buy').total;
  }
  const units = lines.reduce((sum, [, qty]) => sum + qty, 0);
  const blocker = units > holdFree(s) ? `Packing needs ${units} free cargo spaces.`
    : !units ? 'The stores are already packed.'
    : fee > s.company.cash ? 'The account cannot fund all those stores.' : null;
  return { lines, fee, blocker };
}

function reserveOrder(s) {
  const units = RULES.reserveFuel - s.ashfall.reserve;
  const fee = units * s.fuelPriceAt(staging);
  const blocker = !units ? 'The auxiliary tank is full.'
    : fuelCargo(s) + holdFree(s) < Math.ceil(RULES.reserveFuel / RULES.fuelPerBerth)
      ? 'Clear cargo space for the auxiliary tank.'
      : s.company.cash < fee ? 'The account cannot fund the reserve.' : null;
  return { units, fee, blocker };
}

function useReserve(s, units = s.getFuelCapacity() - s.ship.fuel) {
  const moved = s.ship.refuel(Math.min(units, s.ashfall.reserve), s.getFuelCapacity());
  s.ashfall.reserve -= moved;
  return moved;
}

export function emergencyFuel(s, burn) {
  if (!isWildLeg(s.ship.travelPlan.from, s.ship.travelPlan.to)) return false;
  const moved = useReserve(s, burn - s.ship.fuel);
  if (moved) s.log(`Transferred ${moved} fuel from the sealed reserve underway.`);
  if (s.ship.fuel < burn) s.endGame('stranded', 'The drive fell silent beyond Far Berth. The ship had no fuel in its main or auxiliary tank.');
  else s.ship.fuel -= burn;
  return true;
}

export function noteArrival(s, port, from) {
  if (port === staging && isWildPort(from)) s.ashfall.returned = s.day;
  if (isWildPort(port) && !s.ashfall.charted) {
    s.ashfall.charted = s.day;
    s.log('The Dead Repeater returned a bearing. Ashfall Verge is on the company chart.');
  }
}

export function advanceAshfall(s) {
  const state = s.ashfall;
  if (!state.rival && isSurveyCharted(s, RULES.crossing)) {
    state.rival = s.rng.pick(ASHFALL_RIVALS);
    state.rivalDue = s.day + s.rng.int(10, 17);
    s.log(`${state.rival} is buying the same beacon logs. They expect to reach Pale Vault by day ${state.rivalDue}.`);
  }
  if (state.rivalDue && s.day >= state.rivalDue && !state.wreck) {
    state.wreck = 'rival';
    s.log(`${state.rival} stripped the recoverable cargo from Pale Vault.`);
  }
  const { ship } = s;
  if (!isWildLeg(ship.location, ship.travelPlan?.to)) return;
  const rate = supplyRate(s);
  const missing = rationGoods.filter((good) => consumeCargo(s, good, rate) < rate);
  if (missing.length) {
    state.shortageDays += 1;
    s.company.crew.forEach((person) => {
      person.morale = Math.max(0, person.morale - 4);
      person.fatigue = Math.min(100, person.fatigue + 7);
    });
    s.log(`Short on ${missing.join(' and ')} in Ashfall. The crew lose morale and gain fatigue.`);
  }
  if (state.tow && s.day >= state.tow) {
    state.tow = null;
    ship.location = staging;
    state.returned = s.day;
    ship.repairCompartments(Math.max(0, 22 - ship.integrity), ['hull']);
    ship.refuel(4, s.getFuelCapacity());
    s.course = null;
    s.log(`The recovery tender brought ${ship.name} back to Far Berth.`);
  }
}

function surveyBlocker(s, port) {
  if (!Object.hasOwn(ASHFALL_SITES, port)) return 'Visit a candidate site first.';
  if (s.ashfall.surveyed[port]) return 'The site report is already on file.';
  if (!s.activeCrew().length || (s.ship.compartments.sensors ?? 0) < 55) return 'Needs a fit crew member and sensors at 55%.';
  if (s.ship.fuel < 2 || hold(s, 'parts') < 1) return 'Bring 2 fuel and 1 unit of parts to leave the instruments.';
  return null;
}

function towBlocker(s) {
  return s.company.cash + DIFFICULTIES[s.difficulty].creditLimit < RULES.towFee ? 'The account cannot fund a recovery tow.' : null;
}

export function ashfallAction(s, action) {
  if (s.ship.travelPlan) return s.say('Make this call while holding at an orbital approach.', false);
  const { ashfall: state, ship } = s;
  const port = ship.location;
  if (inPort(s, staging) && action === 'pack') {
    const order = packOrder(s);
    if (order.blocker) return s.say(order.blocker, false);
    for (const [good, qty] of order.lines) buy(s, good, qty);
    return s.say(`Packed expedition stores for ${formatTallies(order.fee)}.`);
  }
  if (inPort(s, staging) && action === 'reserve') {
    const order = reserveOrder(s);
    if (order.blocker) return s.say(order.blocker, false);
    state.reserve += order.units;
    s.company.cash -= order.fee;
    s.trackFinance({ fuel: order.fee });
    return s.say(`Sealed ${order.units} fuel in the auxiliary tank for ${formatTallies(order.fee)}.`);
  }
  if (!isWildPort(port) || state.tow) return s.say('That expedition action is unavailable here.', false);
  if (action === 'transfer') {
    const moved = useReserve(s);
    return moved ? s.say(`Transferred ${moved} fuel to the main tank.`) : s.say('The main tank is full or the reserve is empty.', false);
  }
  if (action === 'patch') {
    if (hold(s, 'parts') < RULES.repairParts || ship.integrity >= 100) return s.say('Field repairs need hull damage and two units of parts.', false);
    consumeCargo(s, 'parts', RULES.repairParts);
    const repaired = ship.repairCompartments(RULES.repairPoints, ['hull']);
    return s.say(`Repaired ${repaired} hull points with parts from the hold.`);
  }
  if (action === 'treat') {
    const injured = s.company.crew.find((person) => person.injuredDays > 0);
    if (!injured || !hold(s, 'medicine')) return s.say('Treatment needs an injured crew member and a unit of medicine.', false);
    consumeCargo(s, 'medicine', 1);
    injured.injuredDays = Math.max(0, injured.injuredDays - 2);
    return s.say(`Used a unit of medicine to treat ${injured.name}.`);
  }
  if (action === 'cache' && port === RULES.entry && !state.cacheUsed) {
    const moved = ship.refuel(12, s.getFuelCapacity());
    if (!moved) return s.say('The main tank is full.', false);
    state.cacheUsed = true;
    return s.say(`Recovered ${moved} fuel from the Dead Repeater. The old tank cracked while it was venting.`);
  }
  if (action === 'salvage' && port === RULES.wreck && !state.wreck) {
    if (holdFree(s) < RULES.salvageUnits) return s.say(`Free ${RULES.salvageUnits} cargo spaces for the wreck haul.`, false);
    if (!state.ambush) {
      state.ambush = 'engaged';
      startCombat(s, 'raiders', { threat: 60 });
      return s.say('A raider waits between the broken freighters. Battle stations.');
    }
    if (state.ambush !== 'clear') return s.say('Clear the wreck field before salvaging.', false);
    recoverCargo(s, 'salvage', RULES.salvageUnits);
    state.wreck = 'player';
    return s.say(`Recovered ${RULES.salvageUnits} units of salvaged tech from Pale Vault.`);
  }
  if (action === 'survey') {
    const blocker = surveyBlocker(s, port);
    if (blocker) return s.say(blocker, false);
    consumeCargo(s, 'parts', 1);
    ship.fuel -= 2;
    state.surveyed[port] = s.day;
    const lead = s.getBestCrew('navigation');
    if (lead) s.grantXp(lead, 14, 'navigation', 'Base-site survey at ' + label(port));
    return s.say(ASHFALL_SITES[port].report);
  }
  if (action === 'mark' && state.surveyed[port]) {
    state.base = port;
    if (!s.navigationPins.includes(port) && s.navigationPins.length < 32) s.toggleMapPin(port);
    return s.say(`${label(port)} marked as a candidate for a future base.`);
  }
  if (action === 'tow') {
    const blocker = towBlocker(s);
    if (blocker) return s.say(blocker, false);
    s.company.cash -= RULES.towFee;
    s.trackFinance({ otherExpense: RULES.towFee });
    state.tow = s.day + 3;
    return s.say(`Recovery tender dispatched. ETA day ${state.tow}.`);
  }
  return s.say('There is nothing to do under that order here.', false);
}

export function settleAmbush(s, outcome) {
  if (s.ashfall.ambush !== 'engaged') return;
  if (['won', 'surrendered'].includes(outcome)) {
    s.ashfall.ambush = 'clear';
    s.log('The raiders withdrew. Pale Vault can be salvaged.');
  } else {
    s.ashfall.wreck = 'raiders';
    s.ashfall.ambush = null;
    s.log('The raiders stayed and stripped Pale Vault.');
  }
}

export function ashfallView(s) {
  const { ashfall: state, ship } = s;
  const port = ship.location;
  const atHome = inPort(s, staging);
  const out = isWildLeg(port, ship.travelPlan?.to);
  if (!atHome && !out && !state.base) return null;
  const chart = isSurveyCharted(s, RULES.crossing);
  const days = flightDays(s, staging, RULES.entry);
  const required = s.getVoyageFuel(days);
  const study = ASHFALL_SITES[port];
  const plan = ship.travelPlan;
  const home = returnQuote(s, out ? plan?.to ?? port : RULES.entry);
  if (out && plan && home) {
    home.days += plan.daysRemaining;
    home.fuel += plan.daysRemaining * s.getDailyFuelBurn();
  }
  return { ...state, port, out, atHome, chart, orbit: out && !ship.travelPlan, destination: RULES.entry,
    pack: atHome ? packOrder(s) : null, fuelOrder: atHome ? reserveOrder(s) : null,
    jumpBlocker: atHome && chart ? s.getLaunchBlocker(required, RULES.entry, days) : null, days,
    stores: Object.fromEntries(['food', 'water', 'parts', 'medicine'].map((good) => [good, hold(s, good)])),
    daysOfStores: Math.floor(Math.min(...rationGoods.map((good) => hold(s, good))) / supplyRate(s)),
    home,
    cache: port === RULES.entry && !state.cacheUsed && ship.fuel < s.getFuelCapacity(),
    patch: hold(s, 'parts') >= RULES.repairParts && ship.integrity < 100,
    treat: hold(s, 'medicine') > 0 && s.company.crew.some(({ injuredDays }) => injuredDays > 0),
    salvage: port === RULES.wreck && !state.wreck, cargoToSalvage: RULES.salvageUnits,
    study: study ? { ...study, blocker: surveyBlocker(s, port) } : null,
    towFee: RULES.towFee, towBlocker: towBlocker(s)
  };
}

export function ashfallProblems(s) {
  const state = s.ashfall;
  return state.reserve < 0 || state.reserve > RULES.reserveFuel || (state.base && !state.surveyed[state.base])
    || (state.tow && !isWildPort(s.ship.location)) ? ['Invalid Ashfall supplies or expedition record'] : [];
}
