import { systemById } from '../data/systems.js';
import { combatParts } from './Work.js';
import { supportsPoweredEquipment } from './ShipPower.js';
import { stores, spendStore, maxStores, storePrices } from './FlightEquipment.js';
import * as Fleet from './Fleet.js';
import { formatTallies as money } from '../currency.js';
import { destroyTowShip } from './CrewDisasters.js';
import { wingScreen } from './CarrierWing.js';

const gunPrice = 160;
const yardLimit = 9;
const known = (port) => typeof port === 'string' && Object.hasOwn(systemById, port);
const short = (port) => systemById[port]?.short ?? 'Unknown berth';
const limit = (n, low, high) => Math.max(low, Math.min(high, n));
const gunCapacity = (ship) => typeof ship.compartments.weaponsBay === 'number' && ship.design?.hardpoints !== 'none' ? 6 : 0;
const gunLoads = (ship) => Number.isInteger(ship.towGunLoads) ? limit(ship.towGunLoads, 0, gunCapacity(ship)) : gunCapacity(ship);

function availableWeapon(ship) {
  if ((ship.compartments.weaponsBay ?? 0) < 38) return null;
  if (supportsPoweredEquipment(ship)) {
    if (stores(ship, 'missiles') > 0) return 'missiles';
    if (stores(ship, 'drones') > 0) return 'drones';
  }
  return gunLoads(ship) ? 'guns' : null;
}

export function escortStrength(s, escort, protection) {
  if (protection === 'hire') return 50;
  if (!escort || escort.ship.salvageDisabled || Fleet.workBlocker(s, escort)) return 0;
  const weapon = availableWeapon(escort.ship);
  if (!weapon) return 0;
  const guns = combatParts(Fleet.fleetView(s, escort)).guns;
  const bonus = weapon === 'missiles' ? 10 : weapon === 'drones' ? 5 : 0;
  return 34 + Math.min(36, guns / 2) + bonus;
}

export const interceptionOdds = (base, strength) => Math.max(2, Math.round(base * (1 - Math.min(0.42, strength / 185))));

export function holdOdds(s, tug, cover, risk) {
  const nav = Fleet.fleetView(s, tug).getBestCrew('navigation')?.effectiveSkill('navigation') ?? 40;
  return limit(Math.round(25 + (nav - 45) / 2 + cover - risk / 3), 8, 92);
}

export function fightTow(s, job, entries, from, to, risk) {
  const [tug, escort] = entries;
  const escortCover = escortStrength(s, escort, job.protection);
  const wing = wingScreen(s, from, to);
  const strength = escortCover + wing.strength;
  const roll = s.rng.int(1, 100);
  if (roll > risk) return;
  wing.assist('a threatened tow');
  if (wing.strength) job.carrierScreen = true;
  if (roll > interceptionOdds(risk, strength)) {
    job.deterred++;
    const cover = wing.strength ? 'carrier’s Flint screen' : 'escort screen';
    Fleet.report(s, tug, `Raiders turned away from the ${cover} on the ${short(from)}–${short(to)} lane.`);
    return;
  }
  job.attacks++;
  if (escort && escortCover) {
    const ship = escort.ship;
    const weapon = availableWeapon(ship);
    const used = risk >= 54 && (weapon === 'guns' ? gunLoads(ship) : stores(ship, weapon)) > 1 ? 2 : 1;
    if (weapon === 'guns') ship.towGunLoads = gunLoads(ship) - used;
    else for (let i = 0; i < used; i++) spendStore(ship, weapon);
    job.ammo += used * (weapon === 'guns' ? gunPrice : storePrices[weapon]);
    const rounds = weapon === 'guns' ? (used === 1 ? 'gun load' : 'gun loads')
      : weapon === 'missiles' ? (used === 1 ? 'missile volley' : 'missile volleys') : (used === 1 ? 'drone sortie' : 'drone sorties');
    Fleet.report(s, escort, `Fired ${used} ${rounds} covering ${tug.ship.name}.`);
  }
  const kept = s.rng.int(1, 100) <= holdOdds(s, tug, strength, risk);
  // Screens draw fire. An empty magazine sends the raiders past the escort.
  const damaged = escort && escortCover ? escort : tug;
  const { ship } = damaged;
  const hull = ship.applyDamage(kept ? s.rng.int(3, 9) : s.rng.int(16, 30));
  const critical = (!kept || risk >= 50) && s.rng.int(1, 100) <= (kept ? 29 : 52);
  const device = critical ? 'engines' : 'weaponsBay';
  const system = critical ? ship.applyCompartmentDamage(device, s.rng.int(22, 48))
    : damaged === escort ? ship.applyCompartmentDamage(device, s.rng.int(4, 12)) : 0;
  job.damage += (hull + system) * Fleet.fleetView(s, damaged).getRepairQuote('ALL').costPerPoint;
  const damageText = `${ship.name} took ${hull} hull damage${system ? ` and ${system} ${device === 'engines' ? 'drive' : 'weapons'} damage` : ''}.`;
  if (ship.integrity === 0) {
    job.failure = `${ship.name} broke up near ${short(to)}. The recovery was lost.`;
    job.destroyed = damaged.id;
    destroyTowShip(s, damaged, from, to);
  } else if (ship.integrity <= 24 || (ship.compartments.engines ?? 100) <= 20) {
    ship.salvageDisabled = { from, to, day: s.day, due: null };
    job.disabled = damaged.id;
    job.failure = `${ship.name} was disabled near ${short(to)}. The recovery was abandoned. ${damageText}`;
  } else if (kept) {
    job.repelled++;
    Fleet.report(s, tug, `Raiders intercepted the tow near ${short(to)}. ${strength ? 'Cover kept the casualty' : 'The captain evaded them'}. ${damageText}`);
    return;
  } else job.failure = `Raiders broke the tow near ${short(to)}. ${damageText}`;
  Fleet.report(s, tug, job.failure);
}

