import { COLONY_DISTRICTS as D, COLONY_RULES as R, COLONY_PLOTS as PLOTS } from '../data/frontierColony.js';
import * as Planet from './PlanetWorks.js';
import * as Grid from './ColonyGrid.js';
import { reserveBalance } from './CashPlan.js';
import { FRONTIER_COMMERCE as TRADE } from '../data/frontierCommerce.js';

const types = Object.keys(D);
const goods = Object.keys(R.surface);
export const emptyYield = () => Object.fromEntries(goods.map((good) => [good, 0]));

export function loadDistricts(raw, opened, today, land = Planet.restore(null,today)) {
  const districts = {};
  if (!opened) return districts;
  for (const { id } of PLOTS) {
    if (!Planet.accessible(land,id)) continue;
    const value = raw?.[id];
    if (types.includes(value?.type) && Number.isSafeInteger(value.started) && value.started >= opened && value.started <= today)
      districts[id] = { type: value.type, started: value.started,
        ...districtState(value.type, value) };
  }
  const priority=Object.keys(districts).find(id=>raw[id].priority===true && canPrioritize(districts[id]));
  if (priority) districts[priority].priority=true;
  return districts;
}

const canPrioritize=d=>d && R.servicePriority.includes(d.type) && !['water','recycler','cistern'].includes(d.type);
function shiftDistricts(districts,id) {
  const updated={};
  for (const [key,d] of Object.entries(districts)) {
    const {priority,...copy}=d;
    if (key===id && !priority) copy.priority=true;
    updated[key]=copy;
  }
  return updated;
}

function districtState(type, value = {}) {
  if (type === 'housing') return { growth: Number.isSafeInteger(value.growth) ? Math.min(21,Math.max(0,value.growth)) : 0 };
  if (type==='solar') return {};
  const count = n => Number.isSafeInteger(n) && n>0 ? n : 0;
  return { paused: value.paused === true, runs: count(value.runs),
    made: Object.fromEntries(Object.keys(D[type].output ?? {}).map(k=>[k,count(value.made?.[k])])) };
}

const ready = (plot) => plot.started + D[plot.type].days;
const completed = (colony, today) => PLOTS.flatMap(({ id }) => {
  const district = colony.districts[id];
  return district && ready(district) <= today ? [[id, district]] : [];
});

export function capacity(colony, today) {
  return R.landing.capacity + completed(colony, today).filter(([, plot]) => plot.type === 'housing').reduce((sum,[,d])=>sum+Grid.beds(d),0);
}

export function oreReserve(colony) {
  return Object.values(colony.districts).reduce((sum,d) => sum + (d.paused ? 0 : D[d.type].heldOre ?? 0),0);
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
    && capacity(colony, s.day) - Grid.beds(value) < colony.population + (colony.landing?.people ?? 0))
    return 'This housing is needed for residents or a booked landing party.';
  return null;
}

export function districtOrder(s, colony, action, value, melt, note, pay) {
  const [id, type] = typeof value === 'string' ? value.split(':') : [];
  const plot = PLOTS.find((item) => item.id === id);
  if (!plot || !Planet.accessible(colony.land,id)) return s.say('Choose a plot on the surface map.', false);
  const placed = colony.districts[id];
  if (action === 'colony-priority') {
    if (!canPrioritize(placed) || ready(placed)>s.day) return s.say('Choose a completed workplace. Water and homes keep first call.',false);
    colony.districts=shiftDistricts(colony.districts,id);
    const msg=placed.priority ? 'Standard shift order restored.' : 'First shift after life support goes to '+D[placed.type].label+' at '+id+'.';
    note(msg);
    return s.say(msg);
  }
  if (action === 'colony-pause') {
    if (!placed || !Object.hasOwn(placed,'paused') || ready(placed)>s.day) return s.say('Choose an operating district.',false);
    placed.paused = !placed.paused;
    return s.say(D[placed.type].label+' at '+id+(placed.paused?' paused.':' resumed.'));
  }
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
  const network = Grid.distribution(colony,s.day,completed(colony,s.day));
  const blocker = siteBlocker(type, network.links[id]) ?? districtBlocker(s, colony, type, melt);
  if (blocker) return s.say(blocker, false);
  const model = D[type];
  pay(model.cost);
  colony.stock.metals -= model.metals;
  colony.stock.parts -= model.parts;
  if(colony.kit===type)colony.kit=null;
  if(colony.ecology)delete colony.ecology.plants[id];
  colony.districts[id] = { type, started: s.day, ...districtState(type) };
  const message = model.label + ' under construction on ' + id + '. Ready day ' + (s.day + model.days) + '.';
  note(message);
  return s.say(message);
}

function siteBlocker(type,link) {
  if (!link.live.includes('road')) return 'Connect a road to the landing hub before building.';
  if (type==='mine' && !link.remaining) return 'A shaft needs an unworked rock seam.';
  return null;
}

