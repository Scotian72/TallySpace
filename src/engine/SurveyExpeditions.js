import { formatTallies } from '../currency.js';
import { PLACES } from '../data/sectors.js';
import { SURVEY_BY_ID, SURVEY_CORRIDORS, SURVEY_RULES as RULES, isSurveyCharted } from '../data/surveyRoutes.js';
import { laneDays, systemById } from '../data/systems.js';
import { canSpendOnWork } from './CashPlan.js';
import { chartKnown } from './Contacts.js';
import { lanePlaces } from './Course.js';
import * as Fleet from './Fleet.js';
import { travelDelay } from './Reach.js';
import { canMeasure, expeditionFix, fileSurveyChart, needsCorridorFix } from './SurveyCharts.js';

const regionOf = (port) => systemById[port]?.region;
const short = (port) => systemById[port].short;
const finishStates = new Set(['filed', 'recalled', 'lost']);
let allLegs;

function sitesIn(corridor, region) {
  allLegs ??= Object.values(systemById).flatMap((port) => port.connectedSystems
    .filter((to) => regionOf(to) === port.region)
    .map((to) => ({ from: port.id, to, sites: lanePlaces(port.id, to) })));
  return allLegs.filter(({ from, sites }) => regionOf(from) === region && sites.some((site) => corridor.sites.includes(site)));
}

function terminalIn(corridor, region) {
  return [corridor.from, corridor.to].find((port) => regionOf(port) === region);
}

const fixesOf = (s, id) => s.surveyCharts.records[id]?.fixes?.length ?? 0;

export function assignment(s, shipId) {
  return Object.entries(s.surveyCharts?.expeditions ?? {})
    .find(([, record]) => !record.outcome && record.shipId === shipId)?.[0] ?? null;
}

function commitments(s, entry) {
  return s.getMiningAssignment(entry.id) || s.getOtherRegularDuty(entry.id) || s.taskFleetFor(entry.id)
    || entry.ship.activeContract || entry.rescue || s.fleet.some(({ rescue }) => rescue?.helperId === entry.id) || entry.orders.sendTo || (entry.orders.dispatch && !entry.orders.dispatch.arrived);
}

function laneCost(s, view, from, to) {
  return view.getVoyageDays(laneDays(systemById[from], systemById[to])) + travelDelay(s, from, to);
}

function nextTarget(s, view, corridor, region) {
  const from = view.ship.location;
  const open = (a, b, extra = 0) => regionOf(b) === region && Fleet.fleetLaneOpen(s, view.ship, a, b)
    && view.getVoyageFuel(laneCost(s, view, a, b)) + extra <= view.getFuelCapacity();
  const path = (to) => to === from ? [] : Fleet.fleetCourse(from, to, open);
  if (fixesOf(s, corridor.id) >= RULES.fixesRequired) {
    const course = path(terminalIn(corridor, region));
    return course && { to: course[0] };
  }
  const candidates = [];
  for (const leg of sitesIn(corridor, region)) {
    const site = leg.sites.find((id) => corridor.sites.includes(id) && needsCorridorFix(s, id));
    if (!site || !open(leg.from, leg.to, RULES.scanFuel)) continue;
    const course = path(leg.from);
    if (!course) continue;
    let start = from;
    let days = laneCost(s, view, leg.from, leg.to);
    for (const stop of course) {
      days += laneCost(s, view, start, stop);
      start = stop;
    }
    candidates.push({ to: course[0] ?? leg.to, site: course.length ? null : site, days });
  }
  return candidates.sort((a, b) => a.days - b.days)[0] ?? null;
}

function startBlocker(s, entry, corridor, region) {
  if (!entry) return 'Choose a company scout.';
  if (entry.ship.travelPlan || commitments(s, entry) || s.getSurveyAssignment(entry.id)) return 'Dock the ship and finish its current orders first.';
  if (regionOf(entry.ship.location) !== region) return 'Dispatch the ship to this sector first.';
  return Fleet.workBlocker(s, entry)
    ?? (!canMeasure(s.fleetView(entry)) ? `Needs a fit observer and sensors at ${RULES.sensorFloor}%.` : null)
    ?? (!nextTarget(s, s.fleetView(entry), corridor, region) ? 'No reachable survey lane with the current chart and fuel capacity.' : null);
}

