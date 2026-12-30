import { formatTallies } from '../currency.js';
import { CINDER_CHAIN as CHAIN } from '../data/supplyChain.js';
import { laneDays, systemById } from '../data/systems.js';
import * as Reach from './Reach.js';
import { receiveStock, see } from './Trade.js';

const REPORTS_KEPT = 16;
const phases = ['offer', 'player', 'fleet', 'waiting', 'carrier', 'processing'];
const reportKinds = ['passed', 'expired', 'abandoned', 'dispatch', 'success', 'partial', 'late', 'late-partial', 'failure', 'blocked', 'refined', 'yard'];
const maxPlates = CHAIN.oreUnits / CHAIN.orePerPlate;
const maxUnits = (leg) => leg === 'ore' ? CHAIN.oreUnits : maxPlates;
const validLeg = (leg) => typeof leg === 'string' && Object.hasOwn(CHAIN.legs, leg);
const short = (port) => systemById[port].short;
const manifestId = (batch, leg) => `CB-${batch}-${leg}`;
const travelDays = (leg) => laneDays(systemById[CHAIN.legs[leg].from], systemById[CHAIN.legs[leg].to]);
const inBelt = (s) => systemById[s.ship.location]?.region === CHAIN.region;
export const isChainContract = (contract) => typeof contract?.id === 'string' && /^CB-\d+-(ore|plates)$/.test(contract.id);
export const onOreRoute = (s, entry) => Boolean(entry && s.supplyChain?.oreRouteEntryId === entry.id);

function newOffer(day, leg, quantity) {
  const claimBy = day + CHAIN.offerDays;
  return { leg, quantity, phase: 'offer', claimBy, dueDay: claimBy + travelDays(leg) + CHAIN.deliveryGrace, readyDay: null, waitUntil: null, entryId: null, regular: false };
}

export function newSupplyChain(day) {
  return {
    batch: 1, nextDay: null, current: newOffer(day, 'ore', CHAIN.oreUnits), reports: [], watchedBatch: null, watchedReports: [],
    playerDeliveries: 0, carrierDeliveries: 0, yardOrdersFilled: 0,
    oreRouteEntryId: null, oreRouteDeliveries: 0, firstOreRouteDeliveryDay: null
  };
}

const count = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max ? value : 0;
const date = (value, last) => count(value, last) || null;

function loadReports(s, raw, lastBatch) {
  return (Array.isArray(raw) ? raw : []).slice(0, REPORTS_KEPT)
    .filter((item) => validLeg(item?.leg) && count(item.batch, lastBatch) && date(item.day, s.day)
      && reportKinds.includes(item.kind) && ['player', 'fleet', 'carrier', null].includes(item.actor))
    .map(({ batch, day, leg, kind, actor, quantity, shipName }) => ({
      batch, day, leg, kind, actor, quantity: count(quantity, CHAIN.oreUnits),
      shipName: actor === 'fleet' && typeof shipName === 'string' ? shipName.slice(0, 80) : null
    }));
}

export function loadSupplyChain(s, raw) {
  const book = newSupplyChain(s.day);
  if (!raw || !count(raw.batch)) {
    discardUnmatchedContracts(s);
    return book;
  }
  book.batch = raw.batch;
  book.playerDeliveries = count(raw.playerDeliveries, raw.batch * 2);
  book.carrierDeliveries = count(raw.carrierDeliveries, raw.batch * 2);
  book.yardOrdersFilled = count(raw.yardOrdersFilled, raw.batch);
  if (typeof raw.oreRouteEntryId === 'string' && raw.oreRouteEntryId !== s.serviceBook.active?.entryId
    && s.fleet.some((entry) => entry.id === raw.oreRouteEntryId)) book.oreRouteEntryId = raw.oreRouteEntryId;
  book.oreRouteDeliveries = count(raw.oreRouteDeliveries, Math.min(book.batch, book.playerDeliveries));
  if (book.oreRouteDeliveries) book.firstOreRouteDeliveryDay = date(raw.firstOreRouteDeliveryDay, s.day) ?? s.day;
  book.reports = loadReports(s, raw.reports, book.batch);
  book.watchedBatch = count(raw.watchedBatch, book.batch) || null;
  book.watchedReports = loadReports(s, raw.watchedReports, book.batch).filter((report) => report.batch === book.watchedBatch);
  const furthestDay = s.day + CHAIN.offerDays + CHAIN.deliveryGrace + CHAIN.blockedPickupDays + 10;
  const current = raw.current;
  if (current && validLeg(current.leg) && phases.includes(current.phase)
    && count(current.quantity, maxUnits(current.leg)) && date(current.claimBy, furthestDay)
    && date(current.dueDay, furthestDay) > current.claimBy) {
    const { leg, quantity, phase, claimBy, dueDay } = current;
    const readyDay = date(current.readyDay, furthestDay);
    const waitUntil = date(current.waitUntil, furthestDay);
    if ((phase !== 'waiting' || waitUntil) && (!['carrier', 'processing'].includes(phase) || readyDay)
      && (phase !== 'processing' || leg === 'ore')) {
      const entryId = phase === 'fleet' && typeof current.entryId === 'string' ? current.entryId : null;
      const regular = phase === 'fleet' && leg === 'ore' && current.regular === true;
      book.current = { leg, quantity, phase, claimBy, dueDay, readyDay, waitUntil, entryId, regular };
      const assigned = assignedShip(s, book.current);
      const keep = assigned && matchesVoyage(assigned, book) ? assigned : null;
      if (['player', 'fleet'].includes(phase) && !keep) {
        Object.assign(book.current, { phase: 'waiting', readyDay: null, waitUntil: s.day + CHAIN.blockedPickupDays, entryId: null, regular: false });
      }
      discardUnmatchedContracts(s, keep);
      return book;
    }
  }
  book.current = null;
  book.nextDay = date(raw.nextDay, furthestDay) ?? s.day + 1;
  discardUnmatchedContracts(s);
  return book;
}

