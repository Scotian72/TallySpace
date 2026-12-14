// Factions (v3.5): who owns each station, your standing with each power, and
// the two conflicts where you can take a side. Has its own random stream so
// the world's politics don't reshuffle anything else.
import { formatTallies } from '../currency.js';
import RNG from './RNG.js';
import { FACTIONS, FACTION_IDS, STATION_FACTION, FACTION_RULES as F, CRISES, CRISIS_IDS, factionLabel } from '../data/factions.js';
import { REACH_RULES } from '../data/reach.js';
import { systems, systemById } from '../data/systems.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { chartKnown } from './Contacts.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const round1 = (v) => Math.round(v * 10) / 10 || 0;

// ------------------------------------------------------------ state

function freshCrises(rng) {
  return Object.fromEntries(CRISIS_IDS.map((id) => {
    const def = CRISES[id];
    return [id, { status: 'waiting', startDay: rng.int(def.startDay[0], def.startDay[1]), start: null, ends: null, balance: 0, side: null, withdrawn: false, offered: false, midShown: false, winner: null, announce: false,
      ...(def.reachDispatch ? { dispatchRead: false, aidForwarded: false } : {}) }];
  }));
}

export function initFactions(s) {
  const seed = ((s.rng?.seed ?? 1) ^ 0x2f6b9d41) >>> 0;
  s.factionRng = new RNG(seed);
  const derelict = s.scenario === 'derelict';
  s.factions = {
    standing: Object.fromEntries(FACTION_IDS.map((f) => [f, derelict ? FACTIONS[f].derelictStart : FACTIONS[f].start])),
    owners: {},
    effects: { security: {}, fuel: {} },
    crises: freshCrises(s.factionRng),
    rng: null
  };
}

// Saves from before v3.5 start every faction at its usual standing.
export function loadFactions(s, raw) {
  if (!raw || typeof raw !== 'object') { initFactions(s); return; }
  initFactions(s);
  const f = s.factions;
  FACTION_IDS.forEach((id) => { if (Number.isFinite(raw.standing?.[id])) f.standing[id] = clamp(round1(raw.standing[id])); });
  Object.entries(raw.owners ?? {}).forEach(([st, owner]) => { if (systemById[st] && FACTIONS[owner]) f.owners[st] = owner; });
  ['security', 'fuel'].forEach((k) => Object.entries(raw.effects?.[k] ?? {}).forEach(([st, v]) => {
    if (systemById[st] && Number.isFinite(v)) f.effects[k][st] = k === 'fuel' ? clamp(v, 0.5, 2) : clamp(v, -30, 30);
  }));
  CRISIS_IDS.forEach((id) => {
    const r = raw.crises?.[id];
    if (!r || typeof r !== 'object') return;
    const c = f.crises[id];
    const def = CRISES[id];
    if (['waiting', 'open', 'over'].includes(r.status)) c.status = r.status;
    ['startDay', 'start', 'ends'].forEach((k) => { if (Number.isFinite(r[k])) c[k] = Math.round(r[k]); });
    if (Number.isFinite(r.balance)) c.balance = clamp(round1(r.balance), -100, 100);
    c.side = def.sides.includes(r.side) ? r.side : null;
    c.withdrawn = Boolean(c.side && r.withdrawn === true);
    c.winner = def.sides.includes(r.winner) ? r.winner : null;
    c.offered = !!r.offered; c.midShown = !!r.midShown; c.announce = !!r.announce;
    if (def.reachDispatch) {
      c.dispatchRead = r.dispatchRead === true;
      c.aidForwarded = r.aidForwarded === true;
    }
    if (c.status === 'open' && (!Number.isFinite(c.start) || !Number.isFinite(c.ends))) { c.start = s.day ?? 1; c.ends = c.start + def.days; }
    if (c.status === 'over') {
      if (!c.winner) c.winner = c.balance > 0 ? def.sides[0] : def.sides[1];
      if (Number.isSafeInteger(r.endDay) && r.endDay >= 1) c.endDay = Math.min(r.endDay, s.day);
    }
    if (c.status !== 'over') c.announce = false;
  });
  if (raw.rng) s.factionRng.setState(raw.rng);
}

