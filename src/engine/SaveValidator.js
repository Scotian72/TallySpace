import { restoreCabin } from '../data/wardroom.js';
import {validVoyage} from './DepotJobs.js';
import { validColours } from '../data/shipColours.js';
// Checks a save before it is loaded. Anything that would crash the game or
// corrupt the numbers is rejected with a clear message; small, safe problems
// (an out-of-range morale, a missing founder flag) are repaired and listed.
import { systemById } from '../data/systems.js';
import { COMPANY_SITE } from '../data/companyDevelopment.js';
import { DIFFICULTIES } from '../data/rules.js';
import { POSTS, RANKS } from '../data/officers.js';
import { CHARACTER_BY_ID, PERKS } from '../data/characters.js';
import { SKILLS, SPECIALTIES } from '../data/growth.js';
import { CONDITIONS } from '../data/reach.js';
import { loadStores } from './FlightEquipment.js';
import { operatorHullLimit } from '../data/fleetCommand.js';
import { loadLine } from './Industry.js';
import { loadOrders } from './MiningOrders.js';
import { ORE_REFINERIES } from '../data/mining.js';
import { cleanPoints } from './Course.js';
import { cleanCombat } from './Combat.js';
import { DERELICT_SYSTEMS, DERELICT_SALVAGE, DERELICT_RULES, LOG_FRAGMENTS } from '../data/derelict.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const STATUSES = new Set(['playing', 'won', 'freeplay', 'lost']);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Deep copy that drops keys able to tamper with object prototypes.
import { restoreAccount } from '../data/forge.js';
export function sanitize(raw) {
  return JSON.parse(JSON.stringify(raw), (key, value) => (FORBIDDEN_KEYS.has(key) ? undefined : value));
}

export class SaveError extends Error {}

