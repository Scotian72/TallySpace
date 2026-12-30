import { formatTallies } from '../currency.js';
import { systemById } from '../data/systems.js';
import { DIFFICULTIES } from '../data/rules.js';
import { FLEET_RELIEF_RULES as RULES } from '../data/fleetCommand.js';
import { smallCraftOf } from '../data/smallCraft.js';
import * as Fleet from './Fleet.js';

import * as Dispatch from './Dispatches.js';

const token=entry=>'fuel-'+entry.id+'-'+entry.rescue.opened;
export function fuelKnown(s,entry){
  if(!s.comms?.enabled||!entry?.rescue)return true;
  return Dispatch.heard(s,token(entry))||!s.comms.packets.some(p=>p.token===token(entry)&&p.target==='flagship');
}
function signalFuel(s,entry,note){
  if(s.comms?.enabled)Dispatch.report(s,entry.rescue.port,entry.ship.name+' · '+note,token(entry),true);
  else Fleet.report(s,entry,note);
}

const exact = (value) => Number.isSafeInteger(value) && value >= 0;

export function loadRelief(raw, plan, day, dock = null) {
  const parked = !plan && raw?.docked && dock === raw.port && systemById[dock]?.wild;
  if (!raw || (!parked && (!plan || raw.port !== plan.to)) || !exact(raw.opened) || raw.opened < 1 || raw.opened > day
    || raw.due !== raw.opened + RULES.responseDays || raw.due < day || !exact(raw.units) || raw.units < 1 || raw.units > 100) return null;
  const tenderDay = exact(raw.tenderDay) && raw.tenderDay > day && raw.tenderDay <= day + RULES.tenderDays ? raw.tenderDay : null;
  const helperId = !tenderDay && typeof raw.helperId === 'string' && /^FS-[1-9]\d{0,6}$/.test(raw.helperId) ? raw.helperId : null;
  return { ...(parked ? { docked: true } : {}), opened: raw.opened, due: raw.due, port: raw.port, units: raw.units, tenderDay, helperId };
}

function tenderQuote(s, rescue, base = RULES.callout) {
  return base + Math.round(s.fuelPriceAt(rescue.port) * RULES.fuelMarkup) * rescue.units;
}

function receiveRelief(s, entry, note, overdue = false) {
  const { rescue, ship } = entry;
  ship.refuel(rescue.units, Fleet.fleetView(s, entry).getFuelCapacity());
  if (overdue) {
    entry.crew.forEach((crew) => {
      crew.morale = Math.max(0, crew.morale - 8);
      crew.loyalty = Math.max(0, crew.loyalty - 4);
    });
    if (ship.captain?.captainRecord) ship.captain.captainRecord.trust = Math.max(0, ship.captain.captainRecord.trust - 8);
  }
  entry.rescue = null;
  entry.lastRescueDay = s.day;
  if(s.comms?.enabled)Dispatch.report(s,rescue.port,entry.ship.name+' · '+note);
  else Fleet.report(s, entry, note);
}

function deliverFromHelper(s, entry, helper) {
  const { rescue } = entry;
  if (helper.ship.travelPlan || helper.ship.location !== rescue.port || !helper.ship.captain?.isFit) return false;
  if (helper.orders.dispatch?.port !== rescue.port || helper.orders.dispatch.mode !== 'hold' || s.taskFleetFor(helper.id)) return false;
  const keep = Fleet.fleetView(s, helper).getJumpFuelCost();
  if (helper.ship.fuel - rescue.units < keep) return false;
  helper.ship.fuel -= rescue.units;
  Fleet.report(s, helper, `Sent ${rescue.units} fuel from ${systemById[rescue.port].short} to ${entry.ship.name}.`);
  receiveRelief(s, entry, `${helper.ship.name} got fuel to the ship. Voyage resumed.`);
  return true;
}

// A detour can use up the fuel for the next leg after a supplier has
// already docked at a wild approach. Use the ordinary paid relief window.
export function requestPortFuel(s, entry, units) {
  const port = entry.ship.location;
  if (entry.rescue || entry.ship.travelPlan || !systemById[port]?.wild || !(units > 0)) return;
  entry.rescue = { docked: true, opened: s.day, due: s.day + RULES.responseDays,
    port, units: Math.min(100, units), tenderDay: null, helperId: null };
  signalFuel(s, entry, 'Return fuel short by ' + units + ' at ' + systemById[port].short + '. Requesting relief through HQ.');
}

