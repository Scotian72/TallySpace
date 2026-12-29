import { RECIPES, MESS_PACKS } from '../data/processing.js';
import { buyers, planBatch, recipe, mealQuotes } from '../engine/Processing.js';
import { quote, buyBlocker } from '../engine/Trade.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';

export function pantryLine(ship,day) {
  const p=ship.pantry;
  if (!p) return '';
  return `<p class="subtext">Galley · ${p.units} ${MESS_PACKS[p.kind].name} · ${p.until<day?'expired':'through day '+p.until}</p>`;
}

function buyerLines(s,p,ready,esc) {
  const r=recipe(p.kind,p.lots);
  const options=buyers(s,p).map(job=>{
    const q=s.getContractQuote(job);
    const net=q.margin-p.basis-r.fee-p.waitCost;
    const home=net-s.emptyReturnCost(job,q);
    const alternative=ready && s.recommendLead(job);
    const backup=q.outcomes.relief;
    const blocked=ready && (q.blocker || s.guard()?.message);
    return {net,html:`<div class="mill-bid">
      <div><strong>${esc(systemById[job.destination].short)}</strong> · ${q.days}d · ${q.chance}% · ${money(job.payout)} full pay
        <small>${money(q.directCost)} outbound · ${money(q.outcomes.partial)} for partial · zero on failure (${q.outcomes.failureChance}%)</small>
        <small>${esc(q.actor)} leads${backup!==undefined?' · Relief '+(backup?esc(backup):'uncovered'):''} · ${signed(Math.round(net/(r.days+q.days)))}/day est.</small></div>
      <div>One way <strong class="${net>=0?'good':'bad'}">${signed(net)}</strong>
      <br>Back empty <strong class="${home>=0?'good':'bad'}">${signed(home)}</strong></div>
      ${ready ? blocked?`<small>${esc(blocked)}</small>`:`<button class="btn-primary" data-action="accept" data-arg="${esc(job.id)}">Load and depart</button>
        ${alternative.name?`<button class="btn-secondary" data-action="accept" data-arg="${esc(job.id)}|${esc(encodeURIComponent(alternative.name))}">Send with ${esc(alternative.name)} · ${alternative.chance}%</button>`:''}`:''}
    </div>`};
  });
  return options.sort((a,b)=>b.net-a.net).map(x=>x.html).join('') || '<p class="warning">No nearby buyer has room for this load. Check again later.</p>';
}

function batch(s,kind,lots,esc) {
  const {r,skill,hand,order:p,issue,basis}=planBatch(s,kind,lots);
  const missing=hand?0:Math.max(0,r.input-(s.market.hold[kind]?.qty??0));
  const canBuy=missing && !buyBlocker(s,kind,missing);
  const cost=missing?quote(s,p.port,kind,missing,'buy').total:0;
  const estimate=basis??((s.market.hold[kind]?.cost??0)+cost);
  return `<article>
    <h4>${r.input} ${hand?'concentrate':kind} → ${r.output+p.bonus*lots} ${r.name}</h4>
    <p>${esc(p.lead)} · ${skill} production skill · +${p.bonus*lots} units</p>
    <small>${money(estimate)} ${hand?'forgone bid':'materials'} + ${money(r.fee)} fee + ${money(p.waitCost)} for ${r.days} days at berth</small>
    ${(!hand || basis!==null) ? buyerLines(s,{...p,basis:estimate},false,esc) : ''}
    ${issue?'<small>'+esc(issue)+'</small>':''}
    ${canBuy?`<button class="btn-secondary" data-action="trade-buy" data-arg="${kind}|${missing}">Buy ${missing} ${kind} · ${money(cost)}</button>`:''}
    <button class="btn-secondary" data-action="processor" data-arg="start|${kind}|${lots}" ${issue?'disabled':''}>Process · ${money(r.fee)}</button>
  </article>`;
}

function order(s,p,esc) {
  const r=recipe(p.kind,p.lots), day=p.start+r.days;
  const local=s.ship.location===p.port && !s.ship.travelPlan;
  return `<div class="mill-order">
    <h4>${esc(systemById[p.port].short)} · ${r.output+p.bonus*p.lots} ${r.name}</h4>
    <p>${esc(p.lead)} · ${money(p.basis)} materials · ${money(r.fee)} processing · ${money(p.waitCost)} planned berth and payroll</p>
    <strong>${day>s.day?'Ready day '+day:'Ready for pickup'}</strong>
    ${local?buyerLines(s,p,day<=s.day,esc):'<p>Return to the processor for bids.</p>'}
    <details><summary>Give up this batch</summary>
    <button class="btn-ghost" data-action="processor" data-arg="discard|${p.start}">Forfeit materials and fee</button></details>
  </div>`;
}

export function processingPanel(s,esc,opened) {
  const {order:p,history}=s.processing;
  const docked=!s.ship.travelPlan && !s.currentSystem.wild && !s.comeback?.ashore;
  const opts=[['flagship',s.ship],...s.fleet.filter(e=>e.ship.location===s.ship.location&&!e.ship.travelPlan).map(e=>[e.id,e.ship])];
  return `<section class="panel mill-desk" aria-label="Processing and galley">
    <h3>Processing and galley</h3>
    <p class="subtext">Use claim metal, assayed ore or goods from the hold. Every delivery competes with local freight for regional funds. Buyers and prices can change until launch.</p>
    ${p?order(s,p,esc):docked?Object.keys(RECIPES).map(kind=>`<details id="mill-${kind}" ${opened('mill-'+kind)?'open':''}>
      <summary>${RECIPES[kind].name} · ${s.market.hold[kind]?.qty??0} ${kind} aboard${kind==='ore' && s.mining.hand?.cargo?' · '+s.mining.hand.cargo+' concentrate':''}</summary>
      <div class="mill-grid">${[1,3].map(n=>batch(s,kind,n,esc)).join('')}</div>
      </details>`).join(''):'<p>Dock to book a batch.</p>'}
    <small>Estimates include materials, processing, named crew pay and dock fees while you wait. Back empty includes the return flight and topping up both ways at today’s prices. Financing, other ships, delays and repairs are extra.</small>
    ${pantryLine(s.ship,s.day)}
    ${docked?`<details id="mill-mess" ${opened('mill-mess')?'open':''}><summary>Pack 10 food for a ship</summary>
      <p>One pack per four named crew per travel day. Full servings give the listed benefit. Packs cover food on long legs and supplement short trips. Water and bulk watch stores are separate.</p>
      ${opts.map(([id,ship])=>`<div class="galley-offer"><strong>${esc(ship.name)}</strong>${pantryLine(ship,s.day)}
        ${mealQuotes(s,ship).map(q=>`<div class="mill-bid"><div>${q.name} · ${q.days}d<small>${q.effect}</small></div>
        <button class="btn-secondary" data-action="processor" data-arg="pack|${q.kind}|${esc(id)}" ${q.issue?'disabled':''}>Pack · ${money(q.fee)}</button></div>`).join('')}
        <small>${esc(mealQuotes(s,ship)[0].issue||'Packing fee only. Uses your food.')}</small></div>`).join('')}
      </details>`:''}
    ${history.length?`<details><summary>Batch ledger</summary>${history.map(x=>'<p>'+esc(x)+'</p>').join('')}</details>`:''}
  </section>`;
}
