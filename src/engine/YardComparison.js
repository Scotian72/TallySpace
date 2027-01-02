import { TASK_FLEET_RULES, operatorHullLimit } from '../data/fleetCommand.js';
import {renewal} from './Solvency.js';
import { operatingView, historyView } from './OperatingAccounts.js';
import * as Watches from './ShipCompanies.js';
// Compare today's posted work using a new crew and an empty hold. The quote
// never generates an offer, buys fittings, reserves cargo or moves a real ship.
import { CONTRACT_TYPES } from '../data/rules.js';
import { FRAMES, SHIP_CLASSES, SHIPYARD_RULES } from '../data/shipyard.js';
import { laneDays, systemById } from '../data/systems.js';
import { companyCanPost } from './CompanyMarket.js';
import { survivorHireBlocker } from './Characters.js';
import { cashProjection } from './CashPlan.js';
import { commandReadiness } from './CrewCareer.js';
import { plotCourse } from './Course.js';
import CrewMember from './CrewMember.js';
import { HIRED_ESCORT_BONUS, yardTenders } from './Demand.js';
import { fleetLaneOpen, fleetView, quoteFleetShip, yardDutyBlocker } from './Fleet.js';
import { miningDronesReady, storePrices } from './FlightEquipment.js';
import { gateBlocker } from './Regions.js';
import { travelDelay } from './Reach.js';
import { buildShip, designPrice, designStats, normalizeDesign } from './ShipBuilder.js';
import { designYardBlocker, getShipMarket, hullClearance } from './Shipyard.js';
import { quote as boardFunding } from './BoardFunds.js';
import { reservedFor } from './Trade.js';

function localOffers(s, port) {
  const board = s.contractBoard.contracts
    .filter((contract) => contract.origin === port && contract.expiryDay >= s.day && companyCanPost(s, contract.companyId, contract.type))
    .map((contract) => ({ contract, source: 'Public contract board', hire: 0 }));
  return [...board, ...yardTenders(s, port)];
}

function quoteCrew(s, ship, contract, wage, roster) {
  const count = Math.max(ship.minCrew, Math.min(contract.requiredCrewMinimum ?? 1, ship.maxCrew));
  const crew = roster ?? Array.from({ length: count }, (_, index) => new CrewMember({
    name: index === 0 ? 'Captain' : `Crew ${index + 1}`, wage, fatigue: 0,
    attributes: { command: index === 0 ? 60 : 55, navigation: 55, engineering: 55, tactical: 55, medicine: 55 }
  }));
  if (Watches.complement(ship)) ship.hands = { ...Watches.complement(ship), morale: 75 };
  ship.captain = crew[0];
  ship.crewCount = crew.length;
  const view = fleetView(s, { id: 'yard-preview', ship, crew });
  view.market = { ...s.market, hold: {} };
  return view;
}

function returnCourse(view, origin, destination) {
  const { ship } = view;
  const canUseLane = (from, to) => fleetLaneOpen(view, ship, from, to)
    && view.getVoyageFuel(view.getVoyageDays(laneDays(systemById[from], systemById[to]))
      + travelDelay(view, from, to)) <= view.getFuelCapacity();
  ship.location = destination;
  const course = plotCourse(view, origin, canUseLane);
  ship.location = origin;
  return course;
}

