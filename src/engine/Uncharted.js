import { ASHFALL } from '../data/ashfall.js';
import { EXPEDITION_RULES as RULES, UNCHARTED, UNCHARTED_BY_REGION, UNCHARTED_BY_STAGING } from '../data/uncharted.js';
import { DIFFICULTIES } from '../data/rules.js';
import { laneDays, systemById } from '../data/systems.js';
import { isSurveyCharted } from '../data/surveyRoutes.js';
import { formatTallies } from '../currency.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { startCombat } from './Combat.js';
import { travelDelay } from './Reach.js';
import { buy, buyBlocker, consumeCargo, holdFree, quote, recoverCargo } from './Trade.js';
import { openSiteRace } from './FrontierOutpost.js';

const rationGoods = ['food', 'water'];
const label = (id) => systemById[id]?.short;
const hold = (s, good) => s.market.hold[good]?.qty ?? 0;
const regionAt = (port) => UNCHARTED_BY_REGION[systemById[port]?.region];
const shipRegion = ({ ship }) => regionAt(ship.location) ?? regionAt(ship.travelPlan?.to);
export const isWildLeg = (from, to) => Boolean(regionAt(from) || regionAt(to));
const supplyRate = (s) => Math.max(1, Math.ceil(s.company.crew.length / 4));
const dayOf = (value, cap) => Number.isSafeInteger(value) && value >= 1 && value <= cap ? value : null;

const blankRegion = () => ({
  charted: null, cacheUsed: false, shortageDays: 0, returned: null, rival: null, rivalDue: null,
  wreck: null, ambush: null, surveyed: {}, base: null, tow: null
});

export function newUncharted() {
  return { reserve: 0, regions: Object.fromEntries(UNCHARTED.map(({ id }) => [id, blankRegion()])) };
}

export function loadUncharted(raw, oldAshfall, s) {
  const book = newUncharted();
  const reserve = raw?.reserve ?? oldAshfall?.reserve;
  book.reserve = Number.isSafeInteger(reserve) ? Math.max(0, Math.min(RULES.reserveFuel, reserve)) : 0;
  for (const spec of UNCHARTED) {
    const old = raw?.regions?.[spec.id] ?? (spec.id === ASHFALL.region ? oldAshfall : null);
    const state = book.regions[spec.id];
    const here = regionAt(s.ship.location) === spec;
    state.charted = dayOf(old?.charted, s.day) ?? (here ? s.day : null);
    if (!old) continue;
    state.cacheUsed = Boolean(spec.cacheFuel && old.cacheUsed === true);
    state.returned = dayOf(old.returned, s.day);
    state.shortageDays = Number.isSafeInteger(old.shortageDays) ? Math.max(0, Math.min(old.shortageDays, s.day)) : 0;
    state.rival = spec.rivals.includes(old.rival) ? old.rival : null;
    state.rivalDue = state.rival ? dayOf(old.rivalDue, s.day + spec.rivalDays[1]) : null;
    state.wreck = ['player', 'rival', 'raiders'].includes(old.wreck) ? old.wreck : null;
    state.ambush = !state.wreck && (old.ambush === 'clear' || (old.ambush === 'engaged'
      && s.ship.location === spec.wreck && s.pendingCombat?.enemy === 'raiders')) ? old.ambush : null;
    state.tow = here && !s.ship.travelPlan ? dayOf(old.tow, s.day + 3) : null;
    for (const id of Object.keys(spec.sites)) {
      const saved = old.surveyed?.[id];
      const taken = dayOf(saved?.day ?? saved, s.day);
      if (taken) state.surveyed[id] = { day: taken, observer: typeof saved.observer === 'string' ? saved.observer.slice(0, 96) : null };
    }
    state.base = Object.hasOwn(state.surveyed, old.base) ? old.base : null;
  }
  return book;
}

export function fuelCargo(s) {
  return s.isFleetView ? 0 : Math.ceil((s.uncharted?.reserve ?? 0) / RULES.fuelPerBerth);
}

function flightDays(s, from, to) {
  return s.getVoyageDays(laneDays(systemById[from], systemById[to])) + travelDelay(s, from, to);
}

