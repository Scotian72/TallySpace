// Courses and action points. A voyage stops at named places along its lanes;
// what waits at each is rolled at launch and kept hidden. Sensors scan ahead
// every day and report contacts that are right more often the better they are,
// and the forecast is the honest probability given every contact so far.
// No DOM.
import { PLACE_KINDS, ENCOUNTERS, PLACES, LANE_PLACES, APPROACHES, COURSE_RULES as R } from '../data/sectors.js';
import { systemById, laneDays } from '../data/systems.js';
import * as Reach from './Reach.js';
import * as Regions from './Regions.js';
import { addHeat } from './Work.js';
import { startEvent } from './EventDirector.js';
import { modValue } from './Modifiers.js';
import { destinationAccess } from './Contacts.js';
import { DECK_RULES } from '../data/smallCraft.js';
import { sortieReadiness } from './Hangar.js';
import { scoutedLane } from './CarrierWing.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const laneTable = new Map();
LANE_PLACES.forEach(([a, b, places]) => {
  laneTable.set(`${a}>${b}`, places);
  laneTable.set(`${b}>${a}`, [...places].reverse());
});

// Places along a lane, in the order you meet them.
export const lanePlaces = (from, to) => laneTable.get(`${from}>${to}`) ?? ['open-lane'];
export const progressDay = (plan) => plan.totalDays - plan.daysRemaining + 1;
export const placeName = (id) => PLACES[id]?.name ?? 'open space';
export const kindOf = (id) => PLACE_KINDS[PLACES[id]?.kind] ?? PLACE_KINDS.deep;

// What tends to wait at a place today: the place's own odds, moved by
// security at either end, conditions on the lane and your record.
export function placeWeights(s, placeId, from, to) {
  const kind = PLACES[placeId]?.kind ?? 'deep';
  const w = { ...PLACE_KINDS[kind].weights };
  const sec = (Reach.securityOf(s, from) + Reach.securityOf(s, to)) / 2;
  const at = [...Reach.conditionsAt(s, from), ...Reach.conditionsAt(s, to)].map((c) => c.type);
  const lane = Reach.conditionsOnLane(s, from, to).map((c) => c.type);
  const has = (t) => at.includes(t);
  // Loaded mining legs use the claim's raid roll and actual ore losses.
  if (s.getMiningCargo?.()) delete w.pirates;
  else if (w.pirates) w.pirates *= clamp((100 - sec) / 50, 0.2, 2) * (has('pirate-surge') ? 1.8 : 1) * (has('patrol-sweep') ? 0.5 : 1);
  if (w.patrol) w.patrol *= clamp(sec / 60, 0.2, 1.6) * (has('patrol-sweep') || has('customs-crackdown') ? 1.6 : 1) * ((s.heat ?? 0) >= 40 ? 1.4 : 1);
  if (lane.includes('lane-storm')) w.ion = (w.ion ?? 0) * 3 + 20;
  if (w.merchant && has('boom')) w.merchant *= 1.5;
  if (s.derelict?.status !== 'rescued' || s.longRoad?.reply) delete w.echo;
  return Object.fromEntries(Object.entries(w).filter(([, v]) => v > 0).map(([k, v]) => [k, Math.round(v * 10) / 10]));
}

function rollType(rng, weights) {
  const entries = Object.entries(weights);
  const total = entries.reduce((a, [, v]) => a + v, 0);
  let roll = rng.next() * total;
  for (const [k, v] of entries) { roll -= v; if (roll < 0) return k; }
  return entries[entries.length - 1][0];
}

// Days on the voyage where the action points fall: never the arrival day
// unless the hop is a single day.
export function pointDays(totalDays) {
  const n = totalDays <= 2 ? 1 : totalDays <= 4 ? 2 : R.maxPoints;
  const days = [];
  for (let i = 1; i <= n; i += 1) {
    let d = clamp(Math.ceil((totalDays * i) / (n + 1)), 1, totalDays);
    if (days.length && d <= days[days.length - 1]) d = days[days.length - 1] + 1;
    if (d <= totalDays) days.push(d);
  }
  return days;
}