export function copperheadAccess(s) {
  const crisis = s.factions.crises.copperhead;
  const { reachDispatch, relay } = CRISES.copperhead;
  const open = crisis.status === 'open' && s.day < crisis.ends && !s.isOver;
  const backsFreeholds = crisis.side === 'freeholds' && !crisis.withdrawn;
  const inReach = systemById[s.ship.location]?.region === 'reach';
  let aidBlocker = null;
  if (!open || !backsFreeholds) aidBlocker = 'Only carriers backing Copperhead can forward this aid while the vote is open.';
  else if (crisis.aidForwarded) aidBlocker = 'Your aid is already on a barge.';
  else if (s.ship.travelPlan || s.ship.location !== relay.station) aidBlocker = 'Dock at Kejik Gate to forward the shipment.';
  else if (s.company.cash < relay.aidCost) aidBlocker = `Forwarding costs ${formatTallies(relay.aidCost)}.`;
  return {
    hasDispatch: open && inReach && !s.ship.travelPlan && !crisis.offered && !crisis.dispatchRead && s.day < crisis.ends - 3,
    event: reachDispatch,
    aidOffered: open && backsFreeholds && !crisis.aidForwarded,
    aidForwarded: crisis.aidForwarded,
    aidCost: relay.aidCost,
    aidBlocker
  };
}

export function forwardCopperheadAid(s) {
  const access = copperheadAccess(s);
  if (access.aidBlocker) return { ok: false, message: access.aidBlocker };
  const crisis = s.factions.crises.copperhead;
  crisis.aidForwarded = true;
  crisis.balance = clamp(round1(crisis.balance + CRISES.copperhead.relay.aidPush), -100, 100);
  s.company.cash -= access.aidCost;
  s.trackFinance({ otherExpense: access.aidCost });
  changeFaction(s, 'freeholds', 3);
  news(s, 'The Kejik broker booked a relief load for Copperhead. Rook can keep the refinery crews at work.', 'good');
  return { ok: true, message: 'Kejik booked the spares on a licensed barge. Copperhead gains support before the vote.' };
}

export function withdrawSupport(s, id) {
  const crisis = Object.hasOwn(CRISES, id) ? s.factions.crises[id] : null;
  if (!crisis?.side || crisis.withdrawn || crisis.status !== 'open' || s.day >= crisis.ends) {
    return { ok: false, message: 'You have no active commitment to withdraw here.' };
  }
  crisis.withdrawn = true;
  changeFaction(s, crisis.side, -F.withdrawStanding);
  return { ok: true, message: `You withdrew your support for ${FACTIONS[crisis.side].short}. They were counting on you, and your standing fell.` };
}

export function serializeFactions(s) {
  if (!s.factions) return null;
  return JSON.parse(JSON.stringify({ ...s.factions, rng: s.factionRng.getState() }));
}

// ------------------------------------------------------------ queries

export const ownerOf = (s, id) => s.factions?.owners?.[id] ?? STATION_FACTION[id] ?? null;
export const standingWith = (s, f) => s.factions?.standing?.[f] ?? FACTIONS[f]?.start ?? 50;
export const stationsOf = (s, f) => systems.filter((sys) => ownerOf(s, sys.id) === f).map((sys) => sys.id);
const standingAtStation = (s, id) => { const f = ownerOf(s, id); return f ? standingWith(s, f) : 50; };

export const payMult = (s, id) => 1 + (standingAtStation(s, id) - 50) * F.payPerPoint;
export const tradeEdge = (s, id) => (standingAtStation(s, id) - 50) * F.tradePerPoint;
export const isHostile = (s, id) => !!ownerOf(s, id) && standingAtStation(s, id) < F.hostileBelow;
export const boardDelta = (s, id) => (isHostile(s, id) ? -1 : standingAtStation(s, id) >= F.allyAt ? 1 : 0);
export const feeMult = (s, id) => (isHostile(s, id) ? 2 : 1);
function customsAuthority(s, station) {
  const owner = ownerOf(s, station);
  return FACTIONS[owner]?.contactRegion ? owner : 'union';
}

export function lawMult(s, station = s.ship.travelPlan?.to ?? s.ship.location) {
  return clamp(1 - (standingWith(s, customsAuthority(s, station)) - 50) * F.lawPerPoint, 0.4, 1.6);
}
export const securityShift = (s, id) => s.factions?.effects?.security?.[id] ?? 0;
export const fuelMult = (s, id) => s.factions?.effects?.fuel?.[id] ?? 1;

export function changeFaction(s, f, delta) {
  if (!s.factions || !FACTIONS[f] || !delta) return 0;
  const before = s.factions.standing[f];
  // Like station standing: gains get harder near the top; losses don't.
  const scaled = delta > 0 ? delta * Math.min(1, (100 - before) / 60) : delta;
  s.factions.standing[f] = clamp(round1(before + scaled));
  return round1(s.factions.standing[f] - before);
}

