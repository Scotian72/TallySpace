import { MILL as M, STOCK_POLICIES } from '../data/resourcePlan.js';
import { ORE_FIELDS } from '../data/mining.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';

const short=id=>systemById[id].short;
function control(action,arg,label,disabled,reason='') {
  return `<button class="btn-secondary btn-small" type="button" data-action="${action}" data-arg="${arg}" ${disabled?'disabled':''} ${reason?'title="'+reason+'"':''}>${label}</button>`;
}
export function millCard(s,r,esc,hq=false) {
  const {id,w,port,available,best}=r;
  const cmd=(key,label,value='',issue='')=>control('mining',key+'|'+id+'|'+value,label,s.guard()||issue,esc(issue));
  const issue=r.choices[0].issue;
  return `<details class="material-card" ${hq?'id="hq-works-'+id+'" tabindex="-1"':''}>
    <summary>${hq?esc(ORE_FIELDS[id].name):'Contract mill'} · ${r.depot} ore · ${available} metals free ${w?.pending?'· next batch day '+w.due:''}</summary>
    <p>${esc(short(port))} · ${r.uncut} uncut · ${r.sold} sold · ${r.lost} lost · ${r.used} processed or committed</p>
    <p>${M.ore} ore + ${money(M.fee)} → ${M.metal} metals every ${M.days} days. Orders are prepaid and final. No carrier included.</p>
    <p class="subtext">${best?'Sell '+M.ore+' ore at '+esc(short(best.port))+' for '+money(best.total)+' gross today.':'No buyer can take a batch today.'}
      ${r.replacement===null?'Local metal stock cannot replace a batch.':'Buying '+M.metal+' metals here costs '+money(r.replacement)+'.'}
      Prices exclude transport and may change.</p>
    ${r.advantage!=null?`<p>${r.advantage>=0?'Processing saves ':'Selling and buying back saves '}${money(Math.abs(r.advantage))} before hauling. ${r.advantage<0?'Process if you need the stock or avoiding the sales run is worth more.':''}</p>`:''}
    <div class="controls">${r.choices.map(x=>cmd('mill','Process '+x.lots*M.ore+' · '+money(x.fee)+' · by day '+x.due,x.lots,x.issue)).join('')}</div>
    ${issue?`<p class="subtext">${esc(issue)}</p>`:''}
    ${r.nextMill?`<p>Next cut · up to ${r.nextMill*M.ore} ore · authorized up to ${money(r.nextMill*M.fee)}.
      ${cmd('next-mill','Cancel next cut request','clear')}</p>`:r.uncut&&!w?.pending?`<details>
      <summary>Process the next cut</summary><p>Once only. HQ pays for whole batches available after the next shift, before the miner loads. A cash shortage cancels the request. Your protected balance stays intact.</p>
      <div class="controls">${M.lots.map(n=>cmd('next-mill','Up to '+n*M.ore+' ore · '+money(n*M.fee),n,(w?.stock??0)+n*M.metal>M.storage?'Storage full':'')).join('')}</div></details>`:''}
    ${w?`<p>${w.stock}/${M.storage} in storage · ${w.stock-available} committed · ${w.pending} pending · ${w.shipped} shipped · ${w.collected} collected · ${money(r.fees)} paid</p>`:''}
    ${r.pickup?cmd('metal-pickup','Collect '+r.pickup+' metals'):available?'<p>Dock here with cargo space to collect between jobs.</p>':''}
    ${r.destinations.length?`<h5>Send company stock</h5><p>Choose delivery only or allow a paid return. Award here in HQ or from the Bridge freight network.</p>
    <div class="controls">${r.destinations.map(x=>control('mill-freight',[id,port,x.to,x.units].join('|'),esc(short(x.to))+(x.units?' · post '+x.units+' metals':' · no room or route'),s.guard()||!x.units)+
      (x.units?control('mill-freight',[id,port,x.to,x.units,'return'].join('|'),esc(short(x.to))+' · post '+x.units+' + paid return',s.guard()):'')).join('')}</div>`:''}
    <p>Claim cash flow ${signed(r.direct)} · Including side jobs and standby ${signed(r.net)}. Unsold stock carries no income.</p>
  </details>`;
}