export function loadDisabled(ship, day) {
  const row = ship.salvageDisabled;
  if (!row || !known(row.from) || !known(row.to) || row.from !== ship.travelPlan?.from || row.to !== ship.travelPlan?.to
    || !Number.isSafeInteger(row.day) || row.day < 1 || row.day > day) { delete ship.salvageDisabled; return; }
  const scheduled = known(row.berth) && Number.isSafeInteger(row.due) && row.due >= day && row.due <= day + yardLimit;
  ship.salvageDisabled = { from: row.from, to: row.to, day: row.day,
    due: scheduled ? row.due : null, berth: scheduled ? row.berth : null };
}

function emergencyQuote(s, entry) {
  const row = entry.ship.salvageDisabled;
  if (!row) return null;
  if (row.due) return { ...row, blocker: 'A rescue tug is underway.' };
  const routes = [row.from, row.to].flatMap((from) => Object.values(systemById)
    .filter((port) => port.region === systemById[from].region && s.hasShipyard(port.id) && s.securityOf(port.id) >= 32)
    .map((port) => ({ port: port.id, route: Fleet.fleetCourse(from, port.id, (a, b) =>
      systemById[a].region === port.region && systemById[b].region === port.region && Fleet.fleetLaneOpen(s, null, a, b)) })))
    .filter(({ route }) => route).sort((a, b) => a.route.length - b.route.length);
  const chosen = routes[0];
  const days = chosen ? Math.min(yardLimit, 2 + chosen.route.length * 2) : null;
  const fee = days ? 3100 + days * 650 : 0;
  return { ...row, berth: chosen?.port, days, fee, blocker: !days ? 'No open lane to a recovery yard.'
    : s.company.cash < fee ? `Rescue costs ${money(fee)} in cash.` : null };
}

export function towEquipment(s, entry) {
  const ship = entry.ship;
  const guns = gunCapacity(ship), loaded = gunLoads(ship);
  const max = maxStores(ship);
  const cost = (guns - loaded) * gunPrice + (max.missiles - stores(ship, 'missiles')) * storePrices.missiles
    + (max.drones - stores(ship, 'drones')) * storePrices.drones;
  const disabled = emergencyQuote(s, entry);
  return { guns, loaded, missiles: stores(ship, 'missiles'), drones: stores(ship, 'drones'), cost, disabled,
    blocker: ship.travelPlan || ship.activeContract || s.getOtherRegularDuty(entry.id) ? 'Finish the current orders before rearming.'
      : !s.hasShipyard(ship.location) ? 'Rearm at a shipyard.' : !cost ? 'Escort magazines full.' : s.company.cash < cost ? 'Insufficient cash.' : null };
}

export function towSupportAction(s, action, id) {
  const entry = s.getFleetShip(id);
  if (!entry) return s.say('Choose a fleet ship.', false);
  if (action === 'emergency') {
    const quote = emergencyQuote(s, entry);
    if (!quote || quote.blocker) return s.say(quote?.blocker ?? 'This ship is not disabled.', false);
    Fleet.spend(s, entry, quote.fee, 'repair');
    Object.assign(entry.ship.salvageDisabled, { due: s.day + quote.days, berth: quote.berth });
    return s.say(`Emergency tow booked for ${entry.ship.name}. Arrival at ${short(quote.berth)} on day ${s.day + quote.days}.`);
  }
  if (action !== 'rearm') return s.say('Choose a supported yard action.', false);
  const quote = towEquipment(s, entry);
  if (quote.blocker) return s.say(quote.blocker, false);
  Fleet.spend(s, entry, quote.cost, 'otherExpense');
  const max = maxStores(entry.ship);
  entry.ship.ordnance = { ...entry.ship.ordnance, missiles: max.missiles, drones: max.drones };
  entry.ship.towGunLoads = quote.guns;
  return s.say(`${entry.ship.name} rearmed for ${money(quote.cost)}.`);
}

export function advanceEmergencyTows(s) {
  for (const entry of s.fleet) {
    const row = entry.ship.salvageDisabled;
    if (!row?.due || s.day < row.due) continue;
    entry.ship.location = row.berth;
    entry.ship.travelPlan = null;
    delete entry.ship.salvageDisabled;
    Object.assign(entry.orders, { hold: true, sendTo: null, dispatch: null });
    Fleet.report(s, entry, `Emergency tug delivered the ship to ${short(row.berth)}. Its damage still needs yard work.`);
  }
}
