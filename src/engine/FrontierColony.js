import * as Works from './SettlementWorks.js';
import * as Ecology from './Ecology.js';
import * as Planet from './PlanetWorks.js';
import * as Civic from './CivicLife.js';
import { advanceIndustry } from './FrontierIndustry.js';
import { lifeFloor, outputReserve, orbitalUse } from './ResourcePlan.js';
import { COLONY_RULES as R, COLONY_DISTRICTS as buildings } from '../data/frontierColony.js';
import { settlementPermit, STATION_WATCH_DAYS } from './Campaign.js';
import { OUTPOST_RULES, OUTPOST_SITES } from '../data/frontierOutpost.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { GOODS } from '../data/trade.js';
import { reserveBalance } from './CashPlan.js';
import { holdFree, recoverCargo } from './Trade.js';
import * as Grid from './ColonyGrid.js';
import * as Districts from './ColonyDistricts.js';
import { FRONTIER_COMMERCE as TRADE } from '../data/frontierCommerce.js';
import { inboundTender } from './FrontierTenders.js';
import { emergencyGood, reliefDemand } from './FrontierIncidents.js';
import { feedStationReserve } from './FrontierCommerce.js';

const supplies = Object.keys(R.surface);
const bounded = (value, cap = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) ? Math.max(0, Math.min(value, cap)) : 0;
const day = (value, max) => value > 0 && bounded(value, max) === value ? value : null;
const inventory = (caps, raw) => Object.fromEntries(Object.entries(caps).map(([good, cap]) => [good, bounded(raw?.[good], cap)]));
const needs = (stock, bill) => Object.entries(bill).filter(([good, units]) => stock[good] < units).map(([good]) => good);
const depotReady = (project) => project.online && project.station?.integrity >= STATION_RULES.minimumIntegrity;

function fresh(s) {
  return { ...Civic.civicDefaults(), planned: s.day, started: null, built: null, opened: null, landing: null, population: 0, health: 0, habitat: 100,
    materials: inventory(R.build), stock: inventory(R.surface), nextShuttle: s.day + 1, lastShuttle: null, delivered: 0,
    nextFarm: null, nextQuarry: null, nextClinic: null, nextService: null, shortageDays: 0, shortages: [],
    quarry: true, exportEnabled: false, surfaceOre: 0, ore: 0, produced: 0, foodGrown: 0, manual: 0, sold: 0,
    buyer: R.export.budget, income: 0, lastBooked: 0,
    land: Planet.restore(null,s.day), grid: Grid.loadGrid(null, {}, s.day), districts: {}, localYield: Districts.emptyYield(), oreUsed: 0, packed: inventory(TRADE.surface), kit: null, localFirst: false, isolation: null, lastWaterUse: 0 };
}

