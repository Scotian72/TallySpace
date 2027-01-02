import { systemById } from '../data/systems.js';
import { operatorHullLimit } from '../data/fleetCommand.js';
import { formatTallies as money } from '../currency.js';
import { buildShip, tradeInValue } from './ShipBuilder.js';
import { addPrizeShip } from './Fleet.js';
import { accountCost, recordSalvageSale, refitQuote, refitTarget, salvageBuyerBlocker } from './SalvageCompany.js';
import { assetProceeds, bookAssetProceeds } from './DebtRecovery.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';

export const cutterKind = 'captured-cutter';
export const newCutterYard = (weapons) => ({ weapons, titleDay: null, refitDue: null, refitted: false, repair: 0, upkeep: 0 });
const short = (port) => systemById[port].short;
const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;

function restoredCutter(prize) {
  const yard = prize.cutter;
  const ship = buildShip({ design: { frame: 'light', armor: 'light', hardpoints: 'light', sensors: 'nav' },
    name: prize.name, registry: `SR-${prize.id}`, condition: Math.max(30, Math.min(68, Math.round((prize.hull + prize.drive) / 2))),
    location: prize.port, ageYears: 14 + prize.id % 16, day: prize.taken });
  ship.hullClass = 'Captured light cutter';
  ship.integrity = ship.compartments.hull = prize.hull;
  ship.compartments.engines = prize.drive;
  ship.compartments.weaponsBay = yard.weapons;
  if (yard.refitted) {
    for (const key of Object.keys(ship.compartments)) ship.compartments[key] = Math.max(refitTarget, ship.compartments[key]);
    ship.integrity = ship.compartments.hull;
    ship.repairsPerformed = 1;
  }
  ship.fuel = Math.min(ship.fuel, 12);
  ship.shipValue = Math.round(ship.shipValue * 0.57);
  ship.prizeTitle = 'registered-salvage';
  ship.salvageAccount = { wreck: prize.id, scout: '', survey: 0, tow: prize.recovery?.tow ?? 0,
    title: yard.titleDay ? yard.titleFee : 0, repair: yard.repair, upkeep: yard.upkeep };
  return ship;
}

export function cutterYardView(s, prize, { at, suitable, fee }) {
  const yard = prize.cutter;
  const ship = restoredCutter(prize);
  const service = refitQuote(s, ship);
  const sale = assetProceeds(s, tradeInValue(ship, s.day), false);
  const upkeep = service.days * s.getFleetDockFee(prize.port);
  const refit = { ...service, upkeep, total: service.cost + upkeep };
  const berthBlocker = !at ? 'Dock at the cutter’s berth first.' : !suitable ? 'Deliver the cutter to a licensed yard.' : null;
  const ready = berthBlocker ?? (yard.refitDue ? `The refit finishes on day ${yard.refitDue}.` : null);
  const titled = ready ?? (!yard.titleDay ? 'Register the cutter before selling or commissioning it.' : null);
  const cap = operatorHullLimit(s.fleetCommand.chartered);
  return { ...yard, hull: ship.integrity, drive: ship.compartments.engines, weapons: ship.compartments.weaponsBay,
    sale, refit, margin: sale.value - accountCost(ship.salvageAccount), berthBlocker,
    registerBlocker: berthBlocker ?? (yard.titleDay ? 'The cutter is already registered.' : s.company.cash < fee ? `Registration requires ${money(fee)}.` : null),
    refitBlocker: ready ?? (!refit.points ? 'The cutter is already refitted.' : s.company.cash < refit.total ? `The refit requires ${money(refit.total)}.` : null),
    sellBlocker: titled ?? salvageBuyerBlocker(s, ship, sale.value),
    commissionBlocker: titled ?? (s.fleet.length + 1 >= cap ? `Your operator licence covers ${cap} ships.` : null) };
}

export function cutterYardAction(s, prize, action) {
  const view = prize.yard;
  const yard = s.salvageRegistry.prize.cutter;
  const blockers = { 'register-cutter': view.registerBlocker, 'refit-cutter': view.refitBlocker,
    'sell-cutter': view.sellBlocker, 'commission-cutter': view.commissionBlocker };
  if (!Object.hasOwn(blockers, action)) return s.say('Choose a cutter yard action.', false);
  if (blockers[action]) return s.say(blockers[action], false);
  if (action === 'register-cutter') {
    s.company.cash -= prize.fee;
    bookFlagshipFinance(s, { otherExpense: prize.fee });
    Object.assign(yard, { titleDay: s.day, titleFee: prize.fee });
    return s.say(`${prize.name} registered for ${money(prize.fee)}. Its berth remains at ${short(prize.port)}.`);
  }
  if (action === 'refit-cutter') {
    const { days, cost, upkeep, total } = view.refit;
    s.company.cash -= total;
    bookFlagshipFinance(s, { repair: cost, fees: upkeep });
    Object.assign(yard, { refitDue: s.day + days, repair: cost, upkeep });
    return s.say(`${prize.name} booked for a ${money(total)} refit and berth. Ready day ${yard.refitDue}.`);
  }
  const ship = restoredCutter(prize);
  if (action === 'commission-cutter') {
    addPrizeShip(s, ship, 0, true);
    s.salvageRegistry.prize = null;
    return s.say(`${prize.name} joined your fleet. Assign a captain and crew at ${short(prize.port)}.`);
  }
  const sale = view.sale;
  bookAssetProceeds(s, sale, false);
  recordSalvageSale(s, ship, { ...sale, fee: 0, severancePaid: 0 }, true);
  s.salvageRegistry.prize = null;
  s.checkLoanPaidOff();
  const details = [`${money(sale.cash)} to the company`];
  if (sale.toLender) details.push(`${money(sale.toLender)} to ${s.loan.lender}`);
  if (sale.forWages) details.push(`${money(sale.forWages)} toward unpaid wages`);
  return s.say(`${prize.name} sold for ${money(sale.value)}. ${details.join(' · ')}.`);
}

export function settleCutterRefit(s, prize) {
  const yard = prize?.cutter;
  if (!yard?.refitDue || s.day < yard.refitDue) return;
  Object.assign(yard, { refitDue: null, refitted: true });
  s.log(`${prize.name} completed its salvage refit at ${short(prize.port)}.`);
}

export function loadCutterYard(raw, day) {
  const yard = newCutterYard(integer(raw?.weapons, 100) ? raw.weapons : 45);
  if (raw?.titleDay && integer(raw.titleDay, day) && integer(raw.titleFee, 15000)) {
    Object.assign(yard, { titleDay: raw.titleDay, titleFee: raw.titleFee });
  }
  if (raw?.refitted === true || raw?.refitDue && integer(raw.refitDue, day + 7)) {
    yard.refitted = raw.refitted === true;
    yard.refitDue = yard.refitted ? null : raw.refitDue;
    yard.repair = integer(raw.repair, 100000) ? raw.repair : 0;
    yard.upkeep = integer(raw.upkeep, 20000) ? raw.upkeep : 0;
  }
  return yard;
}