// Returns { data, repairs }. Throws SaveError when the save can't be used.
export function validateSave(input) {
  const data = sanitize(input);
  const repairs = [];
  const fail = (msg) => { throw new SaveError(msg); };

  if (!Number.isInteger(data.day) || data.day < 1) fail(`Save has an invalid day (${data.day}).`);
  if(data.cabin)data.cabin=restoreCabin(data.cabin,data.day,data.comms?.minute);
  if (!data.company || typeof data.company !== 'object') fail('Save has no company.');
  if (!isNum(data.company.cash)) fail('Save has an invalid cash balance.');
  if (!Array.isArray(data.company.crew) || !data.company.crew.length) fail('Save has no crew.');
  if (!Array.isArray(data.ships) || !data.ships.length) fail('Save has no ship.');
  if (!data.loan || !isNum(data.loan.balance) || data.loan.balance < 0 || !isNum(data.loan.weeklyPayment)) fail('Save has an invalid ship loan.');
  const deferral = data.loan.deferral;
  if (deferral && (!Number.isSafeInteger(deferral.day) || deferral.day < 1 || deferral.day > data.day
    || !Number.isSafeInteger(deferral.deferredDay) || deferral.deferredDay <= deferral.day || deferral.deferredDay > deferral.day + 4
    || !Number.isSafeInteger(deferral.fee) || deferral.fee < 100
    || !Number.isSafeInteger(deferral.interest) || deferral.interest < 0)) {
    delete data.loan.deferral;
    repairs.push('invalid lender deferral removed');
  }
  if (!data.rng || !isNum(data.rng.seed)) fail('Save is missing its random seed.');
  if (!isNum(data.rng.state)) { data.rng.state = data.rng.seed; repairs.push('random state reset from seed'); }

  if (!STATUSES.has(data.status)) { data.status = 'playing'; repairs.push('unknown status set to playing'); }
  if (!DIFFICULTIES[data.difficulty]) { data.difficulty = 'normal'; repairs.push('unknown difficulty set to normal'); }
  if (!isNum(data.reputation)) { data.reputation = 20; repairs.push('reputation reset'); }
  data.reputation = clamp(Math.round(data.reputation), 0, 100);
  if (data.heat !== undefined && !isNum(data.heat)) repairs.push('legal heat reset');
  data.heat = isNum(data.heat) ? clamp(data.heat, 0, 100) : 0;

  const ship = data.ships[0];
  data.ships.forEach((hull) => { if (hull && typeof hull === 'object') loadStores(hull); });
  if (!systemById[ship.location]) fail(`Ship is at an unknown location (${ship.location}).`);
  if (!isNum(ship.fuel)) fail('Ship fuel is not a number.');
  ship.fuel = Math.max(0, ship.fuel);
  if (!ship.compartments || typeof ship.compartments !== 'object') fail('Ship has no compartments.');
  Object.keys(ship.compartments).forEach((k) => {
    const v = ship.compartments[k];
    if (!isNum(v)) fail(`Ship compartment ${k} is not a number.`);
    ship.compartments[k] = clamp(Math.round(v), 0, 100);
  });
  if (isNum(ship.compartments.hull)) ship.integrity = ship.compartments.hull;
  if (ship.travelPlan) {
    const p = ship.travelPlan;
    if (!systemById[p.from] || !systemById[p.to] || !Number.isInteger(p.daysRemaining) || p.daysRemaining < 1) fail('Ship has a broken voyage plan.');
    if (!Number.isInteger(p.totalDays) || p.totalDays < p.daysRemaining) { p.totalDays = p.daysRemaining; repairs.push('voyage length repaired'); }
    // Action points (v3.2): older saves have none, which is fine.
    const before = Array.isArray(p.points) ? p.points.length : 0;
    p.points = cleanPoints(p.points, p.totalDays);
    if (p.points.length !== before && before) repairs.push('damaged action points dropped');
    if (!Number.isInteger(p.activePoint) || !p.points[p.activePoint]) p.activePoint = null;
  }
  // A course is a list of stations still to reach.
  if (data.course) {
    const c = data.course;
    const ok = c && systemById[c.to] && Array.isArray(c.stops) && c.stops.every((id) => systemById[id]) && !ship.activeContract;
    if (!ok) { data.course = null; repairs.push('broken course cleared'); }
    else data.course = { to: c.to, stops: c.stops.slice(0, 20), topUp: c.topUp !== false };
  } else data.course = null;
  if (data.pendingCombat) {
    const c = cleanCombat(data.pendingCombat);
    if (!c) repairs.push('broken fight dropped');
    data.pendingCombat = c;
  } else data.pendingCombat = null;
  data.echoes = Array.isArray(data.echoes) ? data.echoes.filter((e) => e && isNum(e.day)).slice(-20) : [];
  if(ship.activeContract?.depot){ship.activeContract=null;repairs.push('fleet consignment on flagship cleared');}
  if (ship.activeContract && !ship.travelPlan) { ship.activeContract = null; repairs.push('orphaned contract cleared'); }
  if (Array.isArray(ship.historyLog) && ship.historyLog.length > 100) ship.historyLog.length = 100;
  cleanShipRecord(ship);

  const crew = data.company.crew;
  crew.forEach((c, i) => {
    if (!c || typeof c.name !== 'string' || !c.attributes || typeof c.attributes !== 'object') fail(`Crew member ${i + 1} is damaged.`);
    ['morale', 'fatigue', 'loyalty'].forEach((k) => { c[k] = clamp(isNum(c[k]) ? Math.round(c[k]) : 60, 0, 100); });
    ['command', 'navigation', 'engineering'].forEach((k) => { c.attributes[k] = clamp(isNum(c.attributes[k]) ? Math.round(c.attributes[k]) : 50, 1, 100); });
    c.injuredDays = Math.max(0, isNum(c.injuredDays) ? Math.round(c.injuredDays) : 0);
    // Levels above the cap are normalized by GameSession (it also rescales wages).
    c.level = Math.max(1, Number.isInteger(c.level) ? c.level : 1);
    if (!isNum(c.wage) || c.wage < 0) fail(`${c.name} has an invalid wage.`);
    if (!Array.isArray(c.traits)) c.traits = [];
  });
  const founders = crew.filter((c) => c.isFounder);
  if (founders.length !== 1) {
    crew.forEach((c, i) => { c.isFounder = founders.length ? c === founders[0] : i === 0; });
    repairs.push('founder flag repaired');
  }
  if (!Number.isInteger(ship.captainIndex) || !crew[ship.captainIndex]) {
    ship.captainIndex = crew.findIndex((c) => c.isFounder);
    repairs.push('captain reassigned to the founder');
  }
  if (!Array.isArray(data.company.availableCrew)) data.company.availableCrew = [];
  if (!data.contractBoard || !Array.isArray(data.contractBoard.contracts)) {
    data.contractBoard = { contracts: [], lastRefreshDay: 0, nextId: 1 };
    repairs.push('contract board rebuilt');
  }
  // Per-firm balances and ship orders are bounded in loadBooks. Reject an
  // invalid container before migrating older Contract Centre grants.
  if(data.fieldOps!=null&&(typeof data.fieldOps!=='object'||Array.isArray(data.fieldOps))){
    delete data.fieldOps;
    repairs.push('reconnaissance ledger rebuilt');
  }
  if(data.watch!=null&&(typeof data.watch!=='object'||Array.isArray(data.watch))){
    delete data.watch;
    repairs.push('security ledger rebuilt');
  }
  if (data.firmBooks != null && (typeof data.firmBooks !== 'object' || Array.isArray(data.firmBooks))) {
    delete data.firmBooks;
    repairs.push('business ledger rebuilt');
  }
  for (const claim of Object.values(data.mining?.claims ?? {})) {
    if (claim && typeof claim === 'object' && claim.orders) claim.orders = loadOrders(claim.orders);
  }
  for (const port of Object.keys(ORE_REFINERIES)) {
    const k = data.mining?.kilns?.[port];
    if (k && typeof k === 'object' && k.line) {
      const output = Number.isSafeInteger(k.output) ? clamp(k.output, 0, 1e9) : 0;
      k.line = loadLine(port, k.line, output, data.day);
    }
  }
  const order = data.shipOrder;
  const projectYard = order?.yard === COMPANY_SITE.port && data.development?.stage === COMPANY_SITE.work.length
    && Number.isSafeInteger(data.development.filed) && data.development.filed > 0 && data.development.filed <= data.day;
  if (order && (!(systemById[order.yard]?.yard || projectYard) || !isNum(order.price) || !isNum(order.deposit) || !Number.isInteger(order.readyDay))) {
    data.shipOrder = null;
    repairs.push('damaged ship order removed');
  }
  if (data.shipMarket && typeof data.shipMarket === 'object') {
    Object.keys(data.shipMarket).forEach((k) => {
      const m = data.shipMarket[k];
      if (!systemById[k] || !m || !Array.isArray(m.listings)) delete data.shipMarket[k];
      else m.listings = m.listings.filter((l) => l && isNum(l.price) && l.price > 0 && typeof l.classId === 'string');
    });
  } else data.shipMarket = {};
  data.contractBoard.contracts = data.contractBoard.contracts.filter((c) => c && systemById[c.origin] && systemById[c.destination] && isNum(c.payout));
  validateFleet(data, repairs);
  for(const item of data.fleet)cleanShipRecord(item.ship);
  validateReach(data, repairs);
  // PowerIndustry.loadPowers validates the treasury, cargo and site links
  // after the station and design-office records have been restored.
  if (data.powers != null && (!data.powers.accounts || typeof data.powers.accounts !== 'object'
    || Array.isArray(data.powers.accounts))) {
    delete data.powers;
    repairs.push('damaged industrial accounts reset');
  }
  if (data.gateLicence != null && !(typeof data.gateLicence === 'object' && Number.isInteger(data.gateLicence.day))) {
    data.gateLicence = null;
    repairs.push('damaged gate licence removed');
  }
  validatePeople(data, repairs);
  validateDerelict(data, repairs);
  return { data, repairs };
}

