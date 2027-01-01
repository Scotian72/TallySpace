import { investment, freightChoices } from '../engine/CapitalPlan.js';
import { CHARTER_FEE } from '../engine/FrontierFreight.js';
import { COMPANY_BY_ID } from '../data/companies.js';
import { deskTerms } from '../engine/SpecialistWork.js';
import { REGIONS, GATE_RULES } from '../data/regions.js';
import { systemById } from '../data/systems.js';
import { formatTallies as gt, formatSignedTallies as signed } from '../currency.js';

export function specialistMarket(s,kind,esc){
  const a=s.specialistWork.accounts[s.region+'/'+kind];
  const terms=a && deskTerms(s,kind,a);
  if(!terms || (!terms.active && !terms.rival && !terms.cut))return '';
  const permit=s.hasGateLicence(),blocker=s.getLicenceBlocker();
  return `<article class="yard-compare__quote">
    <strong>${esc(REGIONS[s.region].name)} · ${a.completed} commissions completed</strong>
    <p>Current pressure on short jobs · −${terms.discount}%. ${terms.rival?esc(terms.rival)+' won a recent order. ':''}${terms.cut?'Credit is tight. ':''}
      ${kind==='salvager'&&terms.rival&&terms.active>=12&&a.rivalWins%3===0?'The rival secured the cleared scrap claim. Check unsecured leads or change regions. ':''}
      Each six days away restores one recent opportunity. Older repeat-client and backlog adjustments remain.</p>
    ${permit?'<small>Check other regions on the map. Each office has its own order book. Allow for gate tolls and the return flight.</small>':
      `<p>Other regions have fresh contracts. A fleet transit licence costs ${gt(GATE_RULES.licencePrice)} and requires ${GATE_RULES.licenceMinRep} reputation.</p>
      ${blocker?`<small>${esc(blocker)}</small>`:'<button type="button" class="btn-secondary" data-action="buy-licence">Buy transit licence · '+gt(GATE_RULES.licencePrice)+'</button>'}`}
  </article>`;
}

export function charterPanel(s,book,esc){
  const l=book.lease;
  const history=l?`<article class="yard-compare__quote">
    <strong>${l.until>s.day?'Crewed charter through day '+(l.until-1):'Last charter ended'} · ${esc(COMPANY_BY_ID[l.firm].name)}</strong>
    <p>${esc(systemById[l.from].short)} → ${esc(systemById[l.to].short)} · ${l.loads} deliveries · ${gt(l.saved)} saved in fees · ${signed(l.saved-CHARTER_FEE)} after hire</p>
    <small>Late or partial deliveries reduce savings. A booked discount survives expiry.</small></article>`:'';
  const jobs=book.active.filter(t=>t.phase==='open' && !t.blocker && t.bids?.length);
  return history+jobs.map(t=>{
    const {best,term,spot}=freightChoices(s,book,t);
    const title=!best?'Check freight funds':best.type==='lease'?'Lease for repeat loads':
      best.type==='own'?'Send your own ship':best.leased?'Use the charter':'Hire per trip';
    return `<article class="yard-compare__quote">
      <h3>${title} · order ${t.id}</h3>
      <p>${esc(t.fromName)} → ${esc(t.toName)} · ${t.units} ${esc(t.good)}</p>
      ${spot?`<strong>${esc(spot.name)} · ${signed(spot.net)} one-trip cash estimate · ${spot.days}d to deliver</strong>
      <p class="subtext">Includes materials, transport and quoted sales less commission. Internal deliveries have no sale revenue. Work and return stock may change.</p>
      ${!t.standing?`<details><summary>Review this load</summary><p>Book ${esc(spot.name)} for order ${t.id} using the current quote. This commits the ship or reserves freight cash.</p>
      <button type="button" class="btn-secondary" data-action="frontier-freight" data-arg="${spot.type}|${t.id}|${esc(spot.id)}" ${s.guard()?'disabled':''}>${spot.type==='own'?'Dispatch ship':'Award freight'}</button></details>`:''}`:''}
      ${term?`<details><summary>Compare a 28-day crewed lease · ${esc(term.name)}</summary>
        <p>Reserve one berth on this lane for ${gt(CHARTER_FEE)} up front. Save 32% on the transport fee, about ${gt(term.saving)} per full on-time load. Break even at ${term.count} loads.</p>
        <p>${term.runs} repeat loads estimated from this carrier’s last 28 days and sailing time · ${signed(term.gain)} versus hiring it each time at this quote.</p>
        <small>Nonrefundable. One company charter at a time. Charged to the regular freight fund and HQ limit. Award each load separately or let HQ handle a standing order. No guaranteed work or safe passage.</small>
        <div class="controls"><button type="button" class="btn-secondary" data-action="frontier-freight"
          data-arg="lease|${t.id}|${esc(term.id)}" ${s.guard()?'disabled':''}>Lease berth · ${gt(CHARTER_FEE)}</button></div>
      </details>`:!l || l.until<=s.day?'<small>Lease requires the fee and enough regular freight budget for the discounted first load.</small>':''}
    </article>`;
  }).join('');
}