function evaluate(s, candidate, offer, wage, roster) {
  const { contract, hire } = offer;
  const { origin, destination } = contract;
  const model = buildShip({ ...candidate, location: origin, day: s.day });
  const view = quoteCrew(s, model, contract, wage, roster);
  const finance = quoteFleetShip(s, { price: candidate.value });
  const row = { name: candidate.name, design:model.design, price: candidate.value, crew: model.crewCount, dailyPay: view.dailyWages + Watches.wages(model),
    finance: { down: finance.downPayment, weekly: finance.weeklyPayment,
      addedWeekly: Math.max(0, finance.weeklyPayment - finance.currentWeekly), blocker: finance.financeBlocker } };
  const load = reservedFor(view, contract);
  const block = (blocker) => ({ ...row, blocker });
  const blocker = (roster && roster.length < model.minCrew ? `Needs ${model.minCrew} fit crew. ${roster.length} can be staffed here.` : null)
    ?? candidate.blocker ?? offer.blocker
    ?? hullClearance(s, candidate.design)
    ?? (boardFunding(s, contract, view)?.blocked ? 'This sponsor cannot reserve the payout for this hull.' : null)
    ?? (CONTRACT_TYPES[contract.type]?.illegal ? 'Company captains do not take shadow jobs.' : null)
    ?? (load > view.getCargoCapacity() ? `Needs ${load} cargo spaces. This fit has ${view.getCargoCapacity()}.` : null)
    ?? view.getContractFitBlocker(contract)
    ?? gateBlocker(view, origin, destination);
  if (blocker) return block(blocker);
  if (!fleetLaneOpen(view, model, origin, destination)) return block('No open serviced lane to the destination.');

  const paidJob = hire ? { ...contract, successAdj: (contract.successAdj ?? 0) + HIRED_ESCORT_BONUS } : contract;
  const out = view.getContractEconomics(paidJob);
  if (out.provisions?.blocker) return block(out.provisions.blocker);
  if (out.fuel > view.getFuelCapacity()) return block(`Needs ${out.fuel} fuel outbound. The tank holds ${view.getFuelCapacity()}.`);

  const back = returnCourse(view, origin, destination);
  if (!back.ok) return block('No open, fuel-feasible return route.');
  const days = out.days + back.days + 1;
  const messReturn = Watches.rationEstimate(s, model, days) - Watches.rationEstimate(s, model, out.days);
  const costs = {
    outboundFuel: out.fuelCost,
    returnFuel: back.legs.reduce((sum, leg, index) => sum + leg.fuel * s.fuelPriceAt(index === 0 && out.provisions ? origin : leg.from), 0),
    payroll: row.dailyPay * days,
    tolls: out.toll + back.toll,
    berths: s.getFleetDockFee(origin) + back.legs.reduce((sum, leg) => sum + s.getFleetDockFee(leg.from), 0),
    escort: hire,
    supplies: messReturn + out.provisionCost + (miningDronesReady(model, contract) ? storePrices.drones : 0)
  };
  const expenses = Object.values(costs).reduce((sum, amount) => sum + amount, 0);
  const returnExpenses = messReturn + costs.returnFuel + back.toll + row.dailyPay * (back.days + 1) + costs.berths - s.getFleetDockFee(origin);
  const operatingNet = out.expected - expenses;
  const dailyNet = Math.round(operatingNet / days);
  const delayedNet = operatingNet - 2 * (row.dailyPay + s.getFleetDockFee(destination))
    - Math.round((costs.outboundFuel + costs.returnFuel) * 0.25);
  return { ...row, blocker: null, out, back, days, costs, expenses, returnExpenses, operatingNet, successNet: out.payout - expenses,
    dailyNet, delayedNet, paybackTrips: operatingNet > 0 ? Math.ceil(row.price / operatingNet) : null,
    financedNet: operatingNet - Math.round(row.finance.addedWeekly * days / 7) };
}

export function yardComparison(s, { design, alternate, selection, contractId } = {}) {
  const port = s.ship.location;
  if (s.ship.travelPlan || !s.hasShipyard(port)) return null;
  const offers = localOffers(s, port);
  const offer = offers.find(({ contract }) => contract.id === contractId) ?? offers[0];
  const market = getShipMarket(s).filter(({ classId }) => Object.hasOwn(SHIP_CLASSES, classId));
  const presets = Object.entries(SHIP_CLASSES).filter(([, spec]) => !designYardBlocker(spec.design, port, s));
  const used = market.find(({ id }) => id === selection);
  const preset = presets.find(([id]) => id === selection) ?? presets.find(([id]) => id === 'kestrel');
  const compareTo = used?.id ?? (selection === 'pinned' && alternate ? 'pinned' : preset?.[0]);
  const wages = s.company.availableCrew.filter(({ isFit }) => isFit).map(({ wage }) => wage).sort((a, b) => a - b);
  const wage = wages[Math.floor(wages.length / 2)] ?? 180;
  const quoteNew = (fit, name) => ({ design: fit, name, value: designPrice(fit), blocker: designYardBlocker(fit, port, s) });
  const draft = normalizeDesign(design);
  const other = compareTo === 'pinned' ? quoteNew(alternate.design, alternate.name)
    : used ? { ...used, design: SHIP_CLASSES[used.classId].design, value: used.price }
    : preset ? quoteNew(preset[1].design, preset[1].name) : null;
  return { offers, offer, wage, compareTo, presets, market,
    quotes: offer ? [quoteNew(draft, 'Current design · ' + FRAMES[draft.frame].name), other].filter(Boolean)
      .map((candidate) => evaluate(s, candidate, offer, wage)) : [] };
}

