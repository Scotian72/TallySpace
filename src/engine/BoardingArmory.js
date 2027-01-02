import { BOARDING_ARMOUR, SURGE_CELL } from '../data/boardingGear.js';
import { formatTallies } from '../currency.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';

export function boardingKit(ship) {
  const raw = ship.boardingKit;
  return {
    armour: Object.hasOwn(BOARDING_ARMOUR, raw?.armour) ? raw.armour : 'standard',
    cells: Number.isSafeInteger(raw?.cells) ? Math.max(0, Math.min(SURGE_CELL.capacity, raw.cells)) : 0
  };
}

export function buyBoardingGear(s, item) {
  if (s.ship.travelPlan || (!s.hasShipyard() && s.ship.location !== 'hollow-drift')) return s.say('Visit a shipyard armory or Hollow Drift first.', false);
  const kit = boardingKit(s.ship);
  const suit = Object.hasOwn(BOARDING_ARMOUR, item) ? BOARDING_ARMOUR[item] : null;
  const price = suit?.price ?? (item === 'cell' ? SURGE_CELL.price : null);
  if (price === null || suit && item === kit.armour || item === 'cell' && kit.cells === SURGE_CELL.capacity) {
    return s.say('This equipment is already aboard or the cartridge locker is full.', false);
  }
  if (s.company.cash < price) return s.say(`The armory needs ${formatTallies(price)}.`, false);
  if (suit) kit.armour = item;
  else kit.cells++;
  s.ship.boardingKit = kit;
  s.company.cash -= price;
  bookFlagshipFinance(s, { otherExpense: price });
  return s.say(`${suit?.label ?? 'Surge cartridge'} stocked for ${formatTallies(price)}.`);
}
