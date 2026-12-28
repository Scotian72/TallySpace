import { COMPANY_CARRIERS } from '../data/companies.js';
import { SHIP_SALES } from '../data/yardTrade.js';
import { BUSINESS } from '../data/companyEconomy.js';
import { CARRIER_BIDS, CARRIER_KEYS as keys, CARRIER_RULES as RULES, CARRIER_TIERS, DEMAND_ROUTES } from '../data/demand.js';
import { formatTallies } from '../currency.js';
import { news } from './Reach.js';
import { canFundBooking, fundingBlocker } from './DemandAccounts.js';
import { carrierStaffReleased } from './CrewHiringBoard.js';
import { systemById } from '../data/systems.js';
import { GATES } from '../data/regions.js';
import { marrowBidEvidence, marrowLostFreight, marrowScrutinyUntil } from './Intelligence.js';

const brokerPrior = [true, true, true, false, true, true];
const byId = Object.fromEntries(DEMAND_ROUTES.map((route) => [route.id, route]));
const officePrice = 6200;
const usedShipPrice = 18500;
const branchFloat = 9500;
const branchCost = officePrice + usedShipPrice;

export function firmName(route, key, book = null) {
  const branch = book?.firms[key]?.branch;
  if (branch) return firmName(byId[branch.route], branch.key);
  return key === 'primary' ? route.carrier : key === 'replacement' ? route.reliefCarrier : key === 'entrant' ? route.entrant : null;
}

const newBusiness = (review, tier, model = 'freight') => ({ tier, model, review, flow: 0, lossPeriods: 0, unpaid: 0, full: 0, missed: 0, escorts: 0, awards: 0, invested: 0, record: [],
  retainedProfit: 0, ships: 1, branch: null });
export const newCompetition = (route) => ({
  owner: 'primary', npcFee: null, npcMissed: 0, bidDay: route.starts + RULES.bidInterval, retry: 0, expiry: null, terms: null, fee: null,
  record: [], onTime: 0, missed: 0, offers: 0, lastBid: null, update: null, counterFloor: null,
  firms: Object.fromEntries(keys.map((key, index) => [key, newBusiness(key === 'primary' ? route.starts + RULES.reviewDays : null,
    route.carrierTiers[index], key === (route.frontier?.escortProvider ?? route.bondedEscort) ? 'escort' : 'freight')]))
});

const count = (value, maximum) => Number.isSafeInteger(value) ? Math.max(0, Math.min(maximum, value)) : 0;
const validDate = (day, latest) => Number.isSafeInteger(day) && day > 0 && day <= latest;
const readRecord = (raw) => Array.isArray(raw) ? raw.filter((entry) => typeof entry === 'boolean').slice(-RULES.recordLength) : [];
const readFee = (fee) => Number.isSafeInteger(fee) && fee > 0 && fee <= 20000 ? fee : null;
const recordResult = (record, success) => [...record, success].slice(-RULES.recordLength);
function reliability(record) {
  const onTime = record.filter(Boolean).length;
  return { total: record.length, onTime, percentage: record.length ? Math.round(100 * onTime / record.length) : 0 };
}