const berthDays = 14;
const reviewDays = 28;
const commandScore = (person) => person.effectiveSkill('command') + (commandReadiness(person).ready ? 25 : 0);

function localStaff(s, model) {
  const donors = [{ id: 'flagship', ship: s.ship, crew: s.company.crew },
    ...s.fleet.filter((entry) => !yardDutyBlocker(s, entry))];
  const transferable = donors.flatMap(({ id, ship, crew }) => {
    if (ship.travelPlan || ship.activeContract || ship.location !== model.location || ship.yardWork) return [];
    const fit = crew.filter(({ isFit }) => isFit).length;
    return crew.filter((person) => person !== ship.captain && !person.isFounder && person.isFit
      && !person.leavingForPay && !person.safetyNoticeDay)
      .sort((a, b) => commandScore(b) - commandScore(a))
      .slice(0, Math.max(0, fit - (ship.minCrew ?? 1)))
      .map((person) => ({ person, source: ship.name, hired: false, currentPay: s.crewDailyPay(person, id === 'flagship' ? null : s.getFleetShip(id)) }));
  });
  const applicants = s.recruitSystem === model.location ? s.company.availableCrew : [];
  const hires = applicants.filter((person) => person.isFit && !survivorHireBlocker(s, person))
    .map((person) => ({ person, source: 'Local applicant', hired: true, currentPay: 0 }));
  const workers = [...transferable, ...hires].slice(0, model.minCrew)
    .sort((a, b) => commandScore(b.person) - commandScore(a.person));
  const roster = workers.map(({ person }) => Object.assign(Object.create(Object.getPrototypeOf(person)), person, { post: null }));
  const view = quoteCrew(s, model, {}, 0, roster);
  const signing = roster.reduce((total, person, i) => total + (workers[i].hired ? view.crewDailyPay(person) : 0), 0);
  return { roster, workers: workers.map(({ person, source }, index) => ({ name: person.name, source, captain: index === 0,
    ready: commandReadiness(person).ready })), signing: signing + 2 * Watches.wages(model), missing: model.minCrew - roster.length, crew: model.minCrew,
    pay: view.dailyWages + Watches.wages(model), existingPay: workers.reduce((total, row) => total + row.currentPay, 0) };
}

// Gross payroll follows the hull. Existing workers transfer their wages
// from another ship, so only their pay change counts against new cash.
export function usedWatch(s, listing) {
  const model = buildShip({...listing,design:SHIP_CLASSES[listing.classId].design,
    value:listing.price,location:s.ship.location,day:s.day});
  const staff = localStaff(s,model);
  const estimate = Math.max(180,s.payScales?.crew ?? 0);
  const pay = staff.pay + staff.missing*estimate;
  const berth = s.getFleetDockFee(s.ship.location);
  const extra = (pay-staff.existingPay+berth)*reviewDays + staff.signing;
  // Stress test two quiet billing periods. Hold the first uninsured
  // service in reserve even though the new owner has two years of cover.
  const stress=expansionStress(s,listing,model,staff,pay,berth,estimate);
  return {stress,missing:staff.missing, pay, days:reviewDays, berth, extra,
    cashLeft:cashProjection(s,reviewDays).closingCash-listing.price-extra};
}