// Ships can be delayed without freezing the flagship calendar. A reserved
// tender or a helper that arrives on the deadline still gets there in time.
export function waitForRelief(s, entry, view, burn) {
  const { ship } = entry;
  if (!entry.rescue) {
    const eligible = s.fleetCommand.chartered || entry.orders.dispatch;
    if (!eligible || entry.orders.calls !== 'ask' || !ship.captain || ship.fuel >= burn
      || s.day - (entry.lastRescueDay ?? -99) < RULES.cooldown) return false;
    const port = ship.travelPlan.to;
    const units = Math.min(view.getFuelCapacity() - ship.fuel, burn * RULES.fuelDays);
    if (units <= 0) return false;
    entry.rescue = { opened: s.day, due: s.day + RULES.responseDays, port, units, tenderDay: null, helperId: null };
    signalFuel(s, entry, `Distress call on approach to ${systemById[port].short}. Holding for fuel through day ${entry.rescue.due}.`);
  }
  const { rescue } = entry;
  if (rescue.tenderDay && s.day >= rescue.tenderDay) {
    receiveRelief(s, entry, 'The booked tender delivered fuel. Voyage resumed.');
    return false;
  }
  const helper = Fleet.getFleetShip(s, rescue.helperId);
  if (helper && deliverFromHelper(s, entry, helper)) return false;
  if (s.day > rescue.due) {
    const charge = tenderQuote(s, rescue, RULES.overdueCallout);
    Fleet.spend(s, entry, charge, 'fuel');
    receiveRelief(s, entry, `The distress window passed. The captain bought emergency fuel for ${formatTallies(charge)}. The crew lost trust.`, true);
    return false;
  }
  return true;
}

export function bookTender(s, id) {
  const entry = Fleet.getFleetShip(s, id);
  const rescue = entry?.rescue;
  if (!rescue || !fuelKnown(s,entry) || rescue.tenderDay) return s.say('There is no unfilled request for a fuel tender on that ship.', false);
  const charge = tenderQuote(s, rescue);
  if (s.company.cash - charge < -DIFFICULTIES[s.difficulty].creditLimit) return s.say('The company account cannot cover the tender.', false);
  Fleet.spend(s, entry, charge, 'fuel');
  rescue.helperId = null;
  rescue.tenderDay = s.day + RULES.tenderDays;
  return s.say(`Tender booked for ${entry.ship.name}. Expected on day ${rescue.tenderDay}.`);
}

function helperBlocker(s, entry, helper) {
  if (!helper || helper === entry || helper.rescue) return 'Choose another available ship.';
  if (smallCraftOf(helper.ship)?.fleetRole === 'escort') return 'An interceptor has no fuel transfer gear.';
  if (s.fleet.some((victim) => victim !== entry && victim.rescue?.helperId === helper.id)) return 'Already responding to another call.';
  return Fleet.shipDispatchBlocker(s, helper, entry.rescue.port, 'hold');
}

export function sendHelper(s, id, helperId) {
  const entry = Fleet.getFleetShip(s, id);
  if (!entry?.rescue || !fuelKnown(s,entry) || entry.rescue.tenderDay) return s.say('That distress call is no longer open for another carrier.', false);
  const helper = Fleet.getFleetShip(s, helperId);
  const blocker = helperBlocker(s, entry, helper);
  if (blocker) return s.say(blocker, false);
  const result = Fleet.dispatchShip(s, helper.id, entry.rescue.port, 'hold');
  if (!result.ok) return result;
  entry.rescue.helperId = helper.id;
  return s.say(`${helper.ship.name} is heading for the rendezvous with ${entry.ship.name}.`);
}

function flagshipCanHelp(s, rescue) {
  return !rescue.tenderDay && !s.ship.travelPlan && s.ship.location === rescue.port
    && s.ship.fuel >= rescue.units + s.getJumpFuelCost();
}

export function sendFlagshipFuel(s, id) {
  const entry = Fleet.getFleetShip(s, id);
  if (!entry?.rescue || !flagshipCanHelp(s, entry.rescue)) {
    return s.say('Dock the flagship at the relief port with enough fuel for both ships.', false);
  }
  const units = entry.rescue.units;
  s.ship.fuel -= units;
  receiveRelief(s, entry, `The flagship sent ${units} fuel by port lighter. Voyage resumed.`);
  return s.say(`Sent ${units} fuel to ${entry.ship.name}.`);
}

export function reliefView(s) {
  return s.fleet.filter(e=>e.rescue&&fuelKnown(s,e)).map((entry) => {
    const { rescue } = entry;
    const cost = tenderQuote(s, rescue);
    const helper = Fleet.getFleetShip(s, rescue.helperId);
    return {
      ...rescue, id: entry.id, ship: entry.ship.name, cost, helper: helper?.ship.name ?? null,
      flagshipCanHelp: flagshipCanHelp(s, rescue),
      canBook: !rescue.tenderDay && s.company.cash - cost >= -DIFFICULTIES[s.difficulty].creditLimit,
      candidates: rescue.tenderDay ? [] : s.fleet.filter((ship) => ship !== entry && !helperBlocker(s, entry, ship))
        .map((ship) => ({ id: ship.id, name: ship.ship.name, status: Fleet.fleetStatus(s, ship).text }))
    };
  });
}