export function buildPoints(s, from, to, totalDays) {
  const days = pointDays(totalDays);
  const places = lanePlaces(from, to);
  const n = days.length;
  const picked = n <= places.length
    ? Array.from({ length: n }, (_, i) => places[clamp(Math.round((i + 0.5) * places.length / n - 0.5), 0, places.length - 1)])
    : [...places, ...Array(n - places.length).fill('open-lane')];
  const scouted = scoutedLane(s, from, to);
  return days.map((day, i) => {
    const weights = placeWeights(s, picked[i], from, to);
    const point = { day, place: picked[i], weights, truth: rollType(s.rng, weights), readings: [], scannedDay: 0, approach: 'steady', done: false, outcome: null };
    if (scouted && i === 0) point.readings.push({ t: reading(s.rng, point, 0.82), a: 0.82 });
    return point;
  });
}

// ---------------------------------------------------------------- sensors

export function sensorProfile(s, navigator = s.getBestCrew('navigation')) {
  const cond = typeof s.ship.compartments?.sensors === 'number' ? s.ship.compartments.sensors : 60;
  const nav = navigator?.effectiveSkill('navigation') ?? 40;
  const gear = modValue(s.getModifiers(), 'scan');
  const score = Math.round(clamp(cond * R.sensorCondWeight + nav * R.sensorNavWeight + gear, 5, 100));
  const range = 1 + R.rangeSteps.filter((x) => score >= x).length;
  const accuracy = (dist) => clamp(R.accuracyBase + score * R.accuracyPerPoint + (dist <= 1 ? R.accuracyClose : 0), 0.4, R.accuracyMax);
  return { score, range, accuracy, accuracyNear: accuracy(1), accuracyFar: accuracy(range) };
}

// One contact report on a point: right with probability `acc`, otherwise a
// plausible wrong answer.
function reading(rng, point, acc) {
  if (rng.next() < acc) return point.truth;
  const others = Object.fromEntries(Object.entries(point.weights).filter(([k]) => k !== point.truth));
  return Object.keys(others).length ? rollType(rng, others) : point.truth;
}

// Scan everything in range that hasn't been scanned today.
export function scanAhead(s) {
  const plan = s.ship.travelPlan;
  if (!plan?.points?.length) return 0;
  const p = progressDay(plan);
  const prof = sensorProfile(s);
  let scans = 0;
  plan.points.forEach((pt) => {
    const dist = pt.day - p + 1;
    if (pt.done || dist > prof.range || pt.scannedDay === s.day || pt.readings.length >= R.maxReadings) return;
    const acc = prof.accuracy(dist);
    pt.readings.push({ t: reading(s.rng, pt, acc), a: Math.round(acc * 1000) / 1000 });
    pt.scannedDay = s.day;
    scans += 1;
  });
  return scans;
}

export function gullScoutQuote(s, index) {
  const plan = s.ship.travelPlan;
  const point = plan?.points?.[index];
  if (!point || point.done) return null;
  const gulls = (s.ship.hangar?.craft ?? []).filter((item) => item.templateId === 'gull' && item.state === 'berthed');
  if (!gulls.length) return null;
  const distance = point.day - progressDay(plan) + 1;
  const flightBlocker = s.guard()?.message ?? (point.scouted ? 'The Gull has already surveyed this point.'
    : point.readings.length >= R.maxReadings ? 'The contact log is full.'
    : distance > DECK_RULES.scoutRange ? `Come within ${DECK_RULES.scoutRange} days of the contact.` : null);
  const quotes = gulls.map((gull) => {
    const specialist = s.company.crew.find((member) => member.name === gull.roles.specialist);
    const accuracy = clamp(0.44 + gull.stored.compartments.sensors * 0.0038
      + (specialist?.effectiveSkill('engineering') ?? 35) * 0.0014 - (distance - 1) * 0.025, 0.52, 0.94);
    return { gull, point, accuracy, blocker: flightBlocker ?? sortieReadiness(s, gull), fuel: DECK_RULES.scoutFuel };
  });
  return quotes.sort((a, b) => Number(Boolean(a.blocker)) - Number(Boolean(b.blocker)) || b.accuracy - a.accuracy)[0];
}