export function loadCompetition(raw, route, day) {
  const book = newCompetition(route);
  if (!raw || typeof raw !== 'object') {
    if (day >= book.bidDay + RULES.bidWindow) book.bidDay = day + RULES.bidInterval;
    if (day >= book.firms.primary.review) book.firms.primary.review = day + RULES.reviewDays;
    return book;
  }
  for (const name of ['onTime', 'missed', 'offers']) book[name] = count(raw[name], Number.MAX_SAFE_INTEGER);
  book.record = readRecord(raw.record);
  book.npcFee = readFee(raw.npcFee);
  book.npcMissed = count(raw.npcMissed, RULES.maximumMisses);
  const future = day + RULES.termDays + RULES.bidInterval;
  if (validDate(raw.bidDay, Math.max(future, route.starts + RULES.bidInterval))) book.bidDay = raw.bidDay;
  if (validDate(raw.retry, future)) book.retry = raw.retry;
  if ([...keys, null].includes(raw.owner)) book.owner = raw.owner;
  if (raw.owner === 'company' && validDate(raw.expiry, future) && Object.hasOwn(CARRIER_BIDS, raw.terms)) {
    Object.assign(book, { owner: 'company', expiry: raw.expiry, terms: raw.terms, fee: readFee(raw.fee) });
    book.counterFloor = readFee(raw.counterFloor);
  }
  const lastBid = raw.lastBid;
  if (lastBid && validDate(lastBid.day, day) && Object.hasOwn(CARRIER_BIDS, lastBid.terms)) {
    book.lastBid = { day: lastBid.day, terms: lastBid.terms, won: lastBid.won === true, fee: readFee(lastBid.fee),
      reason: typeof lastBid.reason === 'string' ? lastBid.reason.slice(0, 260) : null, intelligence: lastBid.intelligence === true };
  }
  if (typeof raw.update?.text === 'string' && validDate(raw.update.day, day)) book.update = { day: raw.update.day, text: raw.update.text.slice(0, 320) };
  for (const key of keys) {
    const firm = raw.firms?.[key];
    if (!firm || !['freight', 'escort', 'closed'].includes(firm.model)) continue;
    const review = validDate(firm.review, Math.max(future, route.starts + RULES.reviewDays)) ? firm.review : null;
    const flow = Number.isSafeInteger(firm.flow) && Math.abs(firm.flow) < 1e8 ? firm.flow : 0;
    const branch = firm.branch;
    const enrolled = branch && Object.hasOwn(byId, branch.route) && branch.route !== route.id && keys.includes(branch.key)
      && validDate(branch.opened, day) ? { route: branch.route, key: branch.key, opened: branch.opened, credentials: readRecord(branch.credentials) } : null;
    book.firms[key] = { tier: Object.hasOwn(CARRIER_TIERS, firm.tier) ? firm.tier : book.firms[key].tier, model: firm.model, review, flow, lossPeriods: count(firm.lossPeriods, 12),
      unpaid: count(firm.unpaid, RULES.creditDays), full: count(firm.full, Number.MAX_SAFE_INTEGER),
      missed: count(firm.missed, Number.MAX_SAFE_INTEGER), escorts: count(firm.escorts, Number.MAX_SAFE_INTEGER),
      awards: count(firm.awards, Number.MAX_SAFE_INTEGER), invested: count(firm.invested, Number.MAX_SAFE_INTEGER), record: readRecord(firm.record),
      retainedProfit: count(firm.retainedProfit, Number.MAX_SAFE_INTEGER), ships: count(firm.ships, 6) || 1, ...(firm.yardHull === true ? {yardHull:true} : {}), branch: enrolled };
  }
  return book;
}

export function recordDecision(s, book, message) {
  book.update = { day: s.day, text: message };
  s.log(message);
  news(s, message);
}

const desks = Object.fromEntries(Object.entries(COMPANY_CARRIERS).map(([id, op])=>[op.route+'|'+op.key,id]));
function isTrading(s, route, book, key, model) {
  const branch = book.firms[key]?.branch;
  const id = desks[(branch?.route ?? route.id) + '|' + (branch?.key ?? key)];
  if (s.firmBooks?.[id]?.wear >= BUSINESS.suspendAt) return false;
  return book.firms[key]?.model === model && (!book.firms[key].branch || book.firms[key].branch.opened + 5 <= s.day)
    && !(route.id === 'vesta' && key === 'primary' && s.reach.rival.status === 'gone');
}

export function freightFirms(s, route, book) {
  return [...new Set([book.owner, ...keys])].filter((key) => isTrading(s, route, book, key, 'freight'));
}

