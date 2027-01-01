import { normalStock } from './Trade.js';
import { signature } from '../data/wardroom.js';
import {report as companyCircular} from './Dispatches.js';
import { businessCycle, contractCut } from './BusinessCycle.js';
// The living Reach: drifting station security, conditions on stations and
// lanes, your standing at each station, a news feed, and Marrow Line, the
// rival company. The Reach has its own random stream so the world can change
// without reshuffling every other roll in the game.
import { companyCanPost } from './CompanyMarket.js';
import { formatTallies } from '../currency.js';
import RNG from './RNG.js';
import { REACH_RULES as R, RIVAL, RIVAL_REACH, CONDITIONS } from '../data/reach.js';
import { CONTRACT_TYPE_NAMES, CONTRACT_TYPES } from '../data/rules.js';
const BOOM_TYPES = CONTRACT_TYPE_NAMES.filter((t) => !CONTRACT_TYPES[t].illegal && !CONTRACT_TYPES[t].requiresModule);
import { systems, systemById } from '../data/systems.js';
import { REGIONS, REGIONAL_WORK, CORE_REGIONS, GATE_RULES } from '../data/regions.js';
import { gateBlocker } from './Regions.js';
import { PUBLIC_DISTRESS } from '../data/fleetCommand.js';
import * as Factions from './Factions.js';
import { FACTIONS } from '../data/factions.js';
import { chartKnown } from './Contacts.js';
import { isWarrant } from './PirateWarrants.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const laneKey = (a, b) => [a, b].sort().join('|');
const short = (id) => systemById[id]?.short ?? id;
const FACTIONS_LABEL = (s, id) => FACTIONS[Factions.ownerOf(s, id)]?.label ?? 'Local';
const coreStations = systems.filter((sys) => CORE_REGIONS.includes(sys.region));

function operatingStations(s) {
  const region = s.currentSystem?.region ?? 'reach';
  return CORE_REGIONS.includes(region) ? coreStations : systems.filter((sys) => sys.region === region);
}

// ------------------------------------------------------------ state

// New Canaan knows you; Marrow Line's home doesn't like you; beyond the gate
// nobody has heard of you.
function startingStanding(sys) {
  if (sys.id === 'new-canaan') return R.homeStanding;
  if (sys.id === RIVAL.home) return R.rivalHomeStanding;
  if (sys.id === 'lantern-gate') return GATE_RULES.shoalsGateStanding;
  return REGIONS[sys.region]?.startStanding ?? R.standingStart;
}

function freshState(seed) {
  const stations = Object.fromEntries(systems.map((sys) => [sys.id, {
    pressure: 0,
    standing: startingStanding(sys)
  }]));
  return {
    stations,
    patrolSafety: {},
    conditions: [],
    news: [],
    nextId: 1,
    rival: { strength: R.rivalStart, ships: 2, relation: 0, status: 'active', since: 1, outcome: null, history: [], lastReview: 0 },
    rng: { seed, state: seed }
  };
}

export function initReach(s) {
  const seed = ((s.rng?.seed ?? 1) ^ 0x9e3779b9) >>> 0;
  s.reach = freshState(seed);
  s.reachRng = new RNG(seed);
  news(s, `${RIVAL.full} runs two ships out of ${short(RIVAL.home)}. ${RIVAL.owner} doesn't turn down work, and she doesn't like competition.`, 'info');
}

// Saves from before v2.5 have no Reach: they get a fresh one.
export function loadReach(s, raw) {
  if (!raw || typeof raw !== 'object') { initReach(s); return; }
  const base = freshState(raw.rng?.seed ?? 1);
  s.reach = {
    ...base,
    ...raw,
    stations: Object.fromEntries(systems.map((sys) => [sys.id, { ...base.stations[sys.id], ...(raw.stations?.[sys.id] ?? {}) }])),
    rival: { ...base.rival, ...(raw.rival ?? {}) },
    patrolSafety: loadPatrolSafety(raw.patrolSafety)
  };
  s.reachRng = new RNG(s.reach.rng.seed);
  s.reachRng.setState(s.reach.rng);
}