export function capitalPanel(s,forecast,esc){
  const r=investment(s,forecast),c=r.cycle,x=r.sale;
  const markets=Object.entries(s.specialistWork.accounts).filter(([,a])=>a.rivalWins);
  const lease=s.frontierFreight.lease || s.frontierFreight.active.some(t=>t.phase==='open');
  const freight=lease?charterPanel(s,s.getFrontierFreightView(),esc):'';
  return `<section class="panel market-scan" aria-label="HQ capital review">
    <div class="panel-head"><h2>HQ · Capital review</h2><span>${esc(c.phase)}</span></div>
    <strong>${esc(r.decision)}</strong>
    ${r.fleet.count?`<p class="${r.fleet.net<0?'warning':'subtext'}">Auxiliary ships · ${r.fleet.earning} of ${r.fleet.count} ahead · ${signed(r.fleet.net)} lifetime net across current hulls. Flagship and formation receipts are separate.</p>
    ${r.fleet.review.length?`<details><summary>Two losing months · ${r.fleet.review.length} to review</summary>
      ${r.fleet.review.map(x=>`<p>${esc(x.name)} · ${signed(x.recent)} over 60 days · ${signed(x.net)} lifetime</p>`).join('')}
      <small>Check what escorts protect and suppliers deliver. Compare the cost of a new assignment with keeping the hull idle.</small></details>`:''}`:''}
    ${forecast?.stress?`<p class="${forecast.stress.cash<r.reserve?'warning':'subtext'}">After 8 idle weeks from delivery · ${signed(forecast.stress.cash)} cash purchase · ${signed(forecast.stress.financed)} financed if approved. Includes ${gt(forecast.stress.service+forecast.stress.contingency)} reserved for service and wear, back pay and any charter. No bookings assumed.</p>`:''}
    ${forecast?`<p>${esc(forecast.name)} · ${signed(r.closing)} after purchase and idle period · ${gt(r.reserve)} protected</p>
    <small>${r.margin==null?'No profitable board job available by delivery.':'Best current run with two days of delays and 25% higher fuel costs · '+signed(r.margin)+
      (r.payback?' · '+r.payback+' similar trips to recover the cash outlay. Repeat work is uncertain.':' · no payback at this rate.')}</small>`:''}
    <p class="${r.headroom<0?'warning':'subtext'}">28 days without receipts · ${signed(r.headroom)} relative to reserve after fixed bills, including ${gt(r.service)} hull service.${r.gap?' Cash runs out on day '+r.gap+'.':''}</p>
    ${c.phase==='warning'?`<p class="warning">Credit tightens on day ${c.start}. Protect wages and open orders.</p>`:
    c.cut?`<p class="warning">Credit squeeze · ${c.cut}% pressure on ore prices. Allow for lower bids through day ${c.clear-1}.</p>`:''}
    ${x?`<article><h3>Review sale · ${esc(x.name)}</h3>
      <p>${signed(x.net)} in ${x.days} days · two losing months. Check relocation first. Selling would release ${signed(x.cash)} after lien and severance, saving ${gt(x.payrollSaving)}/day in wages.</p>
      <small>Default transfer keeps ${x.keep} and releases ${x.laidOff}. Check formation receipts separately.</small>
      <div class="controls"><button type="button" class="btn-secondary" data-action="hq-review-sale" data-arg="${esc(x.id)}">Review sale and crew</button></div></article>`:''}
    ${r.watch.length?`<details><summary>Aging hulls · ${r.watch.length} to review</summary>
      ${r.watch.map(a=>`<p>${esc(a.name)} · +${a.wear}% wear chance relative to a new hull</p>`).join('')}
      <small>Overhauls reset service fatigue. Older frames retain age wear.</small></details>`:''}
    ${r.exposed.length?`<details><summary>${r.exposed.length} senior crew on open terms</summary>
      <p>${r.exposed.map(name=>esc(name)).join(' · ')}</p>
      <small>Large fleets attract higher competing offers for experienced crew and captains. Check Crew → Pay for commitments and counteroffers. Signed terms protect the berth until expiry.</small></details>`:''}
    ${markets.length?`<details><summary>Competing specialist contracts</summary>
      ${markets.map(([key,a])=>{
        const [region,kind]=key.split('/');
        return `<p>${esc(REGIONS[region].name)} · ${kind} · ${a.rivalWins} rival orders worth ${gt(a.rivalPaid)} · last won by ${esc(COMPANY_BY_ID[a.rival].name)} on day ${a.rivalDay}</p>`;
      }).join('')}<small>Let a worked district recover or move your next contract to another region.</small></details>`:''}
    ${freight}
  </section>`;
}