export function loadColony(s, project, saved) {
  const planned = day(saved?.planned, s.day);
  if (!project.station?.opened || !planned || planned < project.station.opened) return null;
  const colony = fresh(s);
  Civic.restoreCivic(colony, saved, s.day);
  colony.planned = planned;
  colony.started = day(saved.started, s.day);
  if (colony.started < planned) colony.started = null;
  colony.built = colony.started ? day(saved.built, s.day) : null;
  if (colony.built && colony.built < colony.started + R.buildDays) colony.built = null;
  colony.opened = colony.built ? day(saved.opened, s.day) : null;
  if (colony.opened && colony.opened < colony.built) colony.opened = null;
  colony.land = Planet.restore(colony.opened ? saved.land : null,s.day);
  colony.districts = Districts.loadDistricts(saved.districts, colony.opened, s.day, colony.land);
  colony.grid = Grid.loadGrid(saved.grid, colony.districts, s.day, colony.land);
  const capacity = Districts.capacity(colony, s.day);
  colony.population = colony.opened ? bounded(saved.population, capacity) : 0;
  if (saved.waterFraction && colony.opened) colony.waterFraction = bounded(saved.waterFraction,99);
  colony.lastWaterUse = bounded(saved.lastWaterUse, Math.ceil(colony.population / 9));
  colony.health = colony.population ? bounded(saved.health, 100) : 0;
  colony.habitat = colony.built ? bounded(saved.habitat, 100) : 100;
  Works.restoreWorks(colony, saved.construction, s.day);
  if (colony.built && saved.growRoom === true) colony.growRoom = true;
  colony.materials = colony.started && !colony.construction ? inventory(R.build) : inventory(R.build, saved.materials);
  colony.stock = inventory(R.surface, saved.stock);
  colony.packed = inventory(TRADE.surface, saved.packed);
  colony.nextShuttle = day(saved.nextShuttle, s.day + R.shuttle.days) ?? s.day;
  colony.lastShuttle = day(saved.lastShuttle, s.day);
  colony.delivered = bounded(saved.delivered);
  const eta = day(saved.landing?.eta, s.day + R.landing.days);
  const people = bounded(saved.landing?.people, Math.min(capacity - colony.population, colony.opened ? R.landing.laterPeople : R.landing.people));
  if (colony.built && eta && people) colony.landing = { eta, people };
  for (const [key, span] of Object.entries({ nextFarm: R.farm.days, nextQuarry: R.quarry.days, nextClinic: 3, nextService: 7 }))
    colony[key] = colony.opened ? day(saved[key], s.day + span) ?? s.day : null;
  colony.shortageDays = bounded(saved.shortageDays, s.day);
  colony.localFirst = saved.localFirst === true;
  if (colony.opened && typeof saved.kit==='string' && Object.hasOwn(buildings,saved.kit) &&
      (saved.kit!=='water' || profile(project).melt)) colony.kit=saved.kit;
  const isolated = colony.opened && day(saved.isolation?.started, s.day);
  if (isolated && isolated >= colony.opened)
    colony.isolation = { started: isolated, shortageDays: bounded(saved.isolation.shortageDays, colony.shortageDays) };
  colony.shortages = Array.isArray(saved.shortages) ? [...new Set(saved.shortages.filter((good) => supplies.includes(good)))].slice(0, supplies.length) : [];
  colony.quarry = saved.quarry !== false;
  colony.exportEnabled = saved.exportEnabled === true;
  colony.produced = bounded(saved.produced);
  colony.foodGrown = bounded(saved.foodGrown);
  for (const good of supplies) colony.localYield[good] = bounded(saved.localYield?.[good]);
  colony.surfaceOre = bounded(saved.surfaceOre, Math.min(R.quarry.storage, colony.produced));
  colony.ore = bounded(saved.ore, Math.min(R.shuttle.oreBuffer, colony.produced - colony.surfaceOre));
  colony.manual = bounded(saved.manual, colony.produced - colony.surfaceOre - colony.ore);
  colony.sold = bounded(saved.sold, colony.produced - colony.surfaceOre - colony.ore - colony.manual);
  colony.oreUsed = bounded(saved.oreUsed, colony.produced - colony.surfaceOre - colony.ore - colony.manual - colony.sold);
  colony.income = bounded(saved.income, R.export.budget);
  colony.lastBooked = day(saved.lastBooked, s.day) ?? 0;
  Ecology.restore(s,colony,project.port,saved.ecology);
  return colony;
}

export function profile(project) {
  const ground = OUTPOST_SITES[project.port];
  // Surveyed ice and exposed aggregates set the surface economics.
  return { melt: ground.water ? ground.water + 1 : 0, ore: ground.metals < 0 ? 11 : 8 };
}

export function orbitalCapacity(project, base) {
  return project.colony ? Object.fromEntries(Object.entries(base).map(([good, stock]) => [good, stock + R.orbitBuffer[good]])) : base;
}

export function targetStock(colony, good, relief = 0) {
  if (colony.isolation) return 0;
  if (colony.opened) {
    if (!colony.localFirst || (colony.land?.active && !colony.land.paused && ['metals','parts'].includes(good))) return R.surface[good];
    const rations = Math.ceil(colony.population / 9) * R.localFirst.rationDays;
    const medicine = Math.ceil(colony.population / 18) * R.localFirst.treatments;
    const buffers = {
      food: Math.max(R.landing.food, rations), water: Math.max(R.landing.water, rations),
      medicine: Math.max(R.landing.medicine, medicine), parts: R.localFirst.parts, metals: R.localFirst.metals
    };
    const kit = ['parts','metals'].includes(good) && colony.kit ? buildings[colony.kit][good]+2 : 0;
    return Math.min(R.surface[good], Math.max(kit, buffers[good], relief + (relief ? 3 : 0)));
  }
  if (colony.construction) {
    const lot = Works.needsLot(colony.construction);
    if (R.build[good]) return lot ? R.build[good] - colony.materials[good] : 0;
    return (R.landing[good] ?? 0) + (lot ? Works.crewStores[good] ?? 0 : 0);
  }
  const ready = R.landing[good] ?? 0;
  const build = colony.started ? 0 : (R.build[good] ?? 0) - (colony.materials[good] ?? 0);
  return ready + build;
}

export function orbitalOrder(project, good) {
  if (!project.colony) return 0;
  if (good === 'fuel') return R.shuttle.orbitFuel;
  return Math.min(R.orbitBuffer[good], Math.max(0, targetStock(project.colony, good, reliefDemand(project, good)) - project.colony.stock[good]));
}