export function careerCard(s,id,h,options,esc) {
  const {moves,idle,stored,clear,breakEven,activation,yardHere,loaded,held}=options;
  const cmd=(key,label,value='',locked=false)=>control('mining',key+'|'+id+'|'+value,label,s.guard()||locked);
  return `${loaded.length?`<p>Current bids for ore aboard, before travel</p>
    <div class="controls">${loaded.map(q=>cmd('buyer',esc(short(q.port))+' · '+q.units+' for '+money(q.total),q.port,q.port===h.destination)).join('')}</div>`:''}
    ${h.ready?`<p>Cutting shift due day ${h.ready}.</p>`:''}
    ${held?`<p class="warning">Held ${held} day(s) · estimated next week at berth ${money(7*idle)}</p>`:''}
    ${h.next?`<p>After last load → ${esc(ORE_FIELDS[h.next].name)} ${cmd('queue-claim','Clear next claim','clear')}</p>`:''}
    <details class="material-card" id="hq-duty-${id}"><summary>Change duty · ${moves.length} other claims</summary>
      <p>At the current port, pay and berth cost ${money(idle)}/day. Laid up ${money(stored)}/day. Crew stay on payroll.</p>
      <p>Reactivation ${money(activation)}${breakEven?' · recovers its cost after '+breakEven+' days in storage.':'. No berth savings here.'}
      ${yardHere?'':'Move to a shipyard for storage.'}</p>
      <div class="controls">${cmd('resume-work','Release to ordinary work','',!clear)}${cmd('store-miner','Release and lay up','',!clear||!yardHere)}</div>
      <p class="subtext">Changing duty releases the dedicated escort to hold. Moving claims keeps the escort and captain limits. Each claim keeps its own books.</p>
      ${moves.map(m=>`<p><strong>${esc(ORE_FIELDS[m.to].name)}</strong> · ${m.remaining} uncut · ${m.stock} stored</p>
        <p>${m.best?'Best eligible estimate '+esc(short(m.best.port))+' · '+signed(m.best.daily)+'/day.':'No eligible estimate.'}
          ${esc(m.blocker??'')} New assignment starts with ${esc(short(ORE_FIELDS[m.to].refinery))}.</p>
        <div class="controls">${cmd('move-claim','Move now',m.to,m.blocker)}${cmd('queue-claim','After final load',m.to,h.next===m.to)}</div>`).join('')}
    </details>`;
}

function haulCard(s,t,esc,funds,transfers) {
  const quote=(key,id,name,days,trip,landing,held=0)=>{
    const net=trip.sale-trip.commission-trip.cost;
    const topUp=Math.max(0,held-funds);
    return `<div class="haul-quote"><strong>${esc(name)} · ${days} days · ${money(trip.cost)}</strong>
      ${landing?`<p>Estimated delivery day ${landing.day} · ${landing.firstGap?`<strong class="warning">Food gap day ${landing.firstGap}. Send food first.</strong>`:landing.stock+' food remaining at orbit'}</p>`:''}
      <p>${trip.sale?'Potential return '+esc(trip.cargo)+' · after commission and transport '+signed(net):'No paid return quoted.'}
      ${trip.blocker?esc(trip.blocker):''}</p>
      ${held?'Escrow '+money(held)+' · ':''}
      ${control('frontier-freight',[key,t.id,id].join('|'),key==='own'?'Send '+esc(name):'Hire '+esc(name),s.guard()||topUp)}
      ${topUp?'Add '+money(topUp)+' to freight funds.':''}</div>`;
  };
  return `<details class="material-card" id="hq-mill-order-${t.id}"><summary>Order ${t.id} · ${esc(ORE_FIELDS[t.mill].name)} → ${esc(short(t.to))} · ${t.units} metals · ${t.phase==='open'?'Awaiting award':esc(t.phase)}</summary>
    <p>Due day ${t.due} · ${t.returnEnabled?'Seek paid return':'Delivery only'} · processing paid separately.</p>
    ${t.phase==='open'?'<small>Food estimates cover the orbital watch and scheduled deliveries. Surface use, production and delays can change the result.</small>':''}
    ${t.phase==='open'?`
      ${t.blocker?`<p class="warning">${esc(t.blocker)}</p>`:''}
      <p>Freight account ${money(funds)} ${t.bids.length?'':'· No outside bids yet.'}</p>
      <div class="controls">${transfers.map(n=>control('frontier-freight','fund|'+n,'Transfer '+money(n),s.guard())).join('')}</div>
      ${t.bids.map(b=>quote('award',b.id,b.carrier,b.days,b.trip,b.landing,b.escrow)).join('')}
      ${t.own?.length?`<details><summary>Company ships · includes repositioning and return</summary>
        ${t.own.map(b=>b.blocker?`<p>${esc(b.name)} · ${esc(b.blocker)}</p>`:quote('own',b.id,b.name,b.days,b.trip,b.landing)).join('')}</details>`:''}
      ${control('frontier-freight','cancel|'+t.id,'Cancel posting',s.guard())}
    `:`<p>${esc(t.carrier)} · ${t.cargo} aboard · ${t.delivered} delivered · ${money(t.spent)} spent · ${money(t.escrow)} held.
        ${t.eta>s.day?'Next leg day '+t.eta:''} ${esc(t.note??'')}</p>`}
  </details>`;
}