function carrierRecord(book, key) {
  const prior = book.firms[key].branch?.credentials ?? (key === 'primary' ? brokerPrior : key === 'replacement' ? [true, true, false, true] : [true, false, true]);
  return reliability([...prior, ...book.firms[key].record].slice(-RULES.recordLength));
}

export function quoteCarrier(route, book, key, market, { standing = true } = {}) {
  const firm = book.firms[key];
  const scale = CARRIER_TIERS[firm.tier];
  const reliability = carrierRecord(book, key);
  const advantage = firm.yardHull ? SHIP_SALES.discount : 0;
  const openFee = Math.round(market.referenceFee * scale.rate * (1 - advantage/2));
  const fee = (standing && book.owner === key ? book.npcFee : null) ?? openFee;
  const cost = Math.round(market.carrierCost * scale.cost * (1 - advantage));
  return { key, name: firmName(route, key, book), tier: firm.tier, fee, cost, reliability,
    score: fee + (100 - reliability.percentage) * (20 + market.risk) - (standing && book.owner === key ? 275 : 0) };
}

export function carrierBids(s, route, state, market, heldBy = null) {
  const { competition: book } = state;
  const trial = !heldBy && !market.playerFee && book.owner !== 'company' && book.offers > 0 && book.offers % 3 === 0 && market.risk <= 45;
  return freightFirms(s, route, book).filter((key) => !heldBy || key === heldBy).map((key) => {
    const quote = quoteCarrier(route, book, key, market);
    const firm = book.firms[key];
    return { ...quote, trial: trial && key !== book.owner && firm.tier === 'local' && firm.full < 2 && !firm.unpaid && !firm.missed };
  }).sort((a, b) => Number(b.trial) - Number(a.trial) || a.score - b.score);
}

function awardNpc(s, route, book, bid) {
  Object.assign(book, { owner: bid.key, npcFee: bid.fee, npcMissed: 0, bidDay: s.day + RULES.bidInterval });
  book.firms[bid.key].awards += 1;
  recordDecision(s, book, `${route.broker} gave ${bid.name} first call based on its deliveries and a ${formatTallies(bid.fee)} rate.`);
}

function reviewNpcRights(s, route, state, market) {
  const { competition: book, accounts } = state;
  if (keys.includes(book.owner) && book.npcMissed >= RULES.maximumMisses && state.tender?.booking?.carrierAccount !== book.owner) {
    const former = firmName(route, book.owner, book);
    vacate(s, book);
    recordDecision(s, book, `${route.broker} reopened the route after ${former} missed its delivery commitment.`);
    return;
  }
  if (!market || book.owner === 'company') return;
  const npcHauling = book.owner && state.tender?.booking?.carrierAccount === book.owner;
  if (npcHauling) return;
  const vacant = book.owner === null;
  const opens = vacant ? book.bidDay + RULES.bidInterval : book.bidDay + RULES.bidWindow;
  if (s.day < opens) return;
  const incumbent = !vacant && quoteCarrier(route, book, book.owner, market);
  const eligible = freightFirms(s, route, book).filter((key) => vacant || key !== book.owner)
    .map((key) => quoteCarrier(route, book, key, market, { standing: false }))
    .filter((bid) => {
      const firm = book.firms[bid.key];
      const observed = firm.branch ? carrierRecord(book, bid.key) : reliability(firm.record);
      if ((!firm.branch && firm.full < (vacant ? 1 : 3)) || observed.percentage < 75) return false;
      const booking = { cargo: market.cargo, playerFee: 0, carrierFee: bid.fee, carrierCost: bid.cost, carrierAccount: bid.key };
      if (fundingBlocker(accounts, booking) || freightRiskBlocker(s, route, state, bid.key, market.risk, false)) return false;
      if (vacant) return true;
      const comparable = bid.reliability.percentage >= incumbent.reliability.percentage && bid.fee <= incumbent.fee * 0.92;
      const moreReliable = bid.reliability.percentage >= incumbent.reliability.percentage + RULES.serviceAdvantage && bid.fee <= incumbent.fee;
      return comparable || moreReliable;
    }).sort((a, b) => a.score - b.score);
  if (eligible.length) awardNpc(s, route, book, eligible[0]);
  else if (!vacant) book.bidDay = s.day + RULES.bidInterval;
}