function returnQuote(s, spec, from) {
  if (from === spec.staging) return { days: 0, fuel: 0 };
  const todo = [{ port: from, days: 0, fuel: 0 }];
  const seen = new Set();
  while (todo.length) {
    todo.sort((a, b) => a.fuel - b.fuel);
    const step = todo.shift();
    if (step.port === spec.staging) return step;
    if (seen.has(step.port)) continue;
    seen.add(step.port);
    for (const next of systemById[step.port].connectedSystems) {
      if (seen.has(next) || (regionAt(next) !== spec && next !== spec.staging)) continue;
      const days = flightDays(s, step.port, next);
      todo.push({ port: next, days: step.days + days, fuel: step.fuel + s.getVoyageFuel(days) });
    }
  }
  return null;
}

export function launchBlocker(s, to, days, needed) {
  const current = shipRegion(s);
  if (current && s.uncharted.regions[current.id].tow) return 'Hold for the recovery tender.';
  const spec = UNCHARTED_BY_STAGING[s.ship.location];
  if (!spec || to !== spec.entry) return null;
  const home = returnQuote(s, spec, to);
  if (!home) return 'No return bearing is available.';
  const supply = supplyRate(s) * ((days ?? flightDays(s, spec.staging, to)) + home.days + RULES.returnBuffer);
  if (rationGoods.some((good) => hold(s, good) < supply)) return `Bring at least ${supply} food and ${supply} water for the jump and return reserve.`;
  if (s.ship.fuel + s.uncharted.reserve < needed + home.fuel) return `Bring at least ${needed + home.fuel} total fuel for the jump and return.`;
  return null;
}

function packOrder(s, spec) {
  const days = spec.packedDays * supplyRate(s);
  const request = { food: days, water: days, parts: 4, medicine: 2 };
  const lines = Object.entries(request).map(([good, target]) => [good, Math.max(0, target - hold(s, good))]).filter(([, qty]) => qty);
  let fee = 0;
  for (const [good, qty] of lines) {
    const blocker = buyBlocker(s, good, qty);
    if (blocker) return { blocker, fee, lines };
    fee += quote(s, spec.staging, good, qty, 'buy').total;
  }
  const units = lines.reduce((sum, [, qty]) => sum + qty, 0);
  const blocker = units > holdFree(s) ? `Packing needs ${units} free cargo spaces.`
    : !units ? 'The stores are already packed.'
    : fee > s.company.cash ? 'The account cannot fund all those stores.' : null;
  return { lines, fee, blocker };
}

function reserveOrder(s, spec) {
  const units = RULES.reserveFuel - s.uncharted.reserve;
  const fee = units * s.fuelPriceAt(spec.staging);
  const blocker = !units ? 'The auxiliary tank is full.'
    : fuelCargo(s) + holdFree(s) < Math.ceil(RULES.reserveFuel / RULES.fuelPerBerth)
      ? 'Clear cargo space for the auxiliary tank.' : s.company.cash < fee ? 'The account cannot fund the reserve.' : null;
  return { units, fee, blocker };
}

function useReserve(s, units = s.getFuelCapacity() - s.ship.fuel) {
  const moved = s.ship.refuel(Math.min(units, s.uncharted.reserve), s.getFuelCapacity());
  s.uncharted.reserve -= moved;
  return moved;
}

export function emergencyFuel(s, burn) {
  const spec = shipRegion(s);
  if (!spec) return false;
  const moved = useReserve(s, burn - s.ship.fuel);
  if (moved) s.log(`Transferred ${moved} fuel from the sealed reserve underway.`);
  if (s.ship.fuel < burn) s.endGame('stranded', `The drive fell silent in ${spec.name}. The main tank and the auxiliary tank were empty.`);
  else s.ship.fuel -= burn;
  return true;
}

export function noteArrival(s, port, from) {
  const previous = regionAt(from);
  if (previous?.staging === port) s.uncharted.regions[previous.id].returned = s.day;
  const spec = regionAt(port);
  if (!spec) return;
  const state = s.uncharted.regions[spec.id];
  if (!state.charted) {
    state.charted = s.day;
    s.log(`${label(port)} returned a bearing. ${spec.name} is on the company chart.`);
    openSiteRace(s, spec);
  }
}

