import { HULL_SERVICE as R } from '../data/shipOperations.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { shipAge } from './ShipBuilder.js';
import { recordOperations } from './OperatingAccounts.js';
import { impoundBlocker } from './DebtRecovery.js';
import { fleetView, spend, yardDutyBlocker, fundsToday, operatingSpend } from './Fleet.js';
import { reserveFor } from './AccordDuty.js';
import { refitQuote, refitTarget } from './SalvageCompany.js';
import { COMPONENTS } from '../data/shipyard.js';
import { finishComputer } from './Derelict.js';
import { completeComponentRefit } from './Shipyard.js';

export const repairDays = (points) => Math.max(1, Math.min(7, Math.ceil(points / 100)));

export function scheduleRepairs(ship, day, points, keys) {
  ship.yardWork = { kind: 'repairs', port: ship.location, readyDay: day + repairDays(points), points, keys: [...keys] };
}

export function restoreHullService(ship, day, auxiliary) {
  const work = ship.yardWork;
  const repair = work?.kind === 'repairs' && Number.isSafeInteger(work.points) && work.points > 0 && work.points <= 1100
    && Array.isArray(work.keys) && work.keys.length > 0 && work.keys.length <= 11 && work.keys.every((key) => Object.hasOwn(ship.compartments, key));
  const computer = !auxiliary && work?.kind === 'petrel-computer' && ship.templateId === 'petrel' && work.registry === ship.registry;
  const refit = !auxiliary && work?.kind === 'component-refit' && ship.design && Object.hasOwn(COMPONENTS, work.slot)
    && Object.hasOwn(COMPONENTS[work.slot].options, work.part);
  if (ship.travelPlan || work?.port !== ship.location || !Number.isSafeInteger(work.readyDay) || work.readyDay > day + 8 ||
    !(repair || computer || refit || work.kind === 'overhaul' || (auxiliary && (work.kind === 'reactivate' || work.kind === 'salvage-refit' && ship.salvageAccount)))) delete ship.yardWork;
  if (!auxiliary || ship.travelPlan || ship.laidUp?.port !== ship.location || !Number.isSafeInteger(ship.laidUp.since)
    || ship.laidUp.since < 1 || ship.laidUp.since > day) delete ship.laidUp;
  if (!Number.isSafeInteger(ship.overhauledDay) || ship.overhauledDay < 1 || ship.overhauledDay > day) delete ship.overhauledDay;
}

export function serviceBlocker(ship) {
  if (ship.yardWork?.waiting) return 'Refit waiting for cargo, crew or craft to be cleared.';
  if (ship.yardWork) return `${{ repairs: 'Repair work', 'petrel-computer': 'Main computer restoration', 'component-refit': 'Component refit', overhaul: 'Overhaul', 'salvage-refit': 'Salvage refit', reactivate: 'Reactivation' }[ship.yardWork.kind]} completes on day ${ship.yardWork.readyDay}.`;
  if (ship.laidUp) return 'Laid up at the yard. Return the ship to service before flying.';
  return null;
}

export function fleetBerth(s, ship) {
  const fee = s.getFleetDockFee(ship.location);
  return ship.laidUp ? Math.ceil(fee * R.layUpBerthShare) : fee;
}

export function hullService(s, id, supply = false) {
  const entry = id === 'flagship' ? null : s.getFleetShip(id);
  const ship = id === 'flagship' ? s.ship : entry?.ship;
  if (!ship) return null;
  const port = systemById[ship.location];
  const age = shipAge(ship, s.day);
  const damage = Object.values(ship.compartments).reduce((sum, value) => sum + Math.max(0, R.overhaulCondition - value), 0);
  const view = entry ? fleetView(s, entry) : s;
  const overhaul = R.overhaulBase + Math.round(view.getRepairQuote('ALL').costPerPoint * damage * 0.85 + Math.min(age, 45) * 30);
  const days = Math.min(8, 3 + Math.floor(damage / 48) + Math.floor(Math.min(age, 45) / 20));
  const fees = s.getFleetDockFee(ship.location);
  const blocker = s.isOver ? 'The company is closed.' : ship.travelPlan || ship.activeContract ? 'Finish the current voyage first.'
    : !s.hasShipyard(port.id) ? 'Bring the ship to an operating shipyard.'
    : impoundBlocker(s, id, ship) ?? (s.taskFleetFor(id) ? 'Remove the ship from its fleet first.' : null)
      ?? (entry && !(supply && s.accords?.watch?.entry===id) ? yardDutyBlocker(s, entry) : null);
  return { age, overhaul, days, condition: R.overhaulCondition, berth: fees, storage: Math.ceil(fees * R.layUpBerthShare),
    activation: R.activationFee, work: ship.yardWork, laidUp: ship.laidUp, blocker };
}

