import { COMPANY_OFFICES } from '../data/companyOffices.js';
import { CARRIER_KEYS, CARRIER_RULES, DEMAND_ROUTES, DEMAND_RULES } from '../data/demand.js';
import { formatTallies as money } from '../currency.js';
import { firmName } from './CarrierCompetition.js';
import { receiveRevenue } from './DemandAccounts.js';
import { patrolEscrow } from './PatrolContracts.js';
import { changeStanding, news } from './Reach.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';

const lane = DEMAND_ROUTES.find(({ id }) => id === 'vesta');
export const MARROW_INQUIRY = {
  id: 'marrow-first-call', title: 'The Missing Manifest', buyer: lane.broker, contact: COMPANY_OFFICES.vesta.contact,
  office: COMPANY_OFFICES.vesta.port, dispatch: lane.from, receiving: lane.to,
  offerDays: 12, deadlineDays: 14, reportDays: 7, fee: 4800, tipFee: 1100
};
const Q = MARROW_INQUIRY;
const closed = ['passed', 'expired', 'withdrawn', 'verified', 'tip-paid', 'tip-rejected', 'exposed'];
const results = {
  passed: 'You passed. Leena took the brief back to the cooperative.',
  expired: 'The deadline passed without a report.',
  withdrawn: 'You withdrew and released the budget back to the buyer.',
  verified: 'Vesta paid for your verified report. The observation remains in the Marrow Line dossier.',
  'tip-paid': 'The clerk’s tip matched the latest records. Leena paid the smaller tip fee.',
  'tip-rejected': 'Vesta rejected the tip. The latest records did not support the claim.',
  exposed: 'The clerk refused to share the register and flagged your company to Marrow Line. No fee was paid.'
};
const owners = [...CARRIER_KEYS, 'company', null];
const holderName = (owner, book) => firmName(lane, owner, book) ?? (owner === 'company' ? 'Your company' : null);
const isDay = (day, first, last) => Number.isSafeInteger(day) && day >= first && day <= last;
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
export const newIntelligence = () => ({ opened: null, accepted: null, closed: null, result: null, dispatch: null, report: null,
  review: null, warning: null, lostRoute: null });

export function loadIntelligence(raw, day) {
  const record = newIntelligence();
  if (isDay(raw?.lostRoute, lane.starts, day)) record.lostRoute = raw.lostRoute;
  if (!isDay(raw?.opened, lane.starts, day)) return record;
  record.opened = raw.opened;
  if (isDay(raw.accepted, record.opened, Math.min(day, record.opened + Q.offerDays))) record.accepted = raw.accepted;
  if (closed.includes(raw.result) && isDay(raw.closed, record.accepted ?? record.opened, day)) {
    record.closed = raw.closed;
    record.result = raw.result;
  }
  if (isDay(raw.warning, record.opened, day)) record.warning = raw.warning;
  if (!record.accepted) return record;
  const last = Math.min(day, record.closed ?? day, record.accepted + Q.deadlineDays);
  if (isDay(raw.dispatch?.day, record.accepted, last) && isCount(raw.dispatch.missed) && isCount(raw.dispatch.delivered)) {
    record.dispatch = { day: raw.dispatch.day, missed: raw.dispatch.missed, delivered: raw.dispatch.delivered };
  }
  const r = raw.report;
  if (record.dispatch && isDay(r?.day, record.dispatch.day, last) && owners.includes(r.owner)
    && isCount(r.missed) && r.missed <= CARRIER_RULES.maximumMisses && isDay(r.bidDay, 1, day + CARRIER_RULES.bidInterval + CARRIER_RULES.termDays)) {
    const via = r.via === 'clerk' ? 'clerk' : 'buyer';
    const holder = typeof r.holder === 'string' && r.holder.length <= 100 ? r.holder : holderName(r.owner);
    record.report = { day: r.day, owner: r.owner, holder, missed: r.missed, bidDay: r.bidDay, via };
  }
  const refreshed = raw.review;
  if (record.result === 'verified' && isDay(refreshed?.day, record.closed, day)
    && isCount(refreshed.missed) && refreshed.missed <= CARRIER_RULES.maximumMisses
    && isDay(refreshed.bidDay, 1, day + CARRIER_RULES.bidInterval + CARRIER_RULES.termDays)) {
    record.review = { day: refreshed.day, owner: 'primary', holder: lane.carrier, missed: refreshed.missed, bidDay: refreshed.bidDay, via: 'buyer' };
  }
  return record;
}

const at = (s, port) => !s.ship.travelPlan && s.ship.location === port;
const funded = (s) => s.demand.vesta.accounts.cash - DEMAND_RULES.localPurchasesReserve >= Q.fee;
export const intelligenceEscrow = (s, id) => id === lane.id && s.intelligence?.accepted && !s.intelligence.closed ? Q.fee : 0;
export const marrowScrutinyUntil = (s) => s.intelligence?.warning ? s.intelligence.warning + 18 : 0;

export function marrowBidEvidence(s, route, book) {
  const state = s.intelligence;
  const source = state?.review ?? state?.report;
  if (route.id !== lane.id || state?.result !== 'verified' || !source || source.holder !== lane.carrier
    || book.owner !== 'primary' || holderName(book.owner, book) !== source.holder || s.day > source.day + Q.reportDays) return null;
  return { day: source.day, early: source.bidDay === book.bidDay && source.missed > 0 && book.npcMissed >= source.missed };
}

export function marrowLostFreight(s) {
  s.intelligence.lostRoute = s.day;
  s.reach.rival.relation = Math.max(-100, s.reach.rival.relation - 5);
  const message = 'Dessa Marrow warns that her dispatchers are preparing to bid for Vesta again at your renewal.';
  news(s, message);
  s.log(message);
  return message;
}

