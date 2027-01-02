import {supportsPoweredEquipment as habitatPower} from './ShipPower.js';
import { heard, live, shipReport } from './Dispatches.js';
import { normalizeDesign } from './ShipBuilder.js';
import * as Watches from './ShipCompanies.js';
import { protectedDays } from '../data/fieldEquipment.js';
// The fleet: ships beyond your own. You fly the flagship (s.ship). Each fleet
// ship (an entry in s.fleet) has a hired captain who finds work, buys fuel and
// repairs on the company account and follows your standing orders. Fleet ships
// play by the same rules as yours: contract odds, pay, fuel, wear and crew
// morale all come from the GameSession methods, run against the fleet ship.
import * as BoardFunds from './BoardFunds.js';
import { companyCanPost } from './CompanyMarket.js';
import { concern, objectToJob, reconcile } from './CrewRequests.js';
import * as Duty from './AccordDuty.js';
import { localReview, sendDebrief, safetyBlocker, safetyUpdate, safetyUpdateLines } from './CrewSafety.js';
import { noteJobMoment, rememberJob } from './CrewJobMemory.js';
import { recordCrewRelations } from './CrewRelations.js';
import { fitRepair } from './Industry.js';
import { formatTallies } from '../currency.js';
import { boardingKit } from './BoardingArmory.js';
import { recordTugCost } from './TugOperations.js';
import { recordSalvageCost, recordSalvageSale, salvageBuyerBlocker, validSalvageAccount } from './SalvageCompany.js';
import { loadDisabled } from './TowCombat.js';
import { recordSide } from './SalvageDesk.js';
import Ship from './Ship.js';
import { bookWorkSettlement, loadOperations, recordOperations } from './OperatingAccounts.js';
import RNG from './RNG.js';
import { FOCUS_OPTIONS, focusAccepts, focusLabel, focusOptionsFor, focusTypes } from '../data/companyWork.js';
import { loadUtilization, noteSuitableOffer } from './FleetUtilization.js';
import { assignmentCrew } from './AssignmentCrew.js';
import { consumeVoyageStores, loadProvisionOrder, provisionNote, provisionQuote, restoreVoyageStores } from './VoyageStores.js';
import { fleetBerth, restoreHullService, scheduleRepairs, serviceBlocker } from './HullLifecycle.js';
import { HULL_SERVICE } from '../data/shipOperations.js';
import { createLoan, amortizedWeeklyPayment } from './Loan.js';
import { modValue, personalEffects } from './Modifiers.js';
import { ageWearMultiplier, averageCondition, buildShip, tradeInValue, sanitizeShipName } from './ShipBuilder.js';
import { miningDronesReady, useMiningDrones } from './FlightEquipment.js';
import { getYardBlocker, getShipMarket, hullClearance } from './Shipyard.js';
import { CONTRACT_TYPES, CONTRACT_ADVANCE_SHARE, DIFFICULTIES } from '../data/rules.js';
import { FLEET_RULES as F, SHIPYARD_RULES as R, SHIP_CLASSES } from '../data/shipyard.js';
import { systemById, laneDays } from '../data/systems.js';
import { maybeFleetCall, handleResignation, pruneFollowUps, captainRecord } from './FleetCalls.js';
import { advanceCaptainAuthority, loadAuthorityReview } from './CaptainAuthority.js';
import { order as relocate } from './Expansion.js';
import * as Mill from './MillDuty.js';
import * as Apprentice from './Apprentice.js';
import { closeLot, isMillDelivery } from './Processing.js';
import { reserveBalance } from './CashPlan.js';
import { runDevelopmentShip } from './CompanyDevelopment.js';
import { haulCost, haulFor, runHaul, feedOutpostCrew, runOutpostShip, supplyPassage } from './FrontierOutpost.js';
import * as FrontierFreight from './FrontierFreight.js';
import { recordShip as recordOutpostShipCost } from './FrontierAccounts.js';
import * as CrewCareer from './CrewCareer.js';
import { recordSurveyJob } from './SurveyCharts.js';
import * as Deep from './DeepSurveys.js';
import * as SurveyExpeditions from './SurveyExpeditions.js';
import { lanePlaces } from './Course.js';
import * as Reach from './Reach.js';
import * as Factions from './Factions.js';
import * as Regions from './Regions.js';
import * as Officers from './Officers.js';
import * as Characters from './Characters.js';
import * as Growth from './Growth.js';
import { titleCheck, auditTitle } from './Underworld.js';
import * as Work from './Work.js';
import * as ServiceRoutes from './ServiceRoutes.js';
import * as SupplyChain from './SupplyChain.js';
import * as Demand from './Demand.js';
import { RIVAL, REACH_RULES } from '../data/reach.js';
import { SERVICE_ROUTE } from '../data/serviceRoutes.js';
import { CINDER_CHAIN } from '../data/supplyChain.js';
import { CAPTAIN_SPENDING_LIMITS, COMMAND_AUTHORITY, DEFAULT_TRAINING_ODDS, DISPATCH_MODES, TRAINING_ODDS_FLOORS, operatorHullLimit } from '../data/fleetCommand.js';
import { dailyPay } from './Payroll.js';
import * as Debt from './DebtRecovery.js';
import { addWageDebt, updateWagePressure } from './WageArrears.js';
import { RECOVERY_PORTS } from '../data/debtRecovery.js';
import { detachLostShip, idleFormation } from './FleetCommand.js';
import * as Depots from './DepotJobs.js';
import { coldCargoBlocker, holdFree, holdUsed, recoverCargo } from './Trade.js';
import { hasEquipment } from './FittingMarket.js';
import * as Mining from './Mining.js';
import { recordWork } from './Industry.js';
import { arrival as raidArrival, closeManifest } from './SignalRaids.js';
import { fuelKnown, loadRelief, waitForRelief } from './FleetRelief.js';
import { maybeStealShip } from './ShipRecovery.js';
import { REGIONS } from '../data/regions.js';
import { smallCraftOf, canFlyContract } from '../data/smallCraft.js';
import { berthValue, clearSoldCraft, flightCrewBlocker, stowedCraft } from './Hangar.js';
import { isAirborne, wingDepartureBlocker, wingPostingBlocker } from './CarrierWing.js';
import { destinationAccess, notePort } from './Contacts.js';
import * as Returns from './ReturnBookings.js';
import CrewGenerator from './CrewGenerator.js';
import { reservedNames } from './CrewHiringBoard.js';
import { portDeparture, departureReason, moraleDeparture } from './CrewDepartures.js';
import * as Circuits from './FreightCircuits.js';
import { remotePatrol } from './RaidResponse.js';
import { checkIn, itineraryOrder, normalizeDispatch, pendingStops } from './DispatchItinerary.js';

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const deepCopy = (value) => JSON.parse(JSON.stringify(value));
const withArticle = (word) => `${/^[AEIOU]/i.test(word) ? 'an' : 'a'} ${word}`;

// Fleet captains won't take illegal work.
export { FOCUS_OPTIONS };
export const RISK_POLICIES = {
  careful: { label: 'Careful', minChance: 70, blurb: 'Only jobs with 70%+ odds.' },
  steady: { label: 'Steady', minChance: 55, blurb: 'Jobs with 55%+ odds.' },
  bold: { label: 'Bold', minChance: 35, blurb: 'Anything that pays, down to 35% odds.' }
};
export const STAFFING = {
  lean: { label: 'Minimum crew', blurb: 'The captain hires up to the minimum.' },
  full: { label: 'Full crew', blurb: 'The captain hires up to a full crew: better odds, bigger payroll.' },
  manual: { label: 'I hire', blurb: 'Nobody is hired unless you do it.' }
};
export const REPAIR_THRESHOLDS = [40, 50, 60, 70, 80];
export const CALL_POLICIES = {
  ask: { label: 'Radio me', blurb: 'The captain radios in hard decisions for you to make.' },
  captain: { label: 'Captain decides', blurb: 'The captain makes the call and reports back. Builds trust slowly.' }
};

export function defaultOrders() {
  return {
    focus: 'any', search: 'local', backload: 'focus', risk: 'steady', repairBelow: 60, staffing: 'lean', hold: false, sendTo: null, calls: 'ask',
    authority: 'independent', workRegion: null, dispatch: null, spendLimit: null,
    dismissals: 'owner', debrief: 'owner', minimumNet: 0,
    trainee: null, trainingOdds: DEFAULT_TRAINING_ODDS
  };
}

export function normalizeOrders(raw = {}) {
  const o = { ...defaultOrders(), ...raw };
  if (!['focus','allow','off'].includes(o.backload)) o.backload = 'focus';
  if (o.dismissals!=='captain') o.dismissals='owner';
  if (!['owner','listen','relief'].includes(o.debrief)) o.debrief='owner';
  if (![0,100,250,500,1000].includes(o.minimumNet)) o.minimumNet=0;
  Mill.normalize(o);
  if (!['civilian','broker'].includes(o.search)) o.search = 'local';
  if (!FOCUS_OPTIONS.includes(o.focus)) o.focus = 'any';
  if (!RISK_POLICIES[o.risk]) o.risk = 'steady';
  if (!REPAIR_THRESHOLDS.includes(o.repairBelow)) o.repairBelow = 60;
  if (!STAFFING[o.staffing]) o.staffing = 'lean';
  o.hold = Boolean(o.hold);
  if (o.sendTo && !systemById[o.sendTo]) o.sendTo = null;
  if (!CALL_POLICIES[o.calls]) o.calls = 'ask';
  if (!Object.hasOwn(COMMAND_AUTHORITY, o.authority)) o.authority = 'independent';
  if (!Object.hasOwn(REGIONS, o.workRegion)) o.workRegion = null;
  if (!CAPTAIN_SPENDING_LIMITS.includes(o.spendLimit)) o.spendLimit = null;
  o.dispatch = normalizeDispatch(o.dispatch, DISPATCH_MODES);
  if (typeof o.trainee !== 'string' || !o.trainee || Array.from(o.trainee).length > 48) o.trainee = null;
  if (!TRAINING_ODDS_FLOORS.includes(o.trainingOdds)) o.trainingOdds = DEFAULT_TRAINING_ODDS;
  return o;
}

// The session as seen from a fleet ship: same rules and company, but this
// ship and its crew. Read-only: every change goes through `s` directly.
export function fleetView(s, entry) {
  const view = Object.create(s);
  view.ship = entry.ship;
  view.company = Object.create(s.company);
  view.company.crew = entry.crew;
  view.fleetEntryId = entry.id;
  view.isFleetView = true;
  return view;
}

export const getFleetShip = (s, id) => s.fleet.find((e) => e.id === id) ?? null;
export const crewPay = (s, entry) => entry.crew.reduce((sum, crew) => sum + dailyPay(s, crew, entry.ship, entry.id), 0);
export const fleetWages = (s) => s.fleet.reduce((sum, entry) => sum + crewPay(s, entry), 0);
export const fleetDockFees = (s) => s.fleet.reduce((sum, e) => sum + (e.ship.travelPlan ? 0 : fleetBerth(s, e.ship)), 0);
export const fleetValue = (s) => s.fleet.reduce((sum, e) => sum + tradeInValue(e.ship, s.day)
  + (e.ship.hangar ? berthValue(fleetView(s, e)) : 0), 0);

export function newEntry(s, ship, preservedId = null) {
  s.fleetNextId = s.fleetNextId ?? 1;
  Object.assign(ship, { captain: null, crewCount: 0, activeContract: null, travelPlan: null, operationMode: 'NORMAL', jumps: ship.jumps ?? 0 });
  return {
    id: preservedId ?? `FS-${s.fleetNextId++}`,
    ship,
    crew: [],
    orders: defaultOrders(),
    idleDays: 0, lastSearchDay: null,
    successor: null,
    lastLeaveDay: 0,
    reports: [],
    jobOffers: [],
    dailySpend: { day: s.day, amount: 0 },
    rescue: null,
    lastRescueDay: null,
    totals: { income: 0, costs: 0 },
    quarterStart: { income: 0, costs: 0 },
    jobs: { succeeded: 0, partial: 0, failed: 0 },
    acquiredDay: s.day,
    lastCallDay: null,
    callHistory: [],
    authorityReview: null,
    holdUntil: 0
  };
}

export function addUnberthedShip(s, ship, preservedId, accounts) {
  const entry = newEntry(s, ship, getFleetShip(s, preservedId) ? null : preservedId);
  if (accounts) Object.assign(entry, deepCopy(accounts));
  Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
  s.fleet.push(entry);
  report(s, entry, `Unberthed from ${s.ship.name}. Holding alongside for a crew.`, false);
  return entry;
}

export function addPrizeShip(s, ship, fee, licensed) {
  s.company.cash -= fee;
  s.trackFinance({ otherExpense: fee });
  const label = licensed ? 'Registered a salvage prize' : 'Commissioned at an off-book dock';
  ship.historyLog = [`Day ${s.day}: ${label} at ${systemById[ship.location].short}.`];
  const entry = newEntry(s, ship);
  entry.orders.hold = true;
  s.fleet.push(entry);
  s.stats.shipsOwned = (s.stats.shipsOwned ?? 1) + 1;
  report(s, entry, label + '. Holding until staffed and repaired.', false);
  return entry;
}

export function report(s, entry, message, toLog = true) {
  entry.reports.unshift(`Day ${s.day}: ${message}`);
  if (entry.reports.length > F.reportsKept) entry.reports.length = F.reportsKept;
  if(toLog){
    const line=entry.ship.name+': '+message;
    if(s.comms?.enabled&&!s.readingDispatch)shipReport(s,entry.id,line,{kind:'Fleet',vessel:entry.id,sender:entry.ship.captain?.name??entry.ship.name});
    else s.log(line);
  }
}

export function spend(s, entry, amount, key, outpostField) {
  if (amount <= 0) return;
  s.company.cash -= amount;
  s.trackFinance({ [key]: amount });
  entry.totals.costs += amount;
  Duty.cost(s,entry,amount,key);
  haulCost(s,entry.id,amount);
  recordOutpostShipCost(s, entry.id, amount, outpostField);
  FrontierFreight.recordShipCost(s, entry.id, amount, outpostField);
  Circuits.recordCircuitCost(s, entry.id, amount);
  recordOperations(entry.ship, s.day, { costs: amount, category:key });
  s.recordTaskFleetCost(entry.id, amount);
  ServiceRoutes.recordFleetCost(s, entry, key, amount);
  Demand.recordFleetCost(s, entry, key, amount);
  Mining.recordFleetCost(s, entry, key, amount);
  SurveyExpeditions.recordCost(s, entry, amount);
  Deep.track(s,entry,amount,key);
  recordTugCost(s, entry, key, amount);
  recordSalvageCost(s, entry, key, amount);
  recordSide(s, entry.id, key, amount);
}

export function fundsToday(s, entry) {
  if (entry.orders.spendLimit === null) return Infinity;
  const used = entry.dailySpend.day === s.day ? entry.dailySpend.amount : 0;
  return Math.max(0, entry.orders.spendLimit - used);
}

export function operatingSpend(s, entry, amount, key, outpostField) {
  if (amount <= 0) return;
  if (entry.dailySpend.day !== s.day) entry.dailySpend = { day: s.day, amount: 0 };
  entry.dailySpend.amount += amount;
  spend(s, entry, amount, key, outpostField);
}

export function earn(s, entry, amount, scheduled = false) {
  if (amount <= 0) return;
  s.company.cash += amount;
  s.trackFinance({ income: amount });
  entry.totals.income += amount;
  recordSide(s, entry.id, 'income', amount);
  Mining.recordFleetCost(s, entry, 'income', amount);
  recordOperations(entry.ship, s.day, { income: amount });
  if (scheduled) ServiceRoutes.recordFreightReceipt(s, entry, amount);
}

function setCaptain(s, entry, c) {
  const previous = entry.ship.captain;
  entry.crew.forEach((m) => { m.setCaptainStatus(false); if (m !== c) delete m.resigning; });
  entry.ship.assignCaptain(c ?? null);
  if (!c) return;
  c.setCaptainStatus(true);
  c.post = null;
  if (entry.successor === c.name) entry.successor = null;
  if (entry.orders.trainee === c.name) entry.orders.trainee = null;
  const rec = captainRecord(c, s.day, entry.id);
  if (rec.shipId !== entry.id) { rec.shipId = entry.id; rec.since = s.day; }
  if (previous !== c) CrewCareer.recordPosting(s, c, entry.ship, 'Took command as ' + (CrewCareer.commandReadiness(c).ready ? 'qualified captain' : 'captain on trial'));
}

// The most senior fit hand takes command when the captain leaves.
export function promoteCaptain(s, entry) {
  const fit = entry.crew.filter((c) => c.isFit && !departureReason(c, s.day) && !isAirborne(entry.ship, c.name));
  if (!fit.length) { setCaptain(s, entry, null); return null; }
  const skill = smallCraftOf(entry.ship) ? 'navigation' : 'command';
  const score = (person) => person.effectiveSkill(skill) + (skill === 'command' && CrewCareer.commandReadiness(person).ready ? 12 : 0);
  const best = fit.find((person) => person.name === entry.successor) ?? fit.reduce((a, c) => (score(c) > score(a) ? c : a));
  setCaptain(s, entry, best);
  return best;
}

// Why a fleet ship can't take work right now, or null.
export function workBlocker(s, entry, staffing = false) {
  const { ship } = entry;
  if (s.isOver) return 'The company is closed.';
  if (ship.salvageDisabled) return 'Disabled on the lane. Arrange an emergency tow.';
  const wing = wingDepartureBlocker(ship);
  if (wing) return wing;
  if (serviceBlocker(ship)) return serviceBlocker(ship);
  const impound = Debt.impoundBlocker(s, entry.id, ship);
  if (impound) return impound;
  if (!ship.captain) return entry.crew.length ? 'No fit crew member to take command.' : 'Needs a captain.';
  const fit = entry.crew.filter((c) => c.isFit).length;
  if (!(staffing&&fit===entry.crew.length&&ship.minCrew<=ship.maxCrew)&&fit < (ship.minCrew ?? 1)) return `Needs ${ship.minCrew} fit crew (has ${fit}).`;
  if (ship.integrity < 20) return 'Hull below 20%: waiting for repairs.';
  return flightCrewBlocker(ship, entry.crew);
}

export const fleetLaneOpen = (s, ship, from, to) => !systemById[from]?.wild && !systemById[to]?.wild && Reach.laneOpen(s, from, to) && !smallCraftOf(ship);

export function chainFleetBlocker(s, entry, contract) {
  if (entry && s.getDevelopmentAssignment(entry.id)) return 'Release the project supplier first.';
  if (!entry) return 'That ship is no longer in the fleet.';
  if (s.getSurveyAssignment(entry.id)) return 'Recall the survey expedition first.';
  if (s.getMiningAssignment(entry.id)) return 'Release the mining assignment first.';
  if (s.taskFleetFor(entry.id)) return 'This ship is assigned to a fleet.';
  if (s.getOtherRegularDuty(entry.id)) return 'This ship is committed to a regular route.';
  return chainPickupBlocker(s, entry, contract);
}

function chainPickupBlocker(s, entry, contract) {
  const { ship } = entry;
  if(smallCraftOf(ship) && contract.destination!==ship.location)return 'Tier 1 craft need a carrier to leave this system.';
  if (!canFlyContract(ship, contract.type)) return 'This craft is designed for short local assignments.';
  if (ship.travelPlan || ship.activeContract) return 'The ship is already committed to a voyage.';
  if (ship.location !== contract.origin) return `Dock at ${systemById[contract.origin].name} to pick up the load.`;
  const blocker = workBlocker(s, entry);
  if (blocker) return blocker;
  const refusal = safetyBlocker(entry.crew, ship, contract, s.day);
  if (refusal) return refusal;
  if (!ship.captain.isFit || entry.crew.filter((crew) => crew.isFit).length < contract.requiredCrewMinimum) return 'Needs a fit captain and at least two fit crew.';
  if (!(ship.compartments.lifeSupport >= contract.requires.lifeSupport)) return 'Repair life support to at least 40%.';
  if ((entry.holdUntil ?? 0) > s.day) return `The ship is held until day ${entry.holdUntil}.`;
  if (!Reach.laneOpen(s, contract.origin, contract.destination)) return 'The pickup lane is closed.';
  const view = fleetView(s, entry);
  if (view.getCargoCapacity() < contract.cargoUnits) return `Needs room for ${contract.cargoUnits} cargo units.`;
  const days = view.voyageDaysFor(contract.destination, contract.durationDays);
  if (view.getVoyageFuel(days) > view.getFuelCapacity()) return 'The ship cannot carry enough fuel for this lane.';
  return null;
}