export function gullScout(s, index) {
  const quote = gullScoutQuote(s, index);
  if (!quote || quote.blocker) return s.say(quote?.blocker ?? 'Choose an upcoming contact and ready a Gull aboard.', false);
  const { gull, point, accuracy, fuel } = quote;
  point.readings.push({ t: reading(s.rng, point, accuracy), a: Math.round(accuracy * 1000) / 1000 });
  point.scouted = true;
  gull.stored.fuel -= fuel;
  for (const [role, name] of Object.entries(gull.roles)) {
    const member = s.company.crew.find((crew) => crew.name === name);
    member.fatigue = Math.min(100, member.fatigue + DECK_RULES.scoutFatigue);
    s.grantXp(member, 8, role === 'pilot' ? 'navigation' : 'engineering');
  }
  s.stats.wingScouts = (s.stats.wingScouts ?? 0) + 1;
  const contact = ENCOUNTERS[point.readings.at(-1).t].label;
  return s.say(`${gull.name} recovered from ${placeName(point.place)}. The crew reports ${contact.toLowerCase()}.`);
}

// The probability of each kind of encounter, given the odds at the place and
// every sensor contact so far (Bayes, nothing hidden).
export function forecast(point) {
  const w = point.weights;
  const total = Object.values(w).reduce((a, v) => a + v, 0) || 1;
  const post = {};
  Object.entries(w).forEach(([x, wx]) => {
    let like = wx / total;
    point.readings.forEach(({ t, a }) => {
      if (t === x) like *= a;
      else {
        const rest = total - wx;
        like *= rest > 0 ? (1 - a) * (w[t] ?? 0) / rest : 0;
      }
    });
    post[x] = like;
  });
  const z = Object.values(post).reduce((a, v) => a + v, 0);
  return Object.entries(post).map(([type, v]) => ({ type, p: z > 0 ? v / z : (w[type] ?? 0) / total })).sort((a, b) => b.p - a.p);
}

export const chanceOf = (point, type) => forecast(point).find((f) => f.type === type)?.p ?? 0;
export const dangerOf = (point) => forecast(point).filter((f) => ENCOUNTERS[f.type]?.tone === 'bad').reduce((a, f) => a + f.p, 0);

// --------------------------------------------------------------- approaches

export function setApproach(s, index, approach) {
  const pt = s.ship.travelPlan?.points?.[index];
  if (!pt || pt.done) return { ok: false, message: 'That point is behind you.' };
  if (!APPROACHES[approach]) return { ok: false, message: 'Unknown approach.' };
  pt.approach = approach;
  return { ok: true, message: `${placeName(pt.place)}: ${APPROACHES[approach].label.toLowerCase()}.` };
}

const navOf = (s) => s.getBestCrew('navigation')?.effectiveSkill('navigation') ?? 40;
export const aroundChance = (s) => clamp(R.aroundAvoidBase + navOf(s) / 250, 0, 0.92);
export const darkChance = (s) => clamp(R.darkAvoidBase + navOf(s) / 300 + sensorProfile(s).score / 400, 0, 0.85);