function staff(colony, today, pumpDown = false) {
  const available = Math.floor(colony.population / R.residentsPerWorker);
  const assigned = new Set();
  let used = 0;
  const districts = completed(colony, today);
  const network = Grid.distribution(colony,today,districts);
  for (const [id,d] of districts) if (d.type==='housing') assigned.add(id);
  for (const [id, {type}] of Grid.shiftOrder(districts)) {
    if (type==='housing' || pumpDown && (type==='water' || D[type].reclaim)) continue;
    if (network.links[id].stop || used + D[type].workers > available) continue;
    used += D[type].workers;
    assigned.add(id);
  }
  return { available, used, assigned, network };
}

function output(type, plot) {
  const model = D[type];
  if (type === 'housing' || type === 'solar') return {};
  if (type === 'farm' || type === 'growbeds') return { food: model.yield + (plot.terrain === 'sun' ? model.bonus : 0) };
  if (type === 'water') return { water: model.yield + (plot.terrain === 'ice' ? model.bonus : 0) };
  return model.output;
}

const packRoom = (colony, good, pack) => pack && Object.hasOwn(TRADE.surface, good) ? TRADE.surface[good] - colony.packed[good] : 0;

// Single-product mills wait for a complete bin so an almost-full store never wastes a batch.
function millFull(c,type,pack) {
  if (type!=='toolshop' && type!=='smelter') return false;
  return Object.entries(D[type].output).some(([k,n])=>R.surface[k]-c.stock[k]+packRoom(c,k,pack)<n);
}

export function addLocal(colony, good, units, pack = false) {
  const amount = Math.min(R.surface[good] - colony.stock[good], units);
  const extra = Math.min(units - amount, packRoom(colony, good, pack));
  colony.stock[good] += amount;
  if (extra) colony.packed[good] += extra;
  colony.localYield[good] += amount + extra;
  return amount + extra;
}

function homeWater(colony,type,daily,rationed){
  const essential=['farm','growbeds','yeast'].includes(type) && colony.stock.food<3*daily;
  return rationed && !essential ? 5*daily : daily;
}

export function workDistricts(s, colony, daily, note, pack, pumpDown, rationed=false) {
  const service = staff(colony, s.day, pumpDown);
  const { assigned } = service;
  service.releases = [];
  // One shared waste stream, even when several recyclers are staffed.
  // Carry fractional output so a small settlement can still reclaim water.
  const stages=[...assigned].filter(id=>D[colony.districts[id].type].reclaim).length;
  const operating=colony.habitat>=R.districtMinimumHabitat && stages>0;
  // A staffed second pass on protected dry sites can polish more of the
  // same wastewater. No ice, paused plants or input means no new supply.
  const recovery=rationed && stages>=2 ? 90 : 67;
  const processed = operating ? colony.lastWaterUse*recovery + (colony.waterFraction??0) : 0;
  if (operating) colony.waterFraction=processed%100;
  let wastewater = Math.floor(processed/100);
  for (const plot of PLOTS) {
    const placed = colony.districts[plot.id];
    if (!placed || ready(placed) !== s.day) continue;
    note(D[placed.type].label + ' opened on plot ' + plot.id + '.');
  }
  if (colony.habitat < R.districtMinimumHabitat) return service;
  const stock = colony.stock;
  for (const type of R.servicePriority) {
    const model = D[type];
    for (const plot of PLOTS) {
      if (!assigned.has(plot.id) || colony.districts[plot.id].type !== type) continue;
      const building = colony.districts[plot.id];
      const yields = output(type, plot);
      const since = s.day - ready(colony.districts[plot.id]);
      if (since % model.cycle) continue;
      if (type === 'mine') {
        const units = Math.min(yields.ore,service.network.links[plot.id].remaining);
        if (colony.health<55 || colony.shortages.length || stock.water<homeWater(colony,type,daily,rationed)+model.water ||
            stock.parts<=model.partsUsed || colony.surfaceOre+units>R.quarry.storage) continue;
        stock.water-=model.water;
        stock.parts-=model.partsUsed;
        colony.grid.mined[plot.id]+=units;
        building.runs++;
        building.made.ore+=units;
        service.releases.push([plot.id, Planet.pollution.mine]);
        colony.surfaceOre+=units;
        colony.produced+=units;
        if (units===service.network.links[plot.id].remaining) note('Mine exhausted at '+plot.id+'.');
        continue;
      }
      if (!Object.keys(yields).some((good) => stock[good] < R.surface[good] || packRoom(colony, good, pack))) continue;
      if (model.water && stock.water < homeWater(colony,type,daily,rationed) + model.water) continue;
      if (model.partsUsed && stock.parts <= model.partsUsed) continue;
      if (model.ore && colony.surfaceOre < model.ore) continue;
      if (millFull(colony,type,pack)) continue;
      if (model.metalInput && stock.metals <= model.metalInput) continue;
      if (model.reclaim) {
        const collected = addLocal(colony, 'water', Math.min(wastewater, model.reclaim), pack);
        wastewater -= collected;
        continue;
      }
      stock.water -= model.water ?? 0;
      stock.parts -= model.partsUsed ?? 0;
      colony.surfaceOre -= model.ore ?? 0;
      colony.oreUsed += model.ore ?? 0;
      stock.metals -= model.metalInput ?? 0;
      if (model.ore || model.metalInput) building.runs++;
      if (Planet.pollution[type]) service.releases.push([plot.id, Planet.pollution[type]]);
      for (const [good, units] of Object.entries(yields)) {
        const amount = addLocal(colony, good, units, pack);
        if (model.ore || model.metalInput) building.made[good]+=amount;
        if (good === 'food') colony.foodGrown += amount;
      }
    }
  }
  return service;
}