export function escortFirm(s, route, state, excluded, risk, days, fee) {
  const cost = 310 + days * 180 + risk * 8;
  const key = keys.find((id) => id !== excluded && isTrading(s, route, state.competition, id, 'escort') && state.accounts[id] >= cost && fee > cost);
  return key ? { key, cost, fee, name: firmName(route, key, state.competition) } : null;
}

export function hireEscort(s, state, provider) {
  if (!provider) return;
  state.accounts[provider.key] += provider.fee - provider.cost;
  const firm = state.competition.firms[provider.key];
  firm.flow += provider.fee - provider.cost;
  firm.escorts += 1;
  firm.review ??= s.day + RULES.reviewDays;
}

export function freightRiskBlocker(s, route, state, key, risk, coveredByPlayer) {
  const firm = state.competition.firms[key];
  const profile = CARRIER_TIERS[firm.tier];
  if ((!firm.lossPeriods && state.accounts[key] >= RULES.tightCash) || risk - (coveredByPlayer ? 15 : 0) <= RULES.highRisk + profile.risk) return null;
  return `${firmName(route, key, state.competition)} declined this run to protect its cash reserve.`;
}

export function recordFreight(s, state, key, margin, result) {
  const firm = state.competition.firms[key];
  firm.review ??= s.day + RULES.reviewDays;
  firm.flow += margin;
  if (result === 'delivered') firm.full += 1;
  else firm.missed += 1;
  firm.record = recordResult(firm.record, result === 'delivered');
  if (state.competition.owner === key) state.competition.npcMissed = result === 'delivered' ? 0 : Math.min(RULES.maximumMisses, state.competition.npcMissed + 1);
}

export function missedPickup(book, key) {
  const firm = book.firms[key];
  firm.missed += 1;
  firm.record = recordResult(firm.record, false);
  if (book.owner === key) book.npcMissed = Math.min(RULES.maximumMisses, book.npcMissed + 1);
}

export function recordCompanyHaul(book, fullOnTime, underTerm) {
  book.record = recordResult(book.record, fullOnTime);
  if (!underTerm || book.owner !== 'company') return;
  if (fullOnTime) book.onTime += 1;
  else book.missed += 1;
}

function vacate(s, book, days = 0) {
  Object.assign(book, { owner: null, expiry: null, terms: null, fee: null, npcFee: null, npcMissed: 0, counterFloor: null, bidDay: s.day, retry: s.day + days });
}

export function challenger(s, route, state, market) {
  const { competition: book, accounts } = state;
  const lost = s.intelligence?.lostRoute;
  const rematch = route.id === 'vesta' && lost && lost >= (book.expiry ?? 0) - RULES.termDays;
  if ((s.campaignPace !== 'long' && !rematch) || !market || book.owner !== 'company' || !book.fee) return null;
  const service = reliability(book.record).percentage;
  return freightFirms(s, route, book).flatMap((key) => {
    const firm = book.firms[key];
    if (s.campaignPace !== 'long' && key !== 'primary') return [];
    const observed = firm.branch ? carrierRecord(book, key) : reliability(firm.record);
    if ((!firm.branch && firm.full < 3) || firm.unpaid || observed.percentage < 75) return [];
    const bid = quoteCarrier(route, book, key, market, { standing: false });
    bid.fee = Math.min(bid.fee, Math.floor(book.fee * 0.92));
    if (bid.fee <= bid.cost || observed.percentage + 4 < service) return [];
    const booking = { cargo: market.cargo, playerFee: 0, carrierFee: bid.fee, carrierCost: bid.cost, carrierAccount: key };
    if (fundingBlocker(accounts, booking) || freightRiskBlocker(s, route, state, key, market.risk, false)) return [];
    return [{ ...bid, reliability: observed, matchable: service + 4 >= observed.percentage }];
  }).sort((a, b) => a.fee - b.fee || b.reliability.percentage - a.reliability.percentage || a.key.localeCompare(b.key))[0] ?? null;
}