// The derelict start (v3.1). Classic saves have no derelict and load as classic.
const DERELICT_STATUSES = ['adrift', 'rescued', 'lost', 'scrapped'];
function validateDerelict(data, repairs) {
  if (data.scenario !== 'derelict') data.scenario = 'classic';
  const d = data.derelict;
  if (d == null) { data.derelict = null; return; }
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (!obj(d) || !DERELICT_STATUSES.includes(d.status)) { data.derelict = null; repairs.push('damaged derelict removed'); return; }
  if (!Number.isInteger(d.deorbitDay)) { d.deorbitDay = data.day + 20; repairs.push('derelict orbit timer reset'); }
  if (d.status === 'adrift' && d.deorbitDay < data.day) d.deorbitDay = data.day;
  if (!obj(d.systems)) d.systems = {};
  Object.entries(DERELICT_SYSTEMS).forEach(([k, sys]) => {
    const v = obj(d.systems[k]) ? d.systems[k] : {};
    d.systems[k] = { parts: v.parts === true, work: clamp(isNum(v.work) ? v.work : 0, 0, sys.work) };
    if (!d.systems[k].parts) d.systems[k].work = 0;
  });
  Object.keys(d.systems).forEach((k) => { if (!DERELICT_SYSTEMS[k]) delete d.systems[k]; });
  if (!obj(d.salvage)) d.salvage = {};
  Object.keys(DERELICT_SALVAGE).forEach((k) => { if (!['aboard', 'sold'].includes(d.salvage[k])) d.salvage[k] = 'aboard'; });
  Object.keys(d.salvage).forEach((k) => { if (!DERELICT_SALVAGE[k]) delete d.salvage[k]; });
  d.boosted = d.boosted === true;
  d.warned = Array.isArray(d.warned) ? d.warned.filter((w) => Number.isInteger(w)) : [];
  d.partsSpent = isNum(d.partsSpent) && d.partsSpent > 0 ? Math.round(d.partsSpent) : 0;
  const known = new Set(LOG_FRAGMENTS.map((f) => f.id));
  d.fragments = Array.isArray(d.fragments) ? [...new Set(d.fragments.filter((f) => known.has(f)))] : [];
  if (d.nextFragmentDay != null && !Number.isInteger(d.nextFragmentDay)) d.nextFragmentDay = null;
  if (d.endedDay != null && !Number.isInteger(d.endedDay)) d.endedDay = null;
  if (!Number.isInteger(d.stableDay) || !d.endedDay || d.stableDay < d.endedDay + 28 || d.stableDay > data.day) delete d.stableDay;
  if (typeof d.skiffName !== 'string') d.skiffName = 'the skiff';
  const taken = new Set([...data.company.crew, ...(data.fleet ?? []).flatMap((e) => e.crew)].map((c) => c.name));
  const crew = Array.isArray(d.crew) ? d.crew : [];
  d.crew = crew.filter((c) => {
    const ok = obj(c) && typeof c.name === 'string' && obj(c.attributes) && isNum(c.wage) && c.wage >= 0 && !taken.has(c.name);
    if (ok) taken.add(c.name);
    return ok;
  }).slice(0, d.status === 'adrift' ? DERELICT_RULES.partyMax : 0);
  if (d.crew.length !== crew.length) repairs.push('derelict work party cleaned');
  d.crew.forEach((c) => {
    cleanPerson(c);
    ['morale', 'fatigue', 'loyalty'].forEach((k) => { c[k] = clamp(isNum(c[k]) ? Math.round(c[k]) : 60, 0, 100); });
    ['command', 'navigation', 'engineering'].forEach((k) => { c.attributes[k] = clamp(isNum(c.attributes[k]) ? Math.round(c.attributes[k]) : 50, 1, 100); });
    c.injuredDays = Math.max(0, isNum(c.injuredDays) ? Math.round(c.injuredDays) : 0);
    c.level = Math.max(1, Number.isInteger(c.level) ? c.level : 1);
    if (c.isFounder) c.isFounder = false;
    if (c.post) c.post = null;
    if (c.raiseAsk) c.raiseAsk = null;
    if (c.characterId) delete c.characterId;
    if (!Array.isArray(c.traits)) c.traits = [];
  });
}

