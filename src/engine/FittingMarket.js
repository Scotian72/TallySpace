import { formatTallies } from '../currency.js';
import { FACTIONS } from '../data/factions.js';
import { RESTRICTED_FITTINGS, SHADOW_FITTING_RESTOCK } from '../data/fittingMarket.js';
import { MODULES } from '../data/rules.js';
import { SHIPYARD_RULES } from '../data/shipyard.js';
import { systemById } from '../data/systems.js';
import { standingWith } from './Factions.js';
import { holdUsed } from './Trade.js';
import { addHeat } from './Work.js';

const catalog = (id) => Object.hasOwn(MODULES, id) ? MODULES[id] : null;
export const hasEquipment = (ship, id) => (ship.modules ?? []).some((key) =>
  key === id || catalog(key)?.capabilities?.includes(id));

export function loadFittings(raw, day) {
  return Object.fromEntries(Object.keys(RESTRICTED_FITTINGS).flatMap((id) => {
    const date = raw?.[id];
    return Number.isSafeInteger(date) && date >= 1 && date <= day ? [[id, date]] : [];
  }));
}

export function moduleOffer(s, id, entry = null, crate = null) {
  const mod = catalog(id);
  if (!mod) return { blocker: 'Unknown module.' };
  const ship = entry?.ship ?? s.ship;
  const port = systemById[ship.location];
  const view = entry ? s.fleetView(entry) : s;
  const standing = s.standingAt(mod.yard);
  const clearance = mod.faction && standingWith(s, mod.faction);
  const black = mod.black?.port === port.id;
  const installed = ship.modules?.includes(id);
  const restored = !!crate && !entry && crate === s.market?.underworld?.crate && crate.id === id;
  const price = restored ? Math.round(mod.price * .34) : black ? mod.black.price : mod.price;
  const nextStock = (s.shadowFittings[id] ?? -SHADOW_FITTING_RESTOCK) + SHADOW_FITTING_RESTOCK;
  const conflicting = (ship.modules ?? []).find((key) => mod.replaces?.includes(key) || catalog(key)?.replaces?.includes(id));
  const access = mod.tier > 1 && (clearance < mod.clearance || standing < mod.standing)
    ? `Needs ${systemById[mod.yard].short} standing ${mod.standing} (${Math.round(standing)}) and ${FACTIONS[mod.faction].label} standing ${mod.clearance} (${Math.round(clearance)}).` : null;
  const berth = ship.travelPlan || (entry && !s.canMeetFleetShip(entry)) ? 'Dock both ships at the same berth for this work.'
    : s.getImpoundBlocker(entry?.id ?? 'flagship', ship);
  const blocker = installed ? 'Already installed.' : berth
    ?? (black ? (s.day < nextStock ? `The broker expects another unit on day ${nextStock}.` : null)
      : mod.yard && mod.yard !== port.id ? `Installed at ${systemById[mod.yard].short}.`
        : !port.yard && !mod.fieldInstall ? 'Dock at a shipyard for this installation.' : access)
    ?? (conflicting ? `Remove the ${MODULES[conflicting].name} first.` : null)
    ?? ((ship.modules ?? []).length >= (ship.utilitySlots ?? 3) ? 'No free utility slots.' : null)
    ?? (!entry && view.getCargoCapacity() + (mod.effects.cargo ?? 0) < holdUsed(s) ? 'Unload trade goods to make space for this fitting.' : null)
    ?? (s.company.cash < price ? `Costs ${formatTallies(price)}.` : null);
  return { price, black, heat: black ? mod.black.heat : 0, blocker, access, installed, local: !mod.yard || mod.yard === port.id || black,
    resale: Math.round(mod.price * SHIPYARD_RULES.moduleResale), tier: mod.tier ?? 1, family: mod.family };
}

export function installFitting(s, id, entry = null, crate = null) {
  const quote = moduleOffer(s, id, entry, crate);
  if (quote.blocker) return s.say(`Can't install: ${quote.blocker}`, false);
  const mod = MODULES[id];
  const ship = entry?.ship ?? s.ship;
  const view = entry ? s.fleetView(entry) : s;
  if (crate && crate === s.market?.underworld?.crate && !entry && crate.id === id) s.market.underworld.crate=null;
  s.company.cash -= quote.price;
  s.trackFinance({ otherExpense: quote.price });
  ship.modules = [...(ship.modules ?? []), id];
  s.stats.modulesBought += 1;
  ship.fuel = Math.min(ship.fuel, view.getFuelCapacity());
  if (quote.black) {
    s.shadowFittings[id] = s.day;
    addHeat(s, quote.heat, 'an unlicensed fitting from the shadow market');
  }
  return s.say(`${mod.name} installed on ${ship.name} for ${formatTallies(quote.price)}.`);
}

export function removeFitting(s, id, entry = null) {
  const ship = entry?.ship ?? s.ship;
  const view = entry ? s.fleetView(entry) : s;
  const quote = moduleOffer(s, id, entry);
  if (!quote.installed) return s.say('That module is not installed.', false);
  if (ship.travelPlan || !systemById[ship.location].yard || (entry && !s.canMeetFleetShip(entry))) return s.say('Modules come out at a shipyard. Dock both ships together for a fleet refit.', false);
  const impound = s.getImpoundBlocker(entry?.id ?? 'flagship', ship);
  if (impound) return s.say(impound, false);
  if (!entry && holdUsed(s) > view.getCargoCapacity() - (MODULES[id].effects.cargo ?? 0)) return s.say('The hold would be too small for the trade goods aboard. Sell some first.', false);
  ship.modules = ship.modules.filter((module) => module !== id);
  ship.fuel = Math.min(ship.fuel, view.getFuelCapacity());
  s.company.cash += quote.resale;
  s.trackFinance({ income: quote.resale });
  return s.say(`Removed the ${MODULES[id].name} and sold it for ${formatTallies(quote.resale)}.`);
}

export const fittingProblems = (s) => Object.entries(s.shadowFittings).some(([id, date]) =>
  !Object.hasOwn(RESTRICTED_FITTINGS, id) || !Number.isSafeInteger(date) || date < 1 || date > s.day)
  ? ['Invalid restricted fittings stock record'] : [];