// Reach any action points due today. Returns true if one starts an event.
export function resolvePointsToday(s) {
  const plan = s.ship.travelPlan;
  if (!plan?.points?.length || s.pendingEvent) return false;
  const p = progressDay(plan);
  const index = plan.points.findIndex((pt) => !pt.done && pt.day <= p);
  if (index < 0) return false;
  const pt = plan.points[index];
  const enc = ENCOUNTERS[pt.truth] ?? ENCOUNTERS.quiet;
  const name = placeName(pt.place);
  pt.done = true;
  let avoided = false;
  if (pt.approach === 'around') {
    plan.daysRemaining += 1;
    plan.totalDays += 1;
    avoided = pt.truth !== 'quiet' && s.rng.next() < aroundChance(s);
    s.log(`Swung wide of ${name}: a day longer.${avoided ? ` Whatever was there (${enc.label.toLowerCase()}) never got close.` : ''}`);
  } else if (pt.approach === 'dark') {
    s.company.crew.forEach((c) => { c.fatigue = clamp(c.fatigue + R.darkFatigue, 0, 100); });
    if (enc.ship && pt.truth !== 'quiet') {
      avoided = s.rng.next() < darkChance(s);
      if (avoided) s.log(`Ran dark through ${name}. Something was there (${enc.label.toLowerCase()}), and it never saw you.`);
      else if (pt.truth === 'patrol') addHeat(s, R.darkSpottedHeat, 'running dark past a patrol');
    }
  }
  if (avoided) { pt.outcome = 'avoided'; s.stats.pointsAvoided = (s.stats.pointsAvoided ?? 0) + 1; return false; }
  pt.outcome = pt.truth;
  s.stats.pointsPassed = (s.stats.pointsPassed ?? 0) + 1;
  if (!enc.event) {
    if (pt.approach !== 'around') s.log(`${name[0].toUpperCase()}${name.slice(1)}: quiet.`);
    return false;
  }
  plan.activePoint = index;
  const kind = PLACES[pt.place]?.kind;
  const distressVariant = (s.rng.seed ^ Math.imul(s.day + index, 0x9e3779b1)) >>> 0;
  const raidWreck = pt.truth === 'distress' && ['belt', 'wrecks', 'deep'].includes(kind) && distressVariant % 4 === 0;
  if (raidWreck) pt.outcome = 'raid-wreck';
  startEvent(s, raidWreck ? ENCOUNTERS['raid-wreck'].event : enc.event);
  return true;
}

// --------------------------------------------------------------- courses

// The quickest way there through open lanes, with fuel and tolls.
export function plotCourse(s, toId, canUseLane = (a, b) => Reach.laneOpen(s, a, b)) {
  const from = s.ship.location;
  if (!systemById[toId] || toId === from) return { ok: false, message: 'Pick somewhere else.' };
  if (!Regions.hasLicence(s) && Regions.regionOf(from) !== Regions.regionOf(toId) && !Regions.gateBetween(from, toId)?.wild) {
    return { ok: false, message: 'This course crosses the gate network. Buy a transit licence at Kejik Gate or another gate terminal.' };
  }
  const borderBlocker = destinationAccess(s, from, toId);
  if (borderBlocker) return { ok: false, message: borderBlocker };
  const dist = { [from]: 0 };
  const prev = {};
  const open = new Set([from]);
  const seen = new Set();
  while (open.size) {
    const u = [...open].reduce((a, b) => (dist[a] <= dist[b] ? a : b));
    open.delete(u);
    seen.add(u);
    if (u === toId) break;
    (systemById[u].connectedSystems ?? []).forEach((v) => {
      if (seen.has(v) || !canUseLane(u, v)) return;
      const d = dist[u] + s.getVoyageDays(laneDays(systemById[u], systemById[v])) + Reach.travelDelay(s, u, v);
      if (dist[v] === undefined || d < dist[v]) { dist[v] = d; prev[v] = u; open.add(v); }
    });
  }
  if (dist[toId] === undefined) return { ok: false, message: `No open route to ${systemById[toId].short}.` };
  const stops = [];
  for (let at = toId; at !== from; at = prev[at]) stops.unshift(at);
  let here = from;
  const legs = stops.map((to) => {
    const days = s.getVoyageDays(laneDays(systemById[here], systemById[to])) + Reach.travelDelay(s, here, to);
    const leg = { from: here, to, days, fuel: s.getVoyageFuel(days), toll: Regions.tollFor(s, here, to), places: lanePlaces(here, to) };
    here = to;
    return leg;
  });
  const sum = (k) => legs.reduce((a, l) => a + l[k], 0);
  return { ok: true, stops, legs, days: sum('days'), fuel: sum('fuel'), toll: sum('toll'), maxLegFuel: Math.max(...legs.map((l) => l.fuel)) };
}