export function sendChainFreight(s, entry, contract) {
  const blocker = chainFleetBlocker(s, entry, contract);
  if (blocker) return { ok: false, message: blocker };
  if (!depart(s, entry, fleetView(s, entry), contract.destination, contract, contract.durationDays, null, { ownerApproved: true })) {
    return { ok: false, message: entry.crew.some(c=>c.objection)?'Review the safety objection under Crew → Requests.':'The captain could not fund fuel for the sailing.' };
  }
  SupplyChain.awardChainContract(s, entry);
  return { ok: true, message: `${entry.ship.name} took the Cinder shipment to ${systemById[contract.destination].name}.` };
}

export function oreRouteBlocker(s, entry) {
  if (!entry) return 'That ship is no longer in the fleet.';
  if(Duty.assigned(s,entry))return 'Release the exclusive supply assignment first.';
  if (s.supplyChain.oreRouteEntryId) return 'A fleet ship is already assigned to the ore run.';
  if (s.getDevelopmentAssignment(entry.id)) return 'Release the project supplier first.';
  if (s.getSurveyAssignment(entry.id)) return 'Recall the survey expedition first.';
  if (s.getMiningAssignment(entry.id)) return 'Release the mining assignment first.';
  if (s.taskFleetFor(entry.id)) return 'This ship is assigned to a fleet.';
  if (ServiceRoutes.routeAssignment(s, entry)) return 'This ship is committed to the Arclight Supply Run.';
  if (Demand.fleetAssignment(s, entry)) return 'This ship is committed to an earned supply lane.';
  if (s.getFreightCircuit(entry.id)) return 'Finish or recall its freight circuit first.';
  if (fleetView(s, entry).getCargoCapacity() < CINDER_CHAIN.oreUnits) return `Needs room for ${CINDER_CHAIN.oreUnits} cargo units.`;
  if (!entry.ship.captain) return 'Appoint a captain in the Fleet tab first.';
  const port = systemById[entry.ship.travelPlan?.to ?? entry.ship.location];
  if (port.region !== CINDER_CHAIN.region && !Regions.hasLicence(s)) return 'Buy a company transit licence to reach the Cinder Belt.';
  return null;
}

export function setOreRoute(s, entryId, assigned) {
  const entry = getFleetShip(s, entryId);
  if (!assigned) {
    if (!SupplyChain.onOreRoute(s, entry)) return s.say('That ship is no longer assigned to the ore run.', false);
    s.supplyChain.oreRouteEntryId = null;
    Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
    const next = entry.ship.travelPlan ? 'It will finish its current voyage, then hold at the destination.' : 'It will hold at its current port.';
    return s.say(`${entry.ship.name} has left the ${CINDER_CHAIN.oreRoute.name}. ${next}`);
  }
  const blocker = oreRouteBlocker(s, entry);
  if (blocker) return s.say(blocker, false);
  s.supplyChain.oreRouteEntryId = entry.id;
  Object.assign(entry.orders, { hold: false, sendTo: null, dispatch: null });
  const next = entry.ship.travelPlan ? 'The captain will finish the current voyage first.' : 'The captain will start on the next day.';
  return s.say(`${entry.ship.name} assigned to the ${CINDER_CHAIN.oreRoute.name}. ${next}`);
}

export function oreRouteStatus(s, entry, view = fleetView(s, entry)) {
  const { ship } = entry;
  const { ore } = CINDER_CHAIN.legs;
  if (ship.travelPlan) {
    const plan = ship.travelPlan;
    const current = s.supplyChain.current;
    const onRun = current?.regular && current.entryId === entry.id;
    const action = onRun ? `Hauling ${current.quantity} ore to ${systemById[ore.to].name}`
      : ship.activeContract ? `Finishing current job to ${systemById[plan.to].name}` : `Flying to ${systemById[plan.to].name}`;
    return { text: `${action} · ${plan.daysRemaining} day(s) to arrival.` };
  }
  const here = systemById[ship.location];
  const waiting = (reason) => ({ text: `At ${here.name}. ${reason}` });
  const blocked = workBlocker(s, entry);
  if (blocked) return waiting(blocked);
  if (entry.holdUntil > s.day) return waiting(`Held until day ${entry.holdUntil}.`);
  let job;
  if (here.id === ore.from) {
    const offer = SupplyChain.chainOffer(s);
    if (!offer || s.supplyChain.current.leg !== 'ore') {
      const next = s.supplyChain.nextDay;
      return waiting(next ? `Next ore tender opens on day ${next}.` : 'Waiting for the next ore tender.');
    }
    const blocker = chainPickupBlocker(s, entry, offer);
    if (blocker) return waiting(blocker);
    const chance = view.getSuccessChance(offer);
    const minimum = RISK_POLICIES[entry.orders.risk].minChance;
    if (chance < minimum) return waiting(`Delivery odds are ${chance}%. Your risk order requires ${minimum}%.`);
    job = { to: offer.destination, days: offer.durationDays, contract: { ...offer, payout: CINDER_CHAIN.oreRoute.pay } };
  } else {
    const to = nextHop(here.id, ore.from, (a, b) => Reach.laneOpen(s, a, b));
    if (!to) return waiting('No open course to Ember Wells.');
    job = { to, days: laneDays(here, systemById[to]), contract: null };
  }
  const tollNote = Regions.tollBlocker(s, here.id, job.to, ship);
  if (tollNote) return waiting(tollNote);
  const days = view.voyageDaysFor(job.to, job.days);
  const toll = Regions.tollFor(s, here.id, job.to, ship);
  const available = fundsToday(s, entry);
  const { required, units, price } = departureFuel(s, entry, view, days, available - toll);
  if (required > view.getFuelCapacity()) return waiting('The ship cannot carry enough fuel for the next lane.');
  if (toll > available || ship.fuel + units < required) return waiting('The captain’s spending limit cannot cover departure.');
  const cost = units * price + toll;
  if (cost > 0 && s.company.cash - cost < -DIFFICULTIES[s.difficulty].creditLimit) {
    return waiting('The company account cannot cover departure costs.');
  }
  return { ...job, text: `At ${here.name}. Next departure to ${systemById[job.to].name}${job.contract ? ' with ore' : ' for pickup'}.` };
}

export function fleetStatus(s, entry) {
  const impound = Debt.impoundBlocker(s, entry.id, entry.ship);
  if (impound) return { code: 'stuck', text: impound };
  if (serviceBlocker(entry.ship)) return { code: 'yard', text: serviceBlocker(entry.ship) };
  if (entry.ship.salvageDisabled) return { code: 'stuck', text: entry.ship.salvageDisabled.due
    ? `Disabled · emergency tow due day ${entry.ship.salvageDisabled.due}` : 'Disabled on the lane · needs an emergency tow' };
  if (entry.rescue&&!fuelKnown(s,entry))return {code:'transit',text:'Awaiting position report'};
  if (entry.rescue) return { code: 'stuck', text: `Distress near ${systemById[entry.rescue.port].short} · waiting for fuel` };
  const team=Deep.mission(s,entry.id);
  if(team&&!entry.ship.travelPlan)return {code:team.note?'stuck':'working',text:'Deep survey · '+systemById[team.port].short+' · '+team.body+' · '+(team.note||team.phase)};
  if(Duty.assigned(s,entry)&&!entry.ship.travelPlan)return {code:s.accords.watch.warning?'stuck':'route',text:(s.accords.watch.recovery?'Replacement · ':'Exclusive · ')+s.accords.watch.note};
  if (entry.mill && !entry.ship.travelPlan) return { code:entry.orders.hold?'hold':'working',text:'Processing · '+(entry.orders.hold?'Held · ':'')+entry.mill.note };
  if (entry.ship.activeContract?.backload && entry.ship.travelPlan) {
    const load = entry.ship.activeContract;
    return { code: 'route', text: 'On the way · ' + load.cargoUnits + ' units of ' + load.cargo + ' to ' +
      systemById[load.destination].short + ' · ' + entry.ship.travelPlan.daysRemaining + ' day(s) · ' +
      formatTallies(load.backload) + ' on delivery' };
  }
  if (SupplyChain.onOreRoute(s, entry)) return { code: 'route', text: oreRouteStatus(s, entry).text };
  const earnedStatus = Demand.assignmentStatus(s, entry);
  if (earnedStatus) return { code: 'route', text: earnedStatus };
  const frontierFreight = FrontierFreight.freightStatus(s, entry);
  if (frontierFreight) return { code: 'route', text: frontierFreight };
  const { ship } = entry;
  const plan = ship.travelPlan;
  const search = s.getSalvageSearch(entry.id);
  if (search) return { code: search.paused ? 'stuck' : 'route', text: search.paused ?? `Wreck survey · ${systemById[search.from].short} → ${systemById[search.to].short}` };
  const side = s.getSalvageSide(entry.id);
  if (side) return { code: 'route', text: ship.activeContract ? `Paid ${ship.activeContract.type} · ${systemById[ship.activeContract.destination].short}`
    : `Returning to ${systemById[side.home].short} for recovery cover` };
  const recovery = s.getTugAssignment(entry.id);
  if (recovery) return { code: recovery.paused ? 'stuck' : 'route', text: recovery.paused ?? (plan
    ? `Recovery flight to ${systemById[plan.to].short} · ${plan.daysRemaining} days`
    : `Recovery at ${systemById[ship.location].short} · planned delivery day ${recovery.eta}`) };
  const circuit = s.getFreightCircuit(entry.id);
  if (circuit) {
    const run = s.freightCircuits[circuit.id].active;
    const { from, to } = run.legs[run.step];
    const next = plan ? `Arrives at ${systemById[to].short} in ${plan.daysRemaining} day(s).`
      : entry.supplyBlocker?.day >= s.day - 1 ? entry.supplyBlocker.text : `Loading at ${systemById[from].short}.`;
    return { code: 'route', text: `${circuit.name} · leg ${run.step + 1}/${run.legs.length}. ${next}` };
  }
  if (plan) {
    const to = systemById[plan.to].short;
    return ship.activeContract
      ? { code: 'contract', text: `${ship.activeContract.type} to ${to}: arrives in ${plan.daysRemaining} day(s)` }
      : { code: 'transit', text: `Flying to ${to}: arrives in ${plan.daysRemaining} day(s)` };
  }
  const here = systemById[ship.location].short;
  const outpost = s.getOutpostAssignment(entry.id);
  if (outpost?.phase === 'watch') return { code: 'route', text: `On station watch at ${here}${outpost.stop ? ' · recall ordered' : ''}.` };
  if (outpost) return entry.supplyBlocker?.day >= s.day - 1
    ? { code: 'route', text: `At ${here}. ${entry.supplyBlocker.text}` }
    : { code: 'route', text: `At ${here}, ${outpost.phase === 'return' ? 'returning to staging' : outpost.duty === 'guard' ? 'assigned to station watch' : 'assigned to frontier supply'}.` };
  const project = s.getDevelopmentAssignment(entry.id);
  if (project) return { code: 'route', text: project.shipment ? `At ${here}, carrying ${project.shipment.units} units for the company project.` : `At ${here}, assigned to company construction.` };
  const returnLeg = Demand.frontierReturnQuote(s, entry);
  if (returnLeg) return returnLeg.blocker ? { code: 'stuck', text: `At ${here}. ${returnLeg.blocker}` }
    : { code: 'route', text: `At ${here}. Returning to ${systemById[returnLeg.to].short} on the next watch.` };
  const blocker = workBlocker(s, entry);
  if (blocker) return { code: 'stuck', text: `At ${here}. ${blocker}` };
  if (entry.supplyBlocker?.day >= s.day - 1) return { code: 'stuck', text: `At ${here}. ${entry.supplyBlocker.text}` };
  const group = s.taskFleetFor(entry.id);
  if (group) return { code: 'route', text: `At ${here}, serving with ${group.name}.` };
  if (ServiceRoutes.routeAssignment(s, entry)) return { code: 'route', text: `At ${here}, assigned to the ${SERVICE_ROUTE.name}` };
  const destination = dispatchDestination(entry);
  if (destination) {
    const hop = nextHop(ship.location, destination, (a, b) => fleetLaneOpen(s, ship, a, b));
    if (hop) {
      const plan = planFleetLeg(s, entry, hop, laneDays(systemById[ship.location], systemById[hop]));
      if (plan.blocker) return { code: 'stuck', text: `At ${here}. ${plan.blocker}` };
    }
    return { code: hop ? 'route' : 'stuck', text: `At ${here}. ${hop ? 'Bound for' : 'Waiting for a lane to'} ${systemById[destination].short}.` };
  }
  if (entry.orders.dispatch?.mode === 'hold') return { code: 'hold', text: `At ${here}, holding on your orders.` };
  if (entry.orders.hold) return { code: 'hold', text: `Holding at ${here} on your orders` };
  if ((entry.holdUntil ?? 0) > s.day) return { code: 'hold', text: `Held at ${here} for ${entry.holdUntil - s.day} more day(s)` };
  if (entry.orders.authority === 'approval' && entry.jobOffers.some((offer) => offer.expiryDay >= s.day && offerKnown(s,entry,offer))) {
    return { code: 'hold', text: `At ${here}, waiting for you to approve a job.` };
  }
  return { code: 'looking', text: `At ${here}, looking for work` };
}

// ---------------------------------------------------------------- buying

// The deal for adding a ship to the fleet: no trade-in, and anything financed
// is added to the company loan and paid off over a fresh term.
export function quoteFleetShip(s, { price, paid = 0 }) {
  const due = price - paid;
  const downPayment = Math.max(0, Math.round(price * R.downPayment) - paid);
  const principal = Math.max(0, due - downPayment);
  const owed = Math.max(0, Math.ceil(s.loan.balance));
  const newBalance = owed + principal;
  const apr = DIFFICULTIES[s.difficulty].apr;
  const weeklyPayment = principal > 0 ? amortizedWeeklyPayment(newBalance, apr) : 0;
  const currentWeekly = owed > 0 ? s.loan.weeklyPayment : 0;
  const cap = operatorHullLimit(s.fleetCommand.chartered);
  const blocker = (s.board?.veto>s.day&&!paid?`Ownership dispute blocks expansion until day ${s.board.veto}.`:null) ?? getYardBlocker(s, { keepsShip: true }) ?? (s.fleet.length + 1 >= cap ? `Your operator licence covers ${cap} ships. ${s.fleetCommand.chartered ? 'Sell a hull to make room.' : 'Register a fleet charter to operate more.'}` : null);
  const financeBlocker = blocker
    ?? (Debt.inDefault(s) ? 'The lender has suspended new financing during default.' : null)
    ?? (s.loan.strikes > R.maxStrikesToFinance ? `${s.loan.lender} won't lend with ${s.loan.strikes} missed payments on your record.` : null)
    ?? (s.company.cash < downPayment ? `Needs ${formatTallies(downPayment)} down (you have ${formatTallies(Math.max(0, s.company.cash))}).` : null);
  const outrightBlocker = blocker ?? (s.company.cash < due ? `Needs ${formatTallies(due)} in cash.` : null);
  return { price, paid, due, downPayment, principal, owed, newBalance, weeklyPayment, currentWeekly, blocker, financeBlocker, outrightBlocker };
}

// Adds `principal` to the company loan and spreads the total over a new term.
export function financeIntoLoan(s, principal) {
  const prior = s.loan;
  const owed = Math.max(0, prior.balance);
  const balance = owed + principal;
  const fresh = createLoan({ principal: balance, apr: DIFFICULTIES[s.difficulty].apr, startDay: s.day });
  s.loan = {
    ...prior,
    lender: owed > 0 ? prior.lender : fresh.lender,
    principal: balance,
    balance,
    apr: fresh.apr,
    weeklyPayment: fresh.weeklyPayment,
    nextDueDay: owed > 0 ? prior.nextDueDay : fresh.nextDueDay,
    paidOffDay: owed > 0 ? prior.paidOffDay : null
  };
}

export function addToFleet(s, ship, quote, financed, label) {
  const cash = financed ? quote.downPayment : quote.due;
  s.company.cash -= cash;
  s.trackFinance({ otherExpense: Math.max(0, cash) });
  if (financed && quote.principal > 0) financeIntoLoan(s, quote.principal);
  ship.historyLog = [`Day ${s.day}: ${label}.`];
  const entry = newEntry(s, ship);
  s.fleet.push(entry);
  s.stats.shipsOwned = (s.stats.shipsOwned ?? 1) + 1;
  report(s, entry, `${label}. Joined the fleet at ${systemById[ship.location].short}.`, false);
  const money = financed && quote.principal > 0
    ? ` ${formatTallies(quote.principal)} added to your loan: ${formatTallies(s.loan.weeklyPayment)} a week from now on.`
    : ' Paid in full.';
  return s.say(`${label}: the ${ship.name} joins your fleet.${money} She needs a captain: send one of your crew across or hire one here (Fleet tab).`);
}

export function buyUsedForFleet(s, listingId, financed = true) {
  const g = s.guard(); if (g) return g;
  const listing = getShipMarket(s).find((l) => l.id === listingId);
  const cls = listing ? SHIP_CLASSES[listing.classId] : null;
  if (!listing || !cls) return s.say('That ship has already been sold.', false);
  const clearance = hullClearance(s, cls.design);
  if (clearance) return s.say(clearance, false);
  const quote = quoteFleetShip(s, { price: listing.price });
  const blocker = financed ? quote.financeBlocker : quote.outrightBlocker;
  if (blocker) return s.say(`Can't add the ${listing.name} to your fleet: ${blocker}`, false);
  const ship = buildShip({
    design: cls.design, name: listing.name, registry: listing.registry, condition: listing.condition, quirks: listing.quirks,
    location: s.ship.location, classId: listing.classId, value: listing.price, ageYears: listing.ageYears, day: s.day, rng: s.rng
  });
  s.shipMarket[s.ship.location].listings = s.shipMarket[s.ship.location].listings.filter((l) => l.id !== listingId);
  return addToFleet(s, ship, quote, financed, `Bought the used ${cls.name} ${listing.name}`);
}

export function getFleetDeliveryQuote(s) {
  const order = s.shipOrder;
  if (!order) return null;
  const quote = quoteFleetShip(s, { price: order.price, paid: order.deposit });
  let blocker = null;
  if (s.day < order.readyDay) blocker = `Still being built: ready on day ${order.readyDay}.`;
  else if (s.ship.location !== order.yard || s.ship.travelPlan) blocker = `Dock at ${systemById[order.yard].short} to take delivery.`;
  return { ...quote, order, blocker: blocker ?? quote.blocker, financeBlocker: blocker ?? quote.financeBlocker, outrightBlocker: blocker ?? quote.outrightBlocker };
}

export function takeDeliveryToFleet(s, financed = true) {
  const g = s.guard(); if (g) return g;
  const quote = getFleetDeliveryQuote(s);
  if (!quote) return { ok: false, message: 'No ship on order.' };
  const blocker = financed ? quote.financeBlocker : quote.outrightBlocker;
  if (blocker) return s.say(`Can't take delivery: ${blocker}`, false);
  const { order } = quote;
  const ship = buildShip({ design: order.design, name: order.name, registry: order.registry, location: order.yard, value: order.price, day: s.day });
  ship.fuel = ship.fuelCapacity;
  s.shipOrder = null;
  return addToFleet(s, ship, quote, financed, `Took delivery of the new ${order.name}`);
}

// ----------------------------------------------------------- owner actions

// Crew can only change ships when both are docked at the same station.
function alongsideBlocker(s, entry) {
  if (!entry) return 'That ship is no longer in your fleet.';
  if (s.ship.travelPlan) return 'Dock your own ship first.';
  if (entry.ship.travelPlan) return `The ${entry.ship.name} is in flight.`;
  if (entry.ship.location !== s.ship.location) return `The ${entry.ship.name} is at ${systemById[entry.ship.location].short}; you're at ${s.currentSystem.short}.`;
  return null;
}