export function serviceHull(s, id, action) {
  const guard = s.guard(); if (guard) return guard;
  const duty=s.accords?.watch;
  const covered=action==='overhaul'&&duty?.entry===id;
  const quote = hullService(s, id, covered);
  if (!quote) return s.say('That ship is no longer in the fleet.', false);
  if (quote.blocker) return s.say(quote.blocker, false);
  const entry = id === 'flagship' ? null : s.getFleetShip(id);
  const ship = entry?.ship ?? s.ship;
  if (ship.yardWork) return s.say(serviceBlocker(ship), false);
  if (action === 'lay-up') {
    if (!entry || ship.laidUp) return s.say('Choose an auxiliary ship in service to lay up.', false);
    ship.laidUp = { since: s.day, port: ship.location };
    Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
    entry.jobOffers = [];
    return s.say(`${ship.name} laid up for ${formatTallies(quote.storage)} per day in berth fees. Assigned crew stay on payroll.`);
  }
  if (action === 'reactivate' && (!entry || !ship.laidUp)) return s.say('Choose a laid-up ship to reactivate.', false);
  if (action === 'overhaul' && ship.laidUp) return s.say('Return the ship to service before commissioning an overhaul.', false);
  const salvage = action === 'salvage-refit' && entry ? refitQuote(s, ship) : null;
  if (action === 'salvage-refit' && (!salvage?.points || ship.laidUp)) return s.say('Choose a recovered hull in service that needs a salvage refit.', false);
  if (!['overhaul', 'reactivate', 'salvage-refit'].includes(action)) return s.say('Choose a yard service.', false);
  const cost = salvage ? salvage.cost : action === 'overhaul' ? quote.overhaul : quote.activation;
  if (cost > s.company.cash) return s.say(`The yard requires ${formatTallies(cost)} in cash.`, false);
  if(covered){
    if(s.accords.order?.carrier===id)return s.say('Clear the pending shipment first.',false);
    if(cost>Math.min(fundsToday(s,entry),duty.repairs-duty.used,s.company.cash-reserveFor(s,duty)))
      return s.say('Overhaul exceeds available repair budget, daily limit or cash above reserve.',false);
    duty.used+=cost;
    operatingSpend(s,entry,cost,'repair');
    s.recordCaptainRepair(cost);
  }
  ship.yardWork = { kind: action, port: ship.location, readyDay: s.day + (salvage?.days ?? (action === 'overhaul' ? quote.days : 1)) };
  if (covered) {
    entry.jobOffers=[];
  } else if (entry) {
    Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
    entry.jobOffers = [];
    spend(s, entry, cost, 'repair');
  } else {
    s.company.cash -= cost;
    s.trackFinance({ repair: cost });
    recordOperations(ship, s.day, { costs: cost, category:'repair' });
  }
  return s.say(`${ship.name} booked at the yard for ${formatTallies(cost)}. ${serviceBlocker(ship)}`);
}

export function advanceYardWork(s) {
  for (const ship of [s.ship, ...s.fleet.map((entry) => entry.ship)]) {
    if (!ship.yardWork || ship.yardWork.readyDay > s.day) continue;
    if (ship.yardWork.kind === 'petrel-computer') {
      finishComputer(s, ship);
    } else if (ship.yardWork.kind === 'repairs') {
      const { points, keys } = ship.yardWork;
      const restored = ship.repairCompartments(points, keys);
      ship.repairsPerformed += Number(restored > 0);
      s.log(`${ship.name} completed dock repairs and restored ${restored} points.`);
    } else if (ship.yardWork.kind === 'component-refit') {
      if (!completeComponentRefit(s, ship, ship.yardWork)) {
        ship.yardWork.waiting = true;
        continue;
      }
    } else if (ship.yardWork.kind === 'salvage-refit') {
      for (const key of Object.keys(ship.compartments)) ship.compartments[key] = Math.max(refitTarget, ship.compartments[key]);
      ship.integrity = ship.compartments.hull;
      ship.repairsPerformed += 1;
      s.log(`${ship.name} completed its salvage refit and is available for sale.`);
    } else if (ship.yardWork.kind === 'overhaul') {
      for (const key of Object.keys(ship.compartments)) ship.compartments[key] = Math.max(R.overhaulCondition, ship.compartments[key]);
      ship.integrity = ship.compartments.hull;
      ship.overhauledDay = s.day;
      ship.repairsPerformed += 1;
      s.log(`${ship.name} completed its overhaul. Age-related wear is reduced for a year.`);
    } else {
      delete ship.laidUp;
      s.log(`${ship.name} returned to service and is holding for orders.`);
    }
    delete ship.yardWork;
  }
}