function loadPatrolSafety(raw) {
  return Object.fromEntries(Object.keys(REGIONS).flatMap((id) => {
    const row = raw?.[id];
    return Number.isFinite(row?.security) && Number.isSafeInteger(row.rescues) && row.rescues > 0
      ? [[id, { security: clamp(row.security, 0, PUBLIC_DISTRESS.securityLimit), rescues: row.rescues }]] : [];
  }));
}

export const patrolSafety = (s, region) => s.reach?.patrolSafety?.[region] ?? null;

export function recordPatrolRescue(s, port) {
  const { region } = systemById[port];
  const record = s.reach.patrolSafety[region] ??= { security: 0, rescues: 0 };
  const previous = record.security;
  record.security = Math.min(PUBLIC_DISTRESS.securityLimit, Math.round((previous + PUBLIC_DISTRESS.securityPerRescue) * 100) / 100);
  record.rescues++;
  const standing = changeStanding(s, port, PUBLIC_DISTRESS.portStanding);
  for (const sys of systems) {
    if (sys.region === region && sys.id !== port) changeStanding(s, sys.id, PUBLIC_DISTRESS.sectorStanding);
  }
  return { security: Math.round((record.security - previous) * 100) / 100, standing: Math.round(standing * 10) / 10 };
}

export function serializeReach(s) {
  if (!s.reach) return null;
  return JSON.parse(JSON.stringify({ ...s.reach, rng: s.reachRng.getState() }));
}

export function news(s, text, tone = 'info') {
  s.reach.news.unshift({ day: s.day, text, tone });
  if (s.reach.news.length > R.newsKept) s.reach.news.length = R.newsKept;
}

// ------------------------------------------------------------ queries

export const conditionsAt = (s, id) => (s.reach?.conditions ?? []).filter((c) => c.station === id);
export const conditionsOnLane = (s, a, b) => (s.reach?.conditions ?? []).filter((c) => c.lane === laneKey(a, b));

export function securityOf(s, id) {
  const sys = systemById[id];
  if (!sys) return 50;
  const st = s.reach?.stations[id];
  const shift = conditionsAt(s, id).reduce((a, c) => a + (CONDITIONS[c.type].securityShift ?? 0), 0);
  return Math.round(clamp(sys.security + (st?.pressure ?? 0) + shift + Factions.securityShift(s, id) + (patrolSafety(s, sys.region)?.security ?? 0), 5, 95));
}

export function fuelPriceOf(s, id) {
  const sys = systemById[id];
  const mult = conditionsAt(s, id).reduce((a, c) => a * (CONDITIONS[c.type].fuelMult ?? 1), 1);
  return Math.round((sys?.fuelPrice ?? 70) * mult * Factions.fuelMult(s, id));
}

// Closed by a blockade, or a gate jump without a licence.
export const laneOpen = (s, a, b, pilot=false) => !conditionsOnLane(s, a, b).some((c) => CONDITIONS[c.type].closed) && !gateBlocker(s, a, b, pilot);
export const openNeighbours = (s, id) => (systemById[id]?.connectedSystems ?? []).filter((n) => laneOpen(s, id, n));

export function laneBlockedUntil(s, a, b) {
  const c = conditionsOnLane(s, a, b).find((x) => CONDITIONS[x.type].closed);
  return c ? c.until : null;
}

// Extra days on a voyage: a storm on the lane, inspections at the far end.
export function travelDelay(s, from, to) {
  const lane = from && systemById[from]?.connectedSystems.includes(to) ? conditionsOnLane(s, from, to) : [];
  return lane.reduce((a, c) => a + (CONDITIONS[c.type].extraDays ?? 0), 0)
    + conditionsAt(s, to).reduce((a, c) => a + (CONDITIONS[c.type].extraDays ?? 0), 0);
}