export function authorizeCounter(s, route, state, market) {
  const book = state.competition;
  if (book.counterFloor !== null) {
    book.counterFloor = null;
    return s.say('Counterbid cancelled. The signed term still applies.');
  }
  const bid = challenger(s, route, state, market);
  if (!bid?.matchable) return s.say('No comparable rival bid to match.', false);
  book.counterFloor = bid.fee;
  return s.say(`The broker can retain your company at ${formatTallies(bid.fee)} per load or more if your service remains competitive.`);
}

export function review(s, route, state, companyHauling, market = null) {
  const book = state.competition;
  for (const key of keys) {
    const firm = book.firms[key];
    const previousModel = firm.model;
    if (route.id === 'vesta' && key === 'primary' && s.reach.rival.status === 'gone') firm.model = 'closed';
    const inFlight = state.tender?.booking?.carrierAccount === key;
    if (firm.model !== 'closed' && firm.review && s.day >= firm.review && !inFlight) {
      const scale = CARRIER_TIERS[firm.tier];
      const bill = firm.model === 'freight' ? scale.freightBill : RULES.escortOverhead;
      const profitable = firm.flow >= bill;
      const paid = Math.min(bill, state.accounts[key]);
      state.accounts[key] -= paid;
      firm.unpaid = paid < bill ? firm.unpaid + 1 : 0;
      firm.lossPeriods = firm.flow < bill ? Math.min(12, firm.lossPeriods + 1) : 0;
      if (s.campaignPace === 'long') firm.retainedProfit = Math.max(0, firm.retainedProfit + firm.flow - bill);
      firm.flow = 0;
      firm.review = s.day + RULES.reviewDays;
      const name = firmName(route, key, book);
      if (firm.unpaid >= RULES.creditDays) {
        firm.model = 'closed';
        firm.review = null;
        recordDecision(s, book, `${name}${route.id === 'vesta' && key === 'primary' ? '’s Vesta office' : ''} closed after missing two operating bills.`);
      } else if (firm.model === 'freight' && (state.accounts[key] < RULES.pivotCash || (firm.lossPeriods >= 2 && state.accounts[key] < RULES.tightCash))) {
        firm.model = 'escort';
        recordDecision(s, book, `${name} dropped freight on this lane and switched to paid convoy escorts. Its cash reserve is ${formatTallies(state.accounts[key])}.`);
      } else if (firm.unpaid) {
        recordDecision(s, book, `${name} missed an operating bill and is running out of cash.`);
      } else if (firm.model === 'freight' && profitable && scale.expansion && firm.full >= scale.expansion.deliveries
        && reliability(firm.record).percentage >= 75 && state.accounts[key] >= scale.expansion.cash) {
        const { cost, tier } = scale.expansion;
        state.accounts[key] -= cost;
        firm.retainedProfit = Math.max(0, firm.retainedProfit - cost);
        firm.invested += cost;
        firm.tier = tier;
        firm.ships = Math.min(6,firm.ships+1);
        recordDecision(s, book, `${name} invested ${formatTallies(cost)} from its freight earnings and grew into a ${CARRIER_TIERS[tier].label.toLowerCase()}.`);
      }
    }
    if (firm.model !== previousModel && !firm.branch) carrierStaffReleased(s, route, key, firm.tier, firm.model);
    if (book.owner === key && !isTrading(s, route, book, key, 'freight')) vacate(s, book);
  }
  if (book.owner === 'company' && !companyHauling && (s.day >= book.expiry || book.missed >= RULES.maximumMisses)) {
    const required = Math.min(RULES.requiredOnTime, book.onTime + book.missed);
    if (book.onTime >= required && book.missed < RULES.maximumMisses) {
      const bid = challenger(s, route, state, market);
      if (bid && (!bid.matchable || book.counterFloor === null || book.counterFloor > bid.fee)) {
        vacate(s, book);
        awardNpc(s, route, book, bid);
        recordDecision(s, book, `${bid.name} took first call from your company at ${formatTallies(bid.fee)} per load. Requalify when the broker reopens bidding.`);
        return;
      }
      if (bid) book.fee = bid.fee;
      book.counterFloor = null;
      book.expiry = s.day + RULES.termDays;
      book.onTime = 0;
      book.missed = 0;
      recordDecision(s, book, bid ? `Your company kept first call against ${bid.name} at ${formatTallies(book.fee)} per load through day ${book.expiry}.`
        : `${route.broker} renewed your priority through day ${book.expiry}.`);
    } else {
      vacate(s, book, RULES.bidRetry);
      recordDecision(s, book, `${route.broker} reopened the route after your company fell short of its delivery commitment.`);
    }
  }
  reviewNpcRights(s, route, state, market);
}

