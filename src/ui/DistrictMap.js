import { sprite } from './FloraPanel.js';
import { flora } from '../data/flora.js';
import { haze, pollution } from '../engine/PlanetWorks.js';
import { districtTile, landingStrip } from './WorldArt.js';
import { formatTallies as money } from '../currency.js';

const inks = {road:'#ffe094',power:'#ff9c57',water:'#65efff'};
const layers = {city:'Town',road:'Roads',power:'Power',water:'Water',air:'Air',jobs:'Jobs',flora:'Flora'};
const names = {recycler:'Reclaim',growbeds:'Grow beds',cistern:'Cistern',yeast:'Vats',foundry:'Foundry',
  water:'Water',solar:'Solar',mine:'Mine',smelter:'Smelter',toolshop:'Tools',scrubber:'Filter',workshop:'Workshop'};
const ranks = ['Housing','Block','Centre'];
const has = (p,k) => p.link.installed.includes(k);

// Keep lines aligned across plot boundaries, including on fractional-width mobile tiles.
function overlay(p,plots,layer) {
  const k=layer==='city'?'road':layer;
  if(!has(p,k)) return '';
  const pending=p.link.pending.includes(k);
  const color=pending?'#fff':p.link.live.includes(k)?inks[k]:'#ff6276';
  const city=layer==='city';
  const x=city?4:24,y=city?27:17;
  const segments=p.link.peers.filter(id=>has(plots[id],k)).map(id=>{
    const dx=id[1]-p.id[1],dy=id.charCodeAt(0)-p.id.charCodeAt(0);
    return 'M'+x+' '+y+'L'+(dx===0?x:dx<0?0:48)+' '+(dy===0?y:dy<0?0:34);
  }).join('');
  return '<svg class="utility-run" aria-hidden="true" viewBox="0 0 48 34" shape-rendering="crispEdges">'+
    '<path d="'+segments+'" stroke="#111a2e" stroke-width="'+(city?4:6)+'"/>'+
    '<path d="'+segments+'" stroke="'+color+'" stroke-width="'+(city?1:3)+'"'+(pending||city?' stroke-dasharray="3 2"':'')+'/>'+
    '<rect x="'+(x-2)+'" y="'+(y-2)+'" width="4" height="4" fill="'+color+'" stroke="#192237"/></svg>';
}

function state(p,layer) {
  if(layer==='jobs') return !p.active ? (p.eta?'Build':'—') : p.paused?'Paused':p.link.stop?'Cut':p.fault?'Fault':!p.staffed?'Vacant':p.waiting?'Idle':p.model.workers?(p.priority?'★ ':'')+p.model.workers+' staff':'Live';
  if(layer==='air') return p.air+' / 100';
  if(p.link.pending.includes(layer)) return 'Building';
  if(p.link.live.includes(layer)) return p.id==='A1'?'Hub':'Live';
  if(has(p,layer)) return 'Cut';
  if(layer==='power' && p.link.draw) return 'No grid';
  return '—';
}