export function expeditionAction(s, action, id, region, shipId) {
  const corridor = Object.hasOwn(SURVEY_BY_ID, id) ? SURVEY_BY_ID[id] : null;
  const current = corridor && s.surveyCharts.expeditions[id];
  if (action === 'recall' && current && !current.outcome) {
    finish(current, s.day, 'recalled');
    return s.say(`${current.ship} will hold after any passage underway. Recorded fixes stay in the chart book.`);
  }
  if (action !== 'start' || !corridor || !terminalIn(corridor, region) || !chartKnown(s, region)) return s.say('Choose a known survey lead.', false);
  if (isSurveyCharted(s, id) || (current && !current.outcome)) return s.say('That lead already has a chart or a scout.', false);
  const entry = s.getFleetShip(shipId);
  const blocker = startBlocker(s, entry, corridor, region);
  if (blocker) return s.say(blocker, false);
  Object.assign(entry.orders, { sendTo: null, dispatch: null, hold: true });
  entry.jobOffers = [];
  s.surveyCharts.expeditions[id] = { shipId, ship: entry.ship.name, region, opened: s.day, closed: null,
    outcome: null, cost: 0, leg: null, note: 'Survey orders accepted.' };
  return s.say(`${entry.ship.name} will take the missing readings and file the chart at ${short(terminalIn(corridor, region))}.`);
}

function finish(record, day, outcome) {
  Object.assign(record, { outcome, closed: day, leg: null, note: '' });
}

export function workDay(s, entry, view) {
  const id = assignment(s, entry.id);
  if (!id) return false;
  const record = s.surveyCharts.expeditions[id];
  const corridor = SURVEY_BY_ID[id];
  if (isSurveyCharted(s, id)) {
    finish(record, s.day, 'filed');
    return true;
  }
  const blocker = Fleet.workBlocker(s, entry) ?? (entry.holdUntil > s.day ? `Held until day ${entry.holdUntil}.` : null);
  if (blocker) {
    record.note = blocker;
    return true;
  }
  if (fixesOf(s, id) >= RULES.fixesRequired && entry.ship.location === terminalIn(corridor, record.region)) {
    if (Fleet.fundsToday(s, entry) < RULES.filingFee || s.company.cash < RULES.filingFee || !canSpendOnWork(s, RULES.filingFee)) {
      record.note = `Holding at the filing office until ${formatTallies(RULES.filingFee)} is available.`;
      return true;
    }
    const result = fileSurveyChart(s, id, view, (fee) => Fleet.operatingSpend(s, entry, fee, 'otherExpense'));
    if (result.ok) {
      Fleet.report(s, entry, result.message);
      finish(record, s.day, 'filed');
    } else record.note = result.message;
    return true;
  }
  if (!canMeasure(view) && fixesOf(s, id) < RULES.fixesRequired) {
    record.note = 'Holding for working sensors and a fit observer.';
    return true;
  }
  const target = nextTarget(s, view, corridor, record.region);
  if (!target?.to) {
    record.note = 'No reachable survey passage. Check fuel capacity, lane closures and the other sector’s leads.';
    return true;
  }
  const from = entry.ship.location;
  const { to, site } = target;
  const plan = Fleet.planFleetLeg(s, entry, to, laneDays(systemById[from], systemById[to]), null,
    { reserveDays: 1, requiredFuel: site ? RULES.scanFuel : 0 });
  if (plan.blocker || plan.cost > s.company.cash || (plan.cost > 0 && !canSpendOnWork(s, plan.cost))) {
    record.note = plan.blocker ?? 'Holding for a funded departure.';
    return true;
  }
  Fleet.launchFleetLeg(s, entry, plan);
  if (site) entry.ship.fuel -= RULES.scanFuel;
  record.leg = site ? { from, to, site } : null;
  record.note = site ? `Sweeping ${PLACES[site].name} on the ${short(from)}–${short(to)} lane.` : `Repositioning toward ${short(to)}.`;
  Fleet.report(s, entry, record.note, false);
  return true;
}

