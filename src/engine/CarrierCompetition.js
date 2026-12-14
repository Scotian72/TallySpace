import { CARRIER_BIDS, CARRIER_RULES as RULES } from '../data/demand.js';
import { formatTallies } from '../currency.js';
import { news } from './Reach.js';
import { canFundBooking } from './DemandAccounts.js';

const keys = ['primary', 'replacement'];
const brokerPrior = [true, true, true, false, true, true];
export function firmName(route, key) {
  return key === 'primary' ? route.carrier : key === 'replacement' ? route.reliefCarrier : null;
}

const newBusiness = (review) => ({ model: 'freight', review, flow: 0, lossPeriods: 0, unpaid: 0, full: 0, missed: 0, escorts: 0, record: [] });
export const newCompetition = (route) => ({
  owner: 'primary', bidDay: route.starts + RULES.bidInterval, retry: 0, expiry: null, terms: null, fee: null,
  record: [], onTime: 0, missed: 0, offers: 0, lastBid: null, update: null,
  firms: { primary: newBusiness(route.starts + RULES.reviewDays), replacement: newBusiness(null) }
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
  const future = day + RULES.termDays + RULES.bidInterval;
  if (validDate(raw.bidDay, future)) book.bidDay = raw.bidDay;
  if (validDate(raw.retry, future)) book.retry = raw.retry;
  if ([...keys, null].includes(raw.owner)) book.owner = raw.owner;
  if (raw.owner === 'company' && validDate(raw.expiry, future) && Object.hasOwn(CARRIER_BIDS, raw.terms)) {
    Object.assign(book, { owner: 'company', expiry: raw.expiry, terms: raw.terms, fee: readFee(raw.fee) });
  }
  const lastBid = raw.lastBid;
  if (lastBid && validDate(lastBid.day, day) && Object.hasOwn(CARRIER_BIDS, lastBid.terms)) {
    book.lastBid = { day: lastBid.day, terms: lastBid.terms, won: lastBid.won === true, fee: readFee(lastBid.fee),
      reason: typeof lastBid.reason === 'string' ? lastBid.reason.slice(0, 260) : null };
  }
  if (typeof raw.update?.text === 'string' && validDate(raw.update.day, day)) book.update = { day: raw.update.day, text: raw.update.text.slice(0, 320) };
  for (const key of keys) {
    const firm = raw.firms?.[key];
    if (!firm || !['freight', 'escort', 'closed'].includes(firm.model)) continue;
    const review = validDate(firm.review, future) ? firm.review : null;
    const flow = Number.isSafeInteger(firm.flow) && Math.abs(firm.flow) < 1e8 ? firm.flow : 0;
    book.firms[key] = { model: firm.model, review, flow, lossPeriods: count(firm.lossPeriods, 12),
      unpaid: count(firm.unpaid, RULES.creditDays), full: count(firm.full, Number.MAX_SAFE_INTEGER),
      missed: count(firm.missed, Number.MAX_SAFE_INTEGER), escorts: count(firm.escorts, Number.MAX_SAFE_INTEGER), record: readRecord(firm.record) };
  }
  return book;
}

export function recordDecision(s, book, message) {
  book.update = { day: s.day, text: message };
  s.log(message);
  news(s, message);
}

function isTrading(s, route, book, key, model) {
  return book.firms[key]?.model === model && !(route.id === 'vesta' && key === 'primary' && s.reach.rival.status === 'gone');
}

export function freightFirms(s, route, book) {
  return [...new Set([book.owner, ...keys])].filter((key) => isTrading(s, route, book, key, 'freight'));
}

export function escortFirm(s, route, state, excluded, risk, days, fee) {
  const cost = 310 + days * 180 + risk * 8;
  const key = keys.find((id) => id !== excluded && isTrading(s, route, state.competition, id, 'escort') && state.accounts[id] >= cost && fee > cost);
  return key ? { key, cost, fee, name: firmName(route, key) } : null;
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
  if ((!firm.lossPeriods && state.accounts[key] >= RULES.tightCash) || risk - (coveredByPlayer ? 15 : 0) <= RULES.highRisk) return null;
  return `${firmName(route, key)} declined this run to protect its cash reserve.`;
}

export function recordFreight(s, state, key, margin, result) {
  const firm = state.competition.firms[key];
  firm.review ??= s.day + RULES.reviewDays;
  firm.flow += margin;
  if (result === 'delivered') firm.full += 1;
  else firm.missed += 1;
  firm.record = recordResult(firm.record, result === 'delivered');
}

export function missedPickup(book, key) {
  const firm = book.firms[key];
  firm.missed += 1;
  firm.record = recordResult(firm.record, false);
}

export function recordCompanyHaul(book, fullOnTime, underTerm) {
  book.record = recordResult(book.record, fullOnTime);
  if (!underTerm || book.owner !== 'company') return;
  if (fullOnTime) book.onTime += 1;
  else book.missed += 1;
}

function vacate(s, book, days = 0) {
  Object.assign(book, { owner: null, expiry: null, terms: null, fee: null, bidDay: s.day, retry: s.day + days });
}

export function review(s, route, state, companyHauling) {
  const book = state.competition;
  for (const key of keys) {
    const firm = book.firms[key];
    if (route.id === 'vesta' && key === 'primary' && s.reach.rival.status === 'gone') firm.model = 'closed';
    const inFlight = state.tender?.booking?.carrierAccount === key;
    if (firm.model !== 'closed' && firm.review && s.day >= firm.review && !inFlight) {
      const bill = firm.model === 'freight' ? RULES.freightOverhead : RULES.escortOverhead;
      const paid = Math.min(bill, state.accounts[key]);
      state.accounts[key] -= paid;
      firm.unpaid = paid < bill ? firm.unpaid + 1 : 0;
      firm.lossPeriods = firm.flow < bill ? Math.min(12, firm.lossPeriods + 1) : 0;
      firm.flow = 0;
      firm.review = s.day + RULES.reviewDays;
      const name = firmName(route, key);
      if (firm.unpaid >= RULES.creditDays) {
        firm.model = 'closed';
        firm.review = null;
        recordDecision(s, book, `${name}${route.id === 'vesta' && key === 'primary' ? '’s Vesta office' : ''} closed after missing two operating bills.`);
      } else if (firm.model === 'freight' && (state.accounts[key] < RULES.pivotCash || (firm.lossPeriods >= 2 && state.accounts[key] < RULES.tightCash))) {
        firm.model = 'escort';
        recordDecision(s, book, `${name} dropped freight on this lane and switched to paid convoy escorts. Its cash reserve is ${formatTallies(state.accounts[key])}.`);
      } else if (firm.unpaid) {
        recordDecision(s, book, `${name} missed an operating bill and is running out of cash.`);
      }
    }
    if (book.owner === key && !isTrading(s, route, book, key, 'freight')) vacate(s, book);
  }
  if (book.owner === 'company' && !companyHauling && (s.day >= book.expiry || book.missed >= RULES.maximumMisses)) {
    const required = Math.min(RULES.requiredOnTime, book.onTime + book.missed);
    if (book.onTime >= required && book.missed < RULES.maximumMisses) {
      book.expiry = s.day + RULES.termDays;
      book.onTime = 0;
      book.missed = 0;
      recordDecision(s, book, `${route.broker} renewed your priority through day ${book.expiry}.`);
    } else {
      vacate(s, book, RULES.bidRetry);
      recordDecision(s, book, `${route.broker} reopened the route after your company fell short of its delivery commitment.`);
    }
  }
  if (book.owner === null && s.day >= book.bidDay + RULES.bidInterval) {
    const next = freightFirms(s, route, book).find((key) => book.firms[key].full > 0);
    if (next) {
      book.owner = next;
      book.bidDay = s.day + RULES.bidInterval;
      recordDecision(s, book, `${route.broker} gave ${firmName(route, next)} first call based on its deliveries.`);
    }
  } else if (keys.includes(book.owner) && s.day >= book.bidDay + RULES.bidWindow) {
    book.bidDay = s.day + RULES.bidInterval;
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

function bidBlocker(s, route, book, requirements) {
  if (book.owner === 'company') return 'Your company already holds first call.';
  const { player, required, minimum } = requirements;
  if (player.onTime < required || player.percentage < minimum) {
    return `Qualify with ${required} on-time loads and at least ${minimum}% reliability in your last ${RULES.recordLength} attempts.`;
  }
  if (s.reputation < RULES.minimumRep && s.standingAt(route.to) < 64) return `Reach reputation ${RULES.minimumRep} or local standing 64 to bid.`;
  const scheduled = requirements.state === 'established';
  const start = Math.max(scheduled ? book.bidDay : 0, book.retry);
  if (s.day < start) return `Bids reopen on day ${start}.`;
  if (scheduled && s.day >= book.bidDay + RULES.bidWindow) return 'Bidding has closed until the next review.';
  return null;
}

function bidQuote(state, terms, requirements, market) {
  const price = CARRIER_BIDS[terms];
  const fee = Math.floor(market.referenceFee * price.rate);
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

export function placeBid(s, route, state, terms, market) {
  const book = state.competition;
  if (terms === 'release') {
    if (book.owner !== 'company') return s.say('Your company has no priority to release here.', false);
    vacate(s, book, RULES.bidRetry);
    const message = `You released first call at ${route.broker}. The broker is accepting other carriers.`;
    recordDecision(s, book, message);
    return s.say(message);
  }
  if (!Object.hasOwn(CARRIER_BIDS, terms)) return s.say('Choose a valid bid rate.', false);
  const requirements = bidRequirements(s, route, state);
  const quote = bidQuote(state, terms, requirements, market);
  const blocker = bidBlocker(s, route, book, requirements) ?? quote.fundingBlocker;
  if (blocker) return s.say(blocker, false);
  const won = !quote.reason;
  book.lastBid = { day: s.day, terms, won, fee: quote.fee, reason: quote.reason };
  if (!won) {
    book.retry = s.day + RULES.bidRetry;
    return s.say(`The broker kept its current carrier. ${quote.reason}`);
  }
  Object.assign(book, { owner: 'company', terms, fee: quote.fee, expiry: s.day + RULES.termDays, onTime: 0, missed: 0 });
  const message = `Your company won first call with ${route.broker} at ${formatTallies(book.fee)} per full load through day ${book.expiry}.`;
  recordDecision(s, book, message);
  return s.say(message);
}

export function competitionView(s, route, state, market) {
  const { competition: book, accounts } = state;
  const requirements = bidRequirements(s, route, state);
  return {
    owner: book.owner, ownerName: book.owner === 'company' ? s.company.name : firmName(route, book.owner),
    requirements, referenceFee: market.referenceFee, fee: book.fee, bidDay: requirements.state === 'established' ? book.bidDay : null, expiry: book.expiry,
    onTime: book.onTime, missed: book.missed, renewAt: RULES.requiredOnTime, terms: book.terms && CARRIER_BIDS[book.terms].label,
    update: book.update, lastBid: book.lastBid, blocker: bidBlocker(s, route, book, requirements),
    bids: Object.keys(CARRIER_BIDS).map((terms) => bidQuote(state, terms, requirements, market)),
    firms: keys.filter((key) => key === 'primary' || book.firms[key].review || book.firms[key].model !== 'freight')
      .map((key) => ({ name: firmName(route, key), cash: accounts[key], model: book.firms[key].model, lossPeriods: book.firms[key].lossPeriods }))
  };
}
