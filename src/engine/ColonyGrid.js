import { COLONY_PLOTS as plots, COLONY_DISTRICTS as models, COLONY_RULES as rules } from '../data/frontierColony.js';
import * as Planet from './PlanetWorks.js';
import { reserveBalance } from './CashPlan.js';

// The landing works include the north trunk and the first residential spur.
export const HUB = 'A1';
const starter = ['A1','A2','A3','A4','B1','B2','C1'];
const lines = {
  road: { label:'Road', cost:500, metals:2, parts:0 },
  power: { label:'Cable', cost:650, metals:1, parts:1 },
  water: { label:'Pipe', cost:450, metals:1, parts:1 }
};
export const layers = Object.keys(lines);
const ids = plots.map(p => p.id);
export const peers = Object.fromEntries(ids.map((id,i) => [id, [i-4,i%4 ? i-1 : -1,i%4<3 ? i+1 : -1,i+4].map(j => ids[j]).filter(Boolean)]));
const draw = { housing:1, farm:1, growbeds:2, cistern:1, yeast:2, water:2, recycler:1, clinic:2, infirmary:3, mine:4, workshop:3, foundry:5, solar:0, scrubber:2, smelter:5, toolshop:3 };
const terrain = Object.fromEntries(plots.map(p => [p.id,p.terrain]));
export const generation = id => terrain[id] === 'sun' ? 10 : 6;
export const vein = id => terrain[id] === 'rock' ? 300 + (ids.indexOf(id)*73 % 9)*60 : 0;
export const tier = days => days >= 21 ? 2 : days >= 7 ? 1 : 0;
export const beds = district => models.housing.beds + tier(district.growth)*4;
const bounded = (v,max) => Number.isSafeInteger(v) && v>0 ? Math.min(v,max) : 0;

export function loadGrid(raw, districts, day, land = Planet.restore(null,day)) {
  const tiles = {}, mined = {};
  const legacy = !raw?.tiles;
  const serviced = new Set(starter);
  if (legacy) {
    // Old settlements had implicit connections. Run those branches to the trunk.
    for (const id in districts) {
      for (let i=ids.indexOf(id); i>=0; i-=4) serviced.add(ids[i]);
    }
  }
  for (const id of ids) {
    const tile = tiles[id] = {};
    if (!Planet.accessible(land,id)) { mined[id]=0; continue; }
    for (const layer of layers) {
      const eta = raw?.tiles?.[id]?.[layer];
      if (id === HUB || (legacy && serviced.has(id))) tile[layer] = 1;
      else if (Number.isSafeInteger(eta) && eta>=1 && eta<=day+1) tile[layer] = eta;
    }
    mined[id] = bounded(raw?.mined?.[id],vein(id));
  }
  const demand = Object.values(districts).reduce((n,d) => n+draw[d.type],0);
  return { tiles, mined, retrofit:legacy ? Math.max(0,demand-12) : bounded(raw?.retrofit,108) };
}

function connected(tiles, layer, day) {
  const linked = new Set([HUB]);
  for (const id of linked) {
    for (const next of peers[id]) if (tiles[next][layer]<=day) linked.add(next);
  }
  return linked;
}

// Apply one shift order to both cable capacity and work crews. Housing and
// drinking water always come first, even during an industrial push.
export function shiftOrder(finished) {
  const rank=d=>d.type==='housing' ? -2 : ['water','recycler','cistern'].includes(d.type)
    ? rules.servicePriority.indexOf(d.type) : d.priority ? 3 : 4+rules.servicePriority.indexOf(d.type);
  return finished.filter(([,d])=>d.type!=='solar').sort((a,b)=>rank(a[1])-rank(b[1]));
}

export function distribution(c,day,finished) {
  const supply = Object.fromEntries(layers.map(layer => [layer,connected(c.grid.tiles,layer,day)]));
  const links = {};
  let available = 12+c.grid.retrofit, used=0, demand=0;
  for (const id of ids) {
    const tile=c.grid.tiles[id];
    const missing=layers.filter(k=>!supply[k].has(id));
    const live=layers.filter(k=>supply[k].has(id));
    const pending=layers.filter(k=>tile[k]>day);
    links[id]={live, pending, missing, installed:Object.keys(tile), peers:peers[id].filter(key=>Planet.accessible(c.land,key)),
      remaining:vein(id)-c.grid.mined[id], draw:draw[c.districts[id]?.type] ?? 0};
  }
  for (const [id,d] of finished) {
    const link=links[id];
    const need=link.missing.filter(k=>k!=='water'||d.type!=='solar');
    if (need.length) link.stop='Missing '+need.map(k=>lines[k].label.toLowerCase()).join(' + ');
    else if (d.type==='solar') available+=generation(id);
    else if (d.type==='mine' && !link.remaining) link.stop='Vein exhausted';
    else if (d.type==='mine' && !c.quarry) link.stop='Mining paused';
    else if (d.paused) link.stop='Paused';
  }
  // Serve homes and life support first. A large idle factory cannot starve a pump.
  for (const [id,d] of shiftOrder(finished)) {
    const type=d.type;
    const link=links[id];
    if (link.stop) continue;
    demand+=draw[type];
    if (used+draw[type]>available) link.stop='Power shortage';
    else used+=draw[type];
  }
  return { links, available, used, demand };
}