export function freightQuotas(project) {
  const colony = project.colony;
  if (!colony.opened) return R.freightQuotas;
  const emergency = colony.health < 65 || colony.shortages.includes('food');
  return { ...R.freightQuotas, ...(emergency ? { food: 28 } : {}),
    ...(colony.shortages.includes('medicine') ? { medicine: 6 } : {}) };
}

function assemblyBlocker(s, project, quote) {
  const colony = project.colony;
  if (colony.started) return 'Habitat assembly has already started.';
  if (colony.construction) {
    const permit = settlementPermit(s, project);
    if (permit) return permit;
    if (Works.staffHold(project)) return Works.staffHold(project);
  }
  if (!depotReady(project)) return 'The orbital station must be operating to oversee assembly.';
  if (needs(colony.materials, R.build).length) return 'Send the remaining building materials down to the surface.';
  if (colony.construction) {
    if (Object.keys(Works.crewStores).some(k => colony.stock[k] < targetStock(colony,k)))
      return 'Send down food, water and medicine for the builders and landing reserve.';
    return Works.financeBlocker(s, quote);
  }
  if (s.company.cash - R.assembly < reserveBalance(s)) return 'Assembly would draw on the company operating reserve.';
  return null;
}

function landingBlocker(s, project) {
  const colony = project.colony;
  if (!colony.built) return 'Complete the surface habitat first.';
  const permit = settlementPermit(s, project);
  if (permit) return permit;
  if (!colony.opened && colony.growRoom && Works.staffHold(project)) return Works.staffHold(project);
  if (colony.opened && colony.arrivals === 'closed') return 'Reopen immigration to book a landing.';
  if (colony.landing) return 'A landing flight is already booked.';
  if (project.incidents?.local?.kind === 'habitat') return 'Repair the habitat pressure system before booking a landing.';
  if (colony.population >= Districts.capacity(colony, s.day)) return 'Housing is full. Build more housing to invite settlers.';
  if (!depotReady(project)) return 'The orbital station must be operating for the landing flight.';
  if (needs(colony.stock, { food: R.landing.food, water: R.landing.water, medicine: R.landing.medicine }).length)
    return 'Stock the surface with a landing reserve of food, water and medicine.';
  if (project.stores.fuel <= R.shuttle.fuelReserve) return 'The landing shuttle needs fuel above the orbital reserve.';
  if (colony.opened && (colony.health < 60 || colony.habitat < 70)) return 'Stabilize community health and the habitat before inviting settlers.';
  if (s.company.cash - R.landing.cost < reserveBalance(s)) return 'The landing contract would draw on the company operating reserve.';
  return null;
}