export const standingOf = (s, id) => s.reach?.stations[id]?.standing ?? R.standingStart;

export function changeStanding(s, id, delta) {
  const st = s.reach?.stations[id];
  if (!st || !delta) return 0;
  const before = st.standing;
  // Gains get harder the better known you are somewhere; losses don't.
  const scaled = delta > 0 ? delta * Math.min(1, (100 - st.standing) / 60) : delta;
  st.standing = clamp(Math.round((st.standing + scaled) * 10) / 10);
  return st.standing - before;
}

function rivalWeight(id) {
  if (id === RIVAL.home) return RIVAL_REACH.home;
  if (!CORE_REGIONS.includes(systemById[id]?.region)) return 0;
  if (systemById[id]?.region !== systemById[RIVAL.home].region) return RIVAL_REACH.otherRegion;
  return systemById[RIVAL.home].connectedSystems.includes(id) ? RIVAL_REACH.near : RIVAL_REACH.far;
}

// The rival's share of the work at a station, 0 to 0.75.
export function rivalShare(s, id) {
  const r = s.reach?.rival;
  if (!r || r.status === 'gone') return 0;
  const presence = r.strength * rivalWeight(id) * (r.status === 'struggling' ? 0.5 : 1);
  const standing = Math.max(5, standingOf(s, id));
  return Math.min(R.shareCap, presence / (presence + standing));
}

// Hooks the contract board uses so posted jobs reflect the Reach as it is.
export function contractWorld(s) {
  const cycle=businessCycle(s);
  return {
    freightCut: contractCut(cycle,'Freight'),
    freightRate: (from,to,cargo) => {
      if(!s.setupChoices?.tiered || s.day<=365 || s.derelict?.status!=='rescued' ||
         !s.fleet.length || s.reputation<35 || standingOf(s,from)<40)return 0;
      const item={'hydroponic stock':'food','medical supplies':'medicine','water ice':'water',
        'reactor shielding':'metals'}[cargo]??'parts';
      const target=normalStock(to,item),actual=s.market.stations[to]?.[item]?.stock??target;
      const shortage=Math.max(0,1-actual/Math.max(1,target));
      return 18+Math.min(12,Math.floor((s.reputation-35)/4))+Math.round(18*shortage);
    },
    regionalDispatch: s.setupChoices?.tiered && s.derelict?.status === 'rescued',
    companyCanPost: (id, type) => companyCanPost(s, id, type),
    laneOpen: (a, b) => laneOpen(s, a, b),
    destinations: (origin) => {
      if (origin.wild) return [];
      const open = openNeighbours(s, origin.id).filter((to) => !systemById[to].wild);
      return open.length ? open : origin.connectedSystems.filter((to) => !systemById[to].wild && !gateBlocker(s, origin.id, to));
    },
    security: (id) => securityOf(s, id),
    boomType: (id) => conditionsAt(s, id).find((c) => CONDITIONS[c.type].boom)?.data?.type ?? null,
    boardDelta: (id) => (standingOf(s, id) >= R.preferredAt ? 1 : standingOf(s, id) < R.distrustedBelow ? -1 : 0) + Factions.boardDelta(s, id),
    pay: (originId, destId, type) => {
      const region = systemById[originId]?.region;
      let mult = (1 + (standingOf(s, originId) - 50) * R.payPerPoint) * (REGIONS[region]?.payMult ?? 1);
      const notes = [];
      const cut=contractCut(cycle,type);
      if(cut){
        mult*=1-cut/100;
        notes.push('Credit '+cycle.phase+' · −'+cut+'% pay');
      }
      const premium = REGIONAL_WORK[region];
      if (premium?.types.includes(type)) {
        mult *= premium.rate;
        notes.push(`${premium.broker}: +${Math.round((premium.rate - 1) * 100)}% pay`);
      }
      const fm = Factions.payMult(s, originId);
      if (Math.abs(fm - 1) >= 0.01) {
        mult *= fm;
        notes.push(`${FACTIONS_LABEL(s, originId)} standing: ${fm > 1 ? '+' : ''}${Math.round((fm - 1) * 100)}% pay`);
      }
      [originId, destId].forEach((id) => conditionsAt(s, id).forEach((c) => {
        const def = CONDITIONS[c.type];
        const m = def.pay?.[type] ?? (def.boom && c.data?.type === type && id === originId ? def.boomPay : 1);
        if (m !== 1) { mult *= m; notes.push(`${def.label} at ${short(id)}: ${m > 1 ? '+' : ''}${Math.round((m - 1) * 100)}% pay`); }
      }));
      return { mult, notes };
    }
  };
}

