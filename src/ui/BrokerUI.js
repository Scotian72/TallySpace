import { LOTS, brokerView, aboard, inspection } from '../engine/BondedTrade.js';
import { systemById } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { hashString } from '../engine/Appearance.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';
import { lockerIcon } from './LockerArt.js';

export function brokerFace(port,night){
  const seed=hashString('exchange/'+port);
  const first=['Vera','Sid','Linh','Emil','Ora','Peta','Rafi','Gwen','Mo','Jules','Pilar','Adisa','Zhen','Del','Bina','Kes'];
  const last=['Obi','Kell','Soren','Shaw','Durand','Quint','Roy','Singh','Salem','Correa','Olson','Wu','Batra','Marsh','Dane','Cole'];
  const name=first[seed%16]+' '+last[(seed>>5)&15];
  return {name,post:'negotiator',broker:night?'night':'day',appearance:{version:1,species:'human',seed},
    equipment:{kit:night?['glass','meter',null,'seals'][(seed>>>12)%4]:'seals'},morale:65};
}
export function cargoNotice(s,esc){
  const a=aboard(s), to=s.ship.travelPlan?.to;
  if(!a){
    const recent=s.market?.broker?.last;
    if(!recent?.startsWith('Day '+s.day+' · Customs seized'))return '';
    return '<div class="bond-note bad">'+esc(recent)+'</div>';
  }
  const row=LOTS[a.good], remaining=a.day+row.days-s.day;
  const risk=to?inspection(s,to):null;
  const detail=a.cleared?'Cleared':risk?.chance?risk.chance+'% inspection risk at '+systemById[to].short+' · '+money(risk.fine)+' fine':'Unfiled · inspections can cost the load';
  return `<div class="bond-contact bond-strip">${lockerIcon(a.good)}<div><b>${a.qty} ${row.name}</b>
    <small>${esc(detail)} · ${remaining<0?'Late bid':remaining?'Premium for '+remaining+' more days':'Premium ends today'}</small></div>
    <button class="btn-secondary" type="button" data-action="goto-tab" data-arg="market">Market</button></div>`;
}
function statement(a){
  if(!a?.basis)return '';
  const net=a.receipts-a.basis-a.fines;
  return `<details><summary>Settled lots · ${money(net)} before travel</summary>
    <p>${a.declared} declared · ${a.grey} unfiled · ${a.black} prohibited deliveries</p>
    <small>${money(a.receipts)} received less ${money(a.basis)} in cargo and duty, including ${money(a.writtenOff)} written off. Port fines cost ${money(a.fines)}. Excludes voyage expenses, checkpoint fees, ordinary cargo and stock still aboard.</small></details>`;
}
export function brokerPanel(s,choice,expanded,esc){
  const v=brokerView(s,choice);
  if(!v)return '';
  const {a,owned,open,options,blocker,routes,duty,current:b,night}=v;
  const item=LOTS[a.good], contact=brokerFace(s.ship.location,night);
  const action=(id,label,why=null)=>`<button type="button" data-action="broker-order" data-arg="${id}|${a.good}" ${why||s.guard()?'disabled':''}>${esc(label)}</button>`;
  const available=s.company.cash;
  const until=a.day+item.days;
  const clear=owned&&a.cleared;
  const risk=a.good==='arms'?'Black market':clear?'Declared':owned?'Undeclared':'Grey market';
  const label=owned?item.name:night?'Night desk · grey and black market':'Bonded exchange · grey market';
  const compare=(r)=>{
    const net=r.net-r.running-r.patrol;
    const ev=Math.round(net-r.chance/100*(r.offer+r.fine));
    const riskFree=duty!==null&&!clear?net-duty:null;
    const seizure=-a.cost-r.running-r.fine-r.patrol;
    const say=(text,n)=>'<span>'+text+' <strong class="'+(n<0?'bad':'good')+'">'+money(n)+'</strong></span>';
    return `<article>
      <button type="button" data-action="company-port" data-arg="${esc(r.id)}">${esc(systemById[r.id].short)} ↗</button>
      <small>${r.days} d · ${money(r.running)} travel${r.patrol?' · '+money(r.patrol)+' wanted fine':''}${r.late?' · Late price':''}</small>
      ${r.closed||r.reason?'<span class="bad">'+esc(r.closed?'Lane closed':r.reason)+'</span>':`
      <span>Bid <b>${money(r.offer)}</b></span><small>${money(r.cash)} in buyer funds</small>
      ${say('Shared trip¹',r.net-(duty!==null&&!owned?duty:0))}
      ${riskFree!==null?say('With papers',riskFree):''}
      ${say(clear?'Net at port':'If undetected',net)}
      ${clear?'':`<small>${r.chance}% seizure · ${money(r.fine)} fine</small>${say('If seized',seizure)}${say('Risk average',ev)}`}`}
    </article>`;
  };
  return `<details id="broker-desk" class="panel bond-desk" ${expanded||owned||v.last?.startsWith('Day '+s.day+' ·')?'open':''}>
    <summary>${esc(label)}${owned?' · '+a.qty+' aboard':''}</summary>
    ${v.last?'<p class="bond-note">'+esc(v.last)+'</p>':''}
    ${statement(s.market?.broker?.accounts)}
    ${open?`<div class="bond-contact">${avatar(contact,64,30+hashString(contact.name)%32)}
      <div><b>${esc(contact.name)} · ${esc(v.broker)}</b><small>${night?'“Keep the seal intact. We can’t clear weapons.”':'“Papers cost less than losing a shipment.”'}</small></div></div>`:''}
    ${!owned?`<div class="bond-options">${options.map(g=>`<button type="button" data-action="broker-select" data-arg="${g}" aria-pressed="${g===a.good}">${lockerIcon(g)}${esc(GOODS[g].short)}</button>`).join('')}</div>`:''}
    <div class="bond-contact">${lockerIcon(a.good)}<div><small>${risk} · ${a.qty} units · ${money(a.cost)} ${owned?'paid':'base cost'}</small>
      <h3>${item.name}</h3>${owned?'Loaded at '+esc(systemById[a.from].short):item.story}</div></div>
    ${v.perks.length?'<small>'+v.perks.map(esc).join(' · ')+'</small>':''}
    <p>Premium through day ${until}. Later bids pay 58%. ${clear?'Cleared for port inspections.':'Patrol stops en route can also cost you the load. An unfiled sale adds '+(a.good==='arms'?10:3)+' heat.'}</p>
    ${b&&b.id!==a.from?`<div class="bond-bid"><b>Local bid · ${money(b.offer)}</b><small>Buyer has ${money(b.cash)} · margin ${money(b.net)} before travel</small>
    ${b.reason?'<p>'+esc(b.reason)+'</p>':action('sell','Sell sealed lot · '+money(b.offer))}</div>`:''}
    ${open?`<div class="bond-buttons">
    ${!owned?action('buy',a.good==='arms'?'Buy prohibited lot · '+money(a.cost):'Load unfiled · '+money(a.cost),blocker):''}
    ${duty!==null&&!clear?action(owned?'clear':'declare',owned?'Pay duty · '+money(duty):'Buy with papers · '+money(a.cost+duty),blocker||available<(owned?0:a.cost)+duty):''}
    ${clear&&a.from!==s.ship.location?action('release','Unpack as ordinary cargo'):''}
    </div>
    ${blocker?'<p class="bad">'+esc(blocker)+'</p>':!clear&&duty!==null&&available<(owned?0:a.cost)+duty?'<p class="bad">Short '+money((owned?0:a.cost)+duty-available)+' to cover papers.</p>':''}
    ${owned?'<details><summary>Give up this load</summary>'+action('discard','Write off '+money(a.cost)+' and discard')+'</details>':''}
    <h3>Next ports · estimated trip margin</h3>
    <div class="bond-routes">${routes.map(compare).join('')}</div>
    <small>¹ Shared trip shows the extra margin if your route is already paid for and the lot arrives intact. It includes duty on new grey lots. One lot per port every seven days. Bids move with prices and buyer funds. Select a port to see the chart. Estimates include one-way fuel, payroll, tolls and supplies. Risk averages include arrival inspections only. Checkpoints, delays, repairs and the return trip are extra. On an existing job, travel costs are shared.</small>`:''}
  </details>`;
}