// Officer posts, written characters and company perks (v2.7). Saves from
// before v2.7 have none of these and load with empty ones.
function cleanPerson(c) {
  restoreAccount(c);
  // Before v2.7 the founder, companions and deckhands had no tactical skill.
  const a = c.attributes;
  a.tactical = isNum(a.tactical) ? clamp(Math.round(a.tactical), 1, 100) : clamp(Math.round(((a.command ?? 50) + (a.navigation ?? 50)) / 2) - 5, 1, 100);
  if (c.post != null && !POSTS[c.post]) c.post = null;
  if (c.postDays != null) {
    if (typeof c.postDays !== 'object' || Array.isArray(c.postDays)) c.postDays = {};
    Object.keys(c.postDays).forEach((k) => {
      if (!POSTS[k] || !isNum(c.postDays[k]) || c.postDays[k] < 0) delete c.postDays[k];
      else c.postDays[k] = Math.round(c.postDays[k]);
    });
  }
  if (c.dutyCredits == null) {
    // Older careers earned rank from calendar time. Preserve the rank they
    // already held, then require evidence for the next promotion.
    c.dutyCredits = Object.fromEntries(Object.entries(c.postDays ?? {}).map(([post, days]) =>
      [post, [...RANKS].reverse().find((rank) => days >= rank.minDays)?.minDuty ?? 0]));
  } else {
    c.dutyCredits = Object.fromEntries(Object.entries(c.dutyCredits).filter(([post, credit]) =>
      Object.hasOwn(POSTS, post) && isNum(credit) && credit >= 0).map(([post, credit]) => [post, clamp(credit, 0, 300)]));
  }
  if (typeof c.mentorStudent !== 'string' || !c.mentorStudent.trim()) delete c.mentorStudent;
  else c.mentorStudent = c.mentorStudent.slice(0, 96);
  if (c.milestones != null) c.milestones = Array.isArray(c.milestones) ? c.milestones.filter((m) => typeof m === 'string').slice(0, 8) : [];
  if (c.joinedDay != null && !Number.isInteger(c.joinedDay)) delete c.joinedDay;
  if (c.characterId != null && !CHARACTER_BY_ID[c.characterId]) delete c.characterId;
  if (c.offDutyReason != null && typeof c.offDutyReason !== 'string') c.offDutyReason = null;
  // Growth by doing (v2.8).
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (c.practice != null) {
    if (!obj(c.practice)) c.practice = {};
    Object.keys(c.practice).forEach((k) => { if (!SKILLS.includes(k) || !isNum(c.practice[k]) || c.practice[k] < 0) delete c.practice[k]; });
  }
  if (c.specialties != null) {
    if (!obj(c.specialties)) c.specialties = {};
    Object.keys(c.specialties).forEach((k) => { const t = c.specialties[k]; if (!SPECIALTIES[k] || !Number.isInteger(t) || t < 1) delete c.specialties[k]; else c.specialties[k] = Math.min(2, t); });
  }
  if (c.record != null) {
    if (!obj(c.record)) c.record = {};
    const r = c.record;
    ['wins', 'rough', 'flightDays', 'injuries', 'mentorDays', 'captainWins'].forEach((k) => { if (r[k] != null && (!isNum(r[k]) || r[k] < 0)) r[k] = 0; });
    ['decidedWins', 'jobs'].forEach((k) => {
      if (r[k] == null) return;
      if (!obj(r[k])) r[k] = {};
      Object.keys(r[k]).forEach((j) => { if (!isNum(r[k][j]) || r[k][j] < 0) delete r[k][j]; });
    });
    if (r.earned != null) r.earned = Array.isArray(r.earned) ? r.earned.filter((e) => typeof e === 'string') : [];
  }
  if (c.raiseAsk != null && !(obj(c.raiseAsk) && Number.isInteger(c.raiseAsk.day) && isNum(c.raiseAsk.amount) && c.raiseAsk.amount > 0)) c.raiseAsk = null;
  if (c.raiseAsk && (c.isFounder || c.isPartner)) c.raiseAsk = null;
  if (c.raiseRefusals != null && (!Number.isInteger(c.raiseRefusals) || c.raiseRefusals < 0)) c.raiseRefusals = 0;
  if (c.leavingForPay != null && c.leavingForPay !== true) delete c.leavingForPay;
  if (c.lastRaiseDay != null && !Number.isInteger(c.lastRaiseDay)) delete c.lastRaiseDay;
}