function news(s, text, tone = 'info') {
  if (!s.reach) return;
  s.reach.news.unshift({ day: s.day, text, tone });
  if (s.reach.news.length > REACH_RULES.newsKept) s.reach.news.length = REACH_RULES.newsKept;
}

// ------------------------------------------------------------ the days

export function factionDay(s) {
  if (!s.factions) initFactions(s);
  const st = s.factions.standing;
  FACTION_IDS.forEach((f) => { if (st[f] > F.fadeAbove) st[f] = Math.max(F.fadeAbove, round1(st[f] - F.fadePerDay)); });
  CRISIS_IDS.forEach((id) => {
    const c = s.factions.crises[id];
    const def = CRISES[id];
    if (c.status === 'waiting' && s.day >= c.startDay) {
      c.status = 'open';
      c.start = s.day;
      c.ends = s.day + def.days;
      news(s, def.startNews, 'bad');
    } else if (c.status === 'open') {
      const rng = s.factionRng;
      c.balance = clamp(round1(c.balance + def.drift + (rng.next() * 2 - 1) * def.noise), -100, 100);
      if (s.day >= c.ends) resolveCrisis(s, id);
    }
  });
}

export function resolveCrisis(s, id) {
  const c = s.factions.crises[id];
  const def = CRISES[id];
  c.winner = c.balance > 0 ? def.sides[0] : def.sides[1];
  c.status = 'over';
  c.endDay = s.day;
  c.announce = true;
  const res = def.results[c.winner];
  Object.entries(res.owner).forEach(([st, f]) => { s.factions.owners[st] = f; });
  Object.entries(res.security).forEach(([st, v]) => { s.factions.effects.security[st] = (s.factions.effects.security[st] ?? 0) + v; });
  Object.entries(res.fuel).forEach(([st, v]) => { s.factions.effects.fuel[st] = (s.factions.effects.fuel[st] ?? 1) * v; });
  news(s, res.news, 'info');
  if (c.side && !c.withdrawn) {
    if (c.side === c.winner) {
      changeFaction(s, c.winner, F.sideWinStanding);
      s.company.cash += F.sideWinCash;
      s.trackFinance?.({ income: F.sideWinCash });
      s.log(`${FACTIONS[c.winner].label} won ${def.title.toLowerCase()}, and paid its friends: +${formatTallies(F.sideWinCash)}.`);
    } else {
      changeFaction(s, c.winner, F.sideLoseStanding);
      s.log(`${FACTIONS[c.winner].label} won ${def.title.toLowerCase()}. You were on the other side.`);
    }
  }
}

// A faction event due while docked: an offer to take a side, a moment in the
// middle, or the news of how it ended.
export function dueEvent(s) {
  if (!s.factions || s.ship.travelPlan) return null;
  const region = systemById[s.ship.location]?.region;
  // News of how a conflict ended comes first.
  const ended = CRISIS_IDS.find((id) => s.factions.crises[id].status === 'over' && s.factions.crises[id].announce);
  if (ended) { s.factions.crises[ended].announce = false; return CRISES[ended].end; }
  for (const id of CRISIS_IDS) {
    const c = s.factions.crises[id];
    const def = CRISES[id];
    if (c.status !== 'open' || region !== def.region) continue;
    if (!c.offered && s.day < c.ends - 3) { c.offered = true; return def.open; }
    if (c.offered && !c.midShown && s.day >= c.start + 15 && s.day < c.ends - 2) { c.midShown = true; return def.mid; }
  }
  return null;
}

// ------------------------------------------------------------ effects

// Event effects: { faction: {union: 4}, crisisSide: 'copperhead:freeholds', crisisPush: {copperhead: -10} }
export function applyFx(s, fx, changes) {
  if (fx.faction) {
    Object.entries(fx.faction).forEach(([f, v]) => {
      const d = changeFaction(s, f, v);
      if (Math.round(d)) changes.push(`${FACTIONS[f].label} ${d > 0 ? '+' : ''}${Math.round(d)}`);
    });
  }
  if (fx.crisisSide) {
    const [id, side] = String(fx.crisisSide).split(':');
    const c = s.factions?.crises?.[id];
    if (c && c.status === 'open' && !c.withdrawn && CRISES[id].sides.includes(side)) {
      c.side = side;
      c.offered = true;
      changes.push(`sided with ${FACTIONS[side].short}`);
    }
  }
  if (fx.crisisPush) {
    Object.entries(fx.crisisPush).forEach(([id, v]) => {
      const c = s.factions?.crises?.[id];
      if (c?.status === 'open') c.balance = clamp(round1(c.balance + v), -100, 100);
    });
  }
}