export function canMeet(s, entry) { return !alongsideBlocker(s, entry); }

// The hangar validates both the flight crew and the carrier complement before
// opening the rack. Move the entire crew together, with the pilot in command.
export function transferFlightCrew(s, entry, crew) {
  s.company.crew = s.company.crew.filter((member) => !crew.includes(member));
  for (const member of crew) {
    member.post = null;
    entry.crew.push(member);
    CrewCareer.recordPosting(s, member, entry.ship, 'Flight assignment from ' + s.ship.name);
  }
  s.ship.crewCount = s.company.crew.length;
  entry.ship.crewCount = crew.length;
  setCaptain(s, entry, crew[0]);
}

function companyRoster(s, id) {
  if (id === 'flagship') return { ship: s.ship, crew: s.company.crew, entry: null };
  if (id === 'office') return s.officeRoster();
  const entry = getFleetShip(s, id);
  return entry ? { ship: entry.ship, crew: entry.crew, entry } : null;
}

export function transferDestinations(s, entryId) {
  const from = getFleetShip(s, entryId);
  if (!from || from.ship.travelPlan) return [];
  return s.fleet.filter((to) => to !== from && !to.ship.travelPlan && to.ship.location === from.ship.location)
    .map(({ id, ship, crew }) => ({ id, name: ship.name, berths: Math.max(0, ship.maxCrew - crew.length) }));
}

export function releaseShipAssignments(ship, crew, person) {
  delete person.apprentice;
  delete person.mentorStudent;
  for (const mate of crew) {
    if (mate.apprentice === person.name) delete mate.apprentice;
    if (mate.mentorStudent === person.name) delete mate.mentorStudent;
  }
  for (const craft of ship.hangar?.craft ?? []) {
    for (const role of Object.keys(craft.roles ?? {})) {
      if (craft.roles[role] === person.name) craft.roles[role] = null;
    }
  }
  for (const role of Object.keys(ship.hangar?.deck ?? {})) {
    if (ship.hangar.deck[role] === person.name) ship.hangar.deck[role] = null;
  }
}

export function internalCaptainBlocker(s, entry, person) {
  if (!entry || entry.ship.captain) return 'Choose a fleet ship with an open captain’s berth.';
  if (!person || person.isFounder || !person.isFit) return 'Choose a fit crew member who can leave the flagship.';
  if (departureReason(person, s.day)) return 'This crew member intends to leave the company.';
  if (s.activeCrew().length <= s.ship.minCrew) return 'Hire another hand first or the flagship will be short of fit crew.';
  if (entry.crew.length >= entry.ship.maxCrew) return 'The ship has no free bunk.';
  return alongsideBlocker(s, entry);
}

export function appointFromFlagship(s, entryId, name) {
  const guard = s.guard();
  if (guard) return guard;
  const entry = getFleetShip(s, entryId);
  const index = s.company.crew.findIndex((member) => member.name === name);
  const person = s.company.crew[index];
  const blocker = internalCaptainBlocker(s, entry, person);
  if (blocker) return s.say(blocker, false);
  const first = !person.captainRecord;
  const result = transferBetweenShips(s, 'flagship', entryId, index);
  if (!result.ok || !first) return result;
  const record = captainRecord(person, s.day, entryId);
  const supported = (person.crewJobs ?? []).filter((job) => job.response === 'backed').length;
  const sharedTrust = Math.min(12, (person.isPartner ? 8 : 0) + supported * 2);
  record.trust = Math.min(100, record.trust + sharedTrust);
  if (sharedTrust) record.memories.unshift(`Day ${s.day}: Took a first command after serving aboard the ${s.ship.name}.`);
  return result;
}

export function transferBetweenShips(s, fromId, toId, crewIndex) {
  const g = s.guard(); if (g) return g;
  const from = companyRoster(s, fromId);
  const to = companyRoster(s, toId);
  if (!from || !to || fromId === toId) return s.say('Choose two different company postings.', false);
  if (from.ship.travelPlan || to.ship.travelPlan || from.ship.location !== to.ship.location) return s.say('Both postings must be at the same port to transfer crew.', false);
  const person = from.crew[crewIndex];
  if (!person) return s.say('Crew member not found.', false);
  const flight = wingPostingBlocker(from.ship, person.name);
  if (flight) return s.say(flight, false);
  if (person.isFounder) return s.say('You stay with your own ship. Send someone you trust.', false);
  if (toId === 'office' && person.isPartner) return s.say(`${person.name} is a company partner. Choose an employee for this shore posting.`, false);
  if ((fromId === 'office' || toId === 'office') && departureReason(person, s.day)) return s.say(`${person.name} has already decided to leave the company.`, false);
  if (to.crew.length >= to.ship.maxCrew) return s.say(`The ${to.ship.name} has no free bunk.`, false);

  const wasCaptain = from.ship.captain === person;
  if (fromId === 'office') s.detachOfficeInstructor(person);
  from.crew.splice(crewIndex, 1);
  if (from.entry?.successor === person.name) from.entry.successor = null;
  if (from.entry?.orders.trainee === person.name) from.entry.orders.trainee = null;
  releaseShipAssignments(from.ship, from.crew, person);
  person.setCaptainStatus(false);
  person.post = null;
  delete person.resigning;
  to.crew.push(person);
  from.ship.crewCount = from.crew.length;
  to.ship.crewCount = to.crew.length;
  CrewCareer.recordPosting(s, person, to.ship, 'Transferred from ' + from.ship.name);

  let succession = '';
  if (wasCaptain && from.entry) {
    const next = promoteCaptain(s, from.entry);
    succession = next ? ` ${next.name} takes command of ${from.ship.name}.` : ` ${from.ship.name} has no captain now.`;
  } else if (wasCaptain) {
    s.ship.assignCaptain(s.founder);
    s.founder?.setCaptainStatus(true);
  }
  const promoted = to.entry && !to.ship.captain && person.isFit;
  if (promoted) setCaptain(s, to.entry, person);
  if(person.request||person.objection)reconcile(s,{...to,id:toId},person);
  if (from.entry) report(s, from.entry, `${person.name} transferred to ${to.ship.name}.${succession}`, false);
  if (to.entry) report(s, to.entry, `${person.name} came aboard from ${from.ship.name}${promoted ? ' and takes command' : ''}.`, false);
  return s.say(`${person.name} moves to ${to.ship.name}${promoted ? ' as captain' : ''}.${succession}`);
}

export const transferToFleet = (s, id, index) => transferBetweenShips(s, 'flagship', id, index);
export const transferToFlagship = (s, id, index) => transferBetweenShips(s, id, 'flagship', index);

export function reviewCaptain(s, id, decision) {
  const entry = getFleetShip(s, id);
  const operation = CrewCareer.availableCommandReview(s, entry);
  if (!operation || !['backed', 'coached'].includes(decision)) return s.say('There is no fresh command decision to review.', false);
  const captain = entry.ship.captain;
  const rec = captainRecord(captain, s.day, entry.id);
  operation.review = decision;
  const gain = decision === 'backed' ? 4 : 2;
  rec.trust = Math.min(100, rec.trust + gain);
  if (decision === 'coached') {
    Growth.practise(s, captain, 'command', 5);
    fleetView(s, entry).grantXp(captain, 8, 'command', 'Command review');
  }
  const line = captain.name + (decision === 'backed' ? ': you backed their judgement on ' : ': you reviewed the outcome of ')
    + operation.work.toLowerCase() + ' (day ' + operation.day + ').';
  rec.memories.unshift('Day ' + s.day + ': ' + line);
  rec.memories.length = Math.min(rec.memories.length, F.memoriesKept);
  report(s, entry, line, false);
  return s.say(line);
}

// A deputy is the player's first choice when a permanent vacancy opens.
export function nominateSuccessor(s, id, index) {
  const entry = getFleetShip(s, id);
  if (!entry) return s.say('That ship is no longer in the fleet.', false);
  if (index === '') {
    entry.successor = null;
    return s.say(entry.ship.name + ' will use its ordinary succession order.');
  }
  const person = entry.crew[Number(index)];
  if (!person || person === entry.ship.captain) return s.say('Choose another crew member aboard.', false);
  entry.successor = person.name;
  CrewCareer.recordPosting(s, person, entry.ship, 'Named deputy for the next command vacancy');
  report(s, entry, person.name + ' is designated to take the next vacant command.', false);
  return s.say(person.name + ' is next in command of ' + entry.ship.name + '.');
}

// Orders by radio: you can name a new captain from anywhere.
export function appointFleetCaptain(s, entryId, crewIndex) {
  const g = s.guard(); if (g) return g;
  const entry = getFleetShip(s, entryId);
  const c = entry?.crew[crewIndex];
  if (!c) return s.say('Crew member not found.', false);
  if (!c.isFit) return s.say(`${c.name} is injured and can't take command yet.`, false);
  if (departureReason(c, s.day)) return s.say(`${c.name} intends to leave the company.`, false);
  if (entry.ship.captain === c) return { ok: true, message: `${c.name} already commands the ${entry.ship.name}.` };
  setCaptain(s, entry, c);
  report(s, entry, `${c.name} takes command on your orders.`, false);
  return s.say(`${c.name} now commands the ${entry.ship.name}.`);
}

export function hireToFleet(s, entryId, recruitIndex) {
  const g = s.guard(); if (g) return g;
  const entry = getFleetShip(s, entryId);
  const blocker = alongsideBlocker(s, entry);
  if (blocker) return s.say(blocker, false);
  const candidate = s.company.availableCrew[recruitIndex];
  if (!candidate) return s.say('Candidate no longer available.', false);
  return signFleetCrew(s, entry, candidate, { recruitIndex });
}

export function signFleetCrew(s, entry, candidate, { recruitIndex = null, signing = null, returning = false } = {}) {
  if (entry.crew.length >= entry.ship.maxCrew) return s.say(`The ${entry.ship.name} has no free bunk.`, false);
  const rescueBlocker = returning ? null : Characters.survivorHireBlocker(s, candidate);
  if (rescueBlocker) return s.say(rescueBlocker, false);
  const bonus = signing ?? dailyPay(s, candidate, entry.ship, entry.id);
  if (s.company.cash < bonus) return s.say(`Cannot hire ${candidate.name}: not enough cash for the signing bonus.`, false);
  if (recruitIndex !== null) s.company.availableCrew.splice(recruitIndex, 1);
  spend(s, entry, bonus, 'otherExpense');
  entry.crew.push(candidate);
  Characters.onHired(s, candidate, { returning, port: entry.ship.location });
  CrewCareer.recordPosting(s, candidate, entry.ship, (returning ? 'Signed on again at ' : 'Signed on at ') + systemById[entry.ship.location].short);
  entry.ship.crewCount = entry.crew.length;
  s.stats.hires += 1;
  const promoted = !entry.ship.captain && candidate.isFit;
  if (promoted) setCaptain(s, entry, candidate);
  report(s, entry, `Signed on ${candidate.name} (${candidate.archetype})${promoted ? ' as captain' : ''}.`, false);
  return s.say(`Hired ${candidate.name} for the ${entry.ship.name}${promoted ? ' as her captain' : ''}: signing bonus ${formatTallies(bonus)}.`);
}

// Officer posts on a fleet ship, set by radio.
export function setFleetPost(s, entryId, crewIndex, postId) {
  const g = s.guard(); if (g) return g;
  const entry = getFleetShip(s, entryId);
  if (!entry) return s.say('That ship is no longer in your fleet.', false);
  const r = Officers.assignPost(s, entry.crew, entry.crew[crewIndex], postId || null, entry.ship);
  if(r.ok&&entry.crew[crewIndex].request)reconcile(s,entry,entry.crew[crewIndex]);
  if (r.ok) report(s, entry, r.message, false);
  return s.say(r.message, r.ok);
}

export function focusBlocker(s, entry) {
  if (s.taskFleetFor(entry.id)) return 'Set this formation’s duty instead, or detach the ship first.';
  if (s.getOtherRegularDuty(entry.id) || s.getSurveyAssignment(entry.id) || s.getMiningAssignment(entry.id))
    return 'Release the current assignment before changing independent work.';
  return null;
}

export function setFleetOrder(s, entryId, field, value) {
  const entry = getFleetShip(s, entryId);
  if (!entry) return s.say('That ship is no longer in your fleet.', false);
  if(Duty.assigned(s,entry)&&['sendTo','focus','relocate','mill'].includes(field))return s.say('Release the exclusive supply assignment first.',false);
  if (field==='relocate') return relocate(s,entry,value);
  if (['mill','millFloor','standbyLimit','subject'].includes(field)) return Mill.set(s,entry,field,value);
  if (entry.mill && ['focus','sendTo'].includes(field)) return s.say('End processing first.',false);
  if (['hold', 'sendTo', 'focus'].includes(field) && s.getTugAssignment(entry.id)) return s.say('Recall the tow from the chart first.', false);
  if (['hold', 'sendTo', 'focus'].includes(field) && s.getSalvageSearch(entry.id)) return s.say('Recall the wreck survey from the chart first.', false);
  if (['hold', 'sendTo', 'focus'].includes(field) && s.getSalvageSide(entry.id)) return s.say('The salvage escort is finishing its dispatch and return.', false);
  if (['hold', 'sendTo', 'focus'].includes(field) && s.getDevelopmentAssignment(entry.id)) return s.say('Release the project supplier first.', false);
  if (['hold', 'sendTo', 'focus'].includes(field) && s.getSurveyAssignment(entry.id)) return s.say('Recall the survey expedition first.', false);
  if (['hold', 'sendTo', 'focus'].includes(field) && s.getMiningAssignment(entry.id)) return s.say('Change or release the mining assignment from its claim card.', false);
  if (['hold', 'sendTo'].includes(field) && s.taskFleetFor(entry.id)) return s.say('Give movement orders to the whole fleet from the chart.', false);
  if (['hold', 'sendTo', 'focus', 'risk'].includes(field) && Demand.fleetAssignment(s, entry)) return s.say('End the earned freight assignment from its supply card first.', false);
  if (['hold', 'sendTo', 'focus'].includes(field) && s.getFreightCircuit(entry.id)) return s.say('Finish or recall its freight circuit first.', false);
  if (['hold', 'sendTo'].includes(field) && ServiceRoutes.routeAssignment(s, entry)) {
    return s.say('Reassign or end the scheduled service before redirecting this ship.', false);
  }
  if (['hold', 'sendTo'].includes(field) && SupplyChain.onOreRoute(s, entry)) {
    return s.say('End the ore assignment on the Cinder Belt chart before redirecting this ship.', false);
  }
  const o = entry.orders;
  const name = entry.ship.name;
  switch (field) {
    case 'dismissals':
      if (!['owner','captain'].includes(value)) return s.say('Unknown dismissal policy.',false);
      o.dismissals=value;
      return s.say(name+(value==='captain'?' may dismiss crew in disputes within budget.':' will leave dismissal decisions to you.'));
    case 'debrief':
      if (!['owner','listen','relief'].includes(value)) return s.say('Unknown debrief policy.',false);
      o.debrief=value;
      return s.say(name+' · watch debriefs updated.');
    case 'minimumNet':
      if (![0,100,250,500,1000].includes(value)) return s.say('Choose a daily earnings target.',false);
      o.minimumNet=value;
      return s.say(name+' · broker work must clear '+formatTallies(value)+'/day.');
    case 'backload':
      if (!['focus','allow','off'].includes(value)) return s.say('Unknown cargo order.', false);
      o.backload = value;
      return s.say(name + (value === 'off' ? ' will skip freight on positioning legs.'
        : ' will check for freight on the way, within the captain’s authority.'));
    case 'search':
      if (!['broker','local','civilian'].includes(value)) return s.say('Unknown broker instruction.', false);
      o.search = value;
      if(value==='civilian')return s.say(name+' will check the regional civilian desk before waiting.');
      return s.say(name + (value === 'broker' ? ' can spend ' + formatTallies(F.brokerFee) +
        ' per independent search, even if no offer fits.' : ' will use free listings only.'));
    case 'focus': {
      const blocker = focusBlocker(s, entry);
      if (blocker) return s.say(blocker, false);
      if (!FOCUS_OPTIONS.includes(value)) return s.say('Unknown contract type.', false);
      if (!focusOptionsFor(entry.ship).includes(value)) return s.say('This craft does not take that kind of contract.', false);
      o.focus = value;
      entry.jobOffers = entry.jobOffers.filter(({ type }) => focusAccepts(value, type));
      return s.say(`${name} will seek ${focusLabel(value).toLowerCase()} on its next job search.`);
    }
    case 'risk':
      if (!RISK_POLICIES[value]) return s.say('Unknown risk policy.', false);
      o.risk = value;
      return s.say(`${name}: ${RISK_POLICIES[value].label.toLowerCase()}. ${RISK_POLICIES[value].blurb}`);
    case 'repairBelow': {
      const n = Number(value);
      if (!REPAIR_THRESHOLDS.includes(n)) return s.say('Unknown repair threshold.', false);
      o.repairBelow = n;
      return s.say(`${name}: repair in port when any system falls below ${n}%.`);
    }
    case 'staffing':
      if (!STAFFING[value]) return s.say('Unknown staffing order.', false);
      o.staffing = value;
      return s.say(`${name}: ${STAFFING[value].blurb}`);
    case 'hold':
      o.hold = value === true || value === 'true';
      if(!o.hold)delete entry.ship.accordHold;
      o.dispatch = null;
      if (o.hold) o.sendTo = null;
      return s.say(o.hold ? `${name}: hold position and wait for orders.` : `${name}: back to work.`);
    case 'sendTo': {
      if (!value) { o.sendTo = null; o.dispatch = null; return s.say(`${name}: no destination.`); }
      if (!systemById[value]) return s.say('Unknown destination.', false);
      if (smallCraftOf(entry.ship) && value !== (entry.ship.travelPlan?.to ?? entry.ship.location)) {
        return s.say('Tier 1 craft need a carrier to leave this system, even without a gate.', false);
      }
      if (systemById[value].region !== systemById[entry.ship.travelPlan?.to ?? entry.ship.location].region && !Regions.hasLicence(s)) return s.say(`${systemById[value].short} is beyond the gate: buy a transit licence first.`, false);
      const access = destinationAccess(s, entry.ship.travelPlan?.to ?? entry.ship.location, value);
      if (access) return s.say(access, false);
      o.dispatch = null;
      if (value === entry.ship.location && !entry.ship.travelPlan) { o.sendTo = null; o.hold = true; return s.say(`${name} is already at ${systemById[value].short}: holding there.`); }
      o.sendTo = value;
      o.hold = false;
      return s.say(`${name}: fly to ${systemById[value].short} and wait there.`);
    }
    case 'calls':
      if (!CALL_POLICIES[value]) return s.say('Unknown radio order.', false);
      o.calls = value;
      return s.say(`${name}: ${CALL_POLICIES[value].blurb}`);
    case 'authority':
      if (!Object.hasOwn(COMMAND_AUTHORITY, value)) return s.say('Choose a valid level of captain authority.', false);
      o.authority = value;
      o.workRegion = systemById[o.dispatch?.port ?? entry.ship.travelPlan?.to ?? entry.ship.location].region;
      entry.jobOffers = [];
      return s.say(`${name}: ${COMMAND_AUTHORITY[value].description}`);
    case 'trainee': {
      const trainee = value && entry.crew.find((person) => person.name === value && person !== entry.ship.captain);
      if (value && !trainee) return s.say('Choose a crew member aboard to train.', false);
      o.trainee = trainee?.name ?? null;
      return s.say(trainee ? `${name}: give ${trainee.name} the lead when the odds support it.` : `${name}: use the usual job leads.`);
    }
    case 'trainingOdds': {
      const minimum = Number(value);
      if (!TRAINING_ODDS_FLOORS.includes(minimum)) return s.say('Choose an available training odds floor.', false);
      o.trainingOdds = minimum;
      return s.say(`${name}: trainees may lead when their quoted odds meet ${minimum}% or the captain’s risk floor, whichever is higher.`);
    }
    case 'spendLimit': {
      const amount = value === '' || value === null ? null : Number(value);
      if (amount !== null && !CAPTAIN_SPENDING_LIMITS.includes(amount)) return s.say('Choose an available daily spending limit.', false);
      o.spendLimit = amount;
      return s.say(amount === null ? `${name}: no extra cap on captain’s spending.` : `${name}: ${formatTallies(amount)}/day for routine spending.`);
    }
    default:
      return s.say('Unknown order.', false);
  }
}