export function advanceUncharted(s) {
  for (const spec of UNCHARTED) {
    const state = s.uncharted.regions[spec.id];
    if (!state.wreck && !state.rivalDue && isSurveyCharted(s, spec.crossing)) {
      state.rival = s.rng.pick(spec.rivals);
      state.rivalDue = s.day + s.rng.int(...spec.rivalDays);
      s.log(`${state.rival} is buying the same beacon logs. They expect to reach ${label(spec.wreck)} by day ${state.rivalDue}.`);
    }
    if (state.rivalDue && s.day >= state.rivalDue && !state.wreck) {
      state.wreck = 'rival';
      s.log(`${state.rival} stripped the recoverable cargo from ${label(spec.wreck)}.`);
    }
  }
  const spec = shipRegion(s);
  if (!spec) return;
  const { ship } = s;
  const state = s.uncharted.regions[spec.id];
  const rate = supplyRate(s);
  const missing = rationGoods.filter((good) => consumeCargo(s, good, rate) < rate);
  if (missing.length) {
    state.shortageDays += 1;
    s.company.crew.forEach((person) => {
      person.morale = Math.max(0, person.morale - 4);
      person.fatigue = Math.min(100, person.fatigue + 7);
    });
    s.log(`Short on ${missing.join(' and ')} in ${spec.name}. The crew lose morale and gain fatigue.`);
  }
  if (state.tow && s.day >= state.tow) {
    state.tow = null;
    ship.location = spec.staging;
    state.returned = s.day;
    ship.repairCompartments(Math.max(0, 22 - ship.integrity), ['hull']);
    ship.refuel(4, s.getFuelCapacity());
    s.course = null;
    s.log(`The recovery tender brought ${ship.name} back to ${label(spec.staging)}.`);
  }
}

function surveyBlocker(s, spec, state, port) {
  if (!Object.hasOwn(spec.sites, port)) return 'Visit a candidate site first.';
  if (state.surveyed[port]) return 'The site report is already on file.';
  if (!s.activeCrew().length || (s.ship.compartments.sensors ?? 0) < 55) return 'Needs a fit crew member and sensors at 55%.';
  if (s.ship.fuel < 2 || hold(s, 'parts') < 1) return 'Bring 2 fuel and 1 unit of parts to leave the instruments.';
  return null;
}

function towBlocker(s, spec) {
  return s.company.cash + DIFFICULTIES[s.difficulty].creditLimit < spec.towFee ? 'The account cannot fund a recovery tow.' : null;
}

export function territoryAction(s, action) {
  if (s.ship.travelPlan) return s.say('Make this call while holding at an orbital approach.', false);
  const { ship, uncharted } = s;
  const port = ship.location;
  const spec = regionAt(port) ?? UNCHARTED_BY_STAGING[port];
  if (!spec) return s.say('That expedition action is unavailable here.', false);
  const state = uncharted.regions[spec.id];
  if (port === spec.staging && action === 'pack') {
    const order = packOrder(s, spec);
    if (order.blocker) return s.say(order.blocker, false);
    for (const [good, qty] of order.lines) buy(s, good, qty);
    return s.say(`Packed expedition stores for ${formatTallies(order.fee)}.`);
  }
  if (port === spec.staging && action === 'reserve') {
    const order = reserveOrder(s, spec);
    if (order.blocker) return s.say(order.blocker, false);
    uncharted.reserve += order.units;
    s.company.cash -= order.fee;
    bookFlagshipFinance(s, { fuel: order.fee });
    return s.say(`Sealed ${order.units} fuel in the auxiliary tank for ${formatTallies(order.fee)}.`);
  }
  if (port === spec.staging || state.tow) return s.say('That expedition action is unavailable here.', false);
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
  if (action === 'cache' && port === spec.entry && spec.cacheFuel && !state.cacheUsed) {
    const moved = ship.refuel(spec.cacheFuel, s.getFuelCapacity());
    if (!moved) return s.say('The main tank is full.', false);
    state.cacheUsed = true;
    return s.say(`Recovered ${moved} fuel at ${label(port)}. The old tank cracked while it was venting.`);
  }
  if (action === 'salvage' && port === spec.wreck && !state.wreck) {
    if (holdFree(s) < spec.salvageUnits) return s.say(`Free ${spec.salvageUnits} cargo spaces for the wreck haul.`, false);
    if (!state.ambush) {
      state.ambush = 'engaged';
      startCombat(s, 'raiders', { threat: spec.threat });
      return s.say('A raider is waiting inside the wreck field. Battle stations.');
    }
    if (state.ambush !== 'clear') return s.say('Clear the wreck field before salvaging.', false);
    recoverCargo(s, 'salvage', spec.salvageUnits);
    state.wreck = 'player';
    return s.say(`Recovered ${spec.salvageUnits} units of salvaged tech from ${label(port)}.`);
  }
  if (action === 'survey') {
    const blocker = surveyBlocker(s, spec, state, port);
    if (blocker) return s.say(blocker, false);
    consumeCargo(s, 'parts', 1);
    ship.fuel -= 2;
    const lead = s.getBestCrew('navigation');
    state.surveyed[port] = { day: s.day, observer: lead?.name ?? null };
    if (lead) s.grantXp(lead, 14, 'navigation', 'Base-site survey at ' + label(port));
    return s.say(spec.sites[port].report);
  }
  if (action === 'mark' && state.surveyed[port]) {
    state.base = port;
    if (!s.navigationPins.includes(port) && s.navigationPins.length < 32) s.toggleMapPin(port);
    return s.say(`${label(port)} marked as a candidate for a future base.`);
  }
  if (action === 'tow') {
    const blocker = towBlocker(s, spec);
    if (blocker) return s.say(blocker, false);
    s.company.cash -= spec.towFee;
    bookFlagshipFinance(s, { otherExpense: spec.towFee });
    state.tow = s.day + 3;
    return s.say(`Recovery tender dispatched. ETA day ${state.tow}.`);
  }
  return s.say('There is nothing to do under that order here.', false);
}