function neighbouringRegions(from, to) {
  return from === to || GATES.some(({ a, b }) => {
    const first = systemById[a].region;
    const second = systemById[b].region;
    return (first === from && second === to) || (first === to && second === from);
  });
}

export function investInBranches(s, routes) {
  if (s.campaignPace !== 'long' || s.day % RULES.reviewDays !== 0) return;
  const eligible = routes.filter((route) => !route.frontier);
  const occupied = new Map();
  for (const route of eligible) for (const firm of Object.values(s.demand[route.id].competition.firms)) {
    if (!firm.branch || firm.model === 'closed') continue;
    const origin = firm.branch.route + ':' + firm.branch.key;
    occupied.set(origin, (occupied.get(origin) ?? 0) + 1);
  }
  const prospects = eligible.flatMap((route) => {
    const lane = s.demand[route.id];
    if (lane.competition.owner === 'company') {
      const key = keys.findLast((slot) => slot !== 'primary' && lane.competition.firms[slot].model === 'closed' && lane.accounts[slot] === 0);
      if (key) return [{ route, lane, key }];
    }
    return [];
  }).sort((a, b) => (b.lane.competition.fee ?? b.route.base) - (a.lane.competition.fee ?? a.route.base));
  for (const route of eligible) {
    const { accounts, competition } = s.demand[route.id];
    for (const key of keys) {
      const firm = competition.firms[key];
      const origin = route.id + ':' + key;
      if (firm.branch || !isTrading(s, route, competition, key, 'freight') || firm.tier === 'local' || firm.full < 5
        || firm.unpaid || firm.lossPeriods || reliability(firm.record).percentage < 80 || firm.retainedProfit < branchCost + branchFloat
        || accounts[key] < branchCost + branchFloat + RULES.tightCash || (occupied.get(origin) ?? 0) >= 2) continue;
      const index = prospects.findIndex((target) => target.route !== route && neighbouringRegions(systemById[route.to].region, systemById[target.route.to].region)
        && !Object.entries(target.lane.competition.firms).some(([slot, firm]) =>
          firm.model !== 'closed' && firmName(target.route, slot, target.lane.competition) === firmName(route, key)));
      if (index < 0) continue;
      const [target] = prospects.splice(index, 1);
      const destination = target.lane.competition;
      const name = firmName(route, key);
      accounts[key] -= branchCost + branchFloat;
      firm.retainedProfit -= branchCost + branchFloat;
      firm.invested += branchCost;
      Object.assign(destination.firms[target.key], newBusiness(s.day + RULES.reviewDays, 'regional'), {
        invested: branchCost, branch: { route: route.id, key, opened: s.day, credentials: [...firm.record] }
      });
      target.lane.accounts[target.key] += branchFloat;
      occupied.set(origin, (occupied.get(origin) ?? 0) + 1);
      recordDecision(s, destination, `${name} opened a freight office at ${systemById[target.route.from].short} and bought a ship from retained earnings. It is preparing to bid for ${target.route.broker}.`);
    }
  }
}