export function districtMap(c,selected,layer,status,terrain) {
  const {plots,power,used,available}=c.zoning;
  const byId=Object.fromEntries(plots.map(p=>[p.id,p]));
  const city=layer==='city';
  const shortage=power.demand>power.available;
  const offline=plots.filter(p=>p.active && (!p.staffed || p.waiting || p.fault)).length;
  const cells=plots.map(p=>{
    const type=p.home?ranks[p.home.rank]:names[p.type]??p.label;
    const ground=terrain[p.terrain];
    const plant=c.ecology?.plants[p.id];
    const tag=plant?(plant.identified?flora[plant.kind].name:'Unknown'):'';
    const badge=plant?(plant.fenced?'Fenced':['Shoot','Growing','Mature'][plant.stage]):'';
    const caption=layer==='flora'?(plant?badge:type??(has(p,'road')?'Road':'Open')):city&&plant?tag:city?(type??({sun:'Sun',ice:c.profile.melt?'Ice':'Flats',rock:'Rock'})[p.terrain]):state(p,layer);
    const bad=city || layer==='jobs' ? p.active && (!p.staffed || p.fault || p.waiting) : caption==='Cut';
    const label=[p.id,ground,type,tag,badge,plant?.risk?'At risk':'',status(p),city?'':caption].filter(Boolean).join(' · ');
    return `<button type="button" class="colony-plot city-cell${bad?' city-off':''}" title="${label}" aria-label="${label}"
      data-shift="${p.priority?'priority':bad?'offline':p.active?'live':'land'}" data-air="${haze(p.air)}" data-action="colony-plot" data-district="${p.type}" data-arg="${p.id}" aria-pressed="${selected.id===p.id}">
      ${districtTile(p,c.profile.melt)}${plant&&(city||layer==='flora')?sprite(plant):''}${overlay(p,byId,layer)}
      <span>${p.id}${p.id==='A1'?' ★':''}</span><b>${caption}</b>${bad||plant?.risk&&(city||layer==='flora')?'<i>!</i>':''}</button>`;
  }).join('');
  return `<div class="town-map" data-layer="${layer}">
    <h4>District map <span>${c.population} / ${c.capacity} residents</span></h4>
    <div class="town-meters"><span>Workers <b>${used}/${available}</b></span>
    <span class="${shortage?'town-low':''}">Load <b>${power.demand}/${power.available} MW</b></span>
    <span>Water <b>${c.stock.water}</b></span></div>
    <div class="town-layers" role="group" aria-label="Map overlays">${Object.entries(layers).map(([id,label])=>
    `<button type="button" data-action="town-layer" data-arg="${id}" aria-pressed="${layer===id}">${label}</button>`).join('')}</div>
    ${layer==='air'?`<p class="air-guide"><b>Clear 0–29</b> · <b>Haze 30+</b> · <b>Toxic 60+</b></p>`:''}
    <div class="colony-plots city-grid" role="group" aria-label="Surface plots">${cells}</div>
    <p class="town-key">${layer==='flora'?'! Threat to nearby buildings · Teal fence contains growth · Select a plot for field orders':layer==='jobs'?'★ First shift · Vacant needs workers · Idle lacks inputs or storage · Select a workplace for staffing options':city?'★ Landing hub · Tap a plot to build':layer==='air'?'Daily cleanup −1 · Scrubbers −8':layer==='power'?'Orange cables · '+power.used+' MW supplied':layer==='road'?'Gold roads · Connect back to A1':'Blue pipes · Routes to shared water stores'}
    ${offline?' · '+offline+' on hold':''}</p>
    ${shortage?`<p class="town-low">Demand exceeds generation. Add solar or pause industry. Homes have priority.</p>`:''}
    </div>`;
}

export function services(c,plot,layer,control) {
  const link=plot.link;
  const rows=plot.lines.filter(q=>layer==='city'||layer==='jobs'||layer==='air'||q.kind===layer).map(q=>{
    if (q.kind==='all'&&!q.keys.length) return '';
    const cost=[q.metals+' metal'+(q.metals===1?'':'s'),q.parts?q.parts+' part'+(q.parts===1?'':'s'):'',money(q.cost)].filter(Boolean).join(' · ');
    const info=link.pending.includes(q.kind)?'Due tomorrow':link.live.includes(q.kind)?'Connected':'Disconnected';
    if (q.remove) return `<div class="line-built"><b>${q.label}</b> · ${info}
      ${q.blocker?'':`<details><summary>Cut line</summary>
      <p>${q.affected.length?'Cuts service to '+q.affected.join(', ')+'. ':''}No refund. Reconnection takes a day.</p>
      ${control('colony-line|'+plot.id+':'+q.kind,'Remove '+q.label)}</details>`}</div>`;
    return `<div>${control('colony-line|'+plot.id+':'+q.kind,'Lay '+q.label.toLowerCase(),q.blocker)}
      <small>${q.blocker?.startsWith('Extend')?'':cost}${q.blocker?' '+q.blocker:' · 1 day'}</small></div>`;
  }).join('');
  return `<div class="town-works">
    <p class="air-reading" data-air="${haze(plot.air)}">Air pollution · ${plot.air}/100 · ${haze(plot.air)}
    ${pollution[plot.type]?`<br>+${pollution[plot.type]} per batch · +${Math.ceil(pollution[plot.type]/2)} next door`:''}
    ${plot.type==='scrubber'?`<br>${plot.runs} cleaning days · ${plot.runs} water used`:''}</p>
    <p>${c.stock.metals} metals · ${c.stock.parts} parts · ${c.surfaceOre} ore on hand</p>
    ${plot.terrain==='rock'?`<p>Rock seam · ${link.remaining} ore left underground</p>`:''}
    ${rows}
    <details><summary>Planning rules</summary>
      <p>Connect neighbouring plots to A1. Roads allow building. Cables supply power. Pipes carry water to and from surface stores. Shared corridors leave space for a building. All services adds only missing lines.</p>
      <p>The hub supplies ${12+c.grid.retrofit} MW. Solar adds 10 on sunward ground or 6 elsewhere. Homes and life support draw first. Disconnected homes lower approval and stop immigration.</p>
      <p>Housing grows after 7 and 21 good days with at least 16 and 24 residents respectively. Keep a staffed farm or clinic next door, heavy industry away, the station online, health at 60%, habitat and approval at 65% or better and supplies stocked.</p>
      <p>Haze stops housing growth. Toxic air at A1 or completed housing costs 2 health daily and lowers approval. Each tile clears 1 point daily. A scrubber spends 1 spare water to remove 8 more on its own tile and its four immediate neighbours. Pause dirty plants to recover.</p>
      <p>Mine rock for ore. Workshops, smelters and foundries hold ore back from exports. Pause a processor to release its share. Shaft mines follow the quarry switch and need at least 55% health and no shortages.</p>
    </details></div>`;
}

