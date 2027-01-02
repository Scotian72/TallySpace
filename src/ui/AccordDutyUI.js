import {coverage} from './SupplyCoverUI.js';
import {reserveFor,lostLane,recoveryView,recoveryNet,blocker,forecast,expenses,net,replacement,review,alternative} from '../engine/AccordDuty.js';
import {wages} from '../engine/ShipCompanies.js';
import {crewPay,reliefQuote} from '../engine/Fleet.js';
import {GOODS} from '../data/trade.js';
import {ACCORDS} from '../data/accords.js';
import {COMPANY_BY_ID as firms} from '../data/companies.js';
import {systemById} from '../data/systems.js';
import {formatTallies as gt} from '../currency.js';
import {stamp} from './PixelStamps.js';
import {avatar} from './art.js';

// Draft edits only. Do not change risk, spending or automatic authority.
const samples={
  fill:{label:'Fill spare space',hint:'Reserve a return when possible. Load public shortages ahead of ordinary extras.',terms:{search:'flex',extra:true,topUp:true}},
  strict:{label:'Return required',hint:'Wait for a funded return. This can cost a pickup. Leave spare space clear.',terms:{search:'secure',extra:false,topUp:false}},
  open:{label:'Compare local work',hint:'Include civilian and depot work. Rank by net per day. A one-way job may finish away from home.',terms:{depots:true,civilian:true,pairMode:'best',emptySafe:false}},
  paired:{label:'Round trips only',hint:'Require a positive paired trip and stay at this port while waiting.',terms:{depots:true,civilian:true,pairMode:'require',emptySafe:false,moveAfter:'0'}}
};
function shortcuts(ids){
  return '<div class="duty-samples">'+ids.map(id=>'<button type="button" data-action="order-sample" data-arg="'+id+'">'+samples[id].label+'</button>').join('')+'</div><span class="duty-draft" role="status"></span>';
}
export function previewOrders(target,id){
  const panel=target.closest('.duty-terms');
  if(!panel||!Object.hasOwn(samples,id))return;
  const sample=samples[id];
  for(const [key,value] of Object.entries(sample.terms)){
    const field=panel.querySelector('#duty-'+key);
    if(field)field[typeof value==='boolean'?'checked':'value']=value;
  }
  target.parentElement.nextElementSibling.textContent='Draft · '+sample.hint+' '+(panel.querySelector('[data-arg^="budget|"]')?'Save limits to apply.':'Assign a captain to apply.');
  orderConflicts(panel);
}
export function orderConflicts(panel){
  const field=name=>panel.querySelector('#duty-'+name);
  const messages=[];
  const mode=field('fallback');
  panel.querySelector('[data-order-mode]').textContent=mode.selectedOptions[0].textContent;
  if(field('topUp')?.checked&&!field('extra')?.checked)messages.push('Enable spare outbound space to carry depot extras.');
  if(+field('payback').value&&(!field('hireOnJob').checked||!+field('hiring').valueAsNumber))
    messages.push('The pay test needs a hiring budget and “Wait for a qualifying job”.');
  if(+field('moveAfter').value){
    if(!+field('moveCap').valueAsNumber)messages.push('A zero relocation limit prevents moving.');
    if(field('pairMode').value==='require'||field('emptySafe').checked)messages.push('Return restrictions block empty moves.');
  }
  if(field('fallback').value==='hold')messages.push('HQ will pause the replacement search.');
  if(+field('floor').value<5000)messages.push('At least 5,000 GT stays protected.');
  panel.querySelector('[data-order-conflicts]').textContent=messages.join(' ');
}

