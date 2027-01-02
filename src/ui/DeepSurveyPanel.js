import { groundAt } from '../engine/BodySurveys.js';
import { findings,habitat } from '../engine/Ecology.js';
import { siteReport } from './FloraPanel.js';
import { systemById } from '../data/systems.js';
import { formatTallies as gt } from '../currency.js';
import { quote,underway,canRelease,costs,signal,surveyFund } from '../engine/DeepSurveys.js';

function button(r,op,label,disabled=false){
  const arg=[op,r.port,r.body,r.id??''].join('|');
  return '<button data-action="deep-survey" data-arg="'+arg+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
}
const place=r=>systemById[r.port].name+' · '+r.body;
const net=r=>(r.paid||0)-costs(r)-r.adjustment;
function icon(kind){
  const image={
    minerals:'<path fill="#715298" d="M3 17l3-9 4 4 4-10 5 4-1 7 6-4 3 5-6 9H8z"/><path fill="#57dfdc" d="M9 17l5-15 2 4-3 12zm8 3 7-11-2 9zM4 16l2-8 3 10z"/><path fill="#e9ffff" d="M13 7l1-5 2 4zm10 6 1-4 2 4z"/>',
    tech:'<path stroke="#ffb964" stroke-width="2" d="M1 8h28M1 13h28M1 18h28M9 0v26M15 0v26M21 0v26"/><rect x="5" y="3" width="20" height="20" fill="#45999f"/><rect x="7" y="5" width="16" height="16" fill="#1a3853"/><path fill="#81fff2" d="M10 8h10v10H10z"/><path fill="#fff" d="M11 9h6v2h-6z"/>',
    ruins:'<path fill="#c47855" d="M1 23h28v-3H1zM5 20V8l9-6 10 5v13h-6V9l-4-2-3 2v11z"/><path fill="#ffdf9a" d="M5 20V8l9-6v5l-4 2v11zM1 20h28v1H1z"/><path fill="#7ffff2" d="M13 11h3v6h-3zM20 9h2v3h-2z"/>',
    empty:'<path stroke="#82a6c9" fill="none" d="M2 14h8l2-5 3 10 3-8 1 3h9"/><circle cx="15" cy="13" r="11" stroke="#82a6c9" fill="none"/>'
  };
  return '<svg aria-hidden="true" width="52" height="44" viewBox="0 0 30 26" shape-rendering="crispEdges">'+image[kind??'empty']+'</svg>';
}
function active(s,r,esc){
  const e=s.getFleetShip(r.id);
  const at=e?.ship.travelPlan?.to;
  const phase=r.phase==='recall'?'Recalled':r.phase==='return'?'Returning':at?'Outbound':'Searching';
  return '<article class="deep-row"><strong>'+esc(r.ship)+' · '+esc(place(r))+'</strong>'+
    '<p>'+phase+(at?' to '+esc(systemById[at].name):'')+' · '+esc(r.lead)+' · '+(r.stay&&r.phase!=='recall'?'stay':'return')+
    ' · estimated day '+r.eta+' · '+gt(costs(r))+' spent</p>'+
    (r.note?'<p class="warning">'+esc(r.note)+'</p>':'')+
    '<div class="orbit-links">'+(r.phase==='outbound'?button(r,'recall','Recall team'):'')+
    (canRelease(s,r)?button(r,'release','End here · forfeit samples'):'')+'</div></article>';
}
const notes={
  'Platinum seams':'A core cut across three bright veins. The lab will pay for the drilling coordinates.',
  'Iridium nodules':'The fine dust hid a scatter of dense nodules. The assay and location go to the refinery.',
  'Osmium-bearing rock':'A fractured core yielded a heavy blue-grey concentrate. Prospectors want the survey rights.',
  'Buried alien observatory':'The instruments still point at empty sky. One receiver preserved its last frequency table.',
  'Sealed alien archive':'The archive has no visible entrance. A repeating signal outside the seal carries an index.',
  'Abandoned alien transit vault':'No seals or lettering match the registry. A panel inside repeats a sequence of carrier tones.',
  'Cryogenic sensor array':'The array resolves weak signals through thermal noise. Engineering can adapt it for the fleet.',
  'Phase-stable timing chip':'The chip kept time through a complete power loss. It can synchronize the fleet’s survey instruments.',
  'Adaptive spectrometer':'A bank of crystal filters separates faint traces of metal from background glare.',
  'No recoverable signature':'The team exhausted its search grid. Ordinary resource surveys are separate.'
};
function result(s,r,esc){
  const slot=r.kind==='tech'?'scanner':r.kind==='ruins'?'archive':null;
  const held=r.status==='held',fund=surveyFund(s,r);
  const keep=slot==='scanner'?'Fit recovered design · +12 team skill':'Decode archive · flag possible technology sites';
  const study=slot&&!s.exploration[slot]&&held;
  return '<article class="deep-row"><div class="deep-find">'+icon(r.kind)+'<div><strong>'+esc(r.title??r.reason)+'</strong>'+
    '<small>'+esc(place(r))+' · '+esc(r.ship)+' · day '+r.day+'</small></div></div>'+
    '<p>'+esc(notes[r.title]??'')+'</p>'+
    '<p>Paid '+gt(r.paid)+' · expenses '+gt(costs(r))+' · net including fuel <b class="'+(net(r)<0?'debit':'credit')+'">'+gt(net(r))+'</b></p>'+
    '<details><summary>Flight costs · '+esc(r.lead)+'</summary><p>'+gt(r.wages)+' wages · '+gt(r.fuel)+' fuel bought · '+gt(r.fees)+' berth and fees · '+gt(r.other)+' supplies and other costs</p>'+
    '<p>Tank adjustment '+gt(r.adjustment)+' at departure prices. Fuel already aboard has value. Remaining fuel reduces costs.</p></details>'+
    (r.status==='studied'?'<p>In use company-wide · '+(slot==='scanner'?'+12 team skill':'Signal analysis')+'</p>':'')+
    (held?'<p><strong>Net if sold '+gt(net(r)+r.value)+'</strong></p><p>'+esc(systemById[r.home].short)+' regional fund · '+gt(fund)+(fund<r.value?' · short of funds, try later':'')+'</p>'+
      '<div class="orbit-links">'+button(r,'sell','Sell rights · '+gt(r.value),fund<r.value)+
      (study?button(r,'study',keep):'')+'</div>'+(study?'<small>Keeping this find gives up the sale.</small>':''):'')+'</article>';
}
export function plantOrders(s,p,body,esc){
  const site=groundAt(p.id);
  if(!site||(body!=='planet'&&body!==site))return '';
  const run=underway(s,p.id,'flora'),report=s.exploration.reports[p.id+'|flora'];
  if(report)return siteReport(s,p.id,report,esc);
  if(run)return active(s,run,esc);
  return teamOrders(s,p,'flora',esc);
}
export function teamOrders(s,p,body,esc){
  const botany=body==='flora';
  const book=s.exploration,r=book.reports[p.id+'|'+body],run=underway(s,p.id,body);
  if(r)return result(s,r,esc);
  if(run)return active(s,run,esc);
  const trace=!botany&&signal(s,p.id,body);
  const rows=s.fleet.map(e=>{
    const q=quote(s,e,p.id,body);
    const target={port:p.id,body,id:e.id};
    const label=esc(e.ship.name)+' · '+esc(systemById[e.ship.location].short);
    if(q.blocker)return {disabled:true,html:'<p>'+label+' · '+esc(q.blocker)+'</p>'};
    const other=p.id!==q.home,stay=other&&!p.wild?quote(s,e,p.id,body,true):null;
    const cost=(x,op,name)=>button(target,op,name+' · '+x.days+'d · ~'+gt(x.estimate));
    const outcome=botany?'estimate '+findings(s,p.id,q.skill).length+' of 4 species':q.odds+'% chance of a find';
    return {html:'<article class="deep-row"><strong>'+label+'</strong><p>'+esc(q.lead.c.name)+' leads · skill '+q.skill+' · '+outcome+'</p>'+
      '<p>Due now '+gt(q.due)+(stay&&!stay.blocker?' round trip or '+gt(stay.due)+' to stay':'')+'</p><div class="orbit-links">'+
      cost(q,'start',botany?'Survey flora':other?'Return home':'Send team')+(stay&&!stay.blocker?cost(stay,'stay','Stay there'):'')+'</div></article>'};
  });
  const blocked=rows.filter(x=>x.disabled);
  return (botany?'<section class="deep-orders flora-site"><strong>'+habitat(s,p.id).name+' · botanical survey</strong>':
    '<section class="deep-orders"><strong>Independent deep survey</strong>')+
    (trace?'<p>Archive match · '+trace+'. Recovery still uncertain.</p>':'')+
    (botany?'<p>Survey the settlement surface for native crops and hazards. A better observer identifies more species. Each species the team identifies yields 1 extra unit per harvest.</p>':
    '<p>One search per body. Teams may return empty. Minerals sell automatically when funded. Keep or sell alien records and technology.</p>')+
    (!rows.length?'<p>Assign a captain and crew to a second ship to send a team.</p>':
      '<small>Estimates include field supplies, fuel, wages and berth. Delays and damage can cost more.'+(botany?'':' Survey the body first for up to 8 extra percentage points.')+'</small>'+
      rows.filter(x=>!x.disabled).map(x=>x.html).join('')+
      (blocked.length?'<details '+(blocked.length===rows.length?'open':'')+'><summary>Unavailable ships · '+blocked.length+'</summary>'+blocked.map(x=>x.html).join('')+'</details>':''))+'</section>';
}
export function teamLog(s,esc){
  const {runs,reports,returns}=s.exploration;
  const history=[...Object.values(reports),...returns].sort((a,b)=>b.day-a.day);
  if(!history.length&&!runs.length)return '';
  const pending=history.filter(r=>r.status==='held');
  return '<section class="deep-log"><strong>Expeditions · '+runs.length+' active · '+pending.length+' awaiting sale or study</strong>'+
    runs.map(r=>active(s,r,esc)).join('')+
    (pending.length?'<details><summary>Review discoveries · '+pending.length+'</summary>'+pending.map(r=>result(s,r,esc)).join('')+'</details>':'')+
    (history.length?'<details><summary>Field ledger · '+history.length+' reports · net '+gt(history.reduce((n,r)=>n+net(r),0))+'</summary>'+
      '<p>'+gt(history.reduce((a,r)=>a+r.paid,0))+' sales · '+gt(history.reduce((a,r)=>a+costs(r)+r.adjustment,0))+
      ' operating costs including fuel used · '+history.filter(r=>r.kind==='empty').length+' blank searches</p>'+
      '<p>Before financing. Includes the last 24 incomplete trips.</p>'+
      history.map(r=>'<button class="orbit-link" data-action="open-body" data-arg="'+r.port+'|'+(r.body==='flora'?'planet':r.body)+'">'+esc(place(r))+' · '+esc(r.title??r.reason)+
        '<small>Day '+r.day+' · '+gt(net(r))+'</small></button>').join('')+'</details>':'')+'</section>';
}