function validatePeople(data, repairs) {
  const ships = [{ crew: data.company.crew, captainIndex: data.ships[0].captainIndex }, ...(data.fleet ?? []).map((e) => ({ crew: e.crew, captainIndex: e.ship.captainIndex }))];
  const seen = new Set();
  ships.forEach(({ crew, captainIndex }) => {
    const held = new Set();
    crew.forEach((c, i) => {
      cleanPerson(c);
      if (c.post && (i === captainIndex || held.has(c.post))) { c.post = null; repairs.push(`${c.name}: post cleared`); }
      if (c.post) held.add(c.post);
      if (c.characterId) {
        if (seen.has(c.characterId)) { delete c.characterId; repairs.push(`${c.name}: duplicate character removed`); }
        else seen.add(c.characterId);
      }
    });
  });
  data.company.availableCrew = data.company.availableCrew.filter((c) => c && typeof c.name === 'string' && c.attributes && (!c.characterId || (CHARACTER_BY_ID[c.characterId] && !seen.has(c.characterId))));
  data.company.availableCrew.forEach((c) => { if (c.post) c.post = null; if (c.characterId) seen.add(c.characterId); });

  const raw = data.characters;
  const chars = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    Object.entries(raw).forEach(([id, st]) => {
      const def = CHARACTER_BY_ID[id];
      if (!def || !st || typeof st !== 'object') { repairs.push(`story state ${id} removed`); return; }
      chars[id] = {
        stage: Number.isInteger(st.stage) ? Math.max(0, Math.min(def.beats.length, st.stage)) : 0,
        joinedDay: Number.isInteger(st.joinedDay) ? st.joinedDay : 1,
        lastBeatDay: Number.isInteger(st.lastBeatDay) ? st.lastBeatDay : 1,
        flags: st.flags && typeof st.flags === 'object' && !Array.isArray(st.flags) ? Object.fromEntries(Object.entries(st.flags).filter(([, v]) => v === true)) : {},
        story: Array.isArray(st.story) ? st.story.filter((t) => typeof t === 'string').slice(0, 12) : [],
        status: st.status === 'left' ? 'left' : 'aboard'
      };
      if (Number.isInteger(st.leftDay)) chars[id].leftDay = st.leftDay;
    });
  }
  // A hired character always has a story; one listed as aboard must be.
  const aboard = new Set(ships.flatMap((x) => x.crew).map((c) => c.characterId).filter(Boolean));
  aboard.forEach((id) => { if (!chars[id]) { chars[id] = { stage: 0, joinedDay: 1, lastBeatDay: 1, flags: {}, story: [], status: 'aboard' }; repairs.push(`story state for ${id} rebuilt`); } });
  Object.entries(chars).forEach(([id, st]) => { if (st.status === 'aboard' && !aboard.has(id)) st.status = 'left'; });
  data.company.availableCrew = data.company.availableCrew.filter((c) => !c.characterId || !chars[c.characterId]);
  data.characters = chars;
  data.perks = Array.isArray(data.perks) ? [...new Set(data.perks.filter((p) => PERKS[p]))] : [];
}