function finish(s, result, paid = 0) {
  const state = s.intelligence;
  if (state.accepted) {
    const { accounts, tender } = s.demand.vesta;
    receiveRevenue(accounts, lane, tender?.booking, Q.fee - paid, patrolEscrow(s, lane.id));
  }
  Object.assign(state, { closed: s.day, result });
  if (paid) {
    s.company.cash += paid;
    bookFlagshipFinance(s, { income: paid });
  }
  return s.say(`${Q.title}. ${results[result]}${paid ? ` Received ${money(paid)}.` : ''}`, !['tip-rejected', 'exposed'].includes(result));
}

export function intelligenceDay(s) {
  const state = s.intelligence;
  if (state.closed || s.isOver) return;
  if (state.opened === null && s.day >= lane.starts && at(s, Q.office)) {
    state.opened = s.day;
    s.log(`${Q.contact} left a confidential freight brief in the Arclight office.`);
  }
  if (state.opened !== null && s.day > ((state.accepted ?? state.opened) + (state.accepted ? Q.deadlineDays : Q.offerDays))) {
    finish(s, 'expired');
  }
}

function corroborate(s, via) {
  const book = s.demand.vesta.competition;
  const { owner, npcMissed, bidDay } = book;
  const missed = owner === 'company' ? Math.min(book.missed, CARRIER_RULES.maximumMisses) : npcMissed;
  s.intelligence.report = { day: s.day, owner, holder: holderName(owner, book), missed, bidDay, via };
  return s.say('The carrier register confirms who holds first call. File the dated report with Leena.');
}

export function investigationView(s) {
  const state = s.intelligence;
  const book = s.demand.vesta.competition;
  const canFile = at(s, Q.office) || at(s, Q.receiving);
  const offered = state.opened ?? (s.day >= lane.starts && at(s, Q.office) ? s.day : null);
  const due = offered === null ? null : (state.accepted ?? offered) + (state.accepted ? Q.deadlineDays : Q.offerDays);
  const phase = state.closed ? 'closed' : state.accepted ? 'active' : offered ? 'offered' : 'unseen';
  const legal = !s.guard();
  const report = state.report;
  const stale = Boolean(report && (s.day > report.day + Q.reportDays || book.owner !== report.owner || holderName(book.owner, book) !== report.holder));
  const shortcut = Math.max(30, Math.min(75, Math.round(35 + (s.ship.captain?.attributes.command ?? 40) / 2)));
  const refresh = state.result === 'verified' && at(s, Q.receiving) && holderName(book.owner, book) === lane.carrier
    && (state.review ?? report)?.day !== s.day;
  return { ...state, phase, due, legal, stale, shortcut, refresh, scrutinyUntil: marrowScrutinyUntil(s), funded: funded(s), atOffice: at(s, Q.office),
    atDispatch: at(s, Q.dispatch), atReceiving: at(s, Q.receiving), canFile, summary: results[state.result] };
}

export function intelligenceAction(s, action) {
  const blocked = s.guard();
  if (blocked) return blocked;
  intelligenceDay(s);
  const view = investigationView(s);
  const state = s.intelligence;
  if (action === 'refresh' && view.refresh) {
    const book = s.demand.vesta.competition;
    state.review = { day: s.day, owner: 'primary', holder: lane.carrier, missed: book.npcMissed, bidDay: book.bidDay, via: 'buyer' };
    return s.say('Vesta issued a fresh copy of the carrier register for your bid. It is valid for seven days.');
  }
  if (action === 'accept' && view.phase === 'offered' && view.atOffice && view.funded) {
    s.demand.vesta.accounts.cash -= Q.fee;
    state.accepted = s.day;
    s.log(`${Q.contact} reserved ${money(Q.fee)} for a verified report on Marrow Line’s Vesta route.`);
    return s.say('Brief accepted. Start with the dispatch record at New Canaan.');
  }
  if (action === 'pass' && view.phase === 'offered' && view.atOffice) return finish(s, 'passed');
  if (view.phase !== 'active') return s.say('There is no active Marrow Line brief you can work here.', false);
  if (action === 'withdraw') return finish(s, 'withdrawn');
  if (action === 'read' && view.atDispatch && !state.dispatch) {
    const { missed, full: delivered } = s.demand.vesta.competition.firms.primary;
    state.dispatch = { day: s.day, missed, delivered };
    return s.say('Dispatch record filed. Compare it with the buyer’s register at Vesta Ring.');
  }
  if (action === 'verify' && view.atReceiving && state.dispatch && (!state.report || view.stale)) return corroborate(s, 'buyer');
  if (action === 'pressure' && view.atDispatch && state.dispatch && !state.report) {
    if (s.rng.int(1, 100) <= view.shortcut) return corroborate(s, 'clerk');
    changeStanding(s, Q.dispatch, -4);
    s.reach.rival.relation = Math.max(-100, s.reach.rival.relation - 8);
    state.warning = s.day;
    news(s, 'Dessa Marrow challenged your waybill access. Vesta now requires local standing 64 from your company for the next 18 days.');
    return finish(s, 'exposed');
  }
  if (action === 'file' && view.canFile && state.report && !view.stale) {
    changeStanding(s, Q.receiving, 2);
    return finish(s, 'verified', Q.fee);
  }
  if (action === 'tip' && view.atOffice && !state.report) {
    const book = s.demand.vesta.competition;
    if (book.firms.primary.record.at(-1) === false) return finish(s, 'tip-paid', Q.tipFee);
    changeStanding(s, Q.receiving, -3);
    return finish(s, 'tip-rejected');
  }
  return s.say('This step needs the right port, evidence and an open deadline.', false);
}
