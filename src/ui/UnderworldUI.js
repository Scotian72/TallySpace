import { MODULES } from '../data/rules.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { desk, rings, crate } from '../engine/Underworld.js';
import { hashString } from '../engine/Appearance.js';
import { avatar } from './art.js';
import { utilityIcon } from './Drydock.js';

// Original 16-pixel marks painted on the cases of each network.
const marks={
  splice:['...###....','..#...#...','.#..#..#..','#..#..#..#','.#..##..#.','..##..##..','.#..##..#.','#..#..#..#','..#..#..#.','...#...#..','....###...'],
  kiln:['....##....','...####...','..##..##..','.##.##.##.','##..##..##','##......##','##########','..######..','..##..##..','.###..###.'],
  tide:['...####...','..##..##..','.##....##.','##......##','...##.....','..####..##','###..####.','....##....','..######..','###....###']
};
export function badge(k){
  const color={splice:'#c2a1ff',kiln:'#ffac68',tide:'#67dfcf'}[k];
  const path=marks[k].flatMap((row,y)=>Array.from(row,(v,x)=>v==='#'?'M'+(x+3)+' '+(y+3)+'h1v1h-1z':'')).join('');
  return '<svg width="40" height="40" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">'+
    '<path fill="#070f20" stroke="'+color+'" d="M3 1H13L15 3V13L13 15H3L1 13V3Z"/><path fill="'+color+'" d="'+path+'"/></svg>';
}
const short=id=>systemById[id].short;
const contactNames=['Nell Arvo','Gus Nadir','Tavi Wen','Rhea Carr','Gideon Voss','Hana Lott','Lev Sato','Bo Lin','Mai Cross','Ira Najjar'];
function officer(id){
  const seed=hashString('dock-watch/'+id);
  return {name:contactNames[seed%contactNames.length],post:'security',appearance:{version:1,species:'human',seed},morale:60};
}
export function crateNotice(s,esc){
  const c=crate(s);
  const last=s.market?.underworld?.last;
  if(!c)return last?.startsWith('Day '+s.day+' · Customs seized')?'<div class="bond-note bad">'+esc(last)+'</div>':'';
  return '<div class="bond-contact bond-strip">'+utilityIcon(c.id)+'<div><b>'+esc(MODULES[c.id].name)+'</b><small>Flagged serial · four units · '+money(c.cost)+' paid</small></div><button type="button" data-action="goto-tab" data-arg="market">Market</button></div>';
}
function balance(b){
  if(!b||!Object.values(b).some(Boolean))return '';
  const net=b.sold-b.bought-b.bribes-b.fines-b.duties-b.papers;
  return `<details><summary>Underground cash flow · ${money(net)}</summary>
    <p>Fences paid ${money(b.sold)}. Crates cost ${money(b.bought)}. Restitution and installation cost ${money(b.duties)}.</p>
    <small>Inspector offers ${money(b.bribes)} · false papers ${money(b.papers)} · crate and registry fines ${money(b.fines)}. Includes purchases still aboard. Travel, ship sale proceeds, ordinary Patrol fines and sealed cargo are separate.</small></details>`;
}
export function ringPanel(s,expanded,esc){
  const v=desk(s);
  if(!v)return '';
  const {c,k,trust,local,install,paper}=v;
  const part=MODULES[c?.id??v.id];
  const btn=(op,arg,label,blocked=false)=>'<button type="button" data-action="ring-order" data-arg="'+esc(op+'|'+arg)+'" '+(blocked||s.guard()?'disabled':'')+'>'+esc(label)+'</button>';
  const ports=key=>s.rackets?Object.keys(s.rackets.ports).filter(id=>s.rackets.ports[id]===key):rings[key].ports;
  const title=k?rings[k].name:'Underground contacts';
  const arm=c||k;
  const unit=c?.cost??v.price;
  const fine=Math.round(part.price*.34);
  const alerts=v.last?'<p class="bond-note">'+esc(v.last)+'</p>':'';
  const routes=v.routes.map(r=>{
    const f=r.deal;
    const due=f?f.value-unit-r.running:0;
    const o=officer(r.to);
    const tip=k&&v.canTip&&trust>=1&&v.nextTip<=s.day&&r.open&&r.days<=6;
    return `<article>
      <button data-action="company-port" data-arg="${esc(r.to)}">${esc(short(r.to))} ↗</button>
      ${!r.open?'<small>Lane closed</small>':`<small>${r.days} d · ${money(r.running)} outbound · ${r.risk}% crate seizure</small>
      ${!f?'<small>No fence · try restitution at a yard</small>':f.blocker?'<small>'+esc(f.blocker)+'</small>':`<span>${f.preferred?'Priority bid':'Fence'} <b>${money(f.value)}</b></span>
      <span>If delivered <b class="${due<0?'bad':'good'}">${money(due)}</b></span>
      <span>Risk average <b>${money(Math.round(due-r.risk/100*(f.value+fine)))}</b></span>`}
      ${tip?`<div class="bond-contact">${avatar(o,48,32+o.appearance.seed%20)}<div>${esc(o.name)}<small>${r.sting}% chance of reporting you</small></div></div>
      ${btn('tip',r.to,'Pay inspector · 950 GT',s.company.cash<950)}`:''}`}
    </article>`;
  }).join('');
  return `<details id="ring-desk" class="panel bond-desk ring-desk" ${expanded||c||v.last?.startsWith('Day '+s.day+' ·')?'open':''}>
    <summary>${title} · ${c?part.name:'Fences and false papers'}${k?' · Trust '+trust:''}</summary>
    ${alerts}${balance(v.ledger)}
    ${k?`<div class="bond-contact">${badge(k)}<div><b>${title}</b> · ${trust} trust<small>Premium for ${MODULES[rings[k].wants].name}. ${ports(k).map(short).join(' · ')}</small></div></div>`:''}
    ${arm?`<div class="bond-contact">${utilityIcon(c?.id??v.id)}<div><b>${part.name}</b> · ${c?'aboard from '+esc(short(c.from)):'stolen module'}
      <small>${esc(part.blurb)} · Yard price ${money(part.price)}</small></div></div>
      <p>Four cargo units. Seizure costs the crate, ${money(fine)} and 16 heat. ${c?'Paid '+money(unit)+'.':'Buying adds 3 heat. Stock rotates weekly.'}</p>
      ${!c?btn('buy',v.id,'Buy crate · '+money(unit),v.buyBlocker)+(v.buyBlocker?'<small>'+esc(v.buyBlocker)+'</small>':''):`
        ${local?`<p>Fence has ${money(local.cash)}. A sale adds 7 heat and earns one trust.</p>
          ${local.blocker?'<small>'+esc(local.blocker)+'</small>':btn('fence',c.id,'Fence for '+money(local.value)+' · '+money(local.value-unit)+' before travel')}`:''}
        ${btn('fit',c.id,'Pay restitution and install · '+money(install.price),install.blocker)}
        ${install.blocker?'<small>'+esc(install.blocker)+'</small>':''}
        <details><summary>Surrender the crate</summary><p>No refund. The source ring loses two trust if it operates there.</p>${btn('give',c.id,'Hand over '+part.name)}</details>`}
      <h3>Next landings</h3>
      ${v.tip?'<p>Inspector paid at '+esc(short(v.tip.to))+' through day '+(v.tip.day+6)+'. Next landing only.</p>':''}
      ${k?'<small>'+(trust<1?'At one trust you can approach an inspector.':v.nextTip>s.day?'Next approach on day '+v.nextTip+'.':!v.canTip?'Load an unfiled lot or stolen crate to approach an inspector.':'A payoff cuts up to 18 inspection points for one landing within six days. A report costs the fee, adds 14 heat and loses one trust.')+'</small>':''}
      <div class="ring-grid">${routes}</div>
      <small>Figures cover the crate and one outbound leg. Checkpoints, a payoff, repairs, other freight and the return are separate. Buyers can run short.</small>`:''}
    ${paper?'<p>False title · '+esc(paper.registry)+' through day '+(paper.day+29)+'. Use Review sale at a shipyard for the current risk.</p>':
      k?`<details><summary>Counterfeit registration · two trust</summary>
       <p>Dock here with an off-book fleet ship. A title covers one sale attempt within 30 days. Issuing it adds 5 heat. Rejection costs 8,500 GT, 28 heat, three trust and local standing. You keep the ship. A successful sale adds 12 heat.</p>
       ${trust<2?'Earn two trust first.':!v.titles.length?'No off-book ship alongside.':v.titles.map(t=>'<h3>'+esc(t.name)+'</h3>'+btn('forge',t.id,'False title · 4,500 GT',s.company.cash<4500)+btn('inside',t.id,'Include registrar · 8,500 GT · up to 18 points less risk',s.company.cash<8500)).join('')}
      </details>`:''}
    <details><summary>Who trusts you</summary><p>Finish unfiled shipments for the source ring or sell stolen parts to a fence. Lost shipments cost trust. Suppliers cut you off at −3.</p>
    ${v.contacts.map(({key,trust:t})=>'<div class="bond-contact">'+badge(key)+'<div>'+rings[key].name+' · '+t+' trust<small>'+ports(key).map(short).join(' · ')+'</small></div></div>').join('')}</details>
  </details>`;
}