function bidRequirements(s, route, state) {
  const { competition: book, accounts } = state;
  const incumbent = freightFirms(s, route, book).includes(book.owner) ? book.firms[book.owner] : null;
  const player = reliability(book.record);
  if (!incumbent) return { state: 'vacant', required: RULES.vacantRecord, minimum: 75, player, incumbent: null };
  const history = incumbent.record;
  const prior = book.owner === 'primary' ? brokerPrior : [];
  const padded = [...prior, ...history].slice(-RULES.recordLength);
  const benchmark = { ...reliability(padded), observed: history.length };
  const unreliable = history.length >= 3 && reliability(history).percentage < 75;
  const fragile = incumbent.unpaid > 0 || (incumbent.lossPeriods >= 2 && accounts[book.owner] < RULES.tightCash);
  return unreliable || fragile
    ? { state: 'troubled', required: RULES.troubledRecord, minimum: 80, player, incumbent: benchmark }
    : { state: 'established', required: RULES.establishedRecord, minimum: 85, player, incumbent: benchmark };
}

function bidBlocker(s, route, book, requirements, early = false) {
  if (book.owner === 'company') return 'Your company already holds first call.';
  const { player, required, minimum } = requirements;
  if (player.onTime < required || player.percentage < minimum) {
    return `Qualify with ${required} on-time loads and at least ${minimum}% reliability in your last ${RULES.recordLength} attempts.`;
  }
  const local = s.standingAt(route.to);
  if (route.id === 'vesta' && s.day < marrowScrutinyUntil(s) && local < 64) {
    return `Marrow challenged your access. Vesta requires standing 64 until day ${marrowScrutinyUntil(s)}.`;
  }
  if (s.reputation < RULES.minimumRep && local < 64) return `Reach reputation ${RULES.minimumRep} or local standing 64 to bid.`;
  const scheduled = requirements.state === 'established';
  const start = Math.max(scheduled && !early ? book.bidDay : 0, book.retry);
  if (s.day < start) return `Bids reopen on day ${start}.`;
  if (scheduled && s.day >= book.bidDay + RULES.bidWindow) return 'Bidding has closed until the next review.';
  return null;
}

function bidQuote(state, terms, requirements, market, informedFee = null) {
  const price = CARRIER_BIDS[terms];
  const fee = informedFee ?? Math.floor(market.referenceFee * price.rate);
  const affordable = canFundBooking(state.accounts, { cargo: market.cargo, playerFee: fee, carrierFee: 0 });
  const { incumbent, player } = requirements;
  let reason = null;
  if (requirements.state === 'established') {
    if (terms === 'discount' && player.percentage < incumbent.percentage) reason = 'The lower rate needs at least the incumbent’s reliability.';
    else if (terms === 'standard' && player.percentage - incumbent.percentage < RULES.serviceAdvantage) {
      reason = `At the same price, reliability must beat the incumbent by ${RULES.serviceAdvantage} percentage points.`;
    }
  }
  return { terms, label: price.label, fee, fundingBlocker: affordable ? null : 'The broker cannot fund this rate and the cargo yet.', reason };
}

function intelligenceQuote(s, route, state, requirements, market) {
  const { competition: book } = state;
  const evidence = marrowBidEvidence(s, route, book);
  if (!evidence) return null;
  const incumbent = quoteCarrier(route, book, book.owner, market).fee;
  const rate = Math.max(1, Math.min(market.referenceFee - 1, Math.floor(incumbent * 0.95)));
  const quote = bidQuote(state, 'discount', requirements, market, rate);
  return { ...quote, terms: 'intelligence', label: 'Bid with the Vesta register',
    incumbent, evidence, blocker: bidBlocker(s, route, book, requirements, evidence.early) };
}