export function shipDispatchBlocker(s, entry, port, mode) {
  if (!entry || !Object.hasOwn(systemById, port) || !Object.hasOwn(DISPATCH_MODES, mode)) return 'Choose a ship, port and arrival order.';
  const wing = wingDepartureBlocker(entry.ship);
  if (wing) return wing;
  if (serviceBlocker(entry.ship)) return serviceBlocker(entry.ship);
  if (s.taskFleetFor(entry.id)) return 'Dispatch the fleet instead of one of its ships.';
  if (s.getDevelopmentAssignment(entry.id)) return 'Release the project supplier first.';
  if (s.getSurveyAssignment(entry.id)) return 'Recall the survey expedition first.';
  if (s.getMiningAssignment(entry.id)) return 'Release the mining assignment first.';
  if (s.getOtherRegularDuty(entry.id)) return 'End its regular route before redirecting this ship.';
  if (!entry.ship.captain) return 'Appoint a captain first.';
  const from = entry.ship.travelPlan?.to ?? entry.ship.location;
  if (systemById[port].wild) return 'Only the flagship can provision a voyage into uncharted space.';
  if (smallCraftOf(entry.ship) && from !== port) return 'Tier 1 craft need a carrier to leave this system, even without a gate.';
  if (systemById[from].region !== systemById[port].region && !Regions.hasLicence(s)) return 'A company transit licence is required.';
  return destinationAccess(s, from, port);
}

export function setShipItinerary(s, entry, ports, mode) {
  Object.assign(entry.orders, { sendTo: null, hold: false, dispatch: itineraryOrder(ports, mode), workRegion: systemById[ports.at(-1)].region });
  entry.idleDays = 0;
  entry.jobOffers = [];
}

export function dispatchShip(s, id, port, mode) {
  const entry = getFleetShip(s, id);
  const blocker = shipDispatchBlocker(s, entry, port, mode);
  if (blocker) return s.say(blocker, false);
  Object.assign(entry.orders, {
    sendTo: null, hold: false, dispatch: { port, mode, arrived: false }, workRegion: systemById[port].region
  });
  entry.idleDays = 0;
  entry.jobOffers = [];
  const queued = entry.ship.travelPlan ? ' Queued after the current voyage.' : '';
  return s.say(`${entry.ship.name} ordered to ${systemById[port].name}. ${DISPATCH_MODES[mode]}.${queued}`);
}

function dispatchDestination(entry) {
  const { ship, orders: { dispatch } } = entry;
  if (!dispatch || ship.location === dispatch.port) return null;
  if (!dispatch.arrived || dispatch.mode === 'hold' || dispatch.mode === 'port') return dispatch.port;
  if (dispatch.mode === 'sector' && systemById[ship.location].region !== systemById[dispatch.port].region) return dispatch.port;
  return null;
}

function workRegion(entry) {
  const { authority, workRegion: home, dispatch } = entry.orders;
  if (authority === 'sector' || dispatch?.mode === 'sector') return home ?? systemById[entry.ship.location].region;
  return null;
}

export const offerKnown=(s,e,j)=>!j.approvalSignal||heard(s,j.approvalSignal)||live(s,e.ship);

// The captain and the dispatch desk can see a local offer when it is made.
// The owner must receive it. A report never reserves work beyond its expiry.
export function reportApprovals(s,entry,added){
  if(!s.comms.enabled||!added.length||live(s,entry.ship))return;
  const first=added[0],port=entry.ship.location;
  const signal='approval-'+entry.id+'-'+s.day+'-'+first.id;
  for(const job of added)job.approvalSignal=signal;
  const until=Math.max(...added.map(c=>c.expiryDay)),view=fleetView(s,entry);
  const text=entry.ship.name+' at '+systemById[port].short+' · '+
    added.map(j=>j.type+' to '+systemById[j.destination].short+', '+formatTallies(view.getContractPayout(j))+' gross on success through day '+j.expiryDay).join('. ')+
    '. Approval must reach me before the offer closes.';
  shipReport(s,entry.id,text,{kind:'Contract',sender:entry.ship.captain?.name??entry.ship.name,source:port,
    vessel:entry.id,urgent:true,expires:until},signal);
}
export function shipJobOffers(s, entry, staff=false) {
  if (entry.orders.authority !== 'approval' || entry.ship.travelPlan || entry.orders.hold || entry.orders.dispatch?.mode === 'hold'
    || pendingStops(entry.orders.dispatch).length
    || dispatchDestination(entry) || s.getOtherRegularDuty(entry.id) || s.taskFleetFor(entry.id) || s.getSurveyAssignment(entry.id) || s.getMiningAssignment(entry.id)) return [];
  const view = fleetView(s, entry);
  return entry.jobOffers.filter((job) => job.expiryDay >= s.day && job.origin === entry.ship.location && (staff||offerKnown(s,entry,job)))
    .map((job) => evaluateOffer(s, entry, view, job)).filter(Boolean);
}

export function shipJobCrew(s, entry, contract) {
  const view = fleetView(s, entry);
  return assignmentCrew(view, chooseTrainingLead(entry, view, contract));
}

export function approveShipJob(s, id, contractId, { staff = false, reserveFloor = 0 } = {}) {
  const entry = getFleetShip(s, id);
  const offer = entry && shipJobOffers(s, entry,staff).find(({ contract }) => contract.id === contractId);
  if (!offer) return s.say('That offer is no longer available.', false);
  const blocker = workBlocker(s, entry);
  if (blocker) return s.say(blocker, false);
  if (entry.holdUntil > s.day) return s.say(`Held until day ${entry.holdUntil}.`, false);
  const { contract } = offer;
  if (!depart(s, entry, fleetView(s, entry), contract.destination, contract, contract.durationDays, null, { ownerApproved: !staff, protectReserve: staff, reserveFloor })) return s.say(entry.crew.some(c=>c.objection)?'Review the safety objection under Crew → Requests.':'The ship cannot launch. Check the lane, fuel and company account.', false);
  entry.jobOffers = [];
  report(s, entry, `${staff ? 'Dispatch desk' : 'Owner'} approved ${contract.type} to ${systemById[contract.destination].short}.`);
  return s.say(`${entry.ship.name} launched for ${systemById[contract.destination].short}.`);
}

export function renameFleetShip(s, entryId, name) {
  const entry = getFleetShip(s, entryId);
  if (!entry) return s.say('That ship is no longer in your fleet.', false);
  const clean = sanitizeShipName(name, '');
  if (!clean) return s.say('Give the ship a name (letters, numbers, spaces).', false);
  const old = entry.ship.name;
  if (clean === old) return { ok: true, message: 'Same name.' };
  entry.ship.name = clean;
  entry.ship.historyLog.unshift(`Day ${s.day}: Renamed from ${old}.`);
  return s.say(`The ${old} is now the ${clean}.`);
}

function layOffShipCrew(s, ship, crew, id, payAvailable, reason) {
  let remaining = payAvailable;
  for (const person of crew) {
    const severance = dailyPay(s, person, ship, id) * s.severanceDays(person,F.severanceDays);
    const paid = Math.min(remaining, severance);
    remaining -= paid;
    addWageDebt(person, s.day, severance - paid);
    s.recordCrewDeparture(person, ship, reason);
  }
  const paid = payAvailable - remaining;
  if (paid) {
    s.company.cash -= paid;
    s.trackFinance({ otherExpense: paid });
  }
}

export function flagshipSurrenderQuote(s) {
  if (s.comeback?.ashore || s.comeback?.lease || !Debt.inDefault(s) || !RECOVERY_PORTS[s.ship.location]) return null;
  const { ship } = s;
  const commonBlocker = s.comeback.job ? 'Finish your posting first.' : ship.travelPlan || ship.activeContract || s.taskFleetFor('flagship')?.run
    ? 'Finish the flagship’s current voyage first.'
    : holdUsed(s) ? 'Unload the trade cargo before surrendering the flagship.'
    : stowedCraft(s).length || ship.hangar?.orders?.length || ship.hangar?.craft?.length ? 'Clear the flight deck before surrendering the flagship.' : null;
  const retained = s.company.crew.filter((person) => person.isFounder || person.isPartner);
  const replacements = s.fleet.filter((entry) => canMeet(s, entry) && !entry.ship.activeContract
    && !s.taskFleetFor(entry.id) && !s.getSurveyAssignment(entry.id) && !s.getMiningAssignment(entry.id) && !ServiceRoutes.routeAssignment(s, entry) && !SupplyChain.onOreRoute(s, entry) && !Demand.fleetAssignment(s, entry)
    && entry.ship.maxCrew - entry.crew.length >= retained.length);
  const blocker = commonBlocker ?? (s.fleet.length && !replacements.length
    ? 'Bring an unassigned company ship alongside with bunks for the founder and partners.' : null);
  return { ...Debt.assetProceeds(s, tradeInValue(ship, s.day), true), replacements, blocker };
}

export function surrenderFlagship(s, replacementId) {
  const quote = flagshipSurrenderQuote(s);
  if (!quote || quote.blocker) return s.say(quote?.blocker ?? 'Dock at a recovery port during default.', false);
  const replacement = quote.replacements.find(({ id }) => id === replacementId);
  if (s.fleet.length && !replacement) return s.say('Choose the replacement ship before handing over the flagship.', false);
  const old = s.ship;
  Debt.bookAssetProceeds(s, quote, true);
  if (!replacement) {
    const message = s.goAshore('surrendered',old.location);
    s.checkLoanPaidOff();
    return s.say(message);
  }

  const openBunks = replacement.ship.maxCrew - replacement.crew.length;
  const prioritized = [...s.company.crew].sort((a, b) =>
    Number(b.isFounder || b.isPartner) - Number(a.isFounder || a.isPartner) || b.loyalty - a.loyalty);
  const moving = prioritized.slice(0, openBunks);
  const laidOff = prioritized.slice(openBunks);
  for (const person of moving) {
    releaseShipAssignments(old, s.company.crew, person);
    person.setCaptainStatus(false);
    person.post = null;
    CrewCareer.recordPosting(s, person, replacement.ship, 'Transferred after surrendering ' + old.name);
  }
  layOffShipCrew(s, old, laidOff, 'flagship', Math.max(0, Math.floor(s.company.cash)), 'surrender');
  detachLostShip(s, 'flagship');
  clearSoldCraft(s, replacement);
  const hold = s.debtRecovery.holds[replacement.id];
  const release = s.debtRecovery.releases[replacement.id];
  Debt.clearRecoveryHull(s, 'flagship');
  Debt.clearRecoveryHull(s, replacement.id);
  if (hold) s.debtRecovery.holds.flagship = hold;
  if (release) s.debtRecovery.releases.flagship = release;
  s.fleet = s.fleet.filter((entry) => entry !== replacement);
  pruneFollowUps(s);
  s.ship = replacement.ship;
  s.company.fleet[0] = s.ship;
  s.company.crew = [...moving, ...replacement.crew];
  if (!s.ship.captain) {
    s.ship.assignCaptain(s.founder);
    s.founder?.setCaptainStatus(true);
  }
  s.ship.crewCount = s.company.crew.length;
  s.course = null;
  s.selectedContractId = null;
  s.reconcileCharacters();
  s.checkLoanPaidOff();
  return s.say(old.name + ' was surrendered. ' + formatTallies(quote.toLender) + ' credited against the loan. You now fly ' + s.ship.name
    + (laidOff.length ? ' · ' + laidOff.length + ' crew signed off.' : '.'));
}

export function yardDutyBlocker(s, entry, selling = false, succession = false) {
  if(Duty.assigned(s,entry))return 'Release the exclusive supply assignment in Market first.';
  if (entry.mill) return 'End the processing assignment first.';
  const end = selling ? ' before selling this ship.' : ' first.';
  if (succession && (entry.orders.sendTo || dispatchDestination(entry))) return 'A dispatch is pending.';
  if (s.getTugAssignment(entry.id)) return 'Recall or finish the tow' + end;
  if (s.getSalvageSearch(entry.id)) return 'Recall the wreck survey' + end;
  if (s.getSalvageSide(entry.id)) return 'Let the escort finish its current job and return' + end;
  if (ServiceRoutes.routeAssignment(s, entry)) return 'Reassign or end the scheduled service' + end;
  if (s.getSurveyAssignment(entry.id)) return 'Recall the survey expedition' + end;
  if (s.getDevelopmentAssignment(entry.id)) return 'Release the project supplier' + end;
  if (s.getMiningAssignment(entry.id)) return 'Release the mining assignment on the chart' + end;
  if (Demand.fleetAssignment(s, entry)) return 'End the earned freight assignment on the chart' + end;
  if (s.getFreightCircuit(entry.id)) return 'Finish or recall the freight circuit' + end;
  if (SupplyChain.onOreRoute(s, entry)) return 'End the ore assignment on the Cinder Belt chart' + end;
  if (s.taskFleetFor(entry.id) && !(succession && idleFormation(s, entry.id))) return 'Remove the ship from its fleet' + (selling ? ' before selling it.' : end);
  if (entry.rescue) return 'Resolve the distress call first.';
  return null;
}

export function getFleetSaleQuote(s, entry, { surrender = false, retain = null, dismantle = false } = {}) {
  const { ship } = entry;
  const audit = !dismantle && !surrender ? titleCheck(s,entry) : null;
  const proceeds = Debt.assetProceeds(s, dismantle ? 0 : tradeInValue(ship, s.day), surrender);
  const condition = averageCondition(ship);
  const materials = dismantle ? {
    metals: Math.max(1, Math.round((13 + ship.cargoCapacity / 12) * condition)),
    parts: Math.max(1, Math.round((10 + (ship.utilitySlots ?? 0) * 3) * condition))
  } : null;
  const fee = dismantle ? HULL_SERVICE.dismantleFee : 0;
  const alongside = canMeet(s, entry);
  const berths = alongside ? Math.min(entry.crew.length, Math.max(0, s.ship.maxCrew - s.company.crew.length)) : 0;
  const movers = retain === null ? entry.crew.slice(0, berths)
    : entry.crew.filter(({ name }) => Array.isArray(retain) && retain.includes(name));
  const retained = movers.map(({ name }) => name);
  const laidOff = entry.crew.filter((crew) => !movers.includes(crew));
  const severance = laidOff.reduce((a, c) => a + dailyPay(s, c, entry.ship, entry.id) * s.severanceDays(c,F.severanceDays), 0);
  const payrollSaving = Watches.wages(entry.ship) + crewPay(s, entry) - movers.reduce((sum, crew) =>
    sum + dailyPay(s, { ...crew, post: null }, s.ship), 0);
  const duty = yardDutyBlocker(s, entry, !dismantle);
  let blocker = null;
  if (s.isOver) blocker = 'The company is closed.';
  else if (duty) blocker = duty;
  else if (ship.yardWork) blocker = serviceBlocker(ship);
  else if (entry.ship.hangar?.orders?.length) blocker = 'Collect outstanding flight deck orders first.';
  else if (entry.ship.hangar?.craft?.length) blocker = 'Sell the craft from this flight deck before selling the carrier.';
  else if (entry.ship.travelPlan || entry.ship.activeContract) blocker = `Finish the ${entry.ship.name}’s current voyage first.`;
  else if (ship.prizeTitle === 'off-book' && !surrender && !dismantle && !audit) blocker = 'Licensed brokers refuse an off-book title. A trusted Night desk may offer false papers.';
  else if (surrender && (!Debt.inDefault(s) || !RECOVERY_PORTS[entry.ship.location])) blocker = 'Surrender collateral at a recovery port during default.';
  else if (!surrender && !s.hasShipyard(entry.ship.location)) blocker = dismantle ? 'Dismantling requires an operating shipyard.' : 'Ships are sold at a shipyard.';
  else if (!surrender && !dismantle && salvageBuyerBlocker(s, ship, proceeds.value)) blocker = salvageBuyerBlocker(s, ship, proceeds.value);
  else if (dismantle && (surrender || s.loan.balance > 0)) blocker = 'Clear the secured loan before dismantling collateral.';
  else if (dismantle && !alongside) blocker = 'Dock the flagship alongside to take the recovered materials.';
  else if (materials && holdFree(s) < materials.metals + materials.parts) blocker = `Free ${materials.metals + materials.parts} hold units for the recovered materials.`;
  else if (retain !== null && (!Array.isArray(retain) || retain.length !== retained.length || retained.length > berths))
    blocker = 'Choose current crew within the available flagship berths.';
  else if (retain !== null && !Debt.inDefault(s) && severance && s.company.cash + proceeds.cash - severance < -DIFFICULTIES[s.difficulty].creditLimit)
    blocker = 'The company account cannot cover this crew plan’s severance.';
  else if (dismantle && s.company.cash < fee + severance) blocker = 'The dismantling fee and crew severance require cash up front.';
  const severancePaid = Debt.inDefault(s) ? Math.min(severance, Math.max(0, Math.floor(s.company.cash + proceeds.cash))) : severance;
  return { ...proceeds, audit, cash: proceeds.cash - severancePaid - fee, fee, materials, keep: retained.length, retained, berths, supportReleased: (entry.ship.hands?.service ?? 0) + (entry.ship.hands?.deck ?? 0), payrollSaving, laidOff: laidOff.length,
    severance, severancePaid, unpaidSeverance: severance - severancePaid, blocker };
}

// A bonded sale and a voluntary surrender share the crew and hull handover.
export function sellFleetShip(s, entryId, { surrender = false, retain = null, dismantle = false } = {}) {
  const g = s.guard(); if (g) return g;
  const entry = getFleetShip(s, entryId);
  if (!entry) return s.say('That ship is no longer in your fleet.', false);
  const q = getFleetSaleQuote(s, entry, { surrender, retain, dismantle });
  if (q.blocker) return s.say(q.blocker, false);
  if(q.audit){
    const rejected=auditTitle(s,entry,q.audit);
    if(rejected)return s.say(rejected,false);
  }
  if (dismantle) {
    spend(s, entry, q.fee, 'repair');
    for (const [good, units] of Object.entries(q.materials)) recoverCargo(s, good, units);
  } else Debt.bookAssetProceeds(s, q, surrender);
  recordSalvageSale(s, entry.ship, q, !surrender && !dismantle);
  clearSoldCraft(s, entry);
  const movers = entry.crew.filter(({ name }) => q.retained.includes(name));
  for (const person of movers) {
    releaseShipAssignments(entry.ship, entry.crew, person);
    person.setCaptainStatus(false);
    person.post = null;
    s.company.crew.push(person);
    CrewCareer.recordPosting(s, person, s.ship, `Transferred when ${entry.ship.name} was ${dismantle ? 'dismantled' : 'sold'}`);
  }
  layOffShipCrew(s, entry.ship, entry.crew.filter((person) => !movers.includes(person)), entry.id, q.severancePaid, surrender ? 'surrender' : 'sale');
  s.ship.crewCount = s.company.crew.length;
  Debt.clearRecoveryHull(s, entry.id);
  s.fleet = s.fleet.filter((e) => e !== entry);
  pruneFollowUps(s);
  const parts = dismantle
    ? [`Dismantled ${entry.ship.name} for ${formatTallies(q.fee)}`, `recovered ${q.materials.metals} metals and ${q.materials.parts} parts`]
    : [`${surrender ? 'Surrendered' : 'Sold'} the ${entry.ship.name} for ${formatTallies(q.value)}`];
  if (q.forWages) parts.push(formatTallies(q.forWages) + ' paid outstanding wages');
  if (q.toLender > 0) parts.push(`${formatTallies(q.toLender)} went to ${s.loan.lender}`);
  if (movers.length) parts.push(`${movers.map((c) => c.name).join(', ')} joined your crew`);
  if (q.laidOff) parts.push(`${q.laidOff} crew signed off`);
  if (q.severancePaid) parts.push(formatTallies(q.severancePaid) + ' paid in severance');
  if (q.unpaidSeverance) parts.push(formatTallies(q.unpaidSeverance) + ' added to crew claims');
  s.say(`${parts.join('; ')}.`);
  s.checkLoanPaidOff();
  return { ok: true, message: s.lastMessage };
}