export function resourcePanel(s,v,esc) {
  if (!v.claims.length && !v.sites.length) return '';
  return `<section id="hq-materials" class="panel" tabindex="-1"><h3>Company materials</h3>
    <p>${v.available} metals ready · ${v.queued} in production · ${v.orders.length} mill freight order${v.orders.length===1?'':'s'}</p>
    ${v.orders.map(t=>haulCard(s,t,esc,s.frontierFreight.cash,v.funds)).join('')}
    ${v.receipts.length?`<details class="material-card"><summary>Recent mill shipments</summary>
      ${v.receipts.map(t=>`<p>Order ${t.id} · ${esc(short(t.to))} · ${esc(t.result)} · ${t.delivered}/${t.units} delivered · ${money(t.spent)} spent · ${money(t.earned)} return sales${t.delivered?' · '+money(Math.ceil(t.spent/t.delivered))+' transport per delivered metal':''}</p>`).join('')}</details>`:''}
    ${v.sites.map(p=>`<details id="hq-stock-${p.port}" class="material-card" tabindex="-1">
      <summary>${esc(short(p.port))} · ${p.online?'Online':'Standby'} · ${p.gaps.length} reserve gap${p.gaps.length===1?'':'s'}</summary>
      <p>${p.settlers} settlers · ${money(p.arrears)} overdue ${p.opened?'· '+p.integrity+'% integrity':''}</p>
      ${p.incidents.map(i=>`<p class="warning">${esc(i.label)} · due day ${i.due} · ${esc(i.reason??'Ready to respond')}</p>`).join('')}
      ${p.opened?`<p>${esc(STOCK_POLICIES[p.policy].label)} · Reserves limit new exports. Repairs and existing loads take priority.</p>
      <div class="controls">${Object.entries(STOCK_POLICIES).map(([k,item])=>control('frontier-outpost','stock-policy|'+p.port+':'+k,item.label,s.guard()||p.policy===k)).join('')}</div>
      <p>${p.parts} finished parts above shop reserve · ${p.ore} ore above foundry reserve ${p.foundryShort?'· need '+p.foundryShort+' more ore':''}</p>`:''}
      <div class="stock-grid">${p.lines.map(l=>`<div><strong>${l.good} · ${l.have}/${l.cap}</strong>
        <span>${p.count?'Target '+l.floor+' · ':''}${l.inbound} inbound</span>
        ${l.next?`<span>Next ${l.next.units} day ${l.next.day}</span>`:''}
        ${l.gap?`<strong class="warning">Short ${l.gap}</strong>`:''}</div>`).join('')}</div>
      ${p.machines.map(m=>`<p><strong>${esc(m.label)}</strong> · ${m.running?'scheduled day '+Math.max(s.day,m.next):'paused'} · ${m.available} possible batch${m.available===1?'':'es'}</p>
      <p>${Object.entries(m.inputs).map(([k,n])=>n+' '+k).join(' + ')} → ${m.units} ${m.good} / ${m.cycle} days.
      ${esc(m.blocker??'')} ${m.short.length?'Next batch needs '+m.short.map(x=>x.units+' '+x.good).join(', ')+'.':''}</p>`).join('')}
      ${p.machines.length?'<small>Each estimate uses current stock. Workshops share water and supplies.</small>':''}
      <div class="controls">${control('hq-colony-operations',p.port,'Manage site and freight',s.guard())}</div>
    </details>`).join('')}
    ${v.claims.map(row=>millCard(s,row,esc,true)).join('')}
  </section>`;
}