export function arrived(s, entry, view, voyage) {
  const id = assignment(s, entry.id);
  const record = id && s.surveyCharts.expeditions[id];
  const leg = record?.leg;
  if (!leg) return;
  record.leg = null;
  if (leg.from !== voyage.from || leg.to !== voyage.to) return;
  if (expeditionFix(s, view, leg.site)) record.note = `Fix recorded at ${PLACES[leg.site].name}.`;
  else record.note = 'The sweep yielded no new fix.';
  Fleet.report(s, entry, record.note, false);
}

export function recordCost(s, entry, amount) {
  const id = assignment(s, entry.id);
  if (id) s.surveyCharts.expeditions[id].cost += amount;
}

export function closeLost(s) {
  for (const record of Object.values(s.surveyCharts.expeditions)) {
    if (!record.outcome && !s.getFleetShip(record.shipId)) {
      s.log(`${record.ship} left the roster. The survey expedition ended.`);
      finish(record, s.day, 'lost');
    }
  }
}

export function expeditionView(s, corridor, region) {
  const record = s.surveyCharts.expeditions[corridor.id];
  const ship = record && s.getFleetShip(record.shipId)?.ship;
  const lanes = [...new Set(sitesIn(corridor, region).flatMap(({ sites }) => sites.filter((id) => corridor.sites.includes(id) && needsCorridorFix(s, id))))];
  return { locations: lanes.map((id) => PLACES[id].name),
    record: record ? { ...record, base: terminalIn(corridor, record.region), eta: !record.outcome && ship?.travelPlan ? s.day + ship.travelPlan.daysRemaining : null } : null,
    candidates: (record && !record.outcome) || isSurveyCharted(s, corridor.id) ? [] : s.fleet.filter(({ ship: hull }) => regionOf(hull.location) === region)
      .map((entry) => ({ id: entry.id, name: entry.ship.name, blocker: startBlocker(s, entry, corridor, region) })) };
}

export function restoreExpeditions(s, raw) {
  const used = new Set();
  const wholeDay = (n, lo) => Number.isSafeInteger(n) && n >= lo && n <= s.day;
  for (const corridor of SURVEY_CORRIDORS) {
    const saved = raw?.[corridor.id];
    if (!saved || !terminalIn(corridor, saved.region) || !wholeDay(saved.opened, 1) || typeof saved.ship !== 'string'
      || typeof saved.shipId !== 'string' || !/^FS-[1-9]\d{0,6}$/.test(saved.shipId)) continue;
    const entry = s.getFleetShip(saved.shipId);
    const outcome = finishStates.has(saved.outcome) && wholeDay(saved.closed, saved.opened) ? saved.outcome : null;
    if (!outcome && (!entry || used.has(entry.id) || commitments(s, entry) || regionOf(entry.ship.location) !== saved.region)) continue;
    if (!outcome) used.add(entry.id);
    const plan = entry?.ship.travelPlan;
    const rawLeg = saved.leg;
    const leg = !outcome && plan && rawLeg?.from === plan.from && rawLeg.to === plan.to
      && corridor.sites.includes(rawLeg.site) && lanePlaces(plan.from, plan.to).includes(rawLeg.site)
      ? { from: plan.from, to: plan.to, site: rawLeg.site } : null;
    s.surveyCharts.expeditions[corridor.id] = { shipId: saved.shipId, ship: saved.ship.slice(0, 90), region: saved.region, opened: saved.opened,
      closed: outcome ? saved.closed : null, outcome, cost: Number.isSafeInteger(saved.cost) && saved.cost >= 0 ? Math.min(saved.cost, 1e9) : 0,
      leg, note: typeof saved.note === 'string' ? saved.note.slice(0, 180) : '' };
  }
}

export function expeditionProblems(s) {
  const active = Object.values(s.surveyCharts.expeditions).filter(({ outcome }) => !outcome);
  return new Set(active.map(({ shipId }) => shipId)).size !== active.length
    || active.some(({ shipId }) => !s.getFleetShip(shipId)) ? ['Invalid survey expedition assignments'] : [];
}