// ------------------------------------------------------------ results

// Every contract delivered, by you or a fleet ship, moves standing, security
// and the rival.
export function onContractResolved(s, contract, result, { fleet = false, abandoned = false } = {}) {
  if (!s.reach) return;
  const share = fleet ? 0.5 : 1;
  const dest = contract.destination;
  const origin = contract.origin;
  if (result === 'SUCCESS') {
    changeStanding(s, dest, R.standingOnSuccess * share);
    changeStanding(s, origin, 1 * share);
    const lift = contract.type === 'Escort' ? R.escortLift : contract.type === 'Survey' ? R.surveyLift : 0;
    [dest, origin].forEach((id) => {
      const st = s.reach.stations[id];
      if (lift && st) st.pressure = Math.min(R.pressureCeiling, st.pressure + lift);
    });
    hurtRival(s, R.rivalLossPerJob * Math.max(rivalShare(s, dest), rivalShare(s, origin)));
  } else if (result === 'PARTIAL') {
    changeStanding(s, dest, R.standingOnPartial * share);
  } else {
    changeStanding(s, dest, R.standingOnFailure * share);
    if (abandoned && origin !== dest) changeStanding(s, origin, R.standingOnFailure * share);
    helpRival(s, R.rivalGainPerFailure * share);
  }
}

export function hurtRival(s, amount) {
  const r = s.reach?.rival;
  if (!r || r.status === 'gone') return;
  r.strength = clamp(r.strength - amount);
}
export function helpRival(s, amount) {
  const r = s.reach?.rival;
  if (!r || r.status === 'gone') return;
  r.strength = clamp(r.strength + amount);
}
export function changeRelation(s, delta) {
  const r = s.reach?.rival;
  if (!r || r.status === 'gone') return 0;
  const before = r.relation;
  r.relation = clamp(r.relation + delta, -100, 100);
  return r.relation - before;
}

function rivalNote(s, text) {
  const r = s.reach.rival;
  r.history.unshift(`Day ${s.day}: ${text}`);
  if (r.history.length > 12) r.history.length = 12;
}

export function recordRivalService(s, text) {
  rivalNote(s, text);
  news(s, text, 'info');
}

// Ends the rival's story: 'bought' (you bought their book), 'hired' (Dessa
// works for you now) or 'folded'.
export function retireRival(s, outcome) {
  const r = s.reach.rival;
  if (r.status === 'gone') return;
  r.status = 'gone';
  r.outcome = outcome;
  r.ships = 0;
  r.goneDay = s.day;
  const lines = {
    bought: `${s.company.name} bought ${RIVAL.full}'s contracts and goodwill. Their regular clients are yours now.`,
    hired: `${RIVAL.full} has closed. ${RIVAL.owner} flies for ${s.company.name} now.`,
    folded: `${RIVAL.full} has folded. Their last ship was sold for scrap at ${short(RIVAL.home)}.`
  };
  news(s, lines[outcome] ?? lines.folded, 'good');
  rivalNote(s, lines[outcome] ?? lines.folded);
  s.log(lines[outcome] ?? lines.folded);
}

// ------------------------------------------------------------ the daily tick