// ---------------------------------------------------------- the daily run

export function runFleetDay(s) {
  if (!s.fleet?.length || s.isOver) return;
  pruneFollowUps(s);
  const underway = new Set(s.fleet.filter(({ ship }) => ship.travelPlan).map(({ id }) => id));
  const desk=s.processing?.coordinated?[]:null;
  if(desk)for(const e of s.fleet)if(e.mill)delete e.mill.intent;
  s.fleet.forEach((entry) => fleetDay(s, entry, underway.has(entry.id),desk));
  if(desk?.length) Mill.coordinate(s,desk);
  s.fleet.forEach((entry) => advanceCaptainAuthority(s, entry));
}

const atDisembarkationPort = (s, entry) => !systemById[entry.ship.location].wild
  || !(s.getOutpostAssignment(entry.id) || s.getFrontierFreightAssignment(entry.id) || Deep.mission(s,entry.id));

function fleetDay(s, entry, wasUnderway,desk) {
  const { ship } = entry;
  const view = fleetView(s, entry);
  const mods = view.getModifiers();
  const docked = !ship.travelPlan;
  const alongsidePort = docked && atDisembarkationPort(s, entry);
  const justLaunched = !wasUnderway && Mining.onMiningConvoy(s, entry);
  // Wages are paid with the company payroll; this books them to the ship.
  const payroll = crewPay(s, entry);
  entry.totals.costs += payroll;
  Duty.cost(s,entry,payroll,'wages');
  haulCost(s,entry.id,payroll);
  recordOutpostShipCost(s, entry.id, payroll);
  FrontierFreight.recordShipCost(s, entry.id, payroll);
  Circuits.recordCircuitCost(s, entry.id, payroll);
  recordOperations(ship, s.day, { costs: payroll, category:'payroll' });
  s.recordTaskFleetCost(entry.id, payroll);
  ServiceRoutes.recordFleetCost(s, entry, 'wages', payroll);
  Demand.recordFleetCost(s, entry, 'wages', payroll);
  Mining.recordFleetCost(s, entry, 'wages', payroll);
  SurveyExpeditions.recordCost(s, entry, payroll);
  Deep.track(s,entry,payroll+Watches.wages(ship),'wages');
  recordTugCost(s, entry, 'wages', payroll);
  recordSalvageCost(s, entry, 'wages', payroll);
  recordSide(s, entry.id, 'wages', payroll);
  if (docked || justLaunched) spend(s, entry, fleetBerth(s, ship), 'fees');
  if (docked) {
    Debt.inspectHull(s, entry.id, ship);
    if (maybeMissedWageTheft(s, entry)) return;
  }
  crewDay(s, entry, mods, docked, alongsidePort);
  feedOutpostCrew(s, entry);
  FrontierFreight.feedAtBerth(s, entry);
  CrewCareer.keepCommandWatch(s, view.activeCrew(), ship, { toLog: false, shipId: entry.id });
  CrewCareer.trainDay(s, entry.crew, ship, (...args) => view.grantXp(...args));
  // Docked captains need an actual course to train. Holding orders alone cannot teach a trade.
  Officers.officerDay(s, entry.crew, ship, (c, xp, focus, teacher) => {
    view.grantXp(c, xp, focus, 'Mentored by ' + teacher.name);
    Growth.practise(s, c, focus, 1, { toLog: false });
  }, { toLog: false, mentoring: !docked });
  Growth.dailyGrowth(s, entry.crew, ship, !docked, { toLog: false, portPractice: false });
  if (s.fleetCommand.chartered) Growth.checkRaises(s, entry);
  if (serviceBlocker(ship)) {
    if (alongsidePort) handleResignation(s, entry);
    return;
  }
  const wearChance = (docked ? 0.06 : 0.18) * modValue(mods, 'wearMult') * ageWearMultiplier(ship, s.day) * (1 + 2 * Watches.shortage(ship));
  if (s.rng.next() < wearChance && ship.overhauledDay !== s.day) ship.applyCompartmentDamage(s.rng.pick(['engines', 'lifeSupport', 'sensors', 'reactor']), s.rng.int(1, 3));
  if (docked && maybeStealShip(s, entry)) return;
  if (alongsidePort) handleResignation(s, entry);
  const team=Deep.mission(s,entry.id);
  if(docked&&team)Deep.workDay(s,entry,team);
  else if (docked) portDay(s, entry, view,desk);
  else if (!justLaunched) travelDay(s, entry, view, mods);
  if (!entry.rescue && !ship.salvageDisabled && !Mining.onMiningConvoy(s, entry) && !s.taskFleetFor(entry.id)?.run?.contact?.fight) maybeFleetCall(s, entry);
}

function crewDay(s, entry, mods, docked, alongsidePort) {
  const { ship } = entry;
  const { rng } = s;
  const previousWatch=entry.crew.length;
  const healRate = modValue(mods, 'healMult');
  entry.crew = entry.crew.filter((c) => {
    const personal = personalEffects(c);
    c.updateDaily(rng, {
      fatigueRange: [2, 6],
      fatigueMultiplier: modValue(mods, 'fatigueMult') * modValue(personal, 'fatigueMult'),
      isOperating: !docked && c.isFit,
      habitat:ship.modules?.includes('mixed-habitat') && habitatPower(ship),
      moralePenaltyMultiplier: ship.fuel > 0 ? 1 : 1.8,
      shipIntegrity: ship.integrity,
      fatigueMoraleMult: modValue(personal, 'fatigueMoraleMult')
    });
    c.recoverDay(healRate);
    updateWagePressure(s, c, { remote: true });
    const safety = safetyUpdate(c, s.day);
    safetyUpdateLines(c, { ...safety, leaves: alongsidePort && safety.leaves }, ship.location, s.day).forEach((line) => report(s, entry, line));
    moraleDeparture(s, c, alongsidePort, modValue(personal, 'quitMult'));
    const reason = alongsidePort && !isAirborne(ship, c.name) ? portDeparture(s,c,ship) : null;
    if (reason) {
      if (reason !== 'retired') s.stats.crewQuit += 1;
      s.recordCrewDeparture(c, ship, reason);
      if (!safety.leaves) report(s, entry, reason === 'retired' ? `${c.name} retired at ${systemById[ship.location].short}.`
        : reason === 'pay' ? `${c.name} left for a better-paying berth at ${systemById[ship.location].short}.`
        : `${c.name} left at ${systemById[ship.location].short}.`);
      return false;
    }
    return true;
  });
  if(previousWatch && !entry.crew.length && docked && alongsidePort) replaceLastWatch(s,entry);
  if (entry.successor && !entry.crew.some((person) => person.name === entry.successor)) entry.successor = null;
  if (entry.orders.trainee && !entry.crew.some((person) => person.name === entry.orders.trainee)) entry.orders.trainee = null;
  if (!ship.captain || !entry.crew.includes(ship.captain)) {
    const next = promoteCaptain(s, entry);
    if (next) report(s, entry, `${next.name} takes command.`);
  }
  ship.crewCount = entry.crew.length;
}

// Only an actual last departure authorizes this handover. A hull purchased
// empty, held for sale, stripped by the owner or wrecked never triggers it.
export function replaceLastWatch(s,entry){
  const {orders:o,ship}=entry;
  if(entry.crew.length||!s.companyHq.active||o.hold||o.staffing==='manual'||o.authority==='approval'||
    !o.spendLimit||entry.holdUntil>s.day||ship.laidUp||ship.yardWork||ship.travelPlan||ship.activeContract||
    ship.salvageDisabled||ship.integrity<35||!ship.minCrew||ship.minCrew>ship.maxCrew||
    systemById[ship.location].wild||Debt.impoundBlocker(s,entry.id,ship)||s.getWageArrears().total)return false;
  const {archetypes,traits}=s.crewGenerator;
  const gen=new CrewGenerator({rng:cargoRng(s,entry,'handover/'+s.day),archetypes,traits});
  const candidates=gen.generateUniqueBatch(ship.minCrew+2,reservedNames(s),ship.location);
  const team=candidates.sort((a,b)=>b.effectiveSkill('command')-a.effectiveSkill('command')).slice(0,ship.minCrew);
  const pay=team.reduce((n,c)=>n+dailyPay(s,c,ship,entry.id),0);
  const cash=s.company.cash-Math.max(F.cashReserve,reserveBalance(s));
  if(team.length!==ship.minCrew||pay>fundsToday(s,entry)||cash<Math.max(recruitmentCash(s,pay),pay*29))return false;
  operatingSpend(s,entry,pay,'otherExpense');
  for(const c of team){
    entry.crew.push(c);
    Characters.onHired(s,c,{port:ship.location});
    CrewCareer.recordPosting(s,c,ship,'HQ handover at '+systemById[ship.location].short);
    s.stats.hires++;
  }
  ship.crewCount=team.length;
  report(s,entry,'HQ signed a replacement watch of '+team.length+' for '+formatTallies(pay)+' after the last departure.');
  return true;
}

export function repairPlan(s, entry, view = fleetView(s, entry), workshop = false) {
  if (!Object.values(entry.ship.compartments).some(n => n < entry.orders.repairBelow)) return null;
  const available = s.company.cash - Math.max(F.cashReserve, reserveBalance(s)) - s.getWageArrears().total;
  return view.captainRepair(entry.orders.repairBelow, Math.min(available, fundsToday(s, entry)), undefined, workshop);
}

// After a wage walkout, require a funded payroll cycle for automatic
// recruitment until the company goes a quarter without another walkout.
export function recruitmentCash(s, bonus = 0) {
  if (!s.crewDepartures?.cases.some(c => c.reason === 'arrears' && s.day - c.day < 90)) return bonus;
  return bonus + 28 * (s.dailyWages + s.fleetWages + Watches.fleetPay(s) + bonus);
}

// Commission only real vacancies. An injury never authorizes a permanent hire.
// Charge the bonus once. The payroll system continues to pay actual wages.
export function reliefHire(s,e,w,reserve){
  const preview=reliefQuote(s,e,w,reserve);
  if(!preview||typeof preview==='string')return preview;
  if(preview.reason)return preview.reason;
  const {chosen,commit,signing}=preview,{ship}=e;
  operatingSpend(s,e,signing,'otherExpense');
  w.hireUsed+=commit;w.signing+=signing;
  for(const {hand,bonus} of chosen){
    w.hires++;e.crew.push(hand);ship.crewCount=e.crew.length;
    Characters.onHired(s,hand,{port:ship.location});
    CrewCareer.recordPosting(s,hand,ship,'Replacement at '+systemById[ship.location].short);
    s.stats.hires++;
    w.lastHire=hand.name+' · '+hand.archetype+' · '+formatTallies(bonus)+' signing, '+formatTallies(bonus)+'/day.';
    report(s,e,'Hired '+w.lastHire);
  }
  return null;
}

// Rebuild the same local shortlist without drawing from the live generator.
export function reliefQuote(s,e,w,reserve){
  const {ship,orders:o}=e;
  if(e.crew.length>=Math.min(ship.maxCrew,ship.minCrew)||!w.hiring)return null;
  if(w.stop||o.hold||o.authority==='approval'||o.staffing==='manual'||e.holdUntil>s.day||
    !ship.captain?.isFit||ship.travelPlan||ship.laidUp||ship.yardWork||Debt.impoundBlocker(s,e.id,ship)||
    systemById[ship.location].wild||s.getWageArrears().total)return 'Hiring paused by orders, ship status or overdue wages.';
  const rng=cargoRng(s,e,'hire/'+ship.location+'/'+Math.floor(s.day/7));
  const {archetypes,traits}=s.crewGenerator;
  const generator=new CrewGenerator({rng,archetypes,traits});
  const taken=reservedNames(s);
  const batch=w.hireOnJob&&w.recovery&&!w.pair;
  const count=batch?ship.minCrew-e.crew.length:1;
  const offers=generator.generateUniqueBatch(count+2,new Set(),ship.location)
    .filter(c=>c.isFit&&!taken.has(c.name.normalize('NFC').toLowerCase())&&!Characters.survivorHireBlocker(s,c))
    .map(hand=>({hand,bonus:dailyPay(s,hand,ship,e.id)})).sort((a,b)=>a.bonus-b.bonus);
  if(offers.length<count)return 'Hiring needs more local hands than are available this week.';
  const chosen=offers.slice(0,count);
  const signing=chosen.reduce((sum,x)=>sum+x.bonus,0),commit=signing*29;
  const result={chosen,signing,commit};
  const blocked=reason=>({...result,reason});
  if(commit>w.hiring-w.hireUsed)return blocked('Hiring needs '+formatTallies(commit)+' of allowance for a signing bonus and 28 days of wages.');
  if(signing>fundsToday(s,e)||s.company.cash<Math.max(reserve+commit,recruitmentCash(s,signing)))
    return blocked('Hiring needs room in the daily limit and '+formatTallies(commit)+' above protected cash.');
  if(batch){
    const crew=[...e.crew,...chosen.map(x=>x.hand)];
    const trial={...e,crew,ship:Object.assign(Object.create(ship),{crewCount:crew.length}),
      dailySpend:{day:s.day,amount:signing+(e.dailySpend.day===s.day?e.dailySpend.amount:0)}};
    const offer=replacementJob(s,trial,w.limit,reserve+signing,w);
    if(!offer)return blocked('Hiring waits for an eligible job with the proposed crew.');
    if(w.payback){
      // Payroll during flight is already in expected net. Count the signing
      // bonus and uncovered days only, never the same day's wages twice.
      const hurdle=signing*(1+Math.max(0,w.payback-offer.busy));
      if(offer.expected<hurdle)return blocked('Hiring waits for '+formatTallies(hurdle)+' to cover signing and '+w.payback+' days of new pay. Best job nets '+formatTallies(offer.expected)+'.');
    }
  }
  return result;
}

function portDay(s, entry, view,desk) {
  // Keep paying the existing watch and berth, but do not replace departing
  // hands or buy discretionary yard work on an impounded hull.
  if (Debt.impoundBlocker(s, entry.id, entry.ship)) return;
  if (entry.rescue?.docked && waitForRelief(s, entry, view, 0)) return;
  if (s.getTugAssignment(entry.id) || s.getSalvageSearch(entry.id) || s.getSalvageSide(entry.id) || s.getCrewRescueDuty(entry.id)) return;
  if (entry.ship.salvageAccount && !entry.ship.captain) return;
  if(Duty.assigned(s,entry))return Duty.run(s,entry,view);
  if(entry.ship.accordHold){
    if(entry.orders.hold&&!s.getOtherRegularDuty(entry.id)&&!s.taskFleetFor(entry.id)&&!s.getMiningAssignment(entry.id)&&!s.getSurveyAssignment(entry.id))return;
    delete entry.ship.accordHold;
  }
  const { ship, orders } = entry;
  const { rng } = s;
  const here = systemById[ship.location];
  if(haulFor(s,entry.id) && here.wild)return runHaul(s,entry);
  if (s.getOutpostAssignment(entry.id) && here.wild) return runOutpostShip(s, entry);
  if (here.wild && FrontierFreight.runShip(s, entry)) return;
  if (here.wild) return Demand.returnFrontierShip(s, entry);
  const mine=s.getMiningAssignment(entry.id);
  const floor=reserveBalance(s);
  const spare = () => Math.min(s.company.cash - Math.max(F.cashReserve,floor), fundsToday(s, entry));
  const service = ServiceRoutes.routeAssignment(s, entry);
  const onOreRoute = SupplyChain.onOreRoute(s, entry);
  const earnedRoute = Demand.fleetAssignment(s, entry);

  // Staffing: the captain signs on local hands.
  if (ship.captain && orders.staffing !== 'manual') {
    const ordinaryTarget = orders.staffing === 'full' ? (ship.optimalCrew ?? ship.minCrew) : ship.minCrew;
    const target = Math.max(ordinaryTarget, entry.mill ? 3 : service || onOreRoute || earnedRoute || mine ? 2 : 1);
    const missing = Math.min(target, ship.maxCrew) - entry.crew.length;
    // Avoid paying signing bonuses while the previous watch is still owed wages.
    if (missing > 0 && !s.getWageArrears().total && s.company.cash >= recruitmentCash(s)) {
      const names = s.reservedCrewNames();
      s.company.availableCrew.forEach(c => names.add(c.name));
      s.crewGenerator.generateUniqueBatch(missing, names, here.id).forEach((hand) => {
        const bonus = dailyPay(s, hand, ship, entry.id);
        if (spare() < bonus || s.company.cash < recruitmentCash(s, bonus)) return;
        operatingSpend(s, entry, bonus, 'otherExpense');
        entry.crew.push(hand);
        Characters.onHired(s, hand);
        CrewCareer.recordPosting(s, hand, ship, 'Signed on at ' + here.short);
        s.stats.hires += 1;
        report(s, entry, `Signed on ${hand.name} (${hand.archetype}) at ${here.short}.`, false);
      });
      ship.crewCount = entry.crew.length;
    }
  }

  // An empty hull still pays berth fees. Nobody aboard can sign yard orders.
  const plan = ship.captain ? repairPlan(s, entry, view) : null;
  if (plan?.points) {
    scheduleRepairs(ship, s.day, plan.points, plan.keys);
    operatingSpend(s, entry, plan.cost, 'repair');
    fitRepair(s, ship.location, plan.cost);
    s.recordCaptainRepair(plan.cost);
    report(s, entry, plan.label + ' at ' + here.short + ' · ' + plan.points + ' points for ' + formatTallies(plan.cost) + '. ' + serviceBlocker(ship), false);
    return;
  }

  // Shore leave for a tired crew.
  const avgFatigue = entry.crew.length ? entry.crew.reduce((a, c) => a + c.fatigue, 0) / entry.crew.length : 0;
  if (avgFatigue >= F.leaveFatigue && s.day - entry.lastLeaveDay > 2 && spare() > view.getRestCost()) {
    operatingSpend(s, entry, view.getRestCost(), 'otherExpense');
    entry.crew.forEach((c) => c.rest(rng));
    entry.lastLeaveDay = s.day;
    report(s, entry, `Shore leave at ${here.short}.`, false);
  }

  if (runHaul(s,entry) || Circuits.runCircuitShip(s, entry) || runOutpostShip(s, entry) || FrontierFreight.runShip(s, entry) || runDevelopmentShip(s, entry)) return;
  if (SurveyExpeditions.workDay(s, entry, view)) return;
  if (workBlocker(s, entry)) return;
  if ((entry.holdUntil ?? 0) > s.day) return;

  if (s.taskFleetFor(entry.id)) return;
  if (entry.mill) {
    if(desk && !(entry.mill.move && !entry.mill.move.arrived) && !entry.mill.away && !orders.hold && orders.authority!=='approval')return desk.push(entry);
    return Mill.run(s,entry,view);
  }
  if (mine && Mining.runMineShip(s, entry, view)) return;

  if (earnedRoute) {
    Demand.dispatchAssigned(s, earnedRoute, entry);
    return;
  }

  if (onOreRoute) {
    const { to, days, contract } = oreRouteStatus(s, entry, view);
    if (to && depart(s, entry, view, to, contract, days)) {
      if (contract) SupplyChain.awardChainContract(s, entry, true);
      else if (bookOnWay(s, entry)) return;
      report(s, entry, contract ? `Left with ${contract.cargoUnits} ore for Tern Kilns.`
        : `Flying empty to ${systemById[to].short} on the ${CINDER_CHAIN.oreRoute.name}.`, false);
    }
    return;
  }

  if (service) {
    if (!SERVICE_ROUTE.ports.includes(here.id)) {
      const hop = nextHop(here.id, SERVICE_ROUTE.ports[0], (a, b) => Reach.laneOpen(s, a, b));
      if (hop && depart(s, entry, view, hop, null, laneDays(here, systemById[hop]))) {
        bookOnWay(s, entry);
        report(s, entry, `Repositioning to ${systemById[hop].short} for the ${SERVICE_ROUTE.name}.`, false);
      }
    } else {
      const contract = ServiceRoutes.scheduledContract(s, entry);
      if (contract && depart(s, entry, view, contract.destination, contract, contract.durationDays, contract.payout)) {
        ServiceRoutes.departed(s, entry, contract);
        report(s, entry, `Scheduled sailing to ${systemById[contract.destination].short}: ${contract.cargo}.`, false);
      }
    }
    return;
  }

  const dispatch = orders.dispatch;
  if (dispatch?.port === ship.location && !checkIn(s, ship.name, dispatch, here.id)) dispatch.arrived = true;
  const destination = dispatchDestination(entry) ?? orders.sendTo;
  if (destination && destination !== ship.location) {
    const hop = nextHop(ship.location, destination, (a, b) => fleetLaneOpen(s, ship, a, b));
    if (hop && depart(s, entry, view, hop, null, laneDays(here, systemById[hop]))) {
      bookOnWay(s, entry);
      report(s, entry, `Leaving ${here.short} for ${systemById[hop].short}${hop === destination ? '' : ` on the way to ${systemById[destination].short}`}.`, false);
    }
    return;
  }
  if (orders.hold || dispatch?.mode === 'hold') return;

  workBrokers(s,entry,view);
}

