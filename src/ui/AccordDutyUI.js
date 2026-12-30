import {coverage} from './SupplyCoverUI.js';
import {blocker,forecast,expenses,net,replacement,review,alternative} from '../engine/AccordDuty.js';
import {wages} from '../engine/ShipCompanies.js';
import {crewPay} from '../engine/Fleet.js';
import {ACCORDS} from '../data/accords.js';
import {COMPANY_BY_ID as firms} from '../data/companies.js';
import {systemById} from '../data/systems.js';
import {formatTallies as gt} from '../currency.js';
import {avatar} from './art.js';

function account(w,esc){
  const row=(key,value)=>'<span>'+key+'<b>'+gt(value)+'</b></span>';
  const result=net(w)-replacement(w);
  return `<section class="duty-book">
    <b>${esc(w.ship)} · ${esc(w.captain)}</b><small>${firms[w.id].name} · from day ${w.start}${w.closed?' to '+w.closed:''}</small>
    <p class="${w.warning?'warning':''}">${esc(w.note)}</p>
    <div class="accord-total">
      ${row(w.delivered+(w.delivered===1?' delivery':' deliveries'),w.outbound)}
      ${row(w.paid+' paid returns',w.returns)}
      ${w.positions?row(w.positions+' positioning loads',w.positionIncome):''}
      ${w.extraDone?row(w.extraDone+' spare loads',w.extraIncome):''}
      ${row('Stock',-w.stock)}${row('Fuel bought',-w.fuel)}${row('Payroll',-w.wages)}
      ${row('Docking & fees',-w.fees)}${row('Repairs',-w.repair)}${row('Stores & other',-w.other)}
      ${w.coverFees?row('Carrier fees',-w.coverFees):''}
      ${row('Operating net',net(w))}${row('Replace fuel used',-replacement(w))}
      <span class="${result<0?'loss':'gain'}">After fuel replacement <b>${gt(result)}</b></span>
    </div>
    ${w.lastCover?'<div class="cover-receipt"><b>Last cover</b>'+esc(w.lastCover)+'<small>Delivered under cover · '+w.relieved+' owned, '+w.hired+' hired</small></div>':''}
    <small>${w.cycles} round trips · ${w.empty} empty ${w.empty===1?'leg':'legs'} · ${w.missed} missed ${w.missed===1?'order':'orders'}. Spent ${gt(expenses(w))} including idle days. Fuel shortfall valued at the pickup port. Excludes loans and company overhead.</small></section>`;
}
function advice(s,w,cmd,esc){
  const r=review(s);
  if(!r)return '';
  const a=alternative(s),locked=s.ship.travelPlan||s.currentSystem.wild;
  const row=(label,value)=>'<span>'+label+'<b>'+gt(value)+'</b></span>';
  const to=a&&systemById[a.plan.to].short;
  return `<section class="duty-review" id="duty-review">
    <div class="bond-contact">${avatar(s.getFleetShip(w.entry).ship.captain,64,42)}
      <div><small>${esc(w.captain)} · ${esc(w.ship)}</small><b>${r.title}</b></div></div>
    <p>${r.advice} ${r.stalled>=3?esc(w.note):''}</p>
    <div class="accord-total">
      ${row('Net after replacing fuel',r.result)}
      ${row('Daily pay and berth',-r.daily)}
      ${row('After '+r.wait+' more idle days',r.projected)}
      ${row('Next round trip estimate',r.margin)}
    </div>
    <small>Next pickup through day ${r.deadline}. Estimate uses current prices and average extra freight and repairs per completed trip. Delays, tolls and additional stores can change it.</small>
    ${r.alert?cmd('stay',w.entry,'Keep running · remind me in 7 days'):'<small>Continuing on your orders. Next reminder from day '+w.snooze+'.</small>'}
    ${!w.extra&&s.getFleetShip(w.entry).orders.backload!=='off'?'<small>To keep this lane, you can also allow spare outbound freight under Captain’s limits.</small>':''}
    ${locked?'<small>Dock at a trading port to negotiate an exit or a replacement job.</small>':`
      <details id="duty-exit"><summary>Review withdrawal and other work</summary>
        <p>Ending this agreement costs one buyer trust and two faction standing. Release ship instead to keep the agreement and cover pickups yourself.</p>
        ${a?`<b>${a.contract.type} → ${to}</b>
          <small>${a.days} days · ${a.chance}% success · ${gt(a.payout)} full pay · ${gt(a.plan.cost)} needed to depart</small>
          <div class="accord-total">${row('Expected one-way net',a.net)}${row('If returning empty',a.margin)}</div>
          <small>${a.margin<0?'I’d stay unless we can earn another '+gt(-a.margin)+' at the destination.':'This job could cover an empty return.'} The quote expires today. The ship launches now and holds on arrival.</small>
          ${cmd('switch',w.entry+'|'+a.key,'End agreement and fly to '+to)}`:
          '<small>No funded local job with positive expected one-way earnings fits current orders and limits.</small>'}
        ${cmd('withdraw',w.entry,'End agreement and hold here')}
      </details>`}
  </section>`;
}