export function placeBid(s, route, state, terms, market) {
  const book = state.competition;
  if (terms === 'release') {
    if (book.owner !== 'company') return s.say('Your company has no priority to release here.', false);
    vacate(s, book, RULES.bidRetry);
    const message = `You released first call at ${route.broker}. The broker is accepting other carriers.`;
    recordDecision(s, book, message);
    return s.say(message);
  }
  const intelligence = terms === 'intelligence';
  if (!intelligence && !Object.hasOwn(CARRIER_BIDS, terms)) return s.say('Choose a valid bid rate.', false);
  const requirements = bidRequirements(s, route, state);
  const quote = intelligence ? intelligenceQuote(s, route, state, requirements, market) : bidQuote(state, terms, requirements, market);
  if (!quote) return s.say('Get a current, verified register for Marrow Line from Vesta before bidding on it.', false);
  if (intelligence) terms = 'discount';
  const blocker = (intelligence ? quote.blocker : bidBlocker(s, route, book, requirements)) ?? quote.fundingBlocker;
  if (blocker) return s.say(blocker, false);
  const won = !quote.reason;
  book.lastBid = { day: s.day, terms, won, fee: quote.fee, reason: quote.reason, intelligence };
  if (!won) {
    book.retry = s.day + RULES.bidRetry;
    return s.say(`The broker kept its current carrier. ${quote.reason}`);
  }
  const displacedMarrow = route.id === 'vesta' && book.owner === 'primary' && firmName(route, book.owner, book) === route.carrier;
  Object.assign(book, { owner: 'company', npcFee: null, npcMissed: 0, terms, fee: quote.fee, expiry: s.day + RULES.termDays, onTime: 0, missed: 0 });
  const message = `Your company won first call with ${route.broker} at ${formatTallies(book.fee)} per full load through day ${book.expiry}.`;
  recordDecision(s, book, message);
  return s.say(displacedMarrow ? message + ' ' + marrowLostFreight(s) : message);
}

export function competitionView(s, route, state, market) {
  const { competition: book, accounts } = state;
  const requirements = bidRequirements(s, route, state);
  return {
    applicationsUntil: book.owner === null && s.day < book.bidDay + RULES.bidInterval ? book.bidDay + RULES.bidInterval : null,
    owner: book.owner, ownerName: book.owner === 'company' ? s.company.name : firmName(route, book.owner, book),
    requirements, referenceFee: market.referenceFee, fee: book.fee, bidDay: requirements.state === 'established' ? book.bidDay : null, expiry: book.expiry,
    onTime: book.onTime, missed: book.missed, renewAt: RULES.requiredOnTime, terms: book.terms && CARRIER_BIDS[book.terms].label,
    update: book.update, lastBid: book.lastBid, npcFee: book.npcFee, blocker: bidBlocker(s, route, book, requirements),
    challenge: challenger(s, route, state, market), counterFloor: book.counterFloor,
    intelligence: intelligenceQuote(s, route, state, requirements, market),
    bids: Object.keys(CARRIER_BIDS).map((terms) => bidQuote(state, terms, requirements, market)),
    firms: keys.map((key) => {
      const firm = book.firms[key];
      const quote = quoteCarrier(route, book, key, market);
      return { ...quote, tierLabel: CARRIER_TIERS[firm.tier].label, cash: accounts[key], model: firm.model, lossPeriods: firm.lossPeriods,
        full: firm.full, awards: firm.awards, invested: firm.invested, ships: firm.model === 'closed' ? 0 : firm.ships,
        branch: firm.branch ? systemById[route.from].short : null, active: book.owner === key };
    })
  };
}
