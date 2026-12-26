import { COLONY_DISTRICTS as D, COLONY_RULES as R, COLONY_PLOTS as PLOTS } from '../data/frontierColony.js';
import { reserveBalance } from './CashPlan.js';
import { FRONTIER_COMMERCE as TRADE } from '../data/frontierCommerce.js';

const types = Object.keys(D);
const goods = Object.keys(R.surface);
export const emptyYield = () => Object.fromEntries(goods.map((good) => [good, 0]));

export function loadDistricts(raw, opened, today) {
  const districts = {};
  if (!opened) return districts;
  for (const { id } of PLOTS) {
    const value = raw?.[id];
    if (types.includes(value?.type) && Number.isSafeInteger(value.started) && value.started >= opened && value.started <= today)
      districts[id] = { type: value.type, started: value.started };
  }
  return districts;
}

const ready = (plot) => plot.started + D[plot.type].days;
const completed = (colony, today) => PLOTS.flatMap(({ id }) => {
  const district = colony.districts[id];
  return district && ready(district) <= today ? [[id, district]] : [];
});

export function capacity(colony, today) {
  return R.landing.capacity + completed(colony, today).filter(([, plot]) => plot.type === 'housing').length * D.housing.beds;
}

export function oreReserve(colony) {
  const processors = new Set(Object.values(colony.districts).map(({ type }) => type));
  return [...processors].reduce((sum, type) => sum + (D[type].heldOre ?? 0), 0);
}

function districtBlocker(s, colony, type, melt, reserve = reserveBalance(s)) {
  const model = D[type];
  if (type === 'water' && !melt) return 'This site has no workable ice for a water plant.';
  if (Object.values(colony.districts).filter((value) => ready(value) > s.day).length >= R.districtQueue)
    return 'Finish one of the current builds to free a construction crew.';
  if (colony.stock.metals < model.metals || colony.stock.parts < model.parts)
    return 'Bring more building materials to the surface.';
  if (s.company.cash - model.cost < reserve) return 'Construction would draw on the company operating reserve.';
  return null;
}

function removalBlocker(s, colony, plot) {
  const value = colony.districts[plot.id];
  if (value.type === 'housing' && ready(value) <= s.day
    && capacity(colony, s.day) - D.housing.beds < colony.population + (colony.landing?.people ?? 0))
    return 'This housing is needed for residents or a booked landing party.';
  return null;
}

export function districtOrder(s, colony, action, value, melt, note, pay) {
  const [id, type] = typeof value === 'string' ? value.split(':') : [];
  const plot = PLOTS.find((item) => item.id === id);
  if (!plot) return s.say('Choose a plot on the surface map.', false);
  const placed = colony.districts[id];
  if (action === 'colony-clear') {
    if (!placed) return s.say('This plot is already clear.', false);
    const blocker = removalBlocker(s, colony, plot);
    if (blocker) return s.say(blocker, false);
    const model = D[placed.type];
    for (const good of ['metals', 'parts'])
      colony.stock[good] = Math.min(R.surface[good], colony.stock[good] + Math.floor(model[good] / 2));
    delete colony.districts[id];
    note(model.label + ' cleared from plot ' + id + '. Reusable materials returned to surface stores.');
    return s.say('Plot ' + id + ' cleared. Construction fees have already been paid.');
  }
  if (placed) return s.say('Clear the plot before building here.', false);
  if (!types.includes(type)) return s.say('Choose a district to build.', false);
  const blocker = districtBlocker(s, colony, type, melt);
  if (blocker) return s.say(blocker, false);
  const model = D[type];
  pay(model.cost);
  colony.stock.metals -= model.metals;
  colony.stock.parts -= model.parts;
  colony.districts[id] = { type, started: s.day };
  const message = model.label + ' under construction on ' + id + '. Ready day ' + (s.day + model.days) + '.';
  note(message);
  return s.say(message);
}