export function colonyAction(s, project, action, value, note, pay) {
  const colony = project.colony;
  if (action === 'colony-plan' && !colony && project.station?.opened) {
    project.colony = fresh(s);
    if (s.campaignPace === 'long') project.colony.construction = Works.newWorks();
    note('Surface colony plan filed. The orbital shuttle will carry down the first materials.');
    return s.say('Colony plan registered. Assign frontier suppliers to fill the orbital warehouse.');
  }
  if (!colony) return s.say('Open the orbital station and plan its surface colony first.', false);
  if (['colony-arrivals', 'colony-tax', 'colony-charter'].includes(action)) return Civic.legislate(s, colony, action.slice(7), value, note);
  if (action === 'colony-construction' && colony.construction && colony.started && ['pause','resume'].includes(value)) {
    colony.construction.paused = value === 'pause';
    return s.say(colony.construction.paused ? 'Construction and payments paused. Supply orders stay in force.' : 'Construction resumed.');
  }
  if (action === 'colony-build') {
    const quote = colony.construction ? Works.quote(s) : null;
    const blocker = assemblyBlocker(s, project, quote);
    if (blocker) return s.say(blocker, false);
    if (quote) {
      if (value && Number(value) !== quote.deposit) return s.say('The deposit changed. Review the new contract.',false);
      pay(quote.deposit);
      colony.started = s.day;
      colony.construction.paid = quote.paid;
      Works.consume(colony);
      note(`Surface contract signed. ${quote.paid} sections prepaid.`);
      return s.say('Construction started. Keep the station running and supply each section.');
    }
    pay(R.assembly);
    colony.started = s.day;
    colony.materials = inventory(R.build);
    note(`Surface habitat assembly authorized. Expected completion day ${s.day + R.buildDays}.`);
    return s.say('Surface habitat assembly started. Keep the landing stores coming.');
  }
  if (action === 'colony-land') {
    const blocker = landingBlocker(s, project);
    if (blocker) return s.say(blocker, false);
    const people = Math.min(colony.opened ? R.landing.laterPeople : R.landing.people, Districts.capacity(colony, s.day) - colony.population);
    pay(R.landing.cost);
    project.stores.fuel--;
    colony.landing = { eta: s.day + R.landing.days, people };
    note(`${people} settlers accepted the landing contract. ETA day ${colony.landing.eta}.`);
    return s.say(`${people} settlers booked. The landing can proceed when the station and surface are ready.`);
  }
  if (!colony.opened) return s.say('Land the founding party first.', false);
  if (action === 'colony-flora') return Ecology.order(s,project,value,note,pay);
  if (action === 'colony-kit') {
    if (value==='cancel') {
      colony.kit=null;
      return s.say('Material request cleared. Booked freight continues.');
    }
    if (typeof value!=='string' || !Object.hasOwn(buildings,value) || value==='water' && !profile(project).melt)
      return s.say('Choose a building available at this colony.',false);
    colony.kit=value;
    const message=buildings[value].label+' materials requested. Construction still needs authorization.';
    note(message);
    return s.say(message);
  }
  if (action === 'colony-landworks') return Planet.order(s,project,value,note,pay);
  if (action === 'colony-line') return Grid.order(s,colony,value,note,pay);
  if (['colony-district','colony-clear','colony-pause','colony-priority'].includes(action))
    return Districts.districtOrder(s, colony, action, value, profile(project).melt, note, pay);
  if (action === 'colony-imports') {
    colony.isolation = colony.isolation ? null : { started: s.day, shortageDays: colony.shortageDays };
    const message = colony.isolation ? 'Surface imports paused. Ore lifts and orbital deliveries can continue.' : 'Surface imports resumed.';
    note(message);
    return s.say(message);
  }
  if (action === 'colony-local-first') {
    colony.localFirst = !colony.localFirst;
    return s.say(colony.localFirst ? 'Import orders will cover reserve shortages first.' : 'Import orders will refill the surface warehouse.');
  }
  if (action === 'colony-quarry') {
    colony.quarry = !colony.quarry;
    return s.say(colony.quarry ? 'Surface extraction resumed.' : 'Quarry and shaft mining paused to conserve water and parts.');
  }
  if (action === 'colony-export') {
    colony.exportEnabled = !colony.exportEnabled;
    return s.say(colony.exportEnabled ? 'Returning suppliers will book surplus ore sales.' : 'New colony sales paused. Booked exports will still deliver.');
  }
  if (action === 'colony-collect') {
    if (s.ship.travelPlan || s.ship.location !== project.port) return s.say('Dock at the orbital station to collect ore.', false);
    const qty = Math.min(holdFree(s), Math.max(0,colony.ore-outputReserve(project,'ore')));
    if (!qty) return s.say('No orbital ore fits in the hold.', false);
    colony.ore -= qty;
    colony.manual += qty;
    recoverCargo(s, 'ore', qty);
    note(`${qty} colony ore loaded aboard ${s.ship.name}.`);
    return s.say(`Loaded ${qty} colony ore. Sell it from the Market at a port.`);
  }
  return s.say('Choose a colony order.', false);
}

// A surface crew can restart a supplied but hungry station. Restrict the
// emergency sortie to missing life support. No trading or ore on that flight.
export function reliefLift(project, today, caps) {
  const c = project.colony;
  if (!project.protectStores || project.online || project.arrears || !c?.population ||
      project.station.integrity < STATION_RULES.minimumIntegrity ||
      today < c.nextShuttle || project.stores.fuel <= R.shuttle.fuelReserve) return {};
  let room = R.shuttle.ore;
  const meals = Math.ceil(c.population / 9) * 4;
  const keep = { food: meals, water: meals, medicine: Math.ceil(c.population / 18) * 2, parts: 7 };
  const lift = {};
  for (const [good, need] of Object.entries(depotNeeds(project))) {
    const stock = project.stores[good];
    if (stock >= need) continue;
    const inbound = Object.values(project.orders).reduce((sum, o) => sum + o.manifest[good], inboundTender(project, good));
    const spare = c.stock[good] - Math.max(keep[good], reliefDemand(project, good));
    const units = Math.min(room, spare, lifeFloor(project,good)-stock, caps[good]-stock-inbound);
    if (units <= 0) continue;
    lift[good] = units;
    room -= units;
  }
  return lift;
}

