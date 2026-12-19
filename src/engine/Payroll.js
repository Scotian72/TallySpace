import { formatTallies } from '../currency.js';
import { MAX_DAILY_PAY_RATE, PAY_GRADES } from '../data/fleetCommand.js';
import { smallCraftOf } from '../data/smallCraft.js';

export function loadPayScales(raw) {
  return Object.fromEntries(Object.keys(PAY_GRADES).map((role) => {
    const rate = raw?.[role];
    return [role, Number.isSafeInteger(rate) && rate >= 0 && rate <= MAX_DAILY_PAY_RATE ? rate : 0];
  }));
}

export function dailyPay(s, crew, ship, entryId = 'flagship', rates = s.payScales) {
  if (crew.isFounder || crew.isPartner || !rates) return crew.wage;
  let floor = rates.crew;
  if (crew === ship.captain) {
    const commandsFleet = s.taskFleetFor(entryId)?.commander === entryId;
    floor = Math.max(floor, smallCraftOf(ship) ? rates.pilot : rates.captain, commandsFleet ? rates.commander : 0);
  } else if (crew.post) floor = Math.max(floor, rates.officer, crew.post === 'pilot' ? rates.pilot : 0);
  return Math.max(crew.wage, floor);
}

export function setPayScales(s, raw) {
  if (!s.fleetCommand.chartered) return s.say('Register a company fleet charter before setting pay scales.', false);
  const keys = Object.keys(PAY_GRADES);
  if (!raw || !keys.every((key) => Number.isSafeInteger(raw[key]) && raw[key] >= 0 && raw[key] <= MAX_DAILY_PAY_RATE)) {
    return s.say(`Enter whole daily rates from 0 GT to ${formatTallies(MAX_DAILY_PAY_RATE)}.`, false);
  }
  const before = s.dailyWages + s.fleetWages;
  s.payScales = loadPayScales(raw);
  const after = s.dailyWages + s.fleetWages;
  return s.say(`Company pay scales set. Ship payroll is ${formatTallies(after)}/day${before === after ? '' : ` (was ${formatTallies(before)}/day)`}.`);
}