// Quote today's local fallback without consuming an offer, advancing the
// simulation RNG or drawing funds. Recheck the same terms on acceptance.
export function replacementJob(s,entry,limit,reserve,policy=null,feedback=null){
  const {ship,orders}=entry,here=systemById[ship.location];
  if(orders.hold||(!policy&&orders.authority==='approval')||entry.holdUntil>s.day||
    !ship.captain?.isFit||ship.travelPlan||ship.activeContract||workBlocker(s,entry))return null;
  const world=Reach.contractWorld(s),view=fleetView(s,entry);
  const ports=world.destinations(here).filter(id=>systemById[id].region===here.region&&
    fleetLaneOpen(s,ship,here.id,id)&&fleetLaneOpen(s,ship,id,here.id));
  if(!ports.length)return null;
  const broker=Object.create(s.contractBoard);
  broker.rng=cargoRng(s,entry,'replacement/'+s.day+'/'+here.id);
  const candidates=[];
  // HQ may also check the civilian desks. These still require a suitable
  // hull and crew, authority, a live client and a fully funded manifest.
  const other=policy?.civilian?['Passenger','Survey','Scouting']:[];
  const boards=F.offersPerDay+other.length;
  const depots=policy?.depots?ports:[];
  const skipped=label=>{
    if(!feedback)return;
    const counts=feedback.excluded??={};
    counts[label]=(counts[label]??0)+1;
  };
  for(let i=0;i<boards+depots.length;i++){
    const local=i>=boards;
    const to=local?depots[i-boards]:broker.rng.pick(ports);
    const lot=local&&Depots.available(s,here.id,to,view.getCargoCapacity());
    if(local&&!lot)continue;
    const kind=local?'Freight':other[i-F.offersPerDay]??(i%2?'Emergency Delivery':'Freight');
    const c=broker.generateContract(s.day,here,s.reputation,world,{to,kind});
    if(lot)Depots.manifest(c,lot);
    if(broker.rng.next()<Reach.rivalShare(s,here.id)*REACH_RULES.snipeChance){skipped('A competitor took the job');continue;}
    const offer=evaluateOffer(s,entry,view,c,false,skipped);
    if(!offer)continue;
    if(concern(s,entry,c)){skipped('Crew objected');continue;}
    if(policy&&c.companyId===policy.id){skipped('Lost buyer');continue;}
    if(policy&&s.day+offer.days>policy.recovery.until){skipped('Outside assignment dates');continue;}
    // Explain the closest usable alternative without weakening the owner's order.
    const reject=reason=>{
      skipped('Captain’s limits or return requirements');
      if(feedback&&(!feedback.reason||offer.perDay>feedback.score)){
        feedback.reason=c.type+' to '+systemById[to].short+' skipped · '+reason;
        feedback.score=offer.perDay;
      }
    };
    if(policy&&offer.chance<policy.odds){reject(offer.chance+'% success, below '+policy.odds+'%.');continue;}
    if(policy&&offer.net<policy.minimum){reject(formatTallies(offer.net)+' expected, below '+formatTallies(policy.minimum)+'.');continue;}
    const plan=planFleetLeg(s,entry,to,c.durationDays,null,{reserveFloor:reserve});
    if(plan.blocker){reject(plan.blocker);continue;}
    if(plan.cost>limit){reject(formatTallies(plan.cost)+' to depart, over '+formatTallies(limit)+'.');continue;}
    if(s.company.cash-plan.cost<reserve){reject('Departure would breach the cash reserve.');continue;}
    const back=view.returnLeg(c);
    if(back.fuel>view.getFuelCapacity()){skipped('Beyond return range');continue;}
    // Include the departure watch at both berths. Travel-day wages are
    // already included in the broker's outbound estimate.
    const pay=crewPay(s,entry)+Watches.wages(ship);
    const castOff=pay+s.getFleetDockFee(here.id);
    const returnCost=back.fuel*s.fuelPriceAt(to)+back.costs+
      (back.back+1)*pay+s.getFleetDockFee(to);
    const outward=offer.net-castOff;
    const margin=outward-returnCost;
    if(policy?.emptySafe&&margin<0){reject(formatTallies(margin)+' after an empty return.');continue;}
    const pair=policy&&policy.pairMode!=='off'?Returns.find(s,entry,policy,plan,back,c):null;
    const pairedNet=pair?margin+pair.fee:null;
    if(policy?.pairMode==='require'&&(!pair||pairedNet<=0)){
      reject(pair?'Paid return would still lose money.':'No funded return to this port.');continue;
    }
    const singleDays=offer.days+1,roundDays=singleDays+back.back+1;
    const best=policy?.pairMode==='best';
    const take=pair&&pairedNet>0&&(!best||pairedNet/roundDays>=outward/singleDays);
    const expected=take?pairedNet:outward,busy=take?roundDays:singleDays;
    const daily=Math.floor(expected/busy);
    if((best&&expected<=0)||(policy?.dayFloor&&daily<policy.dayFloor)){
      reject(formatTallies(daily)+' per day after departure costs.');continue;
    }
    const key=[s.day,c.id,to,c.companyId,c.type,offer.payout,offer.chance,plan.cost,margin,
      ...(lot?[lot.good,lot.qty,lot.cost]:[]),
      ...(take?[pair.good,pair.qty,pair.fee,pair.goods]:[])].join('/');
    const score=expected/busy;
    candidates.push({...offer,plan,margin,returnCost,key,score,castOff,outward,expected,daily,busy,
      pair:take?pair:null,pairedNet:take?pairedNet:null,nextId:broker.nextId});
  }
  candidates.sort((a,b)=>{
    if(policy?.pairMode==='prefer'&&!!a.pair!==!!b.pair)return a.pair?-1:1;
    return policy&&(!policy.emptySafe||policy.pairMode==='best')?b.score-a.score:b.margin-a.margin;
  });
  if(feedback)feedback.choices=candidates.slice(0,4);
  return candidates[0]??null;
}

export function launchReplacement(s,entry,offer){
  const {plan,contract}=offer;
  const view=fleetView(s,entry);
  s.contractBoard.nextId=offer.nextId;
  BoardFunds.reserve(s,contract,view);
  if(contract.depot)Depots.collect(s,contract);
  contract.advance=Math.round(view.getContractPayout(contract)*CONTRACT_ADVANCE_SHARE);
  launchConsignedFreight(s,entry,plan,contract);
  earn(s,entry,contract.advance);
  if(offer.civilian){
    report(s,entry,'Civilian desk · '+contract.type+' to '+systemById[plan.to].short+' · projected '+formatTallies(offer.daily)+'/day including departure.',false);
    return;
  }
  report(s,entry,'Accepted '+contract.type+' to '+systemById[plan.to].short+(Duty.assigned(s,entry)?'. HQ will review work on arrival.':'. Holding on arrival.'));
}

// Keep the mining assignment. A relief contract gets one legal, local
// departure, then the captain must reassess the claim at the next port.
export function mineReliefJob(s,entry,view,margin) {
  const holder=s.mining.claims[s.getMiningAssignment(entry.id)]?.assignment;
  if (!holder || holder.shipId!==entry.id || holder.escortId || holder.cargo || holder.ready ||
      entry.orders.hold || entry.orders.authority==='approval' || entry.ship.travelPlan || entry.ship.activeContract ||
      workBlocker(s,entry)) return null;
  return workBrokers(s,entry,view,{holder,margin});
}

export function overflowFreight(s,entry,view,book,floor) {
  if(!entry.mill||entry.mill.batch||entry.mill.away||entry.orders.authority==='approval'||entry.orders.hold
    ||entry.ship.activeContract||entry.ship.travelPlan||workBlocker(s,entry))return null;
  return workBrokers(s,entry,view,{book,floor});
}

// A restricted trade can disappear from the local board altogether. Keep the
// original orders when choosing the next port. Never invent a new lane or job.
export function specialistMarkets(focus, candidates, world) {
  if (!['Mining','Scrapping','salvage'].includes(focus)) return [];
  const types = focusTypes(focus).filter(type=>CONTRACT_TYPES[type].offered);
  return candidates.filter(id=>types.some(type=>CONTRACT_TYPES[type].offered(systemById[id],world.security(id))));
}

function workBrokers(s,entry,view,relief=null) {
  const {ship,orders}=entry, {rng}=s, here=systemById[ship.location], dispatch=orders.dispatch;
  // Work the brokers for a job that fits the orders. Marrow Line works the
  // same brokers and sometimes gets there first.
  const world = Reach.contractWorld(s);
  const destinations = world.destinations(here).filter((id) => fleetLaneOpen(s, ship, here.id, id));
  if (!destinations.length) return;
  const focus = orders.focus === 'any' ? [] : focusTypes(orders.focus)
    .filter((type) => canFlyContract(ship, type) && (CONTRACT_TYPES[type].offered?.(here, world.security(here.id)) ?? true));
  // A captain with open orders can ask for a load that suits the hull.
  // Use an existing broker slot. The client must still fund the entire job.
  if (s.setupChoices?.tiered && orders.focus === 'any' && ship.design && !relief) {
    const design = ship.design;
    if (design.hardpoints !== 'none' && ['cruiser', 'line'].includes(design.frame)) focus.push('Escort');
    else if (orders.search==='civilian' && s.day>365 && ship.cargoCapacity>=60 &&
        canFlyContract(ship,'Freight') && !['lab','probes'].includes(design.mission) &&
        world.freightRate(here.id,destinations[0],'machine parts')) focus.push('Freight');
    else if (entry.idleDays > 0) {
      if (['lab', 'probes'].includes(design.mission)) focus.push('Survey');
      else if (ship.cargoCapacity >= 180) focus.push('Freight');
      else if (ship.minCrew <= 3) focus.push('Emergency Delivery');
    }
  }
  const extended = !relief && orders.search === 'broker' && orders.authority !== 'approval'
    && fundsToday(s, entry) >= F.brokerFee && s.company.cash - F.brokerFee >=
      Math.max(F.cashReserve, reserveBalance(s)) + s.getWageArrears().total;
  if (extended) {
    operatingSpend(s, entry, F.brokerFee, 'otherExpense');
    entry.totals.brokerFees = (entry.totals.brokerFees ?? 0) + F.brokerFee;
    report(s, entry, 'Broker search at ' + here.short + ' · ' + formatTallies(F.brokerFee) + ' for ' + F.extraOffers + ' more leads.', false);
  }
  const sector = workRegion(entry);
  const nextMarkets = specialistMarkets(orders.focus, destinations.filter(id=>!sector || systemById[id].region===sector),world);
  const offers = Array.from({ length: F.offersPerDay + (extended ? F.extraOffers : 0) }, (_, index) => s.contractBoard.generateContract(s.day, here, s.reputation, world,
    index === 0 && focus.length ? { to: rng.pick(nextMarkets.length ? nextMarkets : destinations), kind: rng.pick(focus) } : undefined));
  if (s.reachRng.next() < Reach.rivalShare(s, here.id) * REACH_RULES.snipeChance) {
    const best = offers.reduce((a, c) => (c.payout > a.payout ? c : a));
    offers.splice(offers.indexOf(best), 1);
    report(s, entry, `${RIVAL.name} beat her to the ${best.type} job to ${systemById[best.destination].short}.`, false);
  }
  if (['salvage','Scrapping','Salvage Lead'].includes(orders.focus) && !relief) {
    for (const [i,c] of offers.entries()) {
      if (companyCanPost(s,c.companyId,c.type)) offers[i] = BoardFunds.clearanceBid(s,c,view) ?? c;
    }
  }
  const ranked = offers.map((c) => evaluateOffer(s, entry, view, c)).filter(Boolean).sort((a, b) => b.perDay - a.perDay);
  if (relief?.book) {
    const {book,floor}=relief;
    const feasible=[];
    for(const {contract:c,net} of ranked){
      const to=systemById[c.destination];
      if(!['Freight','Emergency Delivery'].includes(c.type)||to.region!==here.region||
        !to.connectedSystems.includes(here.id)||!book.canFund(c,view))continue;
      const plan=planFleetLeg(s,entry,c.destination,c.durationDays,null,{reserveFloor:floor});
      if(plan.blocker||plan.cost>fundsToday(s,entry)||plan.cost>s.company.cash-floor||
        view.returnLeg(c).fuel>view.getFuelCapacity())continue;
      const margin=net-view.emptyReturnCost(c,view.getContractEconomics(c))
        -Mill.due(s,entry)-Watches.wages(ship);
      if(margin>=Math.max(1,orders.millFloor??1000))feasible.push({c,margin});
    }
    for(const {c,margin} of feasible.sort((a,b)=>b.margin-a.margin)){
      if(depart(s,entry,view,c.destination,c,c.durationDays,null,{protectReserve:true,reserveFloor:floor}))
        return {to:c.destination,margin};
    }
    return null;
  }
  if (relief) {
    const floor=reserveBalance(s);
    for (const offer of ranked) {
      const c=offer.contract;
      if (systemById[c.destination].region!==here.region || offer.perDay<relief.margin) continue;
      const plan=planFleetLeg(s,entry,c.destination,c.durationDays,null,{reserveFloor:floor});
      if (plan.blocker || plan.cost>s.company.cash-floor) continue;
      relief.holder.side=true;
      if (depart(s,entry,view,c.destination,c,c.durationDays,null,{protectReserve:true})) return offer;
      relief.holder.side=false;
    }
    return null;
  }
  const bookable = ranked.find(({ contract, chance }) => (orders.authority === 'approval' || chance >= RISK_POLICIES[orders.risk].minChance)
    && !planFleetLeg(s, entry, contract.destination, contract.durationDays, null, { reserveFloor: reserveBalance(s) }).blocker);
  if (bookable) noteSuitableOffer(ship, s.day, bookable.contract);
  if (orders.authority === 'approval') {
    const retained=entry.jobOffers.filter(offer=>offer.origin===here.id&&offer.expiryDay>=s.day);
    const added=ranked.slice(0,Math.max(0,F.offersPerDay-retained.length)).map(({contract})=>contract);
    entry.jobOffers=[...retained,...added].slice(0,F.offersPerDay);
    reportApprovals(s,entry,added);
    return;
  }
  // A high-paying offer can still be impossible to launch on this budget.
  // Check the civilian desk before waiting, subject to the same owner limits.
  if(!bookable && orders.search==='civilian' && !s.getWageArrears().total){
    const floor=Math.max(F.cashReserve,reserveBalance(s));
    const offer=replacementJob(s,entry,fundsToday(s,entry),floor,{
      id:null,civilian:true,depots:true,recovery:{until:Infinity},odds:0,minimum:0,
      emptySafe:false,pairMode:'off',dayFloor:Math.max(1,orders.minimumNet)
    });
    if(offer){
      launchReplacement(s,entry,{...offer,civilian:true});
      return;
    }
  }
  if (ranked.length) {
    for (const offer of ranked) {
      if (depart(s, entry, view, offer.contract.destination, offer.contract, offer.contract.durationDays, null, { protectReserve: true })) {
        report(s, entry, `Took ${withArticle(offer.contract.type)} job to ${systemById[offer.contract.destination].short}: ${formatTallies(offer.payout)}, ${offer.chance}% odds, ${offer.days} day(s).`, false);
        break;
      }
    }
    return;
  }
  entry.idleDays += 1;
  if (!orders.minimumNet && (entry.idleDays >= F.idleDaysBeforeMoving || (!focus.length && nextMarkets.length)) && dispatch?.mode !== 'port') {
    // Keep quoting local work during the cooldown. Never throttle paid
    // voyages, a distress response, or an owner's explicit course.
    const dry = !focus.length && nextMarkets.length;
    if (entry.lastSearchDay && s.day - entry.lastSearchDay < (dry ? 4 : 14)) return;
    const open = Reach.openNeighbours(s, here.id).filter((id) => fleetLaneOpen(s, ship, here.id, id));
    const region = workRegion(entry);
    const candidates = region ? open.filter((id) => systemById[id].region === region) : open;
    if (!candidates.length) return;
    const sites = specialistMarkets(orders.focus,candidates,world);
    const market = sites.length ? sites : candidates.filter((id) => focus.includes(systemById[id].contractBias));
    const next = rng.pick(market.length ? market : candidates);
    const waited = entry.idleDays;
    if (!next) return;
    if (depart(s, entry, view, next, null, laneDays(here, systemById[next]), null, { protectReserve: true })) {
      entry.lastSearchDay = s.day;
      bookOnWay(s, entry);
      report(s, entry, `No suitable work at ${here.short} for ${waited} days. Trying ${systemById[next].short}.`);
    }
  }
}

function chooseTrainingLead(entry, view, contract) {
  let work = contract;
  if (work.coachedLead) {
    work = { ...contract };
    delete work.jobLead;
    delete work.coachedLead;
  }
  if (!entry.orders.trainee || work.jobLead || !entry.ship.captain?.isFit || CONTRACT_TYPES[work.type]?.illegal) return work;
  const trainee = entry.crew.find((person) => person.name === entry.orders.trainee && person !== entry.ship.captain && person.isFit);
  if (!trainee) return work;
  const coached = { ...work, jobLead: trainee.name, coachedLead: true };
  const floor = Math.max(entry.orders.trainingOdds, RISK_POLICIES[entry.orders.risk].minChance);
  return view.getSuccessChance(coached) >= floor ? coached : work;
}

function reportTrainingLead(s, entry, contract) {
  if (!contract.coachedLead) return;
  const captain = entry.ship.captain;
  const trainee = entry.crew.find(({ name }) => name === contract.jobLead);
  if (!captain || !trainee) return;
  const line = captain.name + ' supervised ' + trainee.name + ' on the ' + contract.type + ' job.';
  noteJobMoment(contract, s.day, line, [captain, trainee]);
  report(s, entry, trainee.name + ' took the lead under ' + captain.name + '’s supervision.', false);
}

// Price and settle optional loads on a separate random stream. Checking
// a dock must not reroll weather, rival bids or other ships' work.
function cargoRng(s, entry, token) {
  let seed = s.rng.seed ^ 0x4c4f4144;
  for (const ch of entry.id + '/' + token) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return new RNG(seed);
}