function assignedShip(s, current) {
  if (current?.phase === 'player') return s.ship;
  if (current?.phase === 'fleet') return s.fleet.find((entry) => entry.id === current.entryId)?.ship;
  return null;
}

function matchesVoyage(ship, book) {
  const { activeContract, travelPlan } = ship;
  const { leg, quantity } = book.current;
  const id = manifestId(book.batch, leg);
  const { from, to } = CHAIN.legs[leg];
  return activeContract?.id === id && activeContract.origin === from && activeContract.destination === to
    && activeContract.type === 'Freight' && activeContract.cargoUnits === quantity
    && travelPlan?.contractId === id && travelPlan.from === from && travelPlan.to === to;
}

function discardUnmatchedContracts(s, keep) {
  for (const ship of [s.ship, ...s.fleet.map((entry) => entry.ship)]) {
    if (ship === keep || !isChainContract(ship.activeContract)) continue;
    ship.activeContract = null;
    if (ship.travelPlan) ship.travelPlan.contractId = null;
    s.saveRepairs.push('unmatched Cinder freight removed from the ship');
  }
}

export function chainOffer(s) {
  const { batch, current } = s.supplyChain;
  if (current?.phase !== 'offer' || s.day >= current.claimBy) return null;
  const { leg, quantity, claimBy } = current;
  const { cargo, from, to, risk, pay } = CHAIN.legs[leg];
  return {
    id: manifestId(batch, leg), type: 'Freight', origin: from, destination: to, payout: Math.round(pay * Math.max(0.6, quantity / maxUnits(leg))),
    durationDays: travelDays(leg), risk, cargoUnits: quantity, cargo, requiredCrewMinimum: 2, requires: { lifeSupport: 40 },
    expiryDay: claimBy - 1, description: `Carry ${quantity} units of ${cargo} for the ${CHAIN.client}.`
  };
}

export function awardChainContract(s, entry = null, regular = false) {
  watchBatch(s.supplyChain);
  Object.assign(s.supplyChain.current, { phase: entry ? 'fleet' : 'player', entryId: entry?.id ?? null, regular });
  addReport(s, 'dispatch', entry ? 'fleet' : 'player', undefined, entry?.ship.name);
}

function watchBatch(book) {
  if (book.watchedBatch === book.batch) return;
  book.watchedBatch = book.batch;
  book.watchedReports = book.reports.filter((report) => report.batch === book.batch);
}

function addReport(s, kind, actor = null, quantity = s.supplyChain.current.quantity, shipName = null) {
  const book = s.supplyChain;
  const report = { batch: book.batch, day: s.day, leg: book.current.leg, kind, actor, quantity, shipName };
  book.reports.unshift(report);
  book.reports.length = Math.min(book.reports.length, REPORTS_KEPT);
  if (book.watchedBatch === book.batch) {
    book.watchedReports.unshift(report);
    book.watchedReports.length = Math.min(book.watchedReports.length, REPORTS_KEPT);
  }
  if (inBelt(s)) s.log(describeReport(report));
}