export function shiftPreview(colony,day,id,pumpDown=false) {
  const d=colony.districts[id];
  if (!canPrioritize(d) || ready(d)>day) return null;
  const before=staff(colony,day,pumpDown);
  const after=staff({...colony,districts:shiftDistricts(colony.districts,id)},day,pumpDown);
  const delta=(a,b)=>[...a.assigned].filter(k=>!b.assigned.has(k));
  return {gain:delta(after,before),lose:delta(before,after),used:after.used,watts:after.network.used};
}

export function districtView(s, colony, melt, pumpDown, online = true, packing = false, rationed=false) {
  const { available, used, assigned, network } = staff(colony, s.day, pumpDown);
  const reserve = reserveBalance(s);
  const blockers = Object.fromEntries(types.map((type) => [type, districtBlocker(s, colony, type, melt, reserve)]));
  const plots = PLOTS.slice(0,Planet.area(colony.land)).map((plot) => {
    const value = colony.districts[plot.id];
    const link = network.links[plot.id];
    const preview = type => ({ type, ...D[type], yield: output(type, plot),
      ...(type==='solar'?{generation:Grid.generation(plot.id)}:{}), watts:Grid.loadFor(type) });
    const options = value ? [] : types.map((type) => ({
      ...preview(type), blocker: siteBlocker(type,link) ?? blockers[type]
    }));
    const eta = value ? ready(value) : null;
    const model = D[value?.type];
    let waiting = '';
    if (eta && eta<=s.day && assigned.has(plot.id)) {
      if (model.water && colony.stock.water < homeWater(colony,value.type,Math.ceil(colony.population/9),rationed)+model.water) waiting='Water reserved for homes';
      else if (model.partsUsed && colony.stock.parts<=model.partsUsed) waiting='Needs spare parts';
      else if (model.ore && colony.surfaceOre<model.ore) waiting='Waiting for ore';
      else if (model.metalInput && colony.stock.metals<=model.metalInput) waiting='Waiting for metals';
      else if (millFull(colony,value.type,packing && !colony.shortages.length)) waiting='Needs space for a full batch';
      else if ((model.ore || model.metalInput) && !Object.keys(model.output).some(k=>colony.stock[k]<R.surface[k] ||
          packRoom(colony,k,packing && !colony.shortages.length))) waiting='Output stores full';
      else if (value.type==='mine' && (colony.health<55 || colony.shortages.length)) waiting='Health or supply hold';
      else if (value.type==='mine' && colony.surfaceOre+Math.min(model.output.ore,link.remaining)>R.quarry.storage) waiting='Ore bins full';
    }
    return {
      priority:Boolean(value?.priority), canPrioritize:Boolean(eta && eta<=s.day && canPrioritize(value)),
      air:colony.land.air[plot.id], runs:value?.runs,
      industry:model?.ore || model?.metalInput || value?.type==='mine' ? { runs:value.runs, made:value.made, consumed:(model.ore??model.metalInput??0)*value.runs } : null,
      ...plot, waiting, options, link, paused:value?.paused,
      lines:[...Grid.layers,'all'].map(k=>Grid.quote(colony,s.day,plot.id,k,s.company.cash-reserve)),
      home:value?.type==='housing' ? { days:value.growth, beds:Grid.beds(value), rank:Grid.tier(value.growth),
        reason:!online?'Station offline':Grid.outlook(plot.id,colony,network,assigned) } : null,
      model: value ? preview(value.type) : null, label: value ? D[value.type].label : null, type: value?.type ?? 'empty',
      eta, active: eta !== null && eta <= s.day,
      fault: Boolean(pumpDown && (value?.type === 'water' || D[value?.type]?.reclaim)),
      staffed: !link.stop && (value?.type === 'solar' || assigned.has(plot.id)), removeBlocker: value ? removalBlocker(s, colony, plot) : null
    };
  });
  return { available, used, plots, pumpDown, power:{ used:network.used, demand:network.demand, available:network.available }, working: colony.habitat >= R.districtMinimumHabitat };
}