export function quote(c,day,id,kind,cash) {
  const tile=c.grid.tiles[id];
  const bundle=kind==='all';
  const remove=!bundle && Boolean(tile[kind]);
  const keys=bundle ? layers.filter(k=>!tile[k]) : [kind];
  const bill={ cost:0, metals:0, parts:0 };
  let blocker=null;
  if (!keys.length) blocker='All services installed or ordered.';
  else if (remove) {
    if (id===HUB) blocker='Landing hub lines are permanent.';
    else if (tile[kind]>day) blocker='Work finishes tomorrow.';
  } else {
    for (const k of keys) {
      const live=connected(c.grid.tiles,k,day);
      if (!peers[id].some(next=>live.has(next))) {
        blocker='Extend from a neighbouring live '+lines[k].label.toLowerCase()+'.';
        break;
      }
      for (const key of Object.keys(bill)) bill[key]+=lines[k][key];
    }
    if (!blocker && (bill.metals>c.stock.metals || bill.parts>c.stock.parts)) blocker='Need more surface materials.';
    if (!blocker && bill.cost>cash) blocker='Protect the operating reserve.';
  }
  let affected=[];
  if (remove && !blocker) {
    const tiles={ ...c.grid.tiles,[id]:{...tile} };
    delete tiles[id][kind];
    const before=connected(c.grid.tiles,kind,day), after=connected(tiles,kind,day);
    affected=ids.filter(key=>before.has(key)&&!after.has(key)&&c.districts[key]&&(kind!=='water'||c.districts[key].type!=='solar'));
  }
  return { kind, label:bundle?'All services':lines[kind].label, keys, remove, affected, blocker, ...bill };
}

export function order(s,c,value,note,pay) {
  const [id,kind,...extra]=typeof value==='string'?value.split(':'):[];
  if (!Planet.accessible(c.land,id)||!ids.includes(id)||(!layers.includes(kind)&&kind!=='all')||extra.length)
    return s.say('Choose a plot and service.',false);
  const q=quote(c,s.day,id,kind,s.company.cash-reserveBalance(s));
  if (q.blocker) return s.say(q.blocker,false);
  if (q.remove) delete c.grid.tiles[id][kind];
  else {
    pay(q.cost);
    c.stock.metals-=q.metals;
    c.stock.parts-=q.parts;
    for (const k of q.keys) c.grid.tiles[id][k]=s.day+1;
    if(c.ecology&&q.keys.includes('road'))delete c.ecology.plants[id];
  }
  const text=q.label+' at '+id+(q.remove?' removed.':' due on day '+(s.day+1)+'.');
  note(text);
  return s.say(text);
}

export function outlook(id,c,network,assigned) {
  const near=peers[id].filter(key=>assigned.has(key)).map(key=>c.districts[key].type);
  if (network.links[id].stop) return network.links[id].stop;
  if (c.land.air[id]>=30) return 'Clean up industrial haze';
  if (c.population < (c.districts[id].growth>=7 ? 24 : 16)) return c.districts[id].growth>=7 ? 'Needs 24 residents' : 'Needs 16 residents';
  if (c.habitat<65 || c.health<60 || c.approval<65 || c.shortages.length) return 'Restore health, supplies and approval';
  if (near.some(t=>t==='mine'||t==='foundry'||t==='smelter')) return 'Heavy industry next door';
  if (!near.some(t=>['farm','growbeds','clinic','infirmary'].includes(t))) return 'Needs a staffed farm or clinic next door';
  return '';
}

export function grow(c,network,assigned,note,online) {
  let outages=0;
  for (const id of ids) {
    const d=c.districts[id];
    if (d?.type!=='housing' || !assigned.has(id)) continue;
    if (network.links[id].stop) outages++;
    if (!online || outlook(id,c,network,assigned) || d.growth>=21) continue;
    d.growth++;
    if ([7,21].includes(d.growth)) note(id+' grew into a '+(d.growth===7?'neighbourhood':'town centre')+'. Four new beds available.');
  }
  return outages;
}

export function valid(grid,today) {
  return !!grid && ids.every(id => {
    const tile=grid.tiles?.[id], mined=grid.mined?.[id];
    return tile && Number.isSafeInteger(mined) && mined>=0 && mined<=vein(id) &&
      Object.entries(tile).every(([key,eta])=>layers.includes(key)&&Number.isSafeInteger(eta)&&eta>0&&eta<=today+1) &&
      (id!==HUB || layers.every(k=>tile[k]<=today));
  });
}

export const loadFor = type => draw[type];