function describeReport(report) {
  const { leg, kind, actor, quantity } = report;
  const { cargo, from, to } = CHAIN.legs[leg];
  const carrier = actor === 'player' ? 'Your ship' : actor === 'fleet' ? report.shipName ?? 'Your fleet ship' : CHAIN.carrier;
  if (kind === 'passed') return `You passed the ${cargo} shipment to ${CHAIN.carrier}.`;
  if (kind === 'expired') return `The ${cargo} tender expired. ${CHAIN.carrier} took the job.`;
  if (kind === 'abandoned') return `The broker booked a replacement ${cargo} load with ${CHAIN.carrier} after you withdrew.`;
  if (kind === 'dispatch') return `${carrier} left ${short(from)} for ${short(to)} with ${quantity} units of ${cargo}.`;
  const fallout = leg === 'ore' ? 'Tern had no ore from this batch to roll into plates.' : 'Bellows put the yard order back in the queue.';
  if (kind === 'blocked') return `${carrier} lost its pickup window on the closed lane to ${short(to)}. ${fallout}`;
  if (kind === 'failure') return `${carrier} failed to deliver the ${cargo} to ${short(to)}. ${fallout}`;
  if (kind === 'refined') return `Tern Kilns rolled ${quantity} plates from the delivered ore and opened the Bellows tender.`;
  if (kind === 'yard') return `Bellows filled ${quantity} of ${maxPlates} plate slots for the yard order and released ${quantity * CHAIN.partsPerPlate} machine parts to the local market.`;
  const partial = kind.endsWith('partial') ? ' as a partial load' : '';
  const late = kind.startsWith('late') ? ' after the deadline' : '';
  return `${carrier} delivered ${quantity} units of ${cargo} to ${short(to)}${partial}${late}.`;
}

function dispatchCarrier(s) {
  const current = s.supplyChain.current;
  const { from, to } = CHAIN.legs[current.leg];
  if (!Reach.laneOpen(s, from, to)) return false;
  current.phase = 'carrier';
  current.readyDay = s.day + travelDays(current.leg) + Reach.travelDelay(s, from, to);
  current.waitUntil = null;
  addReport(s, 'dispatch', 'carrier');
  return true;
}

function handoff(s, reason) {
  const current = s.supplyChain.current;
  Object.assign(current, { phase: 'waiting', waitUntil: s.day + CHAIN.blockedPickupDays, entryId: null, regular: false });
  addReport(s, reason, 'carrier');
  dispatchCarrier(s);
}

export function passChainOffer(s, id) {
  const offer = chainOffer(s);
  if (!offer || offer.id !== id) return { ok: false, message: 'That Cinder tender has already moved on.' };
  watchBatch(s.supplyChain);
  handoff(s, 'passed');
  return { ok: true, message: s.supplyChain.current.phase === 'carrier'
    ? `${CHAIN.carrier} took the load. Follow the shipment on the Cinder Belt chart.`
    : `${CHAIN.carrier} took the booking and is waiting on the closed lane.` };
}

export function seizeChain(s){
  const cur=s.supplyChain.current;
  if(cur?.leg!=='ore'||cur.phase!=='carrier'||cur.readyDay<=s.day)return false;
  settle(s,'carrier','FAILURE');return true;
}

function closeBatch(s) {
  s.supplyChain.current = null;
  s.supplyChain.nextDay = s.day + CHAIN.restDays;
}

function settle(s, actor, outcome, shipName = null) {
  const book = s.supplyChain;
  const current = book.current;
  const partial = outcome === 'PARTIAL';
  const delivered = outcome === 'FAILURE' ? 0 : partial ? Math.max(1, Math.floor(current.quantity / 2)) : current.quantity;
  const late = s.day > current.dueDay;
  const kind = !delivered ? 'failure' : late ? (partial ? 'late-partial' : 'late') : partial ? 'partial' : 'success';
  addReport(s, kind, actor, delivered, shipName);
  if (!delivered) { closeBatch(s); return; }
  if (actor === 'carrier') book.carrierDeliveries += 1;
  else book.playerDeliveries += 1;
  if (current.regular) {
    book.oreRouteDeliveries += 1;
    book.firstOreRouteDeliveryDay ??= s.day;
  }
  if (current.leg === 'ore' && delivered >= CHAIN.orePerPlate) {
    Object.assign(current, { phase: 'processing', quantity: delivered, readyDay: s.day + CHAIN.smeltDays, waitUntil: null, entryId: null, regular: false });
    return;
  }
  if (current.leg === 'plates') {
    if (delivered === maxPlates) book.yardOrdersFilled += 1;
    receiveStock(s, CHAIN.legs.plates.to, 'parts', delivered * CHAIN.partsPerPlate);
    if (actor === 'player') see(s, CHAIN.legs.plates.to);
    addReport(s, 'yard', null, delivered);
  }
  closeBatch(s);
}

