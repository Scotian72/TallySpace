import {governments,states,authority,industries,agreements} from '../data/sovereigns.js';
import {REGIONS,GATES} from '../data/regions.js';
import {systemById as ports,systemsIn} from '../data/systems.js';
import {GOODS} from '../data/trade.js';
import {peoples} from '../data/peoples.js';
import {insignia,livery,portrait,orbital,recognition} from './Heraldry.js';
import {formatTallies as gt} from '../currency.js';
import {title as surveyTitle} from '../engine/SurveyCommissions.js';
import {surveyBid,wreckQuote,patrolQuote,archive,local,firms,offer,reserves,sourcesFor} from '../engine/ClusterCouncil.js';
import {guardPlan,peer,links,relation,routes,jurisdiction} from '../engine/Treaties.js';
import {gateOnChart,gateToll,tollFor,gateBlocker} from '../engine/Regions.js';
import {chartKnown} from '../engine/Contacts.js';
import {companyAccounts} from '../engine/CompanyEconomy.js';

const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const button=(action,arg,text,extra='')=>`<button type="button" data-action="${action}" data-arg="${esc(arg)}" ${extra}>${text}</button>`;
const pick=(tab,key,text,on=false)=>button('atlas',tab+'|'+key,text,'aria-pressed="'+on+'"');
export const badge=port=>{
  const g=states[jurisdiction(port)];
  return g?button('atlas','map|'+ports[port].region,insignia(g,true)+g.name,'class="watch-btn state-pin"'):'';
};
const portButton=id=>button('company-port',id,esc(ports[id].short),'class="link-btn"');
const grid=[
 ['silkfen',104,90],['rainvault',264,68],['loam-crown',546,55],['juniper-sound',736,72],['ashfall-verge',908,46],['hush-deep',1082,57],
 ['pilgrim-chain',357,161],['anchor-fens',635,174],['brine-march',918,167],['red-verge',1082,182],
 ['reach',72,272],['shoals',222,255],['charter-marches',505,248],['cinder-veil',670,270],['rime-expanse',1070,272],
 ['cinder-belt',363,337],['basalt-reaches',568,353],['iron-choir',688,363],['winter-span',836,325],['blue-terminus',1056,374],
 ['latchkey',84,415],['glasswake',289,456],['quiet-meridian',443,466],['signal-reach',620,520],['longward',787,458],['vane-chain',902,423],['breakwater',1063,485],
 ['pinion',86,580],['tidelens',225,572],['vesper-static',365,625],['mirror-basin',495,565],['gloam-tract',682,635],['tessaran-roads',795,570],['foundry-shadow',935,651],['mercury-sound',1092,598]
];
const positions=Object.fromEntries(grid.map(([id,x,y])=>[id,[x,y]]));
const here=s=>ports[s.ship.location].region;
function mapView(s,key){
 const [region,source]=String(key||'').split(':');
 const isKnown=id=>chartKnown(s,id),at=here(s),sel=Object.hasOwn(positions,region)&&isKnown(region)?region:at;
 const visible=grid.filter(([id])=>isKnown(id));
 const gov=states[authority[sel]];
 const lanes=GATES.filter(g=>gateOnChart(s,g)&&[g.a,g.b].every(p=>isKnown(ports[p].region)));
 const inbound=gov&&local(s)===gov?s.atlas.flights.find(f=>f.to===gov.id):null;
 const paths=gov?sourcesFor[gov.id]:[];
 const traced=paths.find(r=>r.from===source);
 const stops=(traced?.stops??[]).map(p=>ports[p].region).filter((id,i,list)=>!i||list[i-1]!==id);
 const onRoute=(a,b)=>traced?.stops.some((p,i,route)=>p===a&&route[i+1]===b);
 const showRoute=paths.length?'<div class="atlas-tools chart-imports"><strong>'+esc(gov.name)+' · '+GOODS[gov.need].short.toLowerCase()+' imports</strong>'+
  paths.map(r=>pick('map',sel+':'+r.from,'From '+states[r.from].name+' · '+r.days+'d',traced===r)).join('')+
  (traced?pick('map',sel,'Clear trace'):'')+
  (inbound?'<small>'+inbound.units+' inbound from '+states[inbound.from].name+' · due day '+inbound.arrive+'</small>':'')+'</div>':'';
 const itinerary=traced?'<div class="supply-trace"><b>Capital supply route</b> '+stops.map((id,i)=>(i+1)+'. '+(isKnown(id)?esc(REGIONS[id].short):'Unconfirmed')).join(' → ')+
   '<small> · Includes two days for cargo handling. '+(inbound?.from===source?'Current consignment.':'Published route only.')+'</small></div>':'';
 const lines=lanes.map(g=>{
   const a=ports[g.a].region,b=ports[g.b].region,[x,y]=positions[a],[u,v]=positions[b];
   const lit=traced?(onRoute(g.a,g.b)||onRoute(g.b,g.a)):a===sel||b===sel;
   return `<path class="${lit?'route-lit':''}" d="M${x} ${y} Q${(x+u)/2} ${(v+y)/2+(x>u?28:-28)} ${u} ${v}" ${g.survey?'stroke-dasharray="5 6"':''}/>`;
 }).join('');
 const nodes=visible.map(([id,x,y])=>{
   const g=states[authority[id]],name=REGIONS[id].name.replace(/^The /,'');
   return `<button type="button" data-action="atlas" data-arg="map|${id}" data-node="${id}" aria-label="${esc(name)} · ${g?.name??'Frontier'}" style="left:${x/11.7}%;top:${y/7.05}%" aria-pressed="${id===sel}" class="atlas-node ${id===at?'your-node':''}">${g?insignia(g):'<i>◇</i>'}<span>${esc(name)}</span>${stops.includes(id)?`<b class="supply-stop">${stops.indexOf(id)+1}</b>`:''}</button>`;
 }).join('');
 const detail=lanes.flatMap(g=>[[g.a,g.b],[g.b,g.a]].filter(([p])=>ports[p].region===sel).map(([p,q])=>
  `<div class="atlas-leg">${portButton(p)} → ${portButton(q)} <small>${g.days}d · ${gt(tollFor(s,p,q))} · ${REGIONS[ports[q].region].short}</small><small>${esc(gateBlocker(s,p,q)||'Gate clearance in order.')}</small></div>`)).join('');
 return `<div class="atlas-tools"><label>Find a region <select data-action="atlas">${visible.map(([id])=>'<option value="map|'+id+'" '+(id===sel?'selected':'')+'>'+esc(REGIONS[id].name)+'</option>').join('')}</select></label>${pick('map',at,'Locate ship')}<small>${visible.length} charted regions · ${lanes.length} known gates</small></div>
 ${showRoute}${itinerary}
 <div class="atlas-scroll" tabindex="0" aria-label="Pan the political chart"><div class="atlas-space">
 <svg viewBox="0 0 1170 705" aria-hidden="true"><g>${visible.map(([id,x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="47" opacity=".11" fill="'+(states[authority[id]]?.trim??'#89d4d6')+'"/>').join('')}</g><g class="atlas-lanes">${lines}</g></svg>${nodes}</div></div>
 <div class="atlas-key"><span>◉ Ship’s last port</span> <b>━ ${traced?'Supply route':'Selected links'}</b> <span>┄ Filed survey</span><span>◇ Frontier</span> · Unfiled routes hidden</div>
 <div class="atlas-focus"><div>${gov?orbital(gov):''}<small>${gov?.name??'Independent frontier'} / ${gov?peoples[gov.species].name:'Survey chart'}</small><h3>${esc(REGIONS[sel].name)}</h3>
 ${gov?pick('governments',gov.id,insignia(gov,true)+'View '+gov.leader):''}
 ${gov?pick('treaties',gov.id,'Customs desk'):''}
 <p>${systemsIn(sel).map(p=>portButton(p.id)).join(' · ')}</p></div><div><h4>Gate departures · current hull</h4>${detail||'No published crossing.'}<small>Choose a port to plot a course on the Bridge. Regional colours show sovereignty. A different operator may run the dock.</small></div></div>`;
}
function ministers(s,key){
 const g=states[key]??local(s)??governments[0];
 const list=governments.map(row=>pick('governments',row.id,insignia(row,true)+'<strong>'+row.name+'</strong>',row===g)).join('');
 const facts=governments.filter(r=>r!==g).map(r=>{
   const {issue,treaty,need}=relation(g.id,r.id);
   return `<div class="atlas-pair">${pick('governments',r.id,insignia(r)+r.name)}<span>${[issue,treaty?.name,need?'Source of '+GOODS[need].short.toLowerCase():null].filter(Boolean).join(' · ')||'No declared agreement'}</span></div>`;
 }).join('');
 return `<div class="atlas-leader" style="--field:#${g.field.slice(1)}">${portrait(g)}
 <div>${insignia(g,true)}<small>${peoples[g.species].name} / ${g.rule}</small><h3>${g.name}</h3><strong>${g.leader} · ${g.capital}</strong>
 <p>${g.story}</p><div class="atlas-tools">${pick('treaties',g.id,'Trade & access')}${button('intel-profile','species|'+g.species,'Species profile')}</div></div></div>
 <div class="atlas-states">${list}</div>
 <h4>Regional charters</h4><div class="atlas-tools">${g.regions.map(id=>chartKnown(s,id)?pick('map',id,REGIONS[id].name):'<small>Contact required</small>').join('')}</div>
 <h4>Foreign affairs · declared interests</h4><div class="atlas-facts">${facts}</div>`;
}
function companies(s,key){
 const m=firms.find(f=>f.id===key)??firms[0],dom=states[m.state],near=local(s)?.id===m.state;
 const account=near&&m.home?companyAccounts(s,m.id):null,w=s.atlas.work[m.id];
 return `<div class="atlas-company">${recognition(m)}<div>${livery(m)}<small>${m.sector} / ${m.cohort} at charter</small><h3>${esc(m.name)}</h3>${pick('governments',dom.id,(m.sector==='Piracy'?'Last base · ':'Jurisdiction · ')+dom.name)}
 ${m.home&&chartKnown(s,ports[m.home].region)?button('intel-profile','company|'+m.id,'Company record'):''}</div>
 <div>${account?'Corporate cash '+gt(account.cash)+' · '+account.units+' units · '+esc(account.decision):m.home?'Visit its jurisdiction for current accounts.':m.sector==='Piracy'?'Unregistered raiding group. Fences pay half the base cargo value.':'Independent contractor on the procurement register.'}
 ${near&&w.operator?'<p>'+gt(w.operator.cash)+' available · '+w.operator.boats+' working boats · '+gt(w.operator.fees)+' retainers and upkeep'+(w.operator.yard?' · delivery day '+w.operator.yard:!w.operator.boats?' · closed':'')+'</p>':''}
 <p>${near?w.runs+' public operations · '+gt(w.paid)+' gross · '+gt(w.cost)+' direct costs':'Remote operating figures unavailable.'}</p></div></div>
 ${industries.map(k=>'<h4>'+k+'</h4><div class="atlas-firms">'+firms.filter(f=>f.sector===k).map(f=>pick('companies',f.id,livery(f)+'<span>'+esc(f.name)+'<small>'+f.cohort+'</small></span>',f===m)).join('')+'</div>').join('')}`;
}
function guardOffer(s,t,d){
 if(d.until<=s.day)return '';
 const {bid,block}=patrolQuote(s,t.id);
 const base=gateToll(s.ship);
 const normal=Math.round(base*(100-t.cut)/100);
 const covered=Math.round(base*(100-t.cut-guardPlan.cut)/100);
 const trips=Math.ceil(guardPlan.cost/(normal-covered));
 const note='<p>Public convoy raid risk falls from 17% unguarded to 4% guarded. Private ships still need their own escorts. Suspensions override discounts.</p>';
 if(d.cover>s.day)return '<p>Patrol until day '+d.cover+' · '+(t.cut+guardPlan.cut)+'% total relief. '+d.escorted+' escorted loads to date.</p>'+note;
 if(block)return '<p>'+block+'</p>';
 return '<details><summary>Sponsor a patrol · '+gt(guardPlan.cost)+'</summary>'+note+
   '<p>For '+guardPlan.days+' days your toll drops from '+gt(normal)+' to '+gt(covered)+' on this hull. Recover the fee after '+trips+' crossings.</p>'+
   button('treaty-patrol',t.id,'Hire '+esc(bid.m.name)+' · '+gt(guardPlan.cost))+'</details>';
}
function arrivalLog(s,g){
 const f=s.atlas.arrivals[g.id];
 if(!f)return '';
 const label=(id,fallback)=>{
   const firm=firms.find(m=>m.id===id);
   return firm?pick('companies',id,livery(firm)+esc(firm.name)):fallback;
 };
 const trace=pick('map',ports[s.ship.location].region+':'+f.from,'Trace imports');
 return `<details class="arrival-note"><summary>Last convoy · day ${f.arrive} · ${f.units} ${GOODS[g.need].short.toLowerCase()} received</summary>
 <p>${states[f.from].name} → ${g.name} · ${f.units+f.lost} shipped · ${f.units} received. ${f.bill?'Procurement bill '+gt(f.bill)+' · '+gt(Math.round(f.bill/f.units))+' per unit received.':''}</p>
 <div class="atlas-tools">Carrier ${label(f.carrier,'Public packet service')} · Escort ${label(f.guard,'None recorded')}</div>
 ${f.lost?'<p>'+f.lost+' taken by '+label(f.raider,'unknown raiders')+'</p>':''}${trace}</details>`;
}
function treaties(s,key){
 const mine=local(s),g=states[key]??mine??governments[0],near=mine===g,a=s.atlas.offices[g.id];
 const good=GOODS[g.need].short;
 const heads=`<div class="atlas-tools"><label>Customs desk <select data-action="atlas">${governments.map(r=>'<option value="treaties|'+r.id+'" '+(r===g?'selected':'')+'>'+r.name+'</option>').join('')}</select></label>
 ${mine?pick('treaties',mine.id,'My desk'):''}${pick('governments',g.id,'Government')}</div>`;
 const routesHere=links[g.id].map(t=>{
   const other=states[peer(t,g.id)],d=s.atlas.deals[t.id],q=near?offer(s,t):null;
   const trade=routes[t.id].filter(r=>[r.a,r.b].every(id=>chartKnown(s,ports[id].region))).map(r=>portButton(r.a)+' ↔ '+portButton(r.b)).join('<br>');
   return `<article><small>${other.name.toUpperCase()} / ${t.cut}% TOLL RELIEF</small><h3>${t.name}</h3>${esc(t.scope)}
   <p>${trade||'Contact required for chart'}</p>
   ${d.until>s.day?'<strong>Certificate to day '+d.until+'</strong>':''}
   ${q?`<p>${d.hold>s.day?'Suspended to day '+d.hold:'Trust '+d.trust+'/100'} · ${d.progress}/8 supplied · ${d.moved} units carried · ${d.raided} seized on final leg</p>
   ${q.block?'<small>'+q.block+'</small>':'<p>Cargo cost '+gt(q.basis)+' · '+gt(q.margin)+' margin before travel</p>'+button('treaty-supply',t.id,'Deliver '+q.qty+' '+good+' · '+gt(q.total),'class="btn-primary"')}
   ${guardOffer(s,t,d)}`:''}
   ${pick('treaties',other.id,'Other desk →')}</article>`;
 }).join('');
 return heads+`<h3>${g.name} · ${near?'local reserve':'published terms'}</h3>
 <p>Exports ${GOODS[g.output].short.toLowerCase()} · takes ${good.toLowerCase()}. ${near?'Day '+s.day+' · '+a.store+' on hand · '+(reserves(s,g.id)-a.store)+' inbound · '+gt(a.cash)+' available. '+a.rationed+' rounds rationed.':'Dock in this territory for stock, funding and current suspensions.'}</p>
 ${near?'<p>Deliver up to eight units from your hold. Eight units in total earn 180 days of toll relief in both directions on the listed gates. Your transit licence and local clearances still apply. An unfunded agreement can suspend relief.</p>'+button('goto-tab','market','Open market')+
 '<details><summary>Follow the supply chain</summary><p>Revenue including exports '+gt(a.income)+' · spending '+gt(a.spent)+' · opening budget 52,000 GT. Reserve target 24. Below 18,000 GT the office defers projects. Below 6,000 it stops hiring guards. Emergency purchases cost triple base plus 70 GT per unit. Each 28 days the office consumes 5–9 units. Shortages increase the offer.</p>'+sourcesFor[g.id].map(r=>'<p>'+states[r.from].name+' → '+r.legs.map(l=>l.name).join(' → ')+' · '+r.days+' days<br><small>'+r.stops.map(p=>chartKnown(s,ports[p].region)?esc(ports[p].short):'Unconfirmed').join(' › ')+'</small></p>').join('')+'</details>':''}
 ${near?arrivalLog(s,g):''}
 <div class="atlas-deals">${routesHere}</div>`;
}
function wreckView(s,r){
 if(!r.trail)return '';
 const title='<p>Silent convoy · a Whalom evacuation ship off '+esc(ports[r.port].short)+'.</p>';
 if(r.wreck)return title+(r.wreck.outcome==='cut'?'Manifest secured · '+r.wreck.units+' salvage':'Array damaged · signal lost. The original survey can still be sold.');
 if(r.sale)return title+'Search rights transferred.';
 const q=wreckQuote(s,r.key);
 return title+'<p>Search once before sale for a manifest and up to 12 salvage. The manifest raises open market value. Signed bids remain fixed. A failed search damages sensors by 12 points.</p>'+
   (q.block?esc(q.block):'<p>'+esc(q.lead)+' · '+q.risk+'% risk</p>'+button('search-evacuation',r.key,'Search · 1 day · '+q.fuel+' fuel'));
}
function charterPanel(s){
 const desk=s.atlas.commissions,j=desk.job??surveyBid(s);
 if(desk.owed)return '<p>Outstanding survey advance · '+gt(desk.owed)+'. Future chart payments clear this balance before another advance.</p>';
 if(!j)return '<p>'+(desk.next>s.day?'New bids from day '+desk.next+'.':'No funded survey here. Check another desk or return with a frontier chart.')+'</p>';
 const gov=states[j.buyer],name=esc(firms.find(f=>f.id===j.bidder).name);
 const p=j.key.split('|')[0],title=esc(surveyTitle(j.key));
 const report=s.bodySurveys[j.key],ready=report&&report.day+(ports[p].wild?21:10);
 const days=ports[p].wild?21:10;
 const header='<h4>'+gov.name+' · '+title+'</h4>';
 let body='';
 const carrying='<p>Flagship payroll during '+days+' days of analysis is '+gt(days*s.dailyWages)+'. You can keep working while the lab processes the chart. Budget separately for travel, supplies and repairs.</p>';
 if(!desk.job)body='<p>'+name+' bid '+gt(j.price)+' for exclusive rights. Match it for '+gt(j.advance)+' now and '+gt(j.price-j.advance)+' on delivery. Return to '+gov.name+' by day '+j.due+' including '+(ports[p].wild?21:10)+' days of analysis. You cover travel and risk.</p>'+
  '<p>You can ignore this offer. Signing or passing commits the desk for 84 days. Missing a deadline costs 8 trust and the advance comes out of future chart sales.</p>'+
  button('survey-match',j.key,'Match bid · receive '+gt(j.advance))+button('survey-pass',j.key,'Pass to '+name)+carrying;
 else if(j.owner==='outside')body='<p>'+name+' has the contract. Expect a dispatch after day '+j.due+'.</p>';
 else body='<p>Advance '+gt(j.advance)+' received · '+gt(j.price-j.advance)+' held in escrow. File by day '+j.due+' at any desk operated by '+gov.name+'.</p>'+
  (!report?'Survey the '+esc(j.key.split('|')[1])+' at '+portButton(p):s.day<ready?'Analysis completes day '+ready+'.':local(s)!==gov?'Return to '+gov.name+'.':button('charter-deliver',j.key,'Deliver report · '+gt(j.price-j.advance)))+carrying;
 return '<article class="supply-trace">'+header+body+'</article>';
}
function research(s){
 const rows=Object.keys(s.bodySurveys).map(key=>archive(s,key)).sort((a,b)=>Number(!!a.sale)-Number(!!b.sale)||a.age-b.age);
 return `<h3>Survey exchange</h3>${charterPanel(s)}<p>Survey a planet, moon or belt on the system chart. Analysis takes 10 days, or 21 on the frontier. Early findings command higher prices. Lanhk, Imperial and Rha desks pay 20% more. Choose one licence per report.</p>
 <p>Public release adds two trust points with the buyer’s treaty partners. Exclusive rights pay a 70% premium. You retain your navigational record.</p>
 ${button('goto-tab','bridge','Open Bridge')}<div class="atlas-deals">${rows.map(r=>`<article><small>${r.age} DAYS OLD</small><h4>${esc(r.title)}</h4>
 ${wreckView(s,r)}
 ${r.sale?'Day '+r.sale.day+' · '+states[r.sale.buyer].name+' · '+r.sale.mode+' · '+gt(r.sale.value):r.blocked?r.blocked+(r.release>s.day?' Ready day '+r.release:''):r.buyer.name+'<br>'+button('sell-survey-open',r.key,'Public · '+gt(r.price))+button('sell-survey-sealed',r.key,'Exclusive · '+gt(r.premium))}</article>`).join('')||'<p>No orbital reports yet.</p>'}</div>`;
}
export function atlas(s,tab='map',key=''){
 const sections={map:'Chart',governments:'Governments',companies:'Companies',treaties:'Treaties',research:'Survey exchange'};
 const render={map:mapView,governments:ministers,companies,treaties,research};
 return `<section class="atlas" id="cluster-atlas"><header><div><small>INTERSTELLAR REGISTRY / 01</small><h2>Cluster atlas</h2></div><small>15 governments · 30 organizations · ${agreements.length} agreements</small></header>
 <nav>${Object.entries(sections).map(([id,label])=>pick(id,'',label,id===tab)).join('')}</nav>
 ${render[tab](s,key)}</section>`;
}