function expansionStress(s,listing,model,staff,pay,berth,estimate){
  const wait=listing.wait??0;
  const forecast=cashProjection(s,56+wait), q=quoteFleetShip(s,{price:listing.value??listing.price,paid:listing.paid??0});
  const charter=!s.fleetCommand.chartered && s.fleet.length+1>=operatorHullLimit(false)
    ? TASK_FLEET_RULES.charterPrice : 0;
  const service=renewal({...model,acquiredDay:s.day},Math.ceil((s.day+730)/28)*28);
  const contingency=Math.ceil(q.price*Math.max(0,100-(listing.condition??100))/200);
  const claims=s.getWageArrears().total;
  const idle=pay-staff.existingPay+berth;
  const held=charter+service+contingency+claims+staff.signing+staff.missing*estimate;
  const cash=forecast.closingCash-56*idle-held-q.due;
  const first=q.owed?Math.max(s.day+wait+1,s.loan.nextDueDay):s.day+wait+14;
  const payments=forecast.rows.slice(wait).reduce((n,row)=>n+row.loan,0);
  const financed=cash+q.principal+payments-q.weeklyPayment*forecast.rows.filter(r=>r.day>=first&&(r.day-first)%7===0).length;
  const recent=s.fleet.map(e=>historyView(e.ship,s.day)?.periods?.slice(0,2)??[]);
  const losing=recent.filter(rows=>rows.length===2 && rows.every(r=>r.days===30&&r.net<0)).length;
  const short=s.fleet.filter(e=>!e.ship.laidUp&&(!e.ship.captain||e.crew.length<e.ship.minCrew)).length;
  const warning=claims?'Clear back pay first':short?'Fill existing watches':staff.missing?'Recruit before buying':
    losing && losing*2>=s.fleet.length?'Review losses on existing ships':null;
  return {cash,financed,warning,losing,short,service,contingency,claims,charter,
    existing:forecast.total,daily:Math.ceil(pay+berth+service/28),signing:held-claims-charter-service-contingency};
}

function financialOutlook(s, candidate, staff, quote, wait, berth, charter) {
  const base = cashProjection(s, wait + berthDays);
  const projected = wait ? base.rows[wait - 1].cash : s.company.cash;
  const firstBill = quote.owed > 0 ? Math.max(s.day + wait + 1, s.loan.nextDueDay) : s.day + wait + 14;
  const idle = staff.pay - staff.existingPay + berth;
  function mode(financed) {
    const upfront = financed ? quote.downPayment : quote.due;
    const changesLoan = financed && quote.principal > 0;
    const addedWeekly = changesLoan ? quote.weeklyPayment - quote.currentWeekly : 0;
    const missingPay = staff.unfilledPay;
    let cash = projected - upfront - staff.signing - missingPay - charter;
    const onDelivery = cash;
    let firstGap = cash < 0 ? s.day + wait : null;
    for (const row of base.rows.slice(wait)) {
      const ordinary = row.wages + row.dockFees + row.rent + (row.station ?? 0) + (row.service ?? 0);
      const addedBill = row.day >= firstBill && (row.day - firstBill) % 7 === 0;
      cash -= ordinary + idle + missingPay + (changesLoan ? (addedBill ? quote.weeklyPayment : 0) : row.loan);
      if (cash < 0) firstGap ??= row.day;
    }
    const deposit = candidate.deposit ?? 0;
    const blocker = candidate.blocker ?? (financed ? quote.financeBlocker : quote.outrightBlocker)
      ?? (deposit > s.company.cash ? 'The yard deposit exceeds today’s cash.' : null);
    return { upfront, onDelivery, closing: cash, firstGap, addedWeekly, blocker,
      standby: Math.round((idle + missingPay) * 7 + addedWeekly) };
  }
  return { financed: mode(true), cash: mode(false) };
}