export const exhaust=type=> pollution[type]?' · +'+pollution[type]+' pollution per batch':'';

export function landPanel(c,p,control,esc) {
  const {count,next,delay,blocker,peak}=c.works;
  const {active,paused,done,open}=c.land;
  const left=next?next.days-done:0;
  const {threat,watch,strength,integrity,repair,repairBlocker}=p.station;
  const guardStatus = id => {
    const unit=watch.find(ship=>ship.id===id);
    return unit?' · '+(unit.blocker||'Ready +'+unit.rating):'';
  };
  const worst=c.zoning.plots.find(x=>x.air===peak);
  const alert=c.zoning.plots.filter(x=>x.air>=60 && (x.id==='A1'||x.active&&x.home)).map(x=>x.id);
  return `<section class="land-panel" aria-label="Planetary development">
    <div class="land-head"><strong>Planet claimed</strong><b>${count} / 48 plots</b></div>
    ${landingStrip(open,active,peak)}
    <div class="land-body">
    ${next?`<h4>${next.name} · ${next.rows}</h4>
      ${active?`<progress aria-label="Construction" value="${done}" max="${next.days}"></progress>
        <p>${done} / ${next.days} workdays · ${3*left} metals and ${left} parts to go</p>
        ${delay?`<p class="warning">${delay}</p>`:''}
        ${control('colony-landworks|pause',paused?'Resume construction':'Pause construction')}`:
        `<p>8 more plots · ${left} days · ${3*left} metals · ${left} parts</p>
        ${control('colony-landworks|'+open,'Develop land · '+money(next.cost),blocker)}
        ${blocker?`<p class="warning">${blocker}</p>`:''}`}
      <p>Surface stores · ${c.stock.metals} metals · ${c.stock.parts} parts</p>
      <small>Crews use 3 metals and 1 part per workday and keep 2 of each in reserve. A breach can delay the next shift.</small>`:
      `<h4>All four tracts open</h4><p>Extend utilities to the southern escarpment to build there.</p>`}
    ${threat?`<p class="warning">${esc(threat.rival)} inbound · day ${threat.due} · strength ${threat.strength} against ${strength}</p>`:''}
    ${integrity<100?`<p>Station integrity · ${integrity}%</p>
      ${control('station-repair','Repair · '+repair.parts+' parts · '+money(repair.cash),repairBlocker)}
      ${repairBlocker?`<small>${esc(repairBlocker)}</small>`:''}`:''}
    <details class="land-fleet"><summary>Fleet · ${p.supplierCount} supplying · ${watch.length} guarding</summary>
    <p>Watch strength ${strength} · station integrity ${p.station.integrity}%</p>
    <p>Orbit · ${p.stores.metals} metals · ${p.stores.parts} parts · ${p.stores.fuel} fuel</p>
    <p>Inbound · ${p.inbound.metals} metals · ${p.inbound.parts} parts</p>
    <p>${c.isolation?'Surface imports paused.':esc(c.transfers)}</p>
    <small>Suppliers buy cargo at staging. Post armed ships to intercept raids.</small>
    ${p.ships.length?p.ships.map(({name,id,order,status,blocker,guardBlocker})=>`
      <div><b>${esc(name)}</b>
        ${order?`<p>${esc(status+guardStatus(id))}</p>${control('recall|'+id,order.stop?'Recall ordered':'Recall',order.stop)}`:
        `<p>${control('assign|'+id,'Supply',blocker)} ${control('guard|'+id,'Guard',guardBlocker)}</p>
        <small>${esc([blocker,guardBlocker].filter(Boolean).join(' '))}</small>`}</div>`).join(''):'<p>Staff an auxiliary ship for supply or defence.</p>'}
    </details>
    <p class="air-reading" data-air="${haze(peak)}">${peak?'Peak pollution · '+worst.id+' · '+peak+'/100 · '+haze(peak):'Clear air across all plots'}${alert.length?'<br>Health at risk · '+alert.join(', '):''}</p>
    </div></section>`;
}