function staff(colony, today, pumpDown = false) {
  const available = Math.floor(colony.population / R.residentsPerWorker);
  const assigned = new Set();
  let used = 0;
  const districts = completed(colony, today);
  for (const type of R.servicePriority) {
      if (pumpDown && (type === 'water' || D[type].reclaim)) continue;
    for (const [id, plot] of districts) {
      if (plot.type !== type || used + D[type].workers > available) continue;
      used += D[type].workers;
      assigned.add(id);
    }
  }
  return { available, used, assigned };
}

function output(type, plot) {
  const model = D[type];
  if (type === 'housing') return {};
  if (type === 'farm' || type === 'growbeds') return { food: model.yield + (plot.terrain === 'sun' ? model.bonus : 0) };
  if (type === 'water') return { water: model.yield + (plot.terrain === 'ice' ? model.bonus : 0) };
  return model.output;
}

const packRoom = (colony, good, pack) => pack && Object.hasOwn(TRADE.surface, good) ? TRADE.surface[good] - colony.packed[good] : 0;

export function addLocal(colony, good, units, pack = false) {
  const amount = Math.min(R.surface[good] - colony.stock[good], units);
  const extra = Math.min(units - amount, packRoom(colony, good, pack));
  colony.stock[good] += amount;
  if (extra) colony.packed[good] += extra;
  colony.localYield[good] += amount + extra;
  return amount + extra;
}

export function workDistricts(s, colony, daily, note, pack, pumpDown) {
  const { assigned } = staff(colony, s.day, pumpDown);
  let wastewater = Math.floor(colony.lastWaterUse * 0.67);
  for (const plot of PLOTS) {
    const placed = colony.districts[plot.id];
    if (!placed || ready(placed) !== s.day) continue;
    note(D[placed.type].label + ' opened on plot ' + plot.id + '.');
  }
  if (colony.habitat < R.districtMinimumHabitat) return;
  const stock = colony.stock;
  for (const type of R.servicePriority) {
    const model = D[type];
    for (const plot of PLOTS) {
      if (!assigned.has(plot.id) || colony.districts[plot.id].type !== type) continue;
      const yields = output(type, plot);
      const since = s.day - ready(colony.districts[plot.id]);
      if (since % model.cycle || !Object.keys(yields).some((good) => stock[good] < R.surface[good] || packRoom(colony, good, pack))) continue;
      if (model.water && stock.water < daily + model.water) continue;
      if (model.partsUsed && stock.parts <= model.partsUsed) continue;
      if (model.ore && colony.surfaceOre < model.ore) continue;
      if (model.reclaim) {
        const collected = addLocal(colony, 'water', Math.min(wastewater, model.reclaim), pack);
        wastewater -= collected;
        continue;
      }
      stock.water -= model.water ?? 0;
      stock.parts -= model.partsUsed ?? 0;
      colony.surfaceOre -= model.ore ?? 0;
      colony.oreUsed += model.ore ?? 0;
      for (const [good, units] of Object.entries(yields)) {
        const amount = addLocal(colony, good, units, pack);
        if (good === 'food') colony.foodGrown += amount;
      }
    }
  }
}

export function districtView(s, colony, melt, pumpDown) {
  const { available, used, assigned } = staff(colony, s.day, pumpDown);
  const reserve = reserveBalance(s);
  const blockers = Object.fromEntries(types.map((type) => [type, districtBlocker(s, colony, type, melt, reserve)]));
  const plots = PLOTS.map((plot) => {
    const value = colony.districts[plot.id];
    const preview = (type) => ({ type, ...D[type], yield: output(type, plot) });
    const options = value ? [] : types.map((type) => ({
      ...preview(type), blocker: blockers[type]
    }));
    const eta = value ? ready(value) : null;
    return {
      ...plot, options, model: value ? preview(value.type) : null, label: value ? D[value.type].label : null, type: value?.type ?? 'empty',
      eta, active: eta !== null && eta <= s.day,
      fault: Boolean(pumpDown && (value?.type === 'water' || value?.type === 'recycler')),
      staffed: value?.type === 'housing' || assigned.has(plot.id), removeBlocker: value ? removalBlocker(s, colony, plot) : null
    };
  });
  return { available, used, plots, working: colony.habitat >= R.districtMinimumHabitat };
}