function liftSurplus(project, colony, orbitalCaps) {
  const boxed = project.commerce?.stock;
  let room = R.shuttle.ore;
  const loads = [];
  // The clinic and workshop can supply orbit even without a trade agreement.
  // Leave four days of rations and two clinic visits on the ground.
  if (project.protectStores && colony.population && !colony.shortages.length) {
    const meals = Math.ceil(colony.population / 9) * 4;
    const keep = { food: meals, water: meals, medicine: Math.ceil(colony.population / 18) * 2, parts: 7, metals: 7 };
    for (const [good, floor] of Object.entries(keep)) {
      const inbound = Object.values(project.orders).reduce((sum, o) => sum + o.manifest[good], inboundTender(project, good));
      const target = Math.min(orbitalCaps[good] - inbound, lifeFloor(project,good) + 6);
      const amount = Math.min(room, colony.stock[good] - Math.max(floor, targetStock(colony,good,reliefDemand(project,good))), target - project.stores[good]);
      if (amount <= 0) continue;
      colony.stock[good] -= amount;
      project.stores[good] += amount;
      room -= amount;
      loads.push(amount + ' ' + good);
    }
  }
  if (!boxed) return { loads, room };
  for (const [good, target] of Object.entries(TRADE.orbitUse)) {
    const inbound = Object.values(project.orders).reduce((sum, { manifest }) => sum + manifest[good], inboundTender(project, good));
    const gap = Math.max(0, Math.min(target - project.stores[good], orbitalCaps[good] - project.stores[good] - inbound));
    const direct = Math.min(room, colony.packed[good], gap);
    const toStore = good === 'metals' || !project.commerce.enabled ? 0
      : Math.min(room - direct, colony.packed[good] - direct, TRADE.lines[good].storage - boxed[good]);
    if (!direct && !toStore) continue;
    project.stores[good] += direct;
    if (toStore) boxed[good] += toStore;
    room -= direct + toStore;
    colony.packed[good] -= direct + toStore;
    loads.push(`${direct + toStore} ${good}`);
  }
  return { loads, room };
}

function shuttleCargo(project, colony) {
  let room = R.shuttle.cargo;
  const delivered = inventory(R.surface);
  const urgent = emergencyGood(project);
  // Feed residents and the clinic before allocating the remaining room to a build.
  const kit = colony.kit ? [['parts',buildings[colony.kit].parts],['metals',buildings[colony.kit].metals]] : [];
  const manifest = [...(urgent ? [[urgent, 6]] : []), ...Object.entries(R.shuttleQuotas), ...kit, ...supplies.map((good) => [good, Infinity])];
  for (const [good, quota] of manifest) {
    // Preserve two station days when the colony is already short of food.
    let reserve = R.orbitReserve[good];
    if (good === 'food' && colony.construction) reserve = 7;
    if (good === 'food' && colony.opened && colony.stock.food < 6) reserve = 4;
    if (good === 'water' && colony.opened && colony.stock.water < 2*Math.ceil(colony.population/9))
      reserve = Math.min(reserve,2*orbitalUse(project).water);
    const amount = Math.min(room, quota, Math.max(0, project.stores[good] - reserve), Math.max(0, targetStock(colony, good, reliefDemand(project, good)) - colony.stock[good]));
    if (!amount) continue;
    room -= amount;
    project.stores[good] -= amount;
    if ((!colony.started || colony.construction) && R.build[good]) colony.materials[good] += amount;
    else colony.stock[good] += amount;
    delivered[good] += amount;
  }
  return { delivered, room };
}

function shuttle(s, project, colony, note, orbitalCaps) {
  if (s.day < colony.nextShuttle || project.stores.fuel <= R.shuttle.fuelReserve) return;
  if (!depotReady(project)) {
    const cargo = Object.entries(reliefLift(project, s.day, orbitalCaps));
    if (!cargo.length) return;
    for (const [good, units] of cargo) {
      colony.stock[good] -= units;
      project.stores[good] += units;
    }
    project.stores.fuel--;
    colony.lastShuttle = s.day;
    colony.nextShuttle = s.day + R.shuttle.days;
    note('Surface relief flight delivered ' + cargo.map(([g,n]) => n+' '+g).join(', ') + ' to the idle depot.');
    return;
  }
  const { delivered, room } = shuttleCargo(project, colony);
  const delivery = Object.entries(delivered).filter(([, qty]) => qty).map(([good, qty]) => `${qty} ${GOODS[good].short.toLowerCase()}`);
  const uplift = liftSurplus(project, colony, orbitalCaps);
  const ore = Math.min(Math.max(0, colony.surfaceOre - Districts.oreReserve(colony)), uplift.room, R.shuttle.oreBuffer - colony.ore);
  if (!delivery.length && !ore && !uplift.loads.length) return;
  project.stores.fuel--;
  colony.delivered += R.shuttle.cargo - room;
  colony.ore += ore;
  colony.surfaceOre -= ore;
  colony.lastShuttle = s.day;
  colony.nextShuttle = s.day + R.shuttle.days;
  if (ore) uplift.loads.push(`${ore} ore`);
  note(`Surface shuttle ${delivery.length ? `landed ${delivery.join(', ')}` : 'ran a pickup'}${uplift.loads.length ? ` and lifted ${uplift.loads.join(', ')} to orbit` : ''}.`);
  return delivered;
}