// The living Reach. A save from before v2.5 has none and gets a fresh one on
// load; a damaged one is cleaned field by field rather than failing the save.
const RIVAL_STATUSES = new Set(['active', 'struggling', 'gone']);
const RIVAL_OUTCOMES = new Set(['bought', 'hired', 'folded']);
function validateReach(data, repairs) {
  if (data.reach == null) return;
  const r = data.reach;
  if (typeof r !== 'object' || Array.isArray(r)) { delete data.reach; repairs.push('damaged Reach state replaced with a fresh one'); return; }
  if (!r.stations || typeof r.stations !== 'object') { r.stations = {}; repairs.push('Reach stations reset'); }
  Object.keys(r.stations).forEach((id) => {
    const st = r.stations[id];
    if (!systemById[id] || !st || typeof st !== 'object') { delete r.stations[id]; return; }
    st.pressure = clamp(isNum(st.pressure) ? st.pressure : 0, -40, 40);
    st.standing = clamp(isNum(st.standing) ? st.standing : 40, 0, 100);
  });
  const before = Array.isArray(r.conditions) ? r.conditions.length : 0;
  let blockades = 0;
  r.conditions = (Array.isArray(r.conditions) ? r.conditions : []).filter((c) => {
    const def = c && CONDITIONS[c.type];
    if (!def || !isNum(c.until) || typeof c.id !== 'string') return false;
    if (def.kind === 'station' ? !systemById[c.station] : !(typeof c.lane === 'string' && c.lane.split('|').every((id) => systemById[id]))) return false;
    if (def.closed && ++blockades > 1) return false;
    if (!c.data || typeof c.data !== 'object') c.data = {};
    return true;
  });
  if (r.conditions.length !== before) repairs.push('damaged Reach conditions removed');
  r.news = (Array.isArray(r.news) ? r.news : []).filter((n) => n && typeof n.text === 'string' && isNum(n.day));
  if (!Number.isInteger(r.nextId) || r.nextId < 1) r.nextId = 1 + r.conditions.length;
  if (!r.rng || !isNum(r.rng.seed)) { r.rng = { seed: (data.rng.seed ^ 0x9e3779b9) >>> 0 }; repairs.push('Reach random stream reset'); }
  if (!isNum(r.rng.state)) r.rng.state = r.rng.seed;
  if (r.rival != null) {
    const v = r.rival;
    if (typeof v !== 'object') { delete r.rival; repairs.push('rival company state reset'); return; }
    v.strength = clamp(isNum(v.strength) ? v.strength : 55, 0, 100);
    v.relation = clamp(isNum(v.relation) ? v.relation : 0, -100, 100);
    v.ships = clamp(Number.isInteger(v.ships) ? v.ships : 2, 0, 9);
    if (!RIVAL_STATUSES.has(v.status)) v.status = 'active';
    if (v.outcome != null && !RIVAL_OUTCOMES.has(v.outcome)) v.outcome = 'folded';
    if (v.status === 'gone' && !v.outcome) v.outcome = 'folded';
    if (!Array.isArray(v.history)) v.history = [];
    v.history = v.history.filter((h) => typeof h === 'string');
  }
}