export function settleAmbush(s, outcome) {
  const spec = shipRegion(s);
  if (!spec) return;
  const state = s.uncharted.regions[spec.id];
  if (state.ambush !== 'engaged') return;
  if (['won', 'surrendered'].includes(outcome)) {
    state.ambush = 'clear';
    s.log(`The raiders withdrew. ${label(spec.wreck)} can be salvaged.`);
  } else {
    state.wreck = 'raiders';
    state.ambush = null;
    s.log(`The raiders stayed and stripped ${label(spec.wreck)}.`);
  }
}

export function territoryView(s) {
  const port = s.ship.location;
  const plan = s.ship.travelPlan;
  const travelling = shipRegion(s);
  const staged = !plan && UNCHARTED_BY_STAGING[port];
  const spec = travelling ?? staged;
  const candidates = UNCHARTED.flatMap((item) => {
    const { base, surveyed } = s.uncharted.regions[item.id];
    return base ? [{ id: base, ...item.sites[base], survey: surveyed[base], region: item.name }] : [];
  });
  if (!spec) return { candidates };
  const state = s.uncharted.regions[spec.id];
  const chart = isSurveyCharted(s, spec.crossing);
  const days = flightDays(s, spec.staging, spec.entry);
  const study = spec.sites[port];
  const home = returnQuote(s, spec, travelling ? plan?.to ?? port : spec.entry);
  if (travelling && plan && home) {
    home.days += plan.daysRemaining;
    home.fuel += plan.daysRemaining * s.getDailyFuelBurn();
  }
  return { candidates, active: { ...spec, ...state, wreckPort: spec.wreck, reserve: s.uncharted.reserve, port, away: Boolean(travelling), atHome: Boolean(staged),
    chart, orbit: Boolean(travelling && !plan),
    pack: staged ? packOrder(s, spec) : null, fuelOrder: staged ? reserveOrder(s, spec) : null,
    jumpBlocker: staged && chart ? s.getLaunchBlocker(s.getVoyageFuel(days), spec.entry, days) : null, days,
    stores: Object.fromEntries(['food', 'water', 'parts', 'medicine'].map((good) => [good, hold(s, good)])),
    daysOfStores: Math.floor(Math.min(...rationGoods.map((good) => hold(s, good))) / supplyRate(s)), home,
    cache: port === spec.entry && spec.cacheFuel > 0 && !state.cacheUsed && s.ship.fuel < s.getFuelCapacity(),
    patch: hold(s, 'parts') >= RULES.repairParts && s.ship.integrity < 100,
    treat: hold(s, 'medicine') > 0 && s.company.crew.some(({ injuredDays }) => injuredDays > 0),
    salvage: port === spec.wreck && !state.wreck,
    study: study ? { ...study, blocker: surveyBlocker(s, spec, state, port) } : null,
    towBlocker: towBlocker(s, spec)
  } };
}

export function unchartedProblems(s) {
  const { reserve, regions } = s.uncharted;
  const invalid = !Number.isSafeInteger(reserve) || reserve < 0 || reserve > RULES.reserveFuel
    || Object.entries(regions).some(([id, state]) => !UNCHARTED_BY_REGION[id]
      || (state.base && !state.surveyed[state.base]) || (state.tow && regionAt(s.ship.location)?.id !== id));
  return invalid ? ['Invalid uncharted territory supplies or expedition record'] : [];
}