function advanceLanding(s, project, colony, note) {
  if (!colony.landing || colony.landing.eta > s.day || !depotReady(project)) return;
  if (project.incidents?.local?.kind === 'habitat') return;
  if (needs(colony.stock, { food: R.landing.food, water: R.landing.water, medicine: R.landing.medicine }).length) return;
  const people = colony.landing.people;
  colony.population += people;
  colony.landing = null;
  if (!colony.opened) {
    colony.opened = s.day;
    Ecology.restore(s,colony,project.port,null);
    colony.health = 90;
    colony.nextClinic = s.day + 3;
    colony.nextService = s.day + 7;
    colony.nextFarm = s.day + R.farm.days;
    colony.nextQuarry = s.day + R.quarry.days;
  }
  note(`${people} settlers reached the surface. The colony now has ${colony.population} residents.`);
}

function advanceCommunity(s, project, colony, note) {
  const ground = profile(project);
  const stock = colony.stock;
  const daily = Math.ceil(colony.population / 9);
  const pack = Boolean(project.commerce?.enabled && !colony.shortages.length);
  const pumpDown = project.incidents?.local?.kind === 'pump';
  Districts.addLocal(colony, 'water', pumpDown ? Math.floor(ground.melt / 2) : ground.melt, pack);
  const rationed=!ground.melt && project.protectStores && colony.localFirst;
  const serviceDay = Districts.workDistricts(s, colony, daily, note, pack, pumpDown, rationed);
  const exposed = Planet.airDay(colony, serviceDay.network, serviceDay.assigned, serviceDay.releases, note);
  const clinic = s.day >= colony.nextClinic;
  const service = s.day >= colony.nextService;
  const bill = { food: daily, water: daily, ...(clinic ? { medicine: Math.ceil(colony.population / 18) } : {}), ...(service ? { parts: 1, metals: 1 } : {}) };
  const short = needs(stock, bill);
  const wasShort = colony.shortages.length > 0;
  // Delinquent clinic and repair orders retry once supplies arrive.
  const clinicReady = clinic && !short.includes('medicine');
  const serviceReady = service && !short.includes('parts') && !short.includes('metals');
  stock.food = Math.max(0, stock.food - bill.food);
  colony.lastWaterUse = Math.min(stock.water, bill.water);
  stock.water = Math.max(0, stock.water - bill.water);
  if (clinicReady) { stock.medicine -= bill.medicine; colony.nextClinic = s.day + 3; }
  if (serviceReady) {
    stock.parts--;
    stock.metals--;
    colony.nextService = s.day + 7;
    if (project.incidents?.local?.kind !== 'habitat') colony.habitat = Math.min(100, colony.habitat + 8);
  } else if (service && (s.day - colony.nextService) % 3 === 0) colony.habitat = Math.max(30, colony.habitat - 4);
  const vital = short.filter((good) => ['food', 'water', 'medicine'].includes(good)).length;
  const strain = vital * 3 + (exposed ? 2 : 0) + (colony.habitat < 65 ? 2 : 0);
  colony.health = strain ? Math.max(0, colony.health - strain) : Math.min(100, colony.health + (clinicReady ? 4 : 1));
  colony.shortages = short;
  if (short.length) colony.shortageDays++;
  const outages = Grid.grow(colony, serviceDay.network, serviceDay.assigned, note, project.online);
  Civic.populationDay(s, project, colony, Districts.capacity(colony, s.day), note, outages || exposed);
  Planet.advance(project,s.day,note);
  Ecology.advance(colony,s.day,note,serviceDay.assigned);
  if (!wasShort && short.length) note(`The colony reported shortages of ${short.map((good) => GOODS[good].short.toLowerCase()).join(', ')}. Check the orbital deliveries and surface shuttle.`);
  if (wasShort && !short.length) note('Surface stocks recovered. All resident supply orders are being met.');
  if (s.day >= colony.nextFarm && stock.water >= (rationed && stock.food>=3*daily ? 5*daily : daily) + R.farm.water && colony.habitat >= 50) {
    const harvest = Math.min(colony.health < 25 ? Math.floor(R.farm.food / 2) : R.farm.food, R.surface.food - stock.food);
    if (harvest) { stock.water -= R.farm.water; Districts.addLocal(colony, 'food', harvest); colony.foodGrown += harvest; colony.nextFarm = s.day + R.farm.days; }
  }
  if (!colony.quarry || colony.health < 55 || colony.habitat < 65 || short.length || s.day < colony.nextQuarry
    || stock.water < (rationed ? 5*daily : daily) + R.quarry.water || stock.parts < 2 || colony.surfaceOre + ground.ore > R.quarry.storage) return;
  stock.water -= R.quarry.water;
  stock.parts -= R.quarry.parts;
  colony.surfaceOre += ground.ore;
  colony.produced += ground.ore;
  colony.nextQuarry = s.day + R.quarry.days;
}