export function watchPanel(s,esc,details){
  const a=s.accords,w=a.watch,d=a.deal;
  const last=a.lastWatch?details('last-watch','Last assignment · '+gt(net(a.lastWatch)-replacement(a.lastWatch)),account(a.lastWatch,esc)):'';
  if(!w&&(!d||a.order))return last;
  const l=ACCORDS[w?.id??d.id];
  const input=(label,id,value,max=100000)=>`<label>${label}<input type="number" inputmode="numeric" id="duty-${id}" min="0" max="${max}" step="1" value="${value}" required></label>`;
  const cmd=(op,id,text,issue=false)=>'<button type="button" data-action="accord-duty" data-arg="'+op+'|'+esc(id)+'" '+(s.guard()||issue?'disabled':'')+'>'+esc(text)+'</button>';
  const settings=`<section class="duty-terms">
    <h3>Captain’s limits · GT</h3>
    ${input('Per departure', 'limit',w?.limit??5000)}
    ${input('Repairs per 28 days','repairs',w?.repairs??3000)}
    ${input('Keep in company cash','floor',w?.floor??5000,10000000)}
    <label>Repair below<select id="duty-threshold">${[40,50,60,70,80].map(n=>'<option value="'+n+'" '+(n===(w?.threshold??60)?'selected':'')+'>'+n+'%</option>').join('')}</select></label>
    <label>Return freight<select id="duty-search"><option value="yes">Seek paid work</option><option value="no" ${w&&!w.search?'selected':''}>Return empty</option></select></label>
    <label>Fill spare outbound space<input type="checkbox" id="duty-extra" ${w?.extra?'checked':''}></label>
    <small>Allow one same-port freight job alongside the buyer’s lot. No detours. A failed job can still damage the ship or your reputation. Fleet’s no-freight order overrides this.</small>
    <small>Enter 0–100,000 GT for each spending limit and up to 10 million GT for cash held back. Departure covers cargo, fuel, provisions and tolls. Fleet daily limits still apply. The captain protects at least 5,000 GT, HQ reserves and overdue pay. Payroll, berth fees and emergencies continue.</small>
    <small>Repairs target hull, reactor, engines and life support. The ship waits for funds below 35%. Return jobs need a funded buyer and space. Fleet’s no-freight order takes priority.</small>
    ${w?'<p>Repairs · '+gt(w.used)+' of '+gt(w.repairs)+' through day '+(w.window+27)+'</p>'+cmd('budget',w.entry,'Save limits') : ''}
  </section>`;
  function ship(e){
    const c=e.ship.captain,issue=w?null:blocker(s,e);
    const q=!w&&!issue?forecast(s,e,l):null;
    return `<article class="duty-captain"><div class="bond-contact">${c?avatar(c,64,42):''}
      <div><b>${esc(e.ship.name)}</b><small>${esc(c?.name??'No captain')} · ${systemById[e.ship.location].short}</small></div></div>
      <small>${s.fleetView(e).getCargoCapacity()} cargo · ${gt(crewPay(s,e)+wages(e.ship))} daily crew wages · ${Math.round(e.ship.integrity)}% hull</small>
      ${q?`<small>${q.cycle} days · ${gt(q.stock)} stock · ${gt(q.fuel)} round-trip fuel · ${gt(q.wages+q.berth)} pay and berth</small>
        <b class="${q.margin<0?'loss':'gain'}">${q.margin<0?'Needs '+gt(-q.margin)+' on return':'Empty return margin '+gt(q.margin)}</b>
        <small>At current prices before repairs, tolls, extra stores or delays. Return work can dry up.</small>`:''}
      ${issue?'<small>'+esc(issue)+'</small>':''}
      ${w?cmd('release',e.id,w.stop?'Release pending':e.ship.travelPlan?'Release on arrival':'Release ship',!!w.cover||w.stop&&!s.accords.order&&!!e.ship.travelPlan):cmd('assign',e.id,'Assign captain',issue)}
      </article>`;
  }
  const e=w&&s.getFleetShip(w.entry);
  if(w&&e)return `<div class="duty-layout" id="duty-current">
    <div>${advice(s,w,cmd,esc)}${coverage(s,w,e,cmd,esc,details)}${account(w,esc)}${ship(e)}</div><div>${settings}</div></div>${last}`;
  return details('dispatch','Assign a captain · '+systemById[l.from].short,
    `<p>Send a crewed ship to either end of the lane. Assignment releases its hold. The captain starts next watch and will wait out paperwork challenges unless you intervene.</p>
    <div class="duty-layout">${settings}<div>${s.fleet.map(ship).join('')||'<p>Add a second ship or unberth the original skiff, then appoint a captain in Fleet.</p>'}
    <button data-action="goto-tab" data-arg="fleet">Open Fleet</button></div></div>`)+last;
}
