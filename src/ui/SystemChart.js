import {systemById} from '../data/systems.js';
import {REGIONS} from '../data/regions.js';
import {GOODS,STATION_TRADE} from '../data/trade.js';
import {ORE_FIELDS} from '../data/mining.js';
import {FACTIONS} from '../data/factions.js';
import {chartKnown} from '../engine/Contacts.js';
import {gateOnChart,gateBetween,gateBlocker} from '../engine/Regions.js';
import {formatTallies as gt} from '../currency.js';
import {orbitalScene,portStyle,symbol} from './WorldArt.js';

export function chartable(s,id){
  return Object.hasOwn(systemById,id)&&chartKnown(s,systemById[id].region);
}
export function neighbours(s,p){
  return p.connectedSystems.filter(id=>{
    if(!chartable(s,id))return false;
    const gate=gateBetween(p.id,id);
    return !gate||gateOnChart(s,gate);
  });
}
const rating=n=>n>=70?'High':n>=45?'Moderate':n>=30?'Low':'Dangerous';
const list=goods=>goods.map(g=>GOODS[g].short).join(', ');

// The flagship and fleet use actual locations and remaining travel days.
// Motion is schematic. Space nearby traffic evenly to keep glyphs distinct.
export function shipsAt(s,id){
  return [s.ship,...s.fleet.map(e=>e.ship)].filter(h=>h.travelPlan?
    h.travelPlan.from===id||h.travelPlan.to===id:h.location===id);
}
function trafficLayer(s,id,ships,esc){
  if(!ships.length)return '';
  return '<svg class="orbit-traffic" aria-hidden="true" viewBox="0 0 360 196" shape-rendering="crispEdges">'+
    ships.slice(0,6).map((h,i)=>{
      const t=h.travelPlan,away=t?.from===id;
      const progress=t?Math.max(0,Math.min(1,t.daysRemaining/Math.max(1,t.totalDays))):0;
      const x=106-Math.round((away?1-progress:progress)*68)+i%2*8,y=94+i*10;
      return `<g transform="translate(${x} ${y}) scale(${away?-1:1} 1)">
      <title>${esc(h.name)}</title><path fill="#07111d" d="M-11 -4h12v2h7v6h-8v2h-11z"/>
      <path fill="${h===s.ship?'#61f4ff':'#ffd167'}" d="M-9 -3h8v2h6v1h3v2H0v2h-9z"/>
      <path fill="#eefaff" d="M-8 -2h7v1h-7zM0 0h5v1H0z"/>
      <path fill="#405477" d="M-8 0h6v2h-6zM-6 3h6v1h-6z"/>
      ${t?'<path stroke="#ff993d" stroke-width="2" d="M-10 0h-7"/>':''}</g>`;
    }).join('')+'</svg>';
}

export function chartIcons(){
  return '<div class="port-symbols">'+['port','yard','mine','farm','clinic','relay','ferry'].map(service=>
    '<span><svg viewBox="-12 -12 24 24" aria-hidden="true">'+symbol({id:'key',service})+'</svg>'+
    ({port:'Trade',yard:'Shipworks',mine:'Mining or refinery',farm:'Agriculture',clinic:'Medical',relay:'Relay or gate',ferry:'Passengers'})[service]+'</span>').join('')+'</div>';
}