// Only call after an ordinary empty leg has actually launched. The
// consignment cannot fund departure, change the course, or delay pickup.
// The broker sells part of a hold on that timetable, not an entire sailing.
export function bookOnWay(s, entry, occupied = 0) {
  const { ship, orders } = entry;
  const plan = ship.travelPlan;
  if (!plan || plan.contractId || ship.activeContract || !ship.captain || orders.backload === 'off'
    || orders.authority === 'approval' || (orders.backload !== 'allow' && !focusAccepts(orders.focus, 'Freight'))
    || !canFlyContract(ship, 'Freight') || !fleetLaneOpen(s, ship, plan.from, plan.to)) return false;
  const region = workRegion(entry);
  if (region && systemById[plan.to].region !== region) return false;
  const view = fleetView(s, entry);
  const room = Math.floor(view.getCargoCapacity()) - occupied;
  if (room < 8) return false;
  const here = systemById[plan.from];
  const world = Reach.contractWorld(s);
  if (!world.destinations(here).includes(plan.to)) return false;
  // No paid search or rerolls. Other carriers can clear the dock first.
  const broker = Object.create(s.contractBoard);
  broker.rng = cargoRng(s, entry, s.day + '/' + plan.from + '/' + plan.to);
  if (broker.rng.next() < 0.20 + 0.45 * Reach.rivalShare(s, plan.from)) return false;
  const c = broker.generateContract(s.day, here, s.reputation, world, { to: plan.to, kind: 'Freight' });
  // Public top-ups require separate permission. Book only after loading the
  // buyer's own lot, so the second purchase cannot take its stock or space.
  const duty=Duty.assigned(s,entry)&&s.accords.watch;
  const lot=occupied&&duty?.topUp&&Depots.available(s,plan.from,plan.to,room);
  if(lot){
    const cargo=Depots.manifest({...c},lot);
    const chosen=evaluateOffer(s,entry,view,cargo,true);
    if(chosen&&chosen.days===plan.totalDays&&!concern(s,entry,chosen.contract)){
      const job=chosen.contract;
      BoardFunds.reserve(s,job,view);
      Depots.collect(s,job);
      s.contractBoard.nextId=broker.nextId;
      job.backload=chosen.payout;job.advance=0;
      ship.activeContract=job;plan.contractId=job.id;
      reportTrainingLead(s,entry,job);
      report(s,entry,'Public depot · '+lot.qty+' '+job.cargo+' for '+systemById[plan.to].short+' · '+formatTallies(job.backload)+' on delivery · '+chosen.chance+'% odds.',false);
      return true;
    }
  }
  const base = laneDays(here, systemById[plan.to]);
  const units = Math.min(room, broker.rng.int(8, 40));
  c.payout = Math.round(c.payout * (base / c.durationDays) * (units / 80));
  c.cargoUnits = units;
  c.durationDays = base;
  c.successAdj = 8; // small pre-packed lots
  const offer = evaluateOffer(s, entry, view, c, true);
  if (!offer || offer.days !== plan.totalDays || (occupied && concern(s,entry,offer.contract))) return false;
  const load = offer.contract;
  BoardFunds.reserve(s, load, view);
  s.contractBoard.nextId = broker.nextId;
  load.backload = offer.payout;
  load.advance = 0;
  ship.activeContract = load;
  plan.contractId = load.id;
  reportTrainingLead(s, entry, load);
  report(s, entry, 'On the way to ' + systemById[plan.to].short + ': ' + units + ' units of ' + load.cargo +
    ' · ' + formatTallies(load.backload) + ' on delivery · ' + offer.chance + '% odds · no extra days.', false);
  return true;
}

// What a fleet captain thinks a job is worth, or null if the orders rule it out.
export function evaluateOffer(s, entry, view, contract, onWay = false, onDecline = null) {
  const decline = label => { onDecline?.(label); return null; };
  const { ship, orders } = entry;
  if (coldCargoBlocker(ship, contract)) return decline('Cargo needs refrigeration');
  if (!companyCanPost(s, contract.companyId, contract.type) || BoardFunds.quote(s, contract, view)?.blocked) return decline('Client cannot fund the job');
  if (Characters.jobBlocker(entry.crew, contract.type) || safetyBlocker(entry.crew, ship, contract, s.day)) return decline('Crew restrictions or safety');
  if (!canFlyContract(ship, contract.type) || !fleetLaneOpen(s, ship, ship.location, contract.destination)) return decline('Hull or lane unavailable');
  if (!(onWay && orders.backload === 'allow') && !focusAccepts(orders.focus, contract.type)) return decline('Fleet job preferences');
  const region = workRegion(entry);
  if (region && systemById[contract.destination].region !== region) return decline('Outside assigned sector');
  if (CONTRACT_TYPES[contract.type]?.illegal || Work.lawBlocker(s, contract)) return decline('Operating licence or legal restriction');
  const module = CONTRACT_TYPES[contract.type]?.requiresModule;
  if (module && !hasEquipment(ship, module) && !miningDronesReady(ship, contract)) return decline('Missing mission equipment');
  const fit = entry.crew.filter((c) => c.isFit).length;
  if (fit < Math.min(contract.requiredCrewMinimum, ship.maxCrew ?? Infinity)) return decline('Not enough fit crew');
  const unmet = Object.entries(contract.requires ?? {}).some(([k, min]) => typeof ship.compartments[k] !== 'number' || ship.compartments[k] < min);
  if (unmet) return decline('Compartment requirements');
  const days = view.voyageDaysFor(contract.destination, contract.durationDays);
  if (view.getVoyageFuel(days) > view.getFuelCapacity()) return decline('Tank too small');
  const stores = onWay ? null : provisionQuote(s, view, contract.destination, days);
  if (stores?.blocker) return decline('Insufficient voyage stores');
  contract = chooseTrainingLead(entry, view, contract);
  const chance = view.getSuccessChance(contract);
  if (chance < RISK_POLICIES[orders.risk].minChance) return decline('Below Fleet risk threshold');
  const payout = view.getContractPayout(contract);
  const recovery=view.contractRecovery(contract,chance);
  const pPartial=recovery.partialChance/100;
  const pFail=recovery.failureChance/100;
  // Fuel, stores, tolls and wages are already committed on a positioning
  // leg. A shipper pays for the spare space only on delivery.
  if (onWay) {
    const expected = payout * (chance / 100 + 0.55 * pPartial);
    if (expected <= pFail * 2500 || payout < 1) return null;
    return { contract, chance, days, payout };
  }
  const advance = Math.round(payout * CONTRACT_ADVANCE_SHARE);
  const costs = view.getVoyageFuel(days) * Reach.fuelPriceOf(s, ship.location) + (view.dailyWages + Watches.wages(ship)) * days + Regions.tollFor(s, ship.location, contract.destination, ship) + (stores?.cost ?? 0) + Watches.rationEstimate(s, ship, days);
  const net = payout * (chance / 100 + 0.55 * pPartial) + advance * pFail - costs;
  if (net <= 0) return decline("Voyage costs exceed expected pay");
  // A broker search also costs a day alongside. Do not waive a captain's
  // minimum for an uncertain outcome or treat the daily limit as income.
  const afterBerth = net - fleetBerth(s,ship) - view.dailyWages - Watches.wages(ship);
  if (orders.minimumNet && afterBerth < orders.minimumNet*(days+1)) return decline('Below daily earnings order');
  return { contract, chance, days, payout, net: Math.round(net), perDay: net / days };
}

export function salvageEscortOffer(s, entry, region, margin, funds) {
  const view = fleetView(s, entry);
  const here = systemById[entry.ship.location];
  if (here.region !== region || entry.ship.travelPlan || entry.ship.activeContract || funds < 8000) return null;
  const open = Reach.openNeighbours(s, here.id).filter((to) => systemById[to].region === region && !Regions.isGateLane(here.id, to)
    && fleetLaneOpen(s, entry.ship, here.id, to)).sort((a, b) =>
    laneDays(here, systemById[a]) - laneDays(here, systemById[b]) || Reach.securityOf(s, b) - Reach.securityOf(s, a));
  const world = Reach.contractWorld(s);
  for (const id of open) {
    const to = systemById[id];
    const base = laneDays(here, to);
    const risk = Math.max(10, 62 - Math.floor(Reach.securityOf(s, id) / 2));
    const fee = Math.min(funds, 9300 + base * 920 + risk * 48);
    const backDays = view.getVoyageDays(laneDays(to, here)) + Reach.travelDelay(s, to.id, here.id);
    const days = view.voyageDaysFor(id, base);
    if (days + backDays > 7) continue;
    const contract = s.contractBoard.generateContract(s.day, here, s.reputation, world, { to: id, kind: 'Escort', cargo: 'a waiting local convoy' });
    Object.assign(contract, { payout: fee, risk, durationDays: base, requiredCrewMinimum: 2 });
    const quote = evaluateOffer(s, entry, view, contract);
    if (!quote || quote.chance < 68) continue;
    const returnCost = view.getVoyageFuel(backDays) * Reach.fuelPriceOf(s, to.id);
    const net = Math.min(1, quote.chance / 100 + view.contractRecovery(contract,quote.chance).partialChance/100 * 0.55) * fee
      - (view.getVoyageFuel(days) * Reach.fuelPriceOf(s, here.id) + returnCost + (crewPay(s, entry) + Watches.wages(entry.ship)) * (days + backDays) + Watches.rationEstimate(s, entry.ship, days + backDays) + s.getFleetDockFee(to.id));
    const leg = planFleetLeg(s, entry, id, base, null, { reserveDays: 1 });
    if (!leg.blocker && net - (leg.stores?.cost ?? 0) >= margin) return { contract, leg, returnCost, fee };
  }
  return null;
}

export function launchSalvageEscortJob(s, entry, offer) {
  const advance = Math.round(offer.fee * CONTRACT_ADVANCE_SHARE);
  launchConsignedFreight(s, entry, offer.leg, { ...offer.contract, advance });
  earn(s, entry, advance);
}

function departureFuel(s, entry, view, days, available = Infinity, required = view.getVoyageFuel(days)) {
  const price = Reach.fuelPriceOf(s, entry.ship.location);
  const room = Math.max(0, view.getFuelCapacity() - entry.ship.fuel);
  const minimum = Math.max(0, Math.min(room, required + view.getDailyFuelBurn() * 2 - entry.ship.fuel));
  const want = s.company.cash - F.cashReserve > room * price ? room : minimum;
  const affordable = Math.floor(Math.max(0, available) / price);
  return { price, required, units: Math.min(want, affordable) };
}

export function planFleetLeg(s, entry, to, baseDays, togetherDays = null, { extraCost = 0, reserveDays = 0, requiredFuel = 0, frontier = false, survey = false, reserveFloor = 0, reservedStores = {} } = {}) {
  const { ship } = entry;
  const view = fleetView(s, entry);
  const here = systemById[ship.location];
  const open = survey ? Reach.laneOpen(s,here.id,to) : frontier && (Demand.frontierPassage(s, here.id, to) || supplyPassage(s, entry.id, here.id, to)
    || FrontierFreight.passage(s, entry.id, here.id, to))
    ? Reach.laneOpen(s, here.id, to,!!haulFor(s,entry.id)) : fleetLaneOpen(s, ship, here.id, to);
  const blocker = workBlocker(s, entry)
    ?? (ship.travelPlan || ship.activeContract ? 'Already committed to another voyage.' : null)
    ?? (entry.holdUntil > s.day ? `Held until day ${entry.holdUntil}.` : null)
    ?? (smallCraftOf(ship) && here.id !== to ? 'Tier 1 craft need a carrier to leave this system, even without a gate.' : null)
    ?? (!here.connectedSystems.includes(to) || !open ? 'No open lane to that port.' : null);
  if (blocker) return { blocker };
  const days = togetherDays ?? view.voyageDaysFor(to, baseDays);
  const stores = provisionQuote(s, view, to, days, reservedStores);
  if (stores?.blocker) return { blocker: stores.blocker };
  const supplyCost = stores?.cost ?? 0;
  const required = Math.max(view.getVoyageFuel(days) + requiredFuel, stores?.fuel ?? 0);
  const minimum = Math.max(0, required - ship.fuel);
  const price = Reach.fuelPriceOf(s, here.id);
  const toll = Regions.tollFor(s, here.id, to, ship);
  if (required > view.getFuelCapacity()) return { blocker: 'The tank is too small for this leg.' };
  if (here.wild && minimum) return { shortFuel: minimum, blocker: `Needs ${minimum} more fuel to get home. There is no depot at this approach.` };
  if (here.wild) return { blocker: null, days, to, units: 0, fuelCost: 0, toll: 0, cost: 0 };
  const available = fundsToday(s, entry) - toll - extraCost - supplyCost;
  if (minimum * price > available) return { blocker: 'The captain’s spending limit cannot cover departure.' };
  // Regular freight buys a reserve when possible. A delay should not automatically need an emergency tender.
  const budget = Math.min(available, s.company.cash + (reserveFloor ? -reserveFloor : DIFFICULTIES[s.difficulty].creditLimit) - toll - extraCost - supplyCost);
  if ((minimum > 0 || supplyCost > 0) && minimum * price > budget)
    return { blocker: reserveFloor ? 'Waiting for cash above the operating reserve.' : 'The account cannot cover departure fuel and provisions.' };
  const want = Math.min(view.getFuelCapacity(), required + reserveDays * view.getDailyFuelBurn()) - ship.fuel;
  const units = Math.max(minimum, Math.min(want, Math.floor(budget / price)));
  return { blocker: null, days, to, units, fuelCost: units * price, toll, stores, cost: units * price + toll + supplyCost };
}

export function fuelReliefOperation(s, entry, units) {
  const { ship } = entry;
  const need = Math.max(0, units - ship.fuel);
  if (need) {
    const cost = need * Reach.fuelPriceOf(s, ship.location);
    if (need + ship.fuel > fleetView(s, entry).getFuelCapacity() || cost > fundsToday(s, entry)
      || s.company.cash - cost < -DIFFICULTIES[s.difficulty].creditLimit) return false;
    ship.fuel += need;
    operatingSpend(s, entry, cost, 'fuel');
  }
  ship.fuel -= units;
  return true;
}

export function launchFleetLeg(s, entry, plan) {
  const view = fleetView(s, entry);
  entry.ship.refuel(plan.units, view.getFuelCapacity());
  operatingSpend(s, entry, plan.fuelCost, 'fuel');
  operatingSpend(s, entry, plan.toll, 'otherExpense');
  loadProvisionOrder(s, entry.ship, plan.stores, (cost) => operatingSpend(s, entry, cost, 'tradeBuy'));
  beginFleetLeg(entry, view, plan.to, plan.days, null, plan.stores);
  if (plan.stores) report(s, entry, provisionNote(plan.stores).trim(), false);
  if (plan.toll) s.stats.gateJumps = (s.stats.gateJumps ?? 0) + 1;
}

export function launchConsignedFreight(s, entry, plan, contract) {
  contract = chooseTrainingLead(entry, fleetView(s, entry), contract);
  launchFleetLeg(s, entry, plan);
  entry.ship.travelPlan.contractId = contract.id;
  entry.ship.activeContract = contract;
  reportTrainingLead(s, entry, contract);
}

export function launchDemandFreight(s, entry, plan, contract, escortCost) {
  launchConsignedFreight(s, entry, plan, { ...contract, advance: Math.round(contract.payout * Demand.advanceShare(contract)) });
  if (escortCost) operatingSpend(s, entry, escortCost, 'otherExpense');
  const { advance } = entry.ship.activeContract;
  earn(s, entry, advance);
  Demand.recordFleetIncome(s, entry, advance);
}

function beginFleetLeg(entry, view, to, days, contractId = null, provision = null) {
  const { ship } = entry;
  ship.fuel = Math.max(0, ship.fuel - view.getJumpFuelCost());
  ship.travelPlan = { from: ship.location, to, daysRemaining: days, totalDays: days, contractId, mode: 'NORMAL' };
  if (provision) ship.travelPlan.rationRate = provision.rate;
  entry.supplyBlocker = null;
  ship.jumps = (ship.jumps ?? 0) + 1;
  entry.idleDays = 0;
}

// Tops up the tank on the company account and launches. False if it can't go.
function depart(s, entry, view, to, contract, baseDays, fixedRate = null, { ownerApproved = false, protectReserve = false, reserveFloor = 0 } = {}) {
  const { ship } = entry;
  const here = systemById[ship.location];
  if (contract && (coldCargoBlocker(ship, contract) || BoardFunds.quote(s, contract, view)?.blocked)) return false;
  if (contract && (!companyCanPost(s, contract.companyId, contract.type) || safetyBlocker(entry.crew, ship, contract, s.day))) return false;
  const module = CONTRACT_TYPES[contract?.type]?.requiresModule;
  if (module && !hasEquipment(ship, module) && !miningDronesReady(ship, contract)) return false;
  if (!fleetLaneOpen(s, ship, ship.location, to)) return false;
  if (Regions.tollBlocker(s, ship.location, to, ship)) return false;
  if(smallCraftOf(ship) && ship.location!==to)return false;
  const days = view.voyageDaysFor(to, baseDays);
  const stores = provisionQuote(s, view, to, days);
  const waitForStores = (text) => { entry.supplyBlocker = { day: s.day, text }; return false; };
  if (stores?.blocker) return waitForStores(stores.blocker);
  const supplyCost = stores?.cost ?? 0;
  const toll = Regions.tollFor(s, ship.location, to, ship);
  const budget = ownerApproved ? Infinity : fundsToday(s, entry);
  const reserve = protectReserve ? Math.max(reserveFloor, reserveBalance(s)) : 0;
  const available = protectReserve && reserve ? Math.min(budget, Math.max(0, s.company.cash - reserve)) : budget;
  const { price, units, required } = departureFuel(s, entry, view, days, available - toll - supplyCost, stores?.fuel);
  if (toll + supplyCost > available || (available !== Infinity && ship.fuel + units < required)) {
    if (stores) return waitForStores('Departure provisions and return fuel exceed the captain’s available budget.');
    if (available < budget && s.day - (entry.reserveNoticeDay ?? -99) >= 5) {
      entry.reserveNoticeDay = s.day;
      report(s, entry, 'Waiting for departure funds above the company cash reserve.', false);
    }
    return false;
  }
  const cost = units * price + toll + supplyCost;
  if (cost > 0 && s.company.cash - cost < -DIFFICULTIES[s.difficulty].creditLimit) {
    if (stores) return waitForStores('The company account cannot cover provisions and return fuel.');
    if (entry.idleDays % 5 === 0) report(s, entry, `Can't cover fuel and tolls at ${here.short}: the company account is over its limit.`);
    entry.idleDays += 1;
    return false;
  }
  if (stores && ship.fuel + units < required) return waitForStores('Waiting for funds for the return fuel reserve.');
  if (contract && objectToJob(s,entry,contract)) return false;
  if (units > 0) {
    ship.refuel(units, view.getFuelCapacity());
    operatingSpend(s, entry, units * price, 'fuel');
  }
  if (ship.fuel < required) return false;
  if (toll) operatingSpend(s, entry, toll, 'otherExpense');
  loadProvisionOrder(s, ship, stores, (amount) => operatingSpend(s, entry, amount, 'tradeBuy'));
  if (stores) report(s, entry, provisionNote(stores).trim(), false);
  if (contract) contract = chooseTrainingLead(entry, view, contract);
  beginFleetLeg(entry, view, to, days, contract?.id, stores);
  if (contract) {
    BoardFunds.reserve(s, contract, view);
    contract.advance = Math.round((fixedRate ?? view.getContractPayout(contract)) * CONTRACT_ADVANCE_SHARE);
    earn(s, entry, contract.advance, fixedRate !== null);
    useMiningDrones(ship, contract);
    ship.activeContract = contract;
    if (contract.notes?.includes(BoardFunds.clearanceNote))
      report(s,entry,'Private buyer short of funds. Regional clearance booked at 85% of the posted rate.',false);
    reportTrainingLead(s, entry, contract);
    ServiceRoutes.trialDeparture(s, contract, days);
  }
  return true;
}