export function runReachDay(s) {
  if (!s.reach) initReach(s);
  const rng = s.reachRng;
  const st = s.reach;

  st.conditions = st.conditions.filter((c) => {
    if (c.until >= s.day) return true;
    const def = CONDITIONS[c.type];
    const text = c.station ? def.end(short(c.station), c.data ?? {}) : def.end(...c.lane.split('|').map(short));
    news(s, text, 'info');
    return false;
  });

  systems.forEach((sys) => {
    const p = st.stations[sys.id];
    const rest = sys.security < R.pirateLine ? R.pressureFloor : 0;
    const gap = rest - p.pressure;
    p.pressure = Math.round((p.pressure + Math.sign(gap) * Math.min(R.driftPerDay, Math.abs(gap))) * 100) / 100;
    if (p.standing > 55) p.standing = Math.max(55, Math.round((p.standing - R.standingFade) * 100) / 100);
  });

  for (const coverage of Object.values(st.patrolSafety)) {
    coverage.security = Math.max(0, Math.round((coverage.security - PUBLIC_DISTRESS.securityFade) * 100) / 100);
  }

  if (st.conditions.length < R.maxConditions && rng.next() < R.conditionChance) startCondition(s, rng);
  if (s.day % 30 === 0) securityReport(s);
  rivalDay(s, rng);
}

function startCondition(s, rng, forcedType = null, forcedTarget = null) {
  const st = s.reach;
  const types = Object.entries(CONDITIONS).filter(([id, def]) => (forcedType ? id === forcedType : true)
    && !(def.closed && st.conditions.some((c) => CONDITIONS[c.type].closed)));
  const total = types.reduce((a, [, d]) => a + d.weight, 0);
  let roll = rng.next() * total;
  const [type, def] = types.find(([, d]) => (roll -= d.weight) < 0) ?? types[types.length - 1];
  const cond = { id: `RC-${st.nextId++}`, type, from: s.day, until: s.day + rng.int(def.days[0], def.days[1]) - 1, data: {} };
  if (def.kind === 'station') {
    const taken = new Set(st.conditions.filter((c) => c.station).map((c) => c.station));
    const options = operatingStations(s).filter((sys) => !taken.has(sys.id) && def.canHit(sys, securityOf(s, sys.id))).map((sys) => sys.id);
    const target = forcedTarget ?? rng.pick(options);
    if (!target) return null;
    cond.station = target;
    if (def.boom) cond.data.type = rng.pick(BOOM_TYPES);
    news(s, def.start(short(target), cond.data), def.tone);
  } else {
    const taken = new Set(st.conditions.filter((c) => c.lane).map((c) => c.lane));
    const operating = operatingStations(s);
    const core = operating === coreStations;
    const lanes = [...new Set(operating.flatMap((sys) => sys.connectedSystems
      .filter((n) => chartKnown(s, systemById[n].region) && (!core || CORE_REGIONS.includes(systemById[n].region)))
      .map((n) => laneKey(sys.id, n))))].filter((k) => !taken.has(k));
    const target = forcedTarget ?? rng.pick(lanes);
    if (!target) return null;
    cond.lane = target;
    news(s, def.start(...target.split('|').map(short)), def.tone);
  }
  st.conditions.push(cond);
  return cond;
}

// For tests and the dev tools: start a specific condition now.
export function forceCondition(s, type, target) {
  return startCondition(s, s.reachRng, type, target);
}

// Once a month, a line on the station whose security has moved most.
function securityReport(s) {
  const moved = operatingStations(s).map((sys) => ({ sys, now: securityOf(s, sys.id), delta: securityOf(s, sys.id) - sys.security }))
    .filter((x) => Math.abs(x.delta) >= 5).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
  if (!moved) return;
  news(s, moved.delta < 0
    ? `${moved.sys.short}: patrols stretched thin and pirates bolder. Security ${moved.now} (normally ${moved.sys.security}). Escort work there would help.`
    : `${moved.sys.short}: the lanes are quieter than they've been in years. Security ${moved.now}.`, moved.delta < 0 ? 'bad' : 'good');
}