function reservation(p,title){
  return `<div class="duty-pair"><b>${stamp(p.good)}${title} · ${gt(p.fee)}</b>
    <div>${systemById[p.from].short} → ${systemById[p.to].short}</div>
    <small>${p.qty} ${GOODS[p.good].short} · deliver by day ${p.due}. The depot pays on timely delivery.</small></div>`;
}
function depot(c){
  return c.depot?'<small>'+stamp(c.depot.good)+'Depot · '+c.depot.qty+' '+GOODS[c.depot.good].short+' · buyer funds '+gt(c.depot.cost)+' of stock. Partial success delivers half.</small>':'';
}
function hiringPreview(s,w,e,esc){
  if(!w?.hiring||w.cover||w.stop||e.crew.length>=e.ship.minCrew||e.ship.travelPlan)return '';
  const q=reliefQuote(s,e,w,reserveFor(s,w));
  if(!q)return '';
  if(typeof q==='string')return '<small>'+esc(q)+'</small>';
  const problem=s.fleetView(e).captainRepair(35,0,[])?'Safety repairs take priority.':q.reason;
  return `<details class="watch-bids"><summary>Local shortlist · ${q.chosen.length} · ${gt(q.commit)} of allowance</summary>
    ${q.chosen.map(({hand,bonus})=>'<div class="bond-contact">'+avatar(hand,64,42)+'<div><b>'+esc(hand.name)+'</b><small>'+esc(hand.archetype)+' · '+gt(bonus)+'/day</small></div></div>').join('')}
    <small>Signing ${gt(q.signing)} now · ${gt(28*q.signing)} in wages over 28 days. Wages continue afterward.</small>
    <small>${esc(problem||'Within current limits. Captain checks availability before hiring.')}</small>
  </details>`;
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
    ${w.moveAfter?`<small>${r.idle} days without an eligible job · ${r.moves} moves · ${gt(r.moveSpent)} of ${gt(w.moveCap)} relocation allowance used</small>`:''}
    ${q.relocation?`<article class="duty-captain">
      <strong>Move to ${systemById[q.relocation.to].short} · ${q.relocation.plan.days}d</strong>
      <small>Empty trip · ${gt(q.relocation.plan.cost)} to launch · ${gt(q.relocation.charge)} against the limit.</small>
      <p>Today’s ${q.relocation.bid.contract.type} bid could leave ${gt(q.relocation.net)} after the move. The job may be gone by arrival.</p>
      ${cmd('move',w.entry+'|'+q.relocation.key,'Authorize empty move')}
    </article>`:''}
    ${w.pair?reservation(w.pair,w.pair.loaded?'Returning':'Return reserved'):''}
    ${job?`<h3>${stamp(job.contract.type)}${job.contract.type} → ${systemById[job.plan.to].short}</h3>
      <small>${esc(firms[job.contract.companyId]?.name??'Public board')} · ${job.days} days · ${job.chance}% success</small>
      <div class="accord-total">
        <span>Full pay <b>${gt(job.payout)}</b></span>
        <span>Cash to depart <b>${gt(job.plan.cost)}</b></span>
        <span>Departure watch & berth <b>−${gt(job.castOff)}</b></span>
        <span>Expected one way <b>${gt(job.outward)}</b></span>
        <span>Time committed <b>${job.busy} days</b></span>
        <span class="${job.daily>0?'gain':'loss'}">Expected per day <b>${gt(job.daily)}</b></span>
        <span>If returning empty <b>${gt(job.margin)}</b></span>
        ${job.pair?'<span>Expected round trip <b>'+gt(job.pairedNet)+'</b></span>':''}
      </div>
      ${depot(job.contract)}
      ${job.pair?reservation(job.pair,'Available return'):''}
      <small>Today’s quote. Damage and delays can cost more. ${job.pair?'Both legs commit together.':'No return is booked.'}</small>
      ${cmd('book',w.entry+'|'+job.key,job.pair?'Book both legs and launch':'Accept and launch now')}
      ${q.choices.length>1?`<details id="duty-alternatives"><summary>Compare ${q.choices.length-1} other ${q.choices.length===2?'offer':'offers'}</summary>
      ${q.choices.slice(1).map(x=>`<article class="duty-captain">
        <b>${stamp(x.contract.type)}${x.contract.type} → ${systemById[x.plan.to].short}</b>
        <small>${esc(firms[x.contract.companyId]?.name??'Public board')} · ${x.chance}% success · ${gt(x.plan.cost)} to launch</small>
        <strong>${gt(x.daily)}/day · ${gt(x.expected)} over ${x.busy} days</strong>
        <small>Full pay ${gt(x.payout)} · empty return ${gt(x.margin)}</small>
        ${depot(x.contract)}${x.pair?reservation(x.pair,'Available return'):'<small>Ends at destination. No paid return.</small>'}
        ${cmd('book',w.entry+'|'+x.key,x.pair?'Book this pair':'Launch one way')}</article>`).join('')}
      </details>`:''}`:`<p>${esc(q.issue)}</p>`}
    ${q.excluded.length?`<details class="watch-bids"><summary>Why ${q.excluded.reduce((n,row)=>n+row[1],0)} bids fell through</summary>
      ${q.excluded.map(([label,count])=>'<small>'+count+' × '+esc(label)+'</small>').join('')}
      <small>Counts show the first blocker on each offer at this port today. Check Fleet orders as well as the captain’s limits.</small>
    </details>`:''}
    ${!current&&!job&&!w.pair&&r.until>s.day?'<small>Holding another '+Math.min(7,r.until-s.day)+' days here would cost '+gt(q.daily*Math.min(7,r.until-s.day))+' at current pay and berth rates.</small>':''}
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
    ${w.depotLoads?'<small>Public depots · '+w.depotLoads+' jobs · '+w.depotUnits+' units delivered · '+gt(w.depotIncome)+' included in income.</small>':''}
    ${w.hires?'<div class="cover-receipt"><b>Replacement hires · '+w.hires+'</b><small>'+gt(w.signing)+' signing bonuses in other costs. Wages included in payroll.</small>'+esc(w.lastHire)+'</div>':''}
    ${w.lastCover?'<div class="cover-receipt"><b>Last cover</b>'+esc(w.lastCover)+'<small>Delivered under cover · '+w.relieved+' owned, '+w.hired+' hired</small></div>':''}
    <small>${w.cycles} round trips · ${w.empty} empty ${w.empty===1?'leg':'legs'} · ${w.missed} missed ${w.missed===1?'order':'orders'}. Spent ${gt(expenses(w))} including idle days. Fuel shortfall valued at the ${w.recovery?'last':'pickup'} port. Excludes loans and company overhead.</small></section>`;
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
          <div class="accord-total">${row('Expected one-way net',a.outward)}${row('If returning empty',a.margin)}</div>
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
    <small>Zero disables hiring. Each vacancy uses a signing bonus plus 28 days of pay. Wages continue afterward. Manual staffing and approval-only orders block hiring.</small>
    ${w&&s.getFleetShip(w.entry)?hiringPreview(s,w,s.getFleetShip(w.entry),esc):''}
    ${w?'<small>'+gt(w.hireUsed)+' committed · '+gt(Math.max(0,w.hiring-w.hireUsed))+' unused through day '+(w.window+27)+'</small>':''}
    ${w?.recovery||lost?'':`<h3>${stamp(l.good)}Regular supply lane</h3>${shortcuts(['fill','strict'])}<label>Return freight<select id="duty-search"><option value="yes">Seek at arrival</option><option value="flex" ${w?.flexReturn?'selected':''}>Reserve if available</option><option value="secure" ${w?.secure&&!w.flexReturn?'selected':''}>Reserve first</option><option value="no" ${w&&!w.search?'selected':''}>Return empty</option></select></label>
    <small>${stamp(l.returnGood)}Return cargo · ${GOODS[l.returnGood].short} back to ${systemById[l.from].short} when funded.</small>
    <small>Reserve if available keeps the pickup and seeks work on arrival if necessary. Reserve first waits and can cost you a pickup. Applies to your regular ship.</small>
    <label>Fill spare outbound space<input type="checkbox" id="duty-extra" ${w?.extra?'checked':''}></label>
    <label>Prefer public shortages in spare space<input type="checkbox" id="duty-topUp" ${w?.topUp?'checked':''}></label>
    <small>One extra job to the same port, after loading the buyer’s lot. The depot gets first pick if enabled. Damage and reputation losses are possible. Fleet freight rules apply.</small>`}
    <details class="duty-secondary" ${w?.recovery||lost?'open':''}>
    <summary>${stamp('route')}${w?.recovery||lost?'Replacement limits':'If the buyer leaves'} · <span data-order-mode>${w?.fallback==='auto'?'Book within limits':w?.fallback==='hold'?'Hold position':'Ask me first'}</span></summary>
    <small>Try a draft below. Budgets, risk limits and HQ authority stay unchanged.</small>
    ${shortcuts(['open','paired'])}
    <label>HQ orders<select id="duty-fallback">
      <option value="review">Ask me first</option>
      <option value="auto" ${w?.fallback==='auto'?'selected':''}>Book within limits</option>
      <option value="hold" ${w?.fallback==='hold'?'selected':''}>Hold position</option>
    </select></label>
    ${input('Minimum one-way net before berth','minimum',w?.minimum??0)}
    ${input('Minimum GT per day','dayFloor',w?.dayFloor??0)}
    <small>Daily net includes departure wages and berth. Zero disables this floor. A one-way job ends at destination.</small>
    ${input('Minimum success %','odds',w?.odds??65,100)}
    <label>Include public depot shortages<input type="checkbox" id="duty-depots" ${w?.depots?'checked':''}></label>
    <small>Local depots pay a fixed freight fee. The buyer funds stock, your ship risks damage and lost pay.</small>
    <label>Also allow passengers, surveys and scouting<input type="checkbox" id="duty-civilian" ${w?.civilian?'checked':''}></label>
    <label>Wait for a qualifying job before hiring<input type="checkbox" id="duty-hireOnJob" ${w?.hireOnJob?'checked':''}></label>
    <small>During a replacement search, check the proposed crew against a live job before hiring. Already booked returns take priority.</small>
    <label>New pay covered by first job<select id="duty-payback">
      <option value="0">No pay test</option>
      ${[7,14,28].map(n=>'<option value="'+n+'" '+(w?.payback===n?'selected':'')+'>Signing + '+n+' days</option>').join('')}
    </select></label>
    <small>Applies when waiting to hire for a qualifying job. Estimates include wages while flying. A failed job still costs pay.</small>
    <label>Paid return<select id="duty-pairMode">
      <option value="off">One way</option>
      <option value="best" ${w?.pairMode==='best'?'selected':''}>Best net per day</option>
      <option value="prefer" ${w?.pairMode==='prefer'?'selected':''}>Prefer pairs</option>
      <option value="require" ${w?.pairMode==='require'?'selected':''}>Require a pair</option>
    </select></label>
    <small>Best net compares both itineraries by day. Pairs reserve cargo and payment before launch. Require waits for a profitable round trip. Prefer allows a one-way job if none qualifies.</small>
    <label>Consider moving after<select id="duty-moveAfter">
      <option value="0">Stay at this port</option>${[3,7,14].map(n=>'<option value="'+n+'" '+(w?.moveAfter===n?'selected':'')+'>'+n+' idle days</option>').join('')}
    </select></label>
    ${input('Relocation limit per search','moveCap',w?.moveCap??0)}
    <small>Both controls must be set. When out of work, consider an empty hop to a local port with security 45+ and a bid that covers the trip. Jobs can disappear. Counts the higher of launch cash and estimated trip cost. Requiring a pair or coverage for an empty return prevents relocation.</small>
    <label>Also cover an empty return<input type="checkbox" id="duty-emptySafe" ${w?.emptySafe?'checked':''}></label>
    <small>The empty-return check applies even if a paired job is available. Until the original term ends, seek local freight and urgent deliveries at each port. Fleet risk and authority still apply. The captain can finish away from home.</small>
    </details>
    <details class="duty-secondary"><summary>${stamp('cash')}Spending and repair rules</summary>
    <small>Enter 0–100,000 GT for each spending limit and up to 10 million GT for cash held back. Departure covers cargo, fuel, provisions and tolls. Fleet daily limits still apply. The captain protects at least 5,000 GT, HQ reserves and overdue pay. Payroll, berth fees and emergencies continue.</small>
    <small>Repairs target hull, reactor, engines and life support. The ship waits for funds below 35%. Return jobs need a funded buyer and space. Fleet’s no-freight order takes priority.</small>
    </details>
    <div class="duty-draft" role="status" data-order-conflicts></div>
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