export function fleetAcquisition(s, { design, selection } = {}) {
  const port = s.ship.location;
  if (s.ship.travelPlan || !s.hasShipyard(port)) return null;
  const draft = normalizeDesign(design);
  const draftStats = designStats(draft);
  const plan = { id: 'new-design', name: 'Current design · ' + FRAMES[draft.frame].name, design: draft, value: draftStats.price,
    deposit: Math.round(draftStats.price * SHIPYARD_RULES.orderDeposit), wait: s.yardSupply(draftStats).days,
    blocker: designYardBlocker(draft, port, s) ?? (s.shipOrder ? 'The yard already has an order in the book.' : null) };
  const market = getShipMarket(s).flatMap((listing) => {
    const cls = SHIP_CLASSES[listing.classId];
    return cls ? [{ ...listing, design: cls.design, value: listing.price, wait: 0, blocker: hullClearance(s, cls.design) }] : [];
  });
  const order = s.shipOrder?.yard === port ? s.shipOrder : null;
  const ordered = order ? [{ ...order, id: 'ordered', value: order.price, paid: order.deposit, wait: Math.max(0, order.readyDay - s.day), deposit: 0 }] : [];
  const candidates = [...market, ...ordered, plan];
  const candidate = candidates.find(({ id }) => id === selection) ?? candidates[0];
  const model = buildShip({ ...candidate, location: port, day: s.day });
  const quote = quoteFleetShip(s, { price: candidate.value, paid: candidate.paid ?? 0 });
  const berth = s.getFleetDockFee(port);
  const { roster, ...staff } = localStaff(s, model);
  const offers = localOffers(s, port).filter(({ contract }) => !CONTRACT_TYPES[contract.type]?.illegal);
  // One-off tenders need an earned assignment before a second hull can rely on them.
  const listed = offers.filter(({ source }) => source === 'Public contract board');
  const feasible = listed.map((offer) => ({ offer, quote: evaluate(s, candidate, offer, 0, roster) }))
    .filter(({ quote: q }) => !q.blocker);
  const byProfit = (a, b) => b.quote.operatingNet / b.quote.days - a.quote.operatingNet / a.quote.days;
  const profitable = feasible.filter(({ quote: q }) => q.operatingNet > 0).sort(byProfit);
  const best = profitable[0];
  const fit = { posted: listed.length, eligible: feasible.length, profitable: profitable.length,
    otherTenders: offers.length - listed.length, best: best ? { type: best.offer.contract.type, to: best.offer.contract.destination,
      expires: best.offer.contract.expiryDay, margin: best.quote.operatingNet, days: best.quote.days } : null };
  staff.unfilledPay = staff.missing * Math.max(180, s.payScales?.crew ?? 0);
  const charter = !s.fleetCommand.chartered && s.fleet.length + 1 >= TASK_FLEET_RULES.basicHullLimit
    ? TASK_FLEET_RULES.charterPrice : 0;
  const budget = financialOutlook(s, candidate, staff, quote, candidate.wait, berth, charter);
  const berthBurn = staff.pay + staff.unfilledPay + berth;
  // The keep case projects fixed bills only, so a single speculative trip
  // never becomes a month of imaginary repeat bookings.
  const recent = [s.ship, ...s.fleet.map(e => e.ship)].map(ship => operatingView(ship, s.day));
  const watch = Watches.complement(model);
  const comparison = {
    keep: cashProjection(s, candidate.wait + berthDays).closingCash,
    charter, reputation: TASK_FLEET_RULES.charterReputation,
    recent: recent.reduce((n, r) => n + r.net, 0),
    losing: recent.filter(r => r.net < 0).length,
    support: watch ? watch.service + watch.deck : 0,
    supportPay: Watches.wages(model),
    trip: best ? best.quote.delayedNet : null
  };
  const idleDays = (mode) => {
    if (!fit.best) return null;
    const financing = mode.addedWeekly * reviewDays / 7;
    const goodDays = Math.ceil((reviewDays * berthBurn + financing) / (berthBurn + fit.best.margin / fit.best.days));
    return goodDays > reviewDays ? null : reviewDays - Math.max(0, goodDays);
  };
  return { candidates: candidates.map(({ id, name, value }) => ({ id, name, value })), selection: candidate.id, port,
    readyDay: s.day + candidate.wait, deposit: candidate.deposit ?? 0, wait: candidate.wait, name: candidate.name, staff, fit, berth, budget, berthDays, reviewDays,
    stress:expansionStress(s,candidate,model,staff,staff.pay+staff.unfilledPay,berth,Math.max(180,s.payScales?.crew??0)),
    comparison, idleCash: idleDays(budget.cash), idleFinanced: idleDays(budget.financed) };
}