function rivalDay(s, rng) {
  const r = s.reach.rival;
  if (r.status === 'gone') return;
  r.strength = clamp(r.strength + R.rivalGrowth);

  // Marrow Line works the brokers wherever you're docked.
  if (!s.ship.travelPlan) rivalWorksBoard(s, 1);
  if (r.relation !== 0) r.relation = Math.round((r.relation - Math.sign(r.relation) * Math.min(R.grudgeFade, Math.abs(r.relation))) * 100) / 100;

  if (s.day - r.lastReview >= 30) {
    r.lastReview = s.day;
    if (r.strength >= R.buyShipAt && r.ships < R.maxRivalShips) {
      r.ships += 1;
      const name = RIVAL.shipNames[(r.ships - 1) % RIVAL.shipNames.length];
      news(s, `${RIVAL.name} has bought another hull, the ${name}. They run ${r.ships} ships now.`, 'bad');
      rivalNote(s, `Bought the ${name} (${r.ships} ships).`);
    } else if (r.strength < R.sellShipBelow && r.ships > 1) {
      r.ships -= 1;
      news(s, `${RIVAL.name} has sold a ship to cover debts. They're down to ${r.ships}.`, 'good');
      rivalNote(s, `Sold a ship (${r.ships} left).`);
    }
  }
  if (r.status === 'active' && r.strength <= R.strugglingBelow) {
    r.status = 'struggling';
    r.since = s.day;
    news(s, `${RIVAL.full} is in trouble. Dockhands at ${short(RIVAL.home)} say ${RIVAL.owner} hasn't paid her crews in a fortnight.`, 'good');
    rivalNote(s, 'Started missing payroll.');
  } else if (r.status === 'struggling' && r.strength > R.strugglingBelow + 12) {
    r.status = 'active';
    news(s, `${RIVAL.name} has found new money and is back in the fight.`, 'bad');
    rivalNote(s, 'Recovered.');
  } else if (r.status === 'struggling' && s.day - r.since > 75) {
    retireRival(s, 'folded');
  }
}

// Marrow Line takes the best job off your board, in proportion to their
// share of the work here. As a preferred carrier the best job is held for
// you and they get the next one. Called daily while docked, and on arrival.
export function rivalWorksBoard(s, mult = 1) {
  const r = s.reach?.rival;
  const board = s.contractBoard?.contracts ?? [];
  const publicJobs = board.filter((job) => !job.shadowBroker && !isWarrant(job));
  if (!r || r.status === 'gone' || publicJobs.length < 3 || s.isOver) return null;
  const temper = r.relation <= -40 ? 1.5 : r.relation >= 40 ? 0.5 : 1;
  if (s.reachRng.next() >= rivalShare(s, s.ship.location) * R.snipeChance * temper * mult) return null;
  const ranked = publicJobs.sort((a, b) => b.payout - a.payout);
  const target = standingOf(s, s.ship.location) >= R.preferredAt ? ranked[1] : ranked[0];
  if (!target) return null;
  s.contractBoard.contracts = board.filter((c) => c !== target);
  if (s.selectedContractId === target.id) s.selectedContractId = null;
  r.strength = clamp(r.strength + R.rivalGainPerSnipe);
  s.stats.rivalSnipes = (s.stats.rivalSnipes ?? 0) + 1;
  companyCircular(s,s.ship.location,`${RIVAL.name} took the ${target.type} job to ${short(target.destination)} (${formatTallies(target.payout)}) off the board.`,
    null,false,{sender:RIVAL.owner,...signature({name:RIVAL.owner}),kind:'Rival',source:s.ship.location});
  return target;
}

// The struggling rival asks to meet you once, a few days in, when you're docked.
export function rivalOfferDue(s) {
  const r = s.reach?.rival;
  if (!r || r.status !== 'struggling' || r.offered || s.pendingEvent || s.pendingFleetCall || s.ship.travelPlan || s.day - r.since < 3) return false;
  r.offered = true;
  return true;
}

export { RIVAL };