// Fleet ships run by hired captains. A damaged entry is dropped rather than
// failing the whole save: your own ship and company still load.
function cleanShipRecord(ship) {
  if(ship.insignia){
    const {mark,colour}=ship.insignia;
    if(validColours(mark,colour))ship.insignia={mark,colour};
    else delete ship.insignia;
  }
  if (typeof ship.ownerNote === 'string') ship.ownerNote = ship.ownerNote.replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!ship.ownerNote || typeof ship.ownerNote !== 'string') delete ship.ownerNote;
}

function validateFleet(data, repairs) {
  if (data.fleet == null) { data.fleet = []; return; }
  if (!Array.isArray(data.fleet)) { data.fleet = []; repairs.push('damaged fleet list removed'); return; }
  const seen = new Set();
  data.fleet = data.fleet.filter((e, i) => {
    const ship = e?.ship;
    const ok = e && typeof e.id === 'string' && /^FS-[1-9]\d{0,6}$/.test(e.id) && !seen.has(e.id) && ship && typeof ship === 'object'
      && systemById[ship.location] && isNum(ship.fuel) && ship.compartments && typeof ship.compartments === 'object'
      && Object.values(ship.compartments).every(isNum) && Array.isArray(e.crew)
      && e.crew.every((c) => c && typeof c.name === 'string' && c.attributes && typeof c.attributes === 'object' && isNum(c.wage) && c.wage >= 0);
    if (!ok) { repairs.push(`damaged fleet ship ${i + 1} removed`); return false; }
    seen.add(e.id);
    ship.fuel = Math.max(0, ship.fuel);
    Object.keys(ship.compartments).forEach((k) => { ship.compartments[k] = clamp(Math.round(ship.compartments[k]), 0, 100); });
    if (isNum(ship.compartments.hull)) ship.integrity = ship.compartments.hull;
    const p = ship.travelPlan;
    if (p && (!systemById[p.from] || !systemById[p.to] || !Number.isInteger(p.daysRemaining) || p.daysRemaining < 1)) {
      ship.travelPlan = null;
      ship.activeContract = null;
      repairs.push(`${ship.name ?? 'fleet ship'}: broken voyage cleared`);
    }
    if (ship.activeContract && !ship.travelPlan) ship.activeContract = null;
    if(ship.activeContract?.depot&&!validVoyage(ship.activeContract,ship.travelPlan)){
      ship.activeContract=null;
      delete ship.travelPlan.contractId;
      repairs.push('Invalid depot manifest cleared');
    }
    loadStores(ship);
    e.crew.forEach((c) => {
      ['morale', 'fatigue', 'loyalty'].forEach((k) => { c[k] = clamp(isNum(c[k]) ? Math.round(c[k]) : 60, 0, 100); });
      ['command', 'navigation', 'engineering'].forEach((k) => { c.attributes[k] = clamp(isNum(c.attributes[k]) ? Math.round(c.attributes[k]) : 50, 1, 100); });
      c.injuredDays = Math.max(0, isNum(c.injuredDays) ? Math.round(c.injuredDays) : 0);
      c.level = Math.max(1, Number.isInteger(c.level) ? c.level : 1);
      c.isFounder = false; // the founder always flies the flagship
      if (!Array.isArray(c.traits)) c.traits = [];
    });
    if (ship.captainIndex != null && !e.crew[ship.captainIndex]) ship.captainIndex = null;
    e.crew.forEach((c) => {
      const r = c.captainRecord;
      if (r == null) return;
      if (typeof r !== 'object') { delete c.captainRecord; return; }
      r.trust = clamp(isNum(r.trust) ? r.trust : 50, 0, 100);
      ['since', 'calls', 'backed', 'overruled', 'delegated', 'jobs'].forEach((k) => { r[k] = isNum(r[k]) ? Math.max(0, Math.round(r[k])) : 0; });
      r.memories = Array.isArray(r.memories) ? r.memories.filter((m) => typeof m === 'string').slice(0, 8) : [];
    });
    if (!Array.isArray(e.reports)) e.reports = [];
    ['totals', 'quarterStart'].forEach((k) => {
      const t = e[k] ?? {};
      e[k] = { income: isNum(t.income) ? t.income : 0, costs: isNum(t.costs) ? t.costs : 0 };
      if (k === 'totals' && Number.isSafeInteger(t.initialOutlay) && t.initialOutlay>0)
        e[k].initialOutlay=t.initialOutlay;
      if (k === 'totals' && Number.isSafeInteger(t.brokerFees) && t.brokerFees > 0 && t.brokerFees <= e[k].costs)
        e[k].brokerFees = t.brokerFees;
      if (k === 'totals' && Number.isSafeInteger(t.backloadIncome) && t.backloadIncome > 0 && t.backloadIncome <= e[k].income)
        e[k].backloadIncome = t.backloadIncome;
      if (k==='totals') for (const [key,limit] of [['millIncome','income'],['millCosts','costs']])
        if(Number.isSafeInteger(t[key]) && t[key]>=0 && t[key]<=e[k][limit]) e[k][key]=t[key];
    });
    return true;
  });
  const maxFleetShips = operatorHullLimit(data.fleetCommand?.chartered === true) - 1;
  if (data.fleet.length > maxFleetShips) {
    data.fleet = data.fleet.slice(0, maxFleetShips);
    repairs.push('ships beyond the operator licence removed');
  }
  // Radio calls waiting for an answer, and follow-ups, must point at a ship
  // that still exists.
  const ids = new Set(data.fleet.map((e) => e.id));
  const pc = data.pendingFleetCall;
  if (pc != null && !(pc && typeof pc === 'object' && ids.has(pc.entryId) && Array.isArray(pc.options) && pc.options.length
    && Number.isInteger(pc.recommended) && pc.options[pc.recommended] && !pc.options[pc.recommended].disabledReason)) {
    data.pendingFleetCall = null;
    repairs.push('unanswered radio call dropped');
  }
  if (data.fleetFollowUps != null && !Array.isArray(data.fleetFollowUps)) { data.fleetFollowUps = []; repairs.push('damaged follow-up list removed'); }
  data.fleetFollowUps = (data.fleetFollowUps ?? []).filter((f) => f && typeof f.id === 'string' && ids.has(f.entryId) && isNum(f.dueDay) && f.origin && typeof f.origin === 'object');
}

export function cleanStoredFleetShip(raw) {
  if (!raw?.ship || raw.ship.travelPlan || raw.ship.activeContract) return null;
  const data = { fleet: [{ ...raw, ship: { ...raw.ship, captainIndex: null }, crew: [], jobOffers: [], rescue: null }] };
  validateFleet(data, []);
  return data.fleet[0] ?? null;
}