function travelDay(s, entry, view, mods) {
  if (entry.ship.salvageDisabled) return;
  const { ship } = entry;
  const { rng } = s;
  const plan = ship.travelPlan;
  const burn = view.getDailyFuelBurn();
  consumeVoyageStores(s, ship, entry.crew, (message) => report(s, entry, message));
  if (s.taskFleetFor(entry.id)?.run?.contact?.fight) {
    ship.fuel = Math.max(0, ship.fuel - burn);
    return;
  }
  const convoy = Mining.onMiningConvoy(s, entry);
  if (!convoy && waitForRelief(s, entry, view, burn)) return;
  Mining.checkRaid(s, entry);
  if (ship.fuel >= burn) {
    ship.fuel -= burn;
  } else {
    const price = Math.round(Reach.fuelPriceOf(s, plan.from) * 3);
    ship.fuel = Math.max(0, ship.fuel + 15 - burn);
    spend(s, entry, 15 * price, 'fuel');
    report(s, entry, `Ran dry mid-lane: emergency tender, ${formatTallies((15 * price))}.`);
    noteJobMoment(ship.activeContract, s.day, 'Ran out of fuel and waited for an emergency tender.', entry.crew, true);
  }
  // Independent incidents would move the paired ships onto different clocks.
  if (!convoy && !Demand.frontierPassage(s, plan.from, plan.to) && plan.daysRemaining > 1 && rng.next() < 0.05 * modValue(mods, 'incidentMult')) {
    if (rng.next() < 0.5) {
      const damage = ship.applyDamage(rng.int(2, 7) * modValue(mods, 'damageMult'));
      report(s, entry, `Ran into trouble between stations: hull -${damage}.`, false);
      if (damage > 0) noteJobMoment(ship.activeContract, s.day, `Damaged the hull between stations (${damage} points).`, entry.crew, damage >= 7);
    } else {
      plan.daysRemaining += 1;
      plan.totalDays += 1;
      report(s, entry, 'Held up a day by traffic control.', false);
      noteJobMoment(ship.activeContract, s.day, 'Traffic control held the ship for a day.', entry.crew);
    }
  }
  plan.daysRemaining -= 1;
  if (plan.daysRemaining > 0) return;

  const destination = systemById[plan.to];
  ship.location = plan.to;
  const capCommand = ship.captain?.effectiveSkill('command') ?? 50;
  const navSkill = view.getBestCrew('navigation')?.effectiveSkill('navigation') ?? 50;
  const patrol = remotePatrol(s, ship, destination.id, navSkill, (fine) => spend(s, entry, fine, 'fees', 'otherExpense'));
  if (patrol) report(s, entry, patrol);
  const risk = Math.max(3, (Math.max(5, 100 - Reach.securityOf(s, destination.id)) * 0.6 + Math.max(0, (70 - ship.integrity) * 0.5)
    - (capCommand - 50) / 5 - (navSkill - 50) / 5) * modValue(mods, 'incidentMult'));
  if (rng.int(1, 100) <= risk) {
    const damage = ship.applyDamage(rng.int(2, 9) * modValue(mods, 'damageMult'));
    report(s, entry, `Incident on approach to ${destination.short}: hull -${damage}.`, false);
    if (damage > 0) noteJobMoment(ship.activeContract, s.day, `Damaged the hull on approach to ${destination.short} (${damage} points).`, entry.crew, damage >= 7);
  }
  if (ship.activeContract && ship.activeContract.destination === destination.id) resolveFleetContract(s, entry, view, mods);
  SurveyExpeditions.arrived(s, entry, view, plan);
  ship.travelPlan = null;
  Mill.arrived(s,entry);
  Debt.inspectHull(s, entry.id, ship);
  Demand.finishAssignmentVoyage(s, entry);
  Duty.arrived(s,entry);
  notePort(s, destination.id);
  if (!s.taskFleetFor(entry.id)?.run) finishFleetDepartures(s, entry);
  if (!s.fleet.includes(entry)) return;
  checkIn(s, ship.name, entry.orders.dispatch, destination.id);
  if (entry.orders.sendTo === ship.location) {
    entry.orders.sendTo = null;
    entry.orders.hold = true;
    report(s, entry, `Arrived at ${destination.short} as ordered. Holding for you.`);
  }
}

function maybeMissedWageTheft(s, entry) {
  return entry.ship.captain?.wageArrears?.notice <= s.day && maybeStealShip(s, entry);
}

export function finishFleetDepartures(s, entry) {
  const ship = entry.ship;
  if (ship.travelPlan || !atDisembarkationPort(s, entry) || maybeMissedWageTheft(s, entry)) return;
  const headcount = entry.crew.length;
  entry.crew = entry.crew.filter((person) => {
    const reason = isAirborne(ship,person.name) ? null : portDeparture(s,person,ship);
    if (!reason) return true;
    s.recordCrewDeparture(person, ship, reason);
    if (reason !== 'retired') s.stats.crewQuit += 1;
    const action = reason === 'retired' ? ' retired at ' : reason === 'pay' ? ' left for a better-paying berth at ' : ' signed off at ';
    report(s, entry, person.name + action + systemById[ship.location].short + '.');
    return false;
  });
  if (!entry.crew.some(({ name }) => name === entry.orders.trainee)) entry.orders.trainee = null;
  if (!entry.crew.some(({ name }) => name === entry.successor)) entry.successor = null;
  ship.crewCount = entry.crew.length;
  if (!entry.crew.includes(ship.captain)) promoteCaptain(s, entry);
  handleResignation(s, entry);
  if (entry.crew.length < headcount) s.reconcileCharacters();
}

function resolveFleetContract(s, entry, view, mods) {
  const { ship } = entry;
  const contract = ship.activeContract;
  const rng = contract.backload ? cargoRng(s, entry, contract.id) : s.rng;
  const rules = CONTRACT_TYPES[contract.type] ?? CONTRACT_TYPES.Freight;
  const chance = view.getSuccessChance(contract);
  const decider = view.getContractSkill(contract).actor;
  const roll = rng.int(1, 100);
  const result=raidArrival(s,ship,contract,Apprentice.resultFor(view,contract,chance,roll));
  const to = systemById[contract.destination].short;
  const fit = entry.crew.filter((c) => c.isFit);
  const fixedRate = ServiceRoutes.serviceRate(s, entry, contract);
  const side = s.getSalvageSide(entry.id);
  const sideRate = contract.backload ?? (side?.contract === contract.id ? side.fee : null);
  const circuitFee = Circuits.circuitRate(s, entry, contract);
  const demandFreight = Demand.isDemandContract(contract);
  let paid = contract.advance ?? 0;
  s.stats.fleetJobs = s.stats.fleetJobs ?? { succeeded: 0, partial: 0, failed: 0 };
  if (result === 'SUCCESS') {
    let payout = circuitFee ?? fixedRate ?? sideRate ?? view.getContractPayout(contract);
    if (circuitFee === null && sideRate === null) payout *= Work.successBonus(rules, rng).mult;
    Work.jobWear(ship, rules, rng);
    payout = BoardFunds.cap(contract, Math.round(payout));
    earn(s, entry, Math.max(0, payout - paid), fixedRate !== null);
    paid = Math.max(paid, payout);
    fit.forEach((c) => { c.morale = clamp(c.morale + rng.int(2, 6)); });
    s.changeReputation((2 + (rules.repBonus ?? 0)) * F.repShare);
    entry.jobs.succeeded += 1;
    if (ship.captain) captainRecord(ship.captain, s.day, entry.id).jobs += 1;
    s.stats.fleetJobs.succeeded += 1;
    report(s, entry, `${contract.type} to ${to} delivered: ${formatTallies(payout)} in total.`);
  } else if (result === 'PARTIAL') {
    const payout = BoardFunds.cap(contract, Math.round((circuitFee ?? fixedRate ?? sideRate ?? view.getContractPayout(contract)) * 0.55));
    earn(s, entry, Math.max(0, payout - paid), fixedRate !== null);
    paid = Math.max(paid, payout);
    entry.crew.forEach((c) => { c.fatigue = clamp(c.fatigue + rng.int(4, 10)); });
    s.changeReputation(1 * F.repShare);
    entry.jobs.partial += 1;
    s.stats.fleetJobs.partial += 1;
    report(s, entry, `${contract.type} to ${to} only partly done: ${formatTallies(payout)} (55%).`);
  } else {
    const damage = ship.applyDamage(rng.int(4, 14) * rules.damageMult * modValue(mods, 'damageMult'));
    entry.crew.forEach((c) => { c.morale = clamp(c.morale - Math.max(1, rng.int(3, 9) - Math.round(c.resolve / 30))); });
    let hurt = '';
    const victim = rng.pick(fit);
    if (victim && rng.next() < 0.3 * modValue(mods, 'injuryMult') * modValue(personalEffects(victim), 'injuryMult')) {
      victim.injuredDays = Math.max(victim.injuredDays, protectedDays(victim, rng.int(2, 6)));
      Growth.noteInjury(victim);
      s.stats.injuries += 1;
      hurt = ` ${victim.name} was hurt.`;
      noteJobMoment(contract, s.day, hurt, [victim], true);
    }
    s.changeReputation(-4 * F.repShare);
    entry.jobs.failed += 1;
    s.stats.fleetJobs.failed += 1;
    report(s, entry, `${contract.type} to ${to} failed: ${contract.backload || isMillDelivery(contract) ? 'no payment' : 'deposit only'}, hull -${damage}.${hurt}`);
  }
  const watch = view.activeCrew();
  CrewCareer.jobExperience(s, watch, ship, contract, result, decider, (...args) => view.grantXp(...args), { toLog: false, shipId: entry.id });
  Growth.contractGrowth(s, watch, ship, contract, result, decider, { toLog: false });
  const lesson=Apprentice.learn(s,entry,view,contract,result);
  const rescue=Apprentice.creditRelief(view,contract);
  if(lesson) report(s,entry,lesson,false);
  if(rescue) report(s,entry,rescue);
  closeLot(s,contract,result,paid,entry);
  recordSurveyJob(s, view, contract, result, lanePlaces(contract.origin, contract.destination));
  Reach.onContractResolved(s, contract, result, { fleet: true });
  Factions.onContractResolved(s, contract, result, { fleet: true });
  recordWork(s, contract, result);
  ServiceRoutes.recordTrial(s, contract, result);
  ServiceRoutes.serviceDelivered(s, entry, contract, result);
  if (SupplyChain.isChainContract(contract)) SupplyChain.finishChainContract(s, contract, result, { entry });
  if (demandFreight) {
    Demand.recordFleetIncome(s, entry, paid - (contract.advance ?? 0));
    Demand.finishTender(s, contract, result, paid, entry);
  }
  if (contract.backload) {
    if(Duty.assigned(s,entry)){
      const w=s.accords.watch;
      if(w.cover?.entry===entry.id)w.cover.income+=paid;
      if(s.accords.order?.carrier===entry.id||w.extraLeg){
        w.extraIncome+=paid;
        w.extraDone++;
        w.extraLeg=false;
      }else if(!w.ready){
        w.positionIncome+=paid;
        if(paid>0)w.positions++;
      }else{
        w.returns+=paid;
        if(paid>0)w.paid++;
      }
    }
    entry.totals.backloadIncome = (entry.totals.backloadIncome ?? 0) + paid;
    Demand.recordFleetIncome(s, entry, paid);
    ServiceRoutes.recordPositioningReceipt(s, entry, paid);
    report(s, entry, 'On the way · ' + contract.cargoUnits + ' units of ' + contract.cargo + ' to ' + to +
      ' · ' + result.toLowerCase() + ' · ' + formatTallies(paid) + ' earned toward trip costs.', false);
  }
  if(contract.depot){
    const units=Depots.unload(s,contract,result);
    if(Duty.assigned(s,entry)){
      const w=s.accords.watch;
      w.depotLoads++;w.depotUnits+=units;w.depotIncome+=paid;
    }
    report(s,entry,'Depot · '+units+' of '+contract.cargoUnits+' '+contract.cargo+' delivered to '+to+'.',false);
  }
  if(Duty.assigned(s,entry)&&s.accords.watch.recovery)Duty.settled(s,entry,result,paid);
  BoardFunds.settle(s, contract, paid);
  if (circuitFee !== null) Circuits.settleCircuitLeg(s, entry, contract, result, paid);
  bookWorkSettlement(s, contract.type, paid, result);
  recordCrewRelations(s, entry.crew.filter(c=>c.isFit), result, contract.type, contract.risk, contract.crewMoments);
  rememberJob(s.day, entry.crew, ship, contract, result, { actor: decider });
  if(entry.orders.debrief && entry.orders.debrief!=='owner'){
    const available=Math.min(fundsToday(s,entry),s.company.cash-Math.max(F.cashReserve,reserveBalance(s))-s.getWageArrears().total);
    const reviews=localReview(s,entry,available,cost=>operatingSpend(s,entry,cost,'otherExpense'));
    if(reviews.length)report(s,entry,'Watch debrief · '+reviews.join(', '));
  }
  sendDebrief(s,entry);
  ship.totalMissionsCompleted += 1;
  ship.historyLog.unshift(`Day ${s.day}: ${contract.type} resolved as ${result}.`);
  if (ship.historyLog.length > 100) ship.historyLog.length = 100;
  const claim=s.mining.claims[s.getMiningAssignment(entry.id)];
  if (claim?.assignment?.side && claim.assignment.shipId===entry.id) {
    claim.assignment.side=false;
    claim.assignment.betweenJobs=true;
    claim.orders.last='Day '+s.day+' · '+contract.type+' '+result.toLowerCase()+' · '+formatTallies(paid)+' paid.';
  }
  closeManifest(s,ship,contract);
  ship.activeContract = null;
}

// Stops on the fewest-jumps route (breadth-first over the lane map).
export function fleetCourse(from, to, isOpen = () => true) {
  if (!Object.hasOwn(systemById, from) || !Object.hasOwn(systemById, to)) return null;
  const prev = { [from]: null };
  const queue = [from];
  while (queue.length) {
    const id = queue.shift();
    if (id === to) break;
    (systemById[id]?.connectedSystems ?? []).forEach((n) => {
      if (n in prev || !isOpen(id, n)) return;
      prev[n] = id;
      queue.push(n);
    });
  }
  if (!(to in prev)) return null;
  const stops = [];
  for (let at = to; at !== from; at = prev[at]) stops.push(at);
  return stops.reverse();
}

export const nextHop = (from, to, isOpen) => fleetCourse(from, to, isOpen)?.[0] ?? null;

// --------------------------------------------------------------- quarters

export function closeFleetQuarter(s) {
  const rows = s.fleet.map((e) => ({
    name: e.ship.name,
    income: e.totals.income - e.quarterStart.income,
    costs: e.totals.costs - e.quarterStart.costs
  }));
  for (const bay of stowedCraft(s).filter((item) => item.accounts)) {
    const { totals, quarterStart } = bay.accounts;
    const income = totals.income - quarterStart.income;
    const costs = totals.costs - quarterStart.costs;
    if (income || costs) rows.push({ name: bay.name, income, costs });
    bay.accounts.quarterStart = { ...totals };
  }
  s.fleet.forEach((e) => { e.quarterStart = { ...e.totals }; });
  return rows;
}

// ------------------------------------------------------------- save/load

export function serializeFleet(s) {
  return s.fleet.map((e) => {
    const { captain, ...ship } = e.ship;
    return {
      id: e.id,
      ship: { ...deepCopy(ship), captainIndex: captain ? e.crew.indexOf(captain) : null },
      crew: e.crew.map((c) => deepCopy(c)),
      orders: { ...e.orders },
      ...(e.mill?{mill:deepCopy(e.mill)}:{}),
      ...(e.idleBill?{idleBill:{...e.idleBill}}:{}),
      successor: e.successor ?? null,
      idleDays: e.idleDays, lastSearchDay: e.lastSearchDay ?? null,
      lastLeaveDay: e.lastLeaveDay,
      reports: [...e.reports],
      jobOffers: deepCopy(e.jobOffers),
      dailySpend: { ...e.dailySpend },
      rescue: e.rescue ? { ...e.rescue } : null,
      lastRescueDay: e.lastRescueDay,
      totals: { ...e.totals },
      quarterStart: { ...e.quarterStart },
      jobs: { ...e.jobs },
      acquiredDay: e.acquiredDay,
      lastCallDay: e.lastCallDay ?? null,
      callHistory: [...(e.callHistory ?? [])],
      authorityReview: e.authorityReview ? { ...e.authorityReview } : null,
      holdUntil: e.holdUntil ?? 0,
      ...(e.supplyBlocker ? { supplyBlocker: { ...e.supplyBlocker } } : {})
    };
  });
}

export function deserializeFleet(list, toCrew, day) {
  return (list ?? []).map((raw) => {
    const crew = (raw.crew ?? []).map(toCrew);
    const { captainIndex, ...fields } = deepCopy(raw.ship);
    const ship = Object.assign(new Ship({ name: fields.name }), fields);
    restoreVoyageStores(ship);
    Watches.restoreHands(ship);
    if (ship.design?.pattern) ship.design = normalizeDesign(ship.design);
    const salvage = validSalvageAccount(ship.salvageAccount);
    if (salvage) ship.salvageAccount = salvage;
    else delete ship.salvageAccount;
    loadDisabled(ship, day);
    restoreHullService(ship, day, true);
    if (ship.boardingKit) ship.boardingKit = boardingKit(ship);
    if (fields.operations) ship.operations = loadOperations(fields.operations, day);
    if (fields.utilization) ship.utilization = loadUtilization(fields.utilization, day);
    ship.captain = Number.isInteger(captainIndex) ? crew[captainIndex] ?? null : null;
    ship.crewCount = crew.length;
    const orders = normalizeOrders(raw.orders);
    const totals = { income: 0, costs: 0, ...raw.totals };
    if (!Number.isSafeInteger(totals.brokerFees) || totals.brokerFees < 1 || totals.brokerFees > totals.costs)
      delete totals.brokerFees;
    if (!Number.isSafeInteger(totals.initialOutlay) || totals.initialOutlay<=0) delete totals.initialOutlay;
    if (!crew.some((person) => person !== ship.captain && person.name === orders.trainee)) orders.trainee = null;
    return {
      id: raw.id,
      ship,
      crew,
      orders,
      ...Mill.load(raw,day,totals),
      successor: crew.some((person) => person !== ship.captain && person.name === raw.successor) ? raw.successor : null,
      idleDays: raw.idleDays ?? 0,
      lastSearchDay: Number.isSafeInteger(raw.lastSearchDay) && raw.lastSearchDay > 0 && raw.lastSearchDay <= day ? raw.lastSearchDay : null,
      lastLeaveDay: raw.lastLeaveDay ?? 0,
      reports: (raw.reports ?? []).slice(0, F.reportsKept),
      jobOffers: loadJobOffers(raw.jobOffers, ship),
      dailySpend: {
        day: Number.isSafeInteger(raw.dailySpend?.day) && raw.dailySpend.day >= 1 ? raw.dailySpend.day : 0,
        amount: Number.isSafeInteger(raw.dailySpend?.amount) && raw.dailySpend.amount >= 0 ? raw.dailySpend.amount : 0
      },
      rescue: loadRelief(raw.rescue, ship.travelPlan, day, ship.location),
      lastRescueDay: Number.isSafeInteger(raw.lastRescueDay) && raw.lastRescueDay >= 1 && raw.lastRescueDay <= day ? raw.lastRescueDay : null,
      totals,
      quarterStart: { income: 0, costs: 0, ...raw.quarterStart },
      jobs: { succeeded: 0, partial: 0, failed: 0, ...raw.jobs },
      acquiredDay: raw.acquiredDay ?? 1,
      lastCallDay: Number.isFinite(raw.lastCallDay) ? raw.lastCallDay : null,
      callHistory: Array.isArray(raw.callHistory) ? raw.callHistory.filter((id) => typeof id === 'string').slice(-6) : [],
      authorityReview: raw.authorityReview?.captain === ship.captain?.name ? loadAuthorityReview(raw.authorityReview, day) : null,
      holdUntil: Number.isFinite(raw.holdUntil) ? raw.holdUntil : 0,
      ...(Number.isSafeInteger(raw.supplyBlocker?.day) && raw.supplyBlocker.day >= 1 && raw.supplyBlocker.day <= day && typeof raw.supplyBlocker.text === 'string'
        ? { supplyBlocker: { day: raw.supplyBlocker.day, text: raw.supplyBlocker.text.slice(0, 160) } } : {})
    };
  });
}

function loadJobOffers(raw, ship) {
  return (Array.isArray(raw) ? raw : []).slice(0, F.offersPerDay).filter((job) => job && /^CT-\d+$/.test(job.id)
    && job.origin === ship.location && systemById[ship.location].connectedSystems.includes(job.destination)
    && Object.hasOwn(CONTRACT_TYPES, job.type) && !CONTRACT_TYPES[job.type].illegal
    && ['payout', 'durationDays', 'risk', 'requiredCrewMinimum', 'expiryDay'].every((key) => Number.isSafeInteger(job[key]) && job[key] > 0)
    && job.risk <= 95 && job.durationDays <= 19 && job.payout <= 200000)
    .map((job) => ({ ...job, requires: CONTRACT_TYPES[job.type].requires ?? {} }));
}