export function setCourse(s, toId, { topUp = true } = {}) {
  const plot = plotCourse(s, toId);
  if (!plot.ok) return plot;
  if (s.ship.activeContract) return { ok: false, message: 'Finish the active contract first.' };
  if (plot.maxLegFuel > s.getFuelCapacity()) return { ok: false, message: `One leg needs ${plot.maxLegFuel} fuel and the tanks hold ${s.getFuelCapacity()}.` };
  s.course = { to: toId, stops: [...plot.stops], topUp };
  return { ok: true, message: `Course set for ${systemById[toId].short}: ${plot.stops.length} hop(s), about ${plot.days} days.`, plot };
}

export function cancelCourse(s) {
  if (!s.course) return { ok: false, message: 'No course set.' };
  s.course = null;
  return { ok: true, message: 'Course cancelled. You\'ll stop at the next station.' };
}

// Docked on a course: top up if asked, then take the next hop.
export function continueCourse(s) {
  const c = s.course;
  if (!c || s.ship.travelPlan || s.hasBlockingEvent || s.pendingFleetCall || s.isOver) return null;
  if (s.ship.location === c.to || !c.stops.length) { s.course = null; return null; }
  if (c.stops[0] === s.ship.location) c.stops.shift();
  const next = c.stops[0];
  if (!next) { s.course = null; return null; }
  const need = s.getVoyageFuel(s.voyageDaysFor(next, laneDays(s.currentSystem, systemById[next])));
  if (c.topUp && s.ship.fuel < Math.min(s.getFuelCapacity(), need + s.getDailyFuelBurn() * 2)) s.refuel();
  const r = s.travel(next, { fromCourse: true });
  if (!r.ok) {
    s.course = null;
    s.log(`Course halted at ${s.currentSystem.short}: ${r.message}`);
    return r;
  }
  c.stops.shift();
  if (!c.stops.length) s.course = null;
  return r;
}

// ------------------------------------------------------------ save checks

export function cleanPoints(points, totalDays) {
  if (!Array.isArray(points)) return [];
  return points.filter((pt) => pt && PLACES[pt.place] && ENCOUNTERS[pt.truth] && Number.isFinite(pt.day)).slice(0, R.maxPoints).map((pt) => {
    const weights = Object.fromEntries(Object.entries(pt.weights ?? {}).filter(([k, v]) => ENCOUNTERS[k] && Number.isFinite(v) && v > 0));
    if (!weights[pt.truth]) weights[pt.truth] = 1;
    return {
      day: clamp(Math.round(pt.day), 1, Math.max(1, totalDays)),
      place: pt.place,
      weights,
      truth: pt.truth,
      readings: (Array.isArray(pt.readings) ? pt.readings : []).filter((r) => r && ENCOUNTERS[r.t] && Number.isFinite(r.a)).slice(0, R.maxReadings).map((r) => ({ t: r.t, a: clamp(r.a, 0.01, 0.99) })),
      scannedDay: Number.isFinite(pt.scannedDay) ? pt.scannedDay : 0,
      ...(pt.scouted === true ? { scouted: true } : {}),
      approach: APPROACHES[pt.approach] ? pt.approach : 'steady',
      done: !!pt.done,
      outcome: pt.outcome ?? null
    };
  });
}