export function advanceColony(s, project, note, orbitalCaps, protectedWatch, pay) {
  const colony = project.colony;
  if (!colony) return;
  shuttle(s, project, colony, note, orbitalCaps);
  if (colony.construction) Works.advance(s, project, protectedWatch, pay, note);
  else if (!colony.built && colony.started && s.day >= colony.started + R.buildDays) {
    colony.built = s.day;
    note('The surface habitat is complete. Founding settlers can land once the shelters have working stores.');
  }
  advanceLanding(s, project, colony, note);
  if (colony.opened && colony.opened < s.day && colony.population) advanceCommunity(s, project, colony, note);
  else if(colony.opened) Ecology.advance(colony,s.day,note);
}

export function depotNeeds(project) {
  const {food,water,weeklyParts} = orbitalUse(project);
  const service = (project.workDays + 1) % OUTPOST_RULES.cycle === 0;
  return {food,water,...(service ? {parts:weeklyParts,medicine:1} : {})};
}

export const forecastDays = 21;

export function forecastSurface(s, project, arrivals, capacity) {
  if (!project.colony?.opened || !project.colony.population) return null;
  // Use the real shuttle manifests and production routines on a detached copy.
  // There are no speculative market purchases, new repairs or random events.
  const stock = { ...project.stores };
  const colony = { ...project.colony, ecology: structuredClone(project.colony.ecology), land:{ ...project.colony.land, air:{...project.colony.land.air} }, stock: { ...project.colony.stock }, packed: { ...project.colony.packed },
    districts: Object.fromEntries(Object.entries(project.colony.districts).map(([id,d]) =>
      [id, { ...d, made: { ...d.made } }])),
    grid: { ...project.colony.grid, mined: { ...project.colony.grid.mined } },
    localYield: { ...project.colony.localYield } };
  const copy = { ...project, stores: stock, colony, industry: structuredClone(project.industry ?? {}), commerce: project.commerce
    ? { ...project.commerce, stock: { ...project.commerce.stock } } : null };
  const shortages = {};
  const shuttleDay = {};
  const orbit = {};
  let fuel = null;
  let offline = null;
  const week=[];
  const end = s.day + forecastDays;
  for (let today = s.day + 1; today <= end; today++) {
    for (const cargo of arrivals) {
      if (cargo.day === today) stock[cargo.good] = Math.max(stock[cargo.good], Math.min(capacity[cargo.good], stock[cargo.good] + cargo.units));
    }
    feedStationReserve(copy, capacity);
    const needed = depotNeeds(copy);
    const missing=needs(stock,needed);
    copy.online = !copy.arrears && !missing.length;
    if (copy.online) {
      for (const [good, count] of Object.entries(needed)) stock[good] -= count;
      stock.water = Math.min(capacity.water, stock.water + OUTPOST_SITES[copy.port].water);
      copy.workDays++;
    }
    advanceIndustry({ day: today }, copy, capacity, () => {});
    if (today >= colony.nextShuttle) {
      if (!depotReady(copy)) {
        offline ??= today;
        shuttle({ day: today }, copy, colony, () => {}, capacity);
      }
      else if (stock.fuel <= R.shuttle.fuelReserve) fuel ??= today;
      else for (const [good, units] of Object.entries(shuttle({ day: today }, copy, colony, () => {}, capacity) ?? {}))
        if (units) shuttleDay[good] ??= today;
    }
    advanceLanding({day:today},copy,colony,()=>{});
    advanceCommunity({ day: today }, copy, colony, () => {});
    if(week.length<7)week.push({day:today,online:copy.online,
      cause:copy.online?'':copy.arrears?'unpaid upkeep':missing.join(', '),
      population:colony.population,food:colony.stock.food,water:colony.stock.water,
      medicine:colony.stock.medicine,shortages:[...colony.shortages]});
    for (const good of colony.shortages) shortages[good] ??= today;
    orbit[today] = { ...stock };
  }
  return { shortages, shuttleDay, fuel, offline, through: end, orbit,week };
}

