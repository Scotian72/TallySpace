import {coverage} from './SupplyCoverUI.js';
import {lostLane,recoveryView,recoveryNet,blocker,forecast,expenses,net,replacement,review,alternative} from '../engine/AccordDuty.js';
import {wages} from '../engine/ShipCompanies.js';
import {crewPay} from '../engine/Fleet.js';
import {GOODS} from '../data/trade.js';
import {ACCORDS} from '../data/accords.js';
import {COMPANY_BY_ID as firms} from '../data/companies.js';
import {systemById} from '../data/systems.js';
import {formatTallies as gt} from '../currency.js';
import {avatar} from './art.js';

function reservation(p,title){
  return `<div class="duty-pair"><b>${title} · ${gt(p.fee)}</b>
    <div>${systemById[p.from].short} → ${systemById[p.to].short}</div>
    <small>${p.qty} ${GOODS[p.good].short} · deliver by day ${p.due}. The depot pays on timely delivery.</small></div>`;
}
function replacementPanel(s,w,e,cmd,esc){
  const q=recoveryView(s),job=q.offer,r=w.recovery;
  const current=e.ship.travelPlan;
  const here=systemById[e.ship.location].short;
  return `<section class="duty-review" id="duty-recovery">
    <div class="bond-contact">${e.ship.captain?avatar(e.ship.captain,64,42):''}
      <div><small>${esc(w.captain)} · ${esc(w.ship)}</small><b>HQ · Replacement work</b></div></div>
    <p>${here} · ${w.fallback==='hold'?'Paused':q.automatic?'Captain may book':'Approval required'} · until day ${r.until}</p>
    <small>${gt(q.reserve)} protected · ${gt(q.daily)} per idle day at ${here}</small>
    ${w.pair?reservation(w.pair,w.pair.loaded?'Returning':'Return reserved'):''}
    ${job?`<h3>${job.contract.type} → ${systemById[job.plan.to].short}</h3>
      <small>${esc(firms[job.contract.companyId]?.name??'Public board')} · ${job.days} days · ${job.chance}% success</small>
      <div class="accord-total">
        <span>Full pay <b>${gt(job.payout)}</b></span>
        <span>Cash to depart <b>${gt(job.plan.cost)}</b></span>
        <span>Expected one way <b>${gt(job.net)}</b></span>
        <span>If returning empty <b>${gt(job.margin)}</b></span>
        ${job.pair?'<span>Expected round trip <b>'+gt(job.pairedNet)+'</b></span>':''}
      </div>
      ${job.pair?reservation(job.pair,'Available return'):''}
      <small>Today’s quote. Damage and delays can cost more. ${job.pair?'Both legs commit together.':'No return is booked.'}</small>
      ${cmd('book',w.entry+'|'+job.key,job.pair?'Book both legs and launch':'Accept and launch now')}`:`<p>${esc(q.issue)}</p>`}
    <small>${current?'Release on arrival to stop the search.':'HQ checks again each day. Release this captain to sign another exclusive agreement.'}</small>
    <div class="accord-total">
      <span>Full / partial / failed <b>${r.success} / ${r.partial} / ${r.failed}</b></span>
      <span>Replacement income <b>${gt(r.income)}</b></span>
      <span>Costs since loss <b>${gt(expenses(w)-r.spent)}</b></span>
      <span>After replacing fuel <b>${gt(recoveryNet(w))}</b></span>
    </div>
    <small>${esc(r.last||'Income includes advances. Results update on arrival.')}</small>
  </section>`;
}
function account(w,esc){
  const row=(key,value)=>'<span>'+key+'<b>'+gt(value)+'</b></span>';
  const result=net(w)-replacement(w);
  return `<section class="duty-book">
    <b>${esc(w.ship)} · ${esc(w.captain)}</b><small>${firms[w.id].name} · from day ${w.start}${w.closed?' to '+w.closed:''}</small>
    <p class="${w.warning?'warning':''}">${esc(w.note)}</p>
    <div class="accord-total">
      ${w.recovery?row('Replacement income',w.recovery.income):''}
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
    ${w.recovery?'<small>Replacement work alone · '+gt(recoveryNet(w))+' after fuel · '+w.recovery.success+' full, '+w.recovery.partial+' partial, '+w.recovery.failed+' failed.</small>':''}
    ${w.pair&&!w.recovery?reservation(w.pair,w.pair.loaded?'Returning':'Return reserved'):''}
    ${w.bookings?'<small>Prebooked returns · '+w.pairDone+' paid of '+w.bookings+' · '+gt(w.pairIncome)+' included above · '+w.cancelled+' refunded</small>':''}
    ${w.hires?'<div class="cover-receipt"><b>Replacement hires · '+w.hires+'</b><small>'+gt(w.signing)+' signing bonuses in other costs. Wages included in payroll.</small>'+esc(w.lastHire)+'</div>':''}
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
  const lost=lostLane(s);
  if(!w&&!lost&&(!d||a.order))return last;
  const l=ACCORDS[w?.id??lost??d.id];
  const input=(label,id,value,max=100000)=>`<label>${label}<input type="number" inputmode="numeric" id="duty-${id}" min="0" max="${max}" step="1" value="${value}" required></label>`;
  const cmd=(op,id,text,issue=false)=>'<button type="button" data-action="accord-duty" data-arg="'+op+'|'+esc(id)+'" '+(s.guard()||issue?'disabled':'')+'>'+esc(text)+'</button>';
  const settings=`<section class="duty-terms">
    <h3>Captain’s limits · GT</h3>
    ${input('Per departure', 'limit',w?.limit??5000)}
    ${input('Repairs per 28 days','repairs',w?.repairs??3000)}
    ${input('Keep in company cash','floor',w?.floor??5000,10000000)}
    <label>Repair below<select id="duty-threshold">${[40,50,60,70,80].map(n=>'<option value="'+n+'" '+(n===(w?.threshold??60)?'selected':'')+'>'+n+'%</option>').join('')}</select></label>
    ${input('Hiring per 28 days','hiring',w?.hiring??0)}
    <small>Zero disables hiring. Fill permanent vacancies up to minimum crew. Each hire uses the signing bonus plus 28 days of pay against your limit. Pay continues until they leave. Manual staffing and approval-only orders block hiring.</small>
    ${w?'<small>'+gt(w.hireUsed)+' committed through day '+(w.window+27)+'</small>':''}
    <h3>${w?.recovery||lost?'Replacement limits':'If the buyer switches carriers'}</h3>
    <label>HQ orders<select id="duty-fallback">
      <option value="review">Ask me first</option>
      <option value="auto" ${w?.fallback==='auto'?'selected':''}>Book within limits</option>
      <option value="hold" ${w?.fallback==='hold'?'selected':''}>Hold position</option>
    </select></label>
    ${input('Minimum one-way net','minimum',w?.minimum??0)}
    ${input('Minimum success %','odds',w?.odds??65,100)}
    <label>Also allow passengers, surveys and scouting<input type="checkbox" id="duty-civilian" ${w?.civilian?'checked':''}></label>
    <label>Wait for a qualifying job before hiring<input type="checkbox" id="duty-hireOnJob" ${w?.hireOnJob?'checked':''}></label>
    <small>During a replacement search, check the proposed crew against a live job before hiring. Already booked returns take priority.</small>
    <label>Paid return<select id="duty-pairMode">
      <option value="off">One way</option>
      <option value="prefer" ${w?.pairMode==='prefer'?'selected':''}>Prefer pairs</option>
      <option value="require" ${w?.pairMode==='require'?'selected':''}>Require a pair</option>
    </select></label>
    <small>Pairs reserve cargo and payment before launch. Require waits for a profitable round trip. Prefer allows a one-way job if none qualifies.</small>
    <label>Also cover an empty return<input type="checkbox" id="duty-emptySafe" ${w?.emptySafe?'checked':''}></label>
    <small>The empty-return check applies even if a paired job is available. Until the original term ends, seek local freight and urgent deliveries at each port. Fleet risk and authority still apply. The captain can finish away from home.</small>
    ${w?.recovery||lost?'':`<h3>Regular supply lane</h3><label>Return freight<select id="duty-search"><option value="yes">Seek at arrival</option><option value="secure" ${w?.secure?'selected':''}>Reserve first</option><option value="no" ${w&&!w.search?'selected':''}>Return empty</option></select></label>
    <small>Reserve first can cost you a pickup if no return is available. Applies to your regular ship.</small>
    <label>Fill spare outbound space<input type="checkbox" id="duty-extra" ${w?.extra?'checked':''}></label>
    <small>Allow one same-port freight job alongside the buyer’s lot. No detours. A failed job can still damage the ship or your reputation. Fleet’s no-freight order overrides this.</small>`}
    <small>Enter 0–100,000 GT for each spending limit and up to 10 million GT for cash held back. Departure covers cargo, fuel, provisions and tolls. Fleet daily limits still apply. The captain protects at least 5,000 GT, HQ reserves and overdue pay. Payroll, berth fees and emergencies continue.</small>
    <small>Repairs target hull, reactor, engines and life support. The ship waits for funds below 35%. Return jobs need a funded buyer and space. Fleet’s no-freight order takes priority.</small>
    ${w?'<p>Repairs · '+gt(w.used)+' of '+gt(w.repairs)+' through day '+(w.window+27)+'</p>'+cmd('budget',w.entry,'Save limits') : ''}
  </section>`;
  function ship(e){
    const c=e.ship.captain,issue=w?null:blocker(s,e,false,100000);
    const q=!lost&&!w&&!issue?forecast(s,e,l):null;
    return `<article class="duty-captain"><div class="bond-contact">${c?avatar(c,64,42):''}
      <div><b>${esc(e.ship.name)}</b><small>${esc(c?.name??'No captain')} · ${systemById[e.ship.location].short}</small></div></div>
      <small>${s.fleetView(e).getCargoCapacity()} cargo · ${gt(crewPay(s,e)+wages(e.ship))} daily crew wages · ${Math.round(e.ship.integrity)}% hull</small>
      ${q?`<small>${q.cycle} days · ${gt(q.stock)} stock · ${gt(q.fuel)} round-trip fuel · ${gt(q.wages+q.berth)} pay and berth</small>
        <b class="${q.margin<0?'loss':'gain'}">${q.margin<0?'Needs '+gt(-q.margin)+' on return':'Empty return margin '+gt(q.margin)}</b>
        <small>At current prices before repairs, tolls, extra stores or delays. Return work can dry up.</small>`:''}
      ${!issue&&!w&&e.crew.length<e.ship.minCrew?'<small>Set a hiring allowance to fill the vacant watch.</small>':''}
      ${issue?'<small>'+esc(issue)+'</small>':''}
      ${w?cmd('release',e.id,w.stop?'Release pending':e.ship.travelPlan?'Release on arrival':'Release ship',!!w.cover||w.stop&&!s.accords.order&&!!e.ship.travelPlan):cmd(lost?'redeploy':'assign',e.id,lost?'Assign to replacement work':'Assign captain',issue)}
      </article>`;
  }
  const e=w&&s.getFleetShip(w.entry);
  if(w&&e)return `<div class="duty-layout" id="duty-current">
    <div>${w.recovery?replacementPanel(s,w,e,cmd,esc):advice(s,w,cmd,esc)+coverage(s,w,e,cmd,esc,details)}${account(w,esc)}${ship(e)}</div><div>${settings}</div></div>${last}`;
  return details('dispatch',lost?'HQ · Find replacement work':'Assign a captain · '+systemById[l.from].short,
    `<p>${lost?'Search from the selected ship’s current port until day '+a.lines[lost].award+'. This releases its hold. You can also sign with a different buyer.':'Send a crewed ship to either end of the lane. Assignment releases its hold. The captain starts next watch and will wait out paperwork challenges unless you intervene.'}</p>
    <div class="duty-layout">${settings}<div>${s.fleet.map(ship).join('')||'<p>Add a second ship or unberth the original skiff, then appoint a captain in Fleet.</p>'}
    <button data-action="goto-tab" data-arg="fleet">Open Fleet</button></div></div>`)+last;
}