export function finishChainContract(s, contract, result, { abandoned = false, entry = null } = {}) {
  const book = s.supplyChain;
  const current = book.current;
  if (current?.phase !== (entry ? 'fleet' : 'player') || current.entryId !== (entry?.id ?? null) || contract.id !== manifestId(book.batch, current.leg)) return;
  if (abandoned) { handoff(s, 'abandoned'); return; }
  if (result !== 'FAILURE' && s.day > current.dueDay) {
    s.company.cash -= CHAIN.lateFee;
    s.trackFinance({ fees: CHAIN.lateFee });
    if (entry) entry.totals.costs += CHAIN.lateFee;
    s.log(`The Bellows cooperative charged ${formatTallies(CHAIN.lateFee)} for the late Cinder shipment.`);
  }
  settle(s, entry ? 'fleet' : 'player', result, entry?.ship.name);
}

export function runSupplyChainDay(s) {
  const book = s.supplyChain;
  const current = book.current;
  if (!current) {
    if (s.day >= book.nextDay) {
      book.batch += 1;
      book.nextDay = null;
      book.current = newOffer(s.day, 'ore', CHAIN.oreUnits);
      if (inBelt(s)) s.say('Ember Wells posted another ore load on the Cinder Belt chart.');
    }
    return;
  }
  if (current.phase === 'offer' && s.day >= current.claimBy) handoff(s, 'expired');
  else if (current.phase === 'waiting' && !dispatchCarrier(s) && s.day >= current.waitUntil) {
    addReport(s, 'blocked', 'carrier', 0);
    closeBatch(s);
  } else if (current.phase === 'carrier' && s.day >= current.readyDay) settle(s, 'carrier', 'SUCCESS');
  else if (current.phase === 'processing' && s.day >= current.readyDay) {
    const plates = Math.floor(current.quantity / CHAIN.orePerPlate);
    addReport(s, 'refined', null, plates);
    book.current = newOffer(s.day, 'plates', plates);
    if (inBelt(s)) s.say('Tern Kilns posted the plate shipment to Bellows on the Cinder Belt chart.');
  }
}

export function supplyChainView(s) {
  const { current, nextDay, batch, reports, watchedBatch, watchedReports, yardOrdersFilled } = s.supplyChain;
  const offer = chainOffer(s);
  const viewRows = (items) => items.map((report) => ({ day: report.day, batch: report.batch, text: describeReport(report) }));
  const departure = current?.phase === 'carrier' && reports.find((report) => report.batch === batch && report.leg === current.leg && report.kind === 'dispatch' && report.actor === 'carrier');
  const carrierProgress = departure ? Math.min(0.96, (s.day - departure.day + 0.25) / Math.max(1, current.readyDay - departure.day)) : null;
  return {
    current: current ? { ...CHAIN.legs[current.leg], ...current, shipName: assignedShip(s, current)?.name ?? null } : null,
    offer: offer ? { contract: offer, quote: s.getContractQuote(offer) } : null,
    nextDay, batch, yardOrdersFilled, watchedBatch, carrierProgress,
    reports: viewRows(reports),
    watchedReports: watchedBatch !== batch ? viewRows(watchedReports) : []
  };
}

export function chainProblems(s) {
  const book = s.supplyChain;
  if (!book || !count(book.batch)) return ['Missing Cinder supply chain'];
  const { current, nextDay, reports, watchedReports, watchedBatch } = book;
  const problems = [];
  if (current ? nextDay !== null : !count(nextDay)) problems.push('Cinder chain is missing its next step');
  if (current && (!validLeg(current.leg) || !phases.includes(current.phase) || !count(current.quantity, maxUnits(current.leg)))) {
    problems.push('Cinder shipment has an invalid phase or cargo amount');
  }
  if (reports.length > REPORTS_KEPT || watchedReports.length > REPORTS_KEPT
    || watchedReports.some((report) => report.batch !== watchedBatch)) problems.push('Cinder shipment history is inconsistent');
  if ((book.oreRouteEntryId !== null && (book.oreRouteEntryId === s.serviceBook.active?.entryId
    || !s.fleet.some((entry) => onOreRoute(s, entry)))) || (current?.regular && (current.phase !== 'fleet' || current.leg !== 'ore'))
    || book.oreRouteDeliveries > Math.min(book.batch, book.playerDeliveries)
    || Boolean(book.firstOreRouteDeliveryDay) !== (book.oreRouteDeliveries > 0)) problems.push('Cinder ore route is inconsistent');
  const assigned = assignedShip(s, current);
  const carriers = [s.ship, ...s.fleet.map((entry) => entry.ship)].filter((ship) => isChainContract(ship.activeContract));
  if (['player', 'fleet'].includes(current?.phase) ? !assigned || carriers.length !== 1 || !matchesVoyage(assigned, book) : carriers.length) {
    problems.push('Cinder manifest does not match the assigned voyage');
  }
  return problems;
}