export function colonyView(s, project, protectedWatch) {
  if (!project.station?.opened) return null;
  const colony = project.colony;
  if (!colony) return { canPlan: true, long: s.campaignPace === 'long' };
  const w = colony.construction;
  const quote = w && !colony.started ? Works.quote(s) : null;
  const programme = w && { ...w, quote, coverage:Works.coverage(s,project), fee:Works.fee, sections:Works.sections,
    duration:Works.minimumDays, interval:Works.daysPerSection, phase:Works.phase(w.days),
    suppliers:Object.values(project.orders).filter(o => o.duty !== 'guard').length,
    guards:Object.values(project.orders).filter(o => o.duty === 'guard').length,
    load:Works.needsLot(w) ? { ...R.build, ...Object.fromEntries(Object.keys(Works.crewStores).map(k => [k,targetStock(colony,k)])) } : null,
    hold:colony.started ? Works.hold(s,project,protectedWatch) : null };
  const ground = profile(project);
  return { ...colony, orbitalUse:orbitalUse(project), ecology:Ecology.view(s,project), kitModel:colony.kit ? buildings[colony.kit] : null, works:Planet.view(s,project), profile: ground, bills: R, programme, readyToBuild: assemblyBlocker(s, project, quote), landingBlocker: landingBlocker(s, project),
    permit: s.campaignPace === 'long' && !colony.opened ? { blocker: settlementPermit(s, project),
      operatingDays: Math.min(STATION_WATCH_DAYS, project.station.operatingDays ?? 0), target: STATION_WATCH_DAYS } : null,
    capacity: Districts.capacity(colony, s.day), zoning: colony.opened ? Districts.districtView(s, colony, ground.melt, project.incidents?.local?.kind === 'pump', project.online, project.commerce?.enabled, !ground.melt && project.protectStores && colony.localFirst) : null,
    oreHeld: Math.min(colony.surfaceOre, Districts.oreReserve(colony)),
    isolationDays: colony.isolation ? s.day - colony.isolation.started : 0,
    isolationShortages: colony.isolation ? colony.shortageDays - colony.isolation.shortageDays : 0,
    landingWaiting: Boolean(colony.landing && colony.landing.eta <= s.day),
    transfers: !depotReady(project) ? project.arrears ? 'Clear station arrears to restart shuttles.' :
      project.station.integrity < STATION_RULES.minimumIntegrity ? 'Repair the station to 55% for docking.' :
      project.stores.fuel <= R.shuttle.fuelReserve ? 'Refuel above the three-drum reserve.' :
      !project.protectStores ? 'Depot idle. Protect stores to allow relief from the surface.' :
      'Depot idle. Surface crews can lift spare essentials on day '+Math.max(colony.nextShuttle,s.day)+'.' : project.stores.fuel <= R.shuttle.fuelReserve
      ? 'The shuttle needs fuel above the orbital reserve.' : `Next available on day ${Math.max(colony.nextShuttle, s.day)}.`,
    canCollect: !s.ship.travelPlan && s.ship.location === project.port && colony.ore > outputReserve(project,'ore') && holdFree(s) > 0,
    daily: Math.ceil(colony.population / 9) };
}

export function colonyProblems(project, today) {
  const colony = project.colony;
  if (!colony) return [];
  const sales = Object.values(project.orders).flatMap(({ sale }) => sale?.good === 'ore' ? [sale] : []);
  const shipping = sales.reduce((sum, sale) => sum + sale.units, 0);
  const escrow = sales.reduce((sum, sale) => sum + sale.value, 0);
  const invalidStores = (store, caps) => Object.entries(caps).some(([good, cap]) => !Number.isSafeInteger(store[good]) || store[good] < 0 || store[good] > cap);
  const priority=Object.values(colony.districts).filter(d=>d.priority);
  if (priority.length>1 || priority.some(d=>!R.servicePriority.includes(d.type) || ['water','recycler','cistern'].includes(d.type)))
    return ['Invalid district shift priority'];
  if (colony.kit && !Object.hasOwn(buildings,colony.kit)) return ['Invalid construction supply request'];
  if (colony.waterFraction != null && bounded(colony.waterFraction,99)!==colony.waterFraction)
    return ['Invalid water recovery remainder'];
  if (!Works.validWorks(colony,today)) return ['Invalid surface construction contract'];
  if (!Ecology.valid(colony,today)) return ['Invalid settlement ecology'];
  if (!Planet.valid(colony,today)) return ['Invalid planetary development'];
  if (!Grid.valid(colony.grid, today)) return ['Invalid colony utilities or mineral reserves'];
  if (!project.station?.opened || (colony.population && !colony.opened) || colony.population + (colony.landing?.people ?? 0) > Districts.capacity(colony, today)
    || invalidStores(colony.stock, R.surface) || invalidStores(colony.packed, TRADE.surface) || invalidStores(colony.materials, R.build) || colony.health < 0 || colony.health > 100 || colony.habitat < 30 || colony.habitat > 100
    || colony.surfaceOre > R.quarry.storage || colony.ore > R.shuttle.oreBuffer || colony.ore + colony.surfaceOre + colony.manual + colony.sold + shipping + colony.oreUsed > colony.produced
    || colony.buyer < 0 || colony.buyer + colony.income + escrow !== R.export.budget) return ['Invalid surface colony population, stores or export escrow'];
  return [];
}