export function systemChart(s,p,tab,esc,deck,dispatch,world){
  const id=p.id,trade=STATION_TRADE[id],ship=s.ship;
  const docked=!ship.travelPlan&&ship.location===id;
  const here=docked?'Docked here':ship.travelPlan?.to===id?'Inbound':'Remote view';
  const authority=FACTIONS[s.factionOf(id)]?.label;
  const sec=s.securityOf(id);
  const fields=Object.values(ORE_FIELDS).filter(x=>x.port===id);
  const project=s.outposts.projects[id];
  const services=p.wild?'Survey site':p.yard?'Shipyard':portStyle(p).label;
  const ships=shipsAt(s,id);
  const traffic=ships.map(h=>esc(h.name)+(h.travelPlan?
    (h.travelPlan.to===id?' · inbound':' · outbound to '+esc(systemById[h.travelPlan.to].short))+' · '+h.travelPlan.daysRemaining+' days':' · docked'));
  const panes=[
    ['port',p.wild?'Site':'Station',47,57],
    ['world','Orbit',80,36],
    ['belt',fields.length?'Mining':'Belt',74,84],
    ['lanes','Lanes',19,24],...(ships.length?[['ships','Ships · '+ships.length,23,71]]:[])
  ];
  const active=panes.find(a=>a[0]===tab)??panes[0];
  const goto=(key,label)=>'<button data-action="goto-tab" data-arg="'+key+'">'+label+'</button>';
  const links=neighbours(s,p);
  const routes=links.map(to=>{
    const target=systemById[to],gate=target.region!==p.region;
    const state=gate&&gateBlocker(s,id,to)?'locked':world.lane(id,to);
    return '<button class="orbit-link" data-action="map-inspect" data-arg="'+to+'">'+esc(target.short)+
      '<small>'+(gate?'Gate · '+esc(REGIONS[target.region].short):'Local lane')+
      (state?' · '+esc(state):'')+'</small></button>';
  }).join('');
  let detail;
  switch(active[0]){
    case 'ships':
      detail='<strong>Company traffic</strong><p>Cyan marks your flagship. Gold marks other company ships. Up to six are drawn.</p>'+
        traffic.map(t=>'<p>'+t+'</p>').join('')+'<div class="orbit-links">'+goto('ship','Flagship')+(s.fleet.length?goto('fleet','Fleet orders'):'')+'</div>';
      break;
    case 'world':
      detail='<strong>'+esc(REGIONS[p.region].name)+'</strong> · '+esc(authority??'Outside registered jurisdiction')+
        '<p>'+esc(p.description??'')+'</p>'+
        (project?'<p>Your '+(project.colony?.opened?'colony · '+project.colony.population+' residents':project.station?.opened?'orbital station':'outpost project')+'</p>':'')+
        '<p class="subtext">The star, planets and moon show the setting. Only marked locations have services or routes.</p>';
      break;
    case 'belt':
      detail=fields.length?'<strong>Local ore fields</strong>'+fields.map(x=>'<p>'+esc(x.name)+' · refinery at '+esc(systemById[x.refinery].short)+'</p>').join('')+
        '<button data-action="show-mining-claims">Review claims</button>':
        '<strong>Debris belt</strong><p>No listed ore field at this stop. Check the regional chart for survey or salvage work.</p>';
      break;
    case 'lanes':
      detail='<strong>Connections from '+esc(p.short)+'</strong><p>Select a stop to inspect it. Your trip always starts at your ship. A locked gate requires clearance.</p><div class="orbit-links">'+(routes||'No confirmed connection.')+'</div>';
      break;
    default:
      detail='<strong>'+esc(services)+'</strong> · '+esc(authority??'No registered authority')+
        (trade?'<p><b>Produces</b> '+esc(list(trade.makes)||'No listed exports')+'<br><b>Needs</b> '+esc(list(trade.needs)||'No listed imports')+'</p>':'')+

        (docked&&!p.wild?'<div class="orbit-links">'+(deck?goto('deck','Walk the deck'):'')+goto('market','Market')+goto('contracts','Contracts')+(p.yard?goto('shipyard','Shipyard'):'')+'</div>':'');
  }
  return `<div class="orbit-panel">
    <div class="orbit-sky">${orbitalScene(p)}${trafficLayer(s,id,ships,esc)}
      ${panes.map(([key,label,x,y])=>`<button data-action="orbit-detail" data-arg="${key}" style="left:${x}%;top:${y}%" aria-pressed="${active[0]===key}">${label}</button>`).join('')}
    </div>
    <div class="orbit-readout"><span>${here}</span><span>${rating(sec)} security · ${sec}/100</span>${p.wild?'':'<span>Fuel '+gt(s.fuelPriceAt(id))+'</span><span>Dock '+gt(s.getDockFee(id))+'/day</span>'}</div>
    <div class="orbit-info" aria-live="polite">${detail}</div>
    <div class="orbit-links">
      <button data-action="map-view" data-arg="sector">‹ Back to sector</button>
      ${dispatch?'<button class="btn-primary" data-action="map-target" data-arg="'+p.id+'">Plan fleet orders</button>':''}
      <button data-action="orbit-pin" data-arg="${p.id}">${s.navigationPins.includes(p.id)?'Unpin':'Pin'} ${esc(p.short)}</button>
    </div>
  </div>`;
}