export function estimateFx(fx) {
  let v = 0;
  if (fx.faction) v += Object.values(fx.faction).reduce((a, x) => a + x, 0) * 120;
  return v;
}

// Every job delivered moves the owners of both ends, and the balance of any
// conflict over them.
export function onContractResolved(s, contract, result, { fleet = false, abandoned = false } = {}) {
  if (!s.factions) return;
  const share = fleet ? 0.5 : 1;
  const ends = [...new Set([ownerOf(s, contract.origin), ownerOf(s, contract.destination)].filter(Boolean))];
  const illegal = !!CONTRACT_TYPES[contract.type]?.illegal;
  if (illegal && !abandoned) changeFaction(s, 'union', F.illegalUnion * share);
  if (result === 'SUCCESS' && !illegal) ends.forEach((f) => changeFaction(s, f, F.jobSuccess * share));
  if (result === 'FAILURE') {
    const disappointed = abandoned ? ends : [ownerOf(s, contract.destination)];
    disappointed.forEach((f) => changeFaction(s, f, F.jobFailure * share));
  }
  if (result !== 'SUCCESS') return;
  // Politics: work for the side you backed, in that conflict's region, pushes
  // its way. Supplies delivered to the contested station keep it going.
  CRISIS_IDS.forEach((id) => {
    const c = s.factions.crises[id];
    const def = CRISES[id];
    if (c.status !== 'open') return;
    const [a] = def.sides;
    const sign = (f) => (f === a ? 1 : -1);
    if (c.side && !c.withdrawn) {
      const touches = [contract.origin, contract.destination].some((st) => systemById[st]?.region === def.region && ownerOf(s, st) === c.side);
      if (touches) c.balance = clamp(round1(c.balance + sign(c.side) * F.crisisPushPerJob * share), -100, 100);
    }
    if (contract.destination === def.station) c.balance = clamp(round1(c.balance + sign(def.sides[1]) * F.crisisSupplyPush * share), -100, 100);
  });
}

// Fights: beating raiders pleases whoever owns the lane's end; robbing a
// convoy angers them, and the Union.
export function onFight(s, enemy, outcome) {
  if (!s.factions || !['won', 'surrendered'].includes(outcome)) return;
  const f = ownerOf(s, s.ship.travelPlan?.to ?? s.ship.location);
  if (enemy === 'raiders' && f) changeFaction(s, f, F.raidersBeaten);
  if (enemy === 'convoy') {
    if (f) changeFaction(s, f, F.convoyRobbed);
    if (f !== 'union') changeFaction(s, 'union', F.convoyRobbed / 2);
  }
}

export const onCustomsSeized = (s, station) => changeFaction(s, customsAuthority(s, station), F.customsSeized);

// Bringing a station what it needs counts for something.
export function onRelief(s, station, qty) {
  const f = ownerOf(s, station);
  if (f) changeFaction(s, f, Math.min(F.reliefMax, qty * F.reliefPerUnit));
}

// ------------------------------------------------------------ views

export function factionView(s) {
  return FACTION_IDS.filter((f) => chartKnown(s, FACTIONS[f].contactRegion)).map((f) => {
    const standing = standingWith(s, f);
    return {
      id: f, ...FACTIONS[f], standing, label: factionLabel(standing),
      stations: stationsOf(s, f).filter((id) => chartKnown(s, systemById[id].region)),
      pay: Math.round((standing - 50) * F.payPerPoint * 100),
      trade: Math.round((standing - 50) * F.tradePerPoint * 100),
      hostile: standing < F.hostileBelow, ally: standing >= F.allyAt
    };
  });
}

export function crisisView(s) {
  return CRISIS_IDS.map((id) => {
    const c = s.factions?.crises?.[id];
    const def = CRISES[id];
    return { id, ...def, ...c, daysLeft: c?.status === 'open' ? Math.max(0, c.ends - s.day) : null };
  });
}

export function careerLines(s) {
  const lines = [];
  CRISIS_IDS.forEach((id) => {
    const c = s.factions?.crises?.[id];
    if (c?.status !== 'over' || !c.side) return;
    const role = c.withdrawn ? 'withdrew backing' : c.side === c.winner ? 'backed the winners' : 'backed the losing side';
    lines.push({ label: `${CRISES[id].title}: ${role}`, value: c.withdrawn ? 0 : c.side === c.winner ? 40 : 10 });
  });
  const allies = FACTION_IDS.filter((f) => standingWith(s, f) >= F.allyAt);
  if (allies.length) lines.push({ label: `Allies of ${allies.map((f) => FACTIONS[f].label).join(', ')}`, value: allies.length * 15 });
  return lines;
}
