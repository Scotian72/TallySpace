import { wageRisks } from '../engine/WageArrears.js';
import { CASH_RESERVE_DAYS } from '../engine/CashPlan.js';
import { negotiations, payReview } from '../engine/Employment.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';
import { strengths } from '../engine/Professions.js';

const year=365;
function quote(rate,years,current){
  if(!Number.isSafeInteger(rate)||rate<1||rate>2500)return 'Enter a whole daily rate from 1 to 2,500 GT.';
  const delta=rate-current;
  return money(rate*30)+' / 30 days · '+money(rate*year*years)+' base over term · '+money(rate*(3+3*years))+' starting severance'+(current?' · '+(delta>0?'+':'')+money(delta*30)+' / 30 days change':'');
}

export function updateQuote(box){
  box.querySelector('output').textContent=quote(Number(box.querySelector('input').value),
    Number(box.querySelector('.pay-years').value),Number(box.dataset.current));
}

function controls(rate,current,action,id,disabled,min=1){
  const years=Math.max(2,min);
  return `<div class="pay-fields" data-current="${current}">
    <label>Daily pay · GT<input class="pay-rate" type="number" inputmode="numeric" min="1" max="2500" step="1" value="${rate}"></label>
    <label>New term<select class="pay-years">${[1,2,3,4,5].filter(n=>n>=min).map(n=>`<option value="${n}" ${n===years?'selected':''}>${n} year${n>1?'s':''}</option>`).join('')}</select></label>
    <output>${quote(rate,years,current)}</output>
    <button type="button" class="btn-primary" data-action="${action}" data-arg="${id}" ${disabled}>Offer &amp; sign if accepted</button></div>`;
}

export function payPage(s,row,esc){
  const {id,index,person:c,entry}=row;
  if(id==='derelict')return '<p>Finish the recovery posting before discussing permanent terms.</p>';
  const q=payReview(s,c,entry);
  if(c.isFounder||c.isPartner)return '<p>'+q.blocker+'</p>';
  const t=c.employment, o=q.offer;
  const ref=esc(id)+'|'+index;
  const disabled=s.guard()?'disabled':'';
  return `<h4>${q.open?t.years+' year contract · '+(t.end-s.day)+' days left':'Month to month'}</h4>
    <p>${money(q.current)}/day on payroll · market ${money(q.market)}/day<br>Dismissal today · ${money(q.current*s.severanceDays(c))}</p>
    <p class="file-note">${s.day-(c.joinedDay??s.day)<365?'First year of service':q.current<q.market*.9?'Pay is below the retention threshold':c.wageArrears?'Overdue wages weaken retention':c.morale<55?'Low morale weakens retention':c.loyalty<60?'Trust is still rebuilding':'Settled watch · meeting a personal goal helps resist rival offers'}. Market pay threshold · ${money(Math.ceil(q.market*.9))}/day.</p>
    ${t?`<p class="file-note">Signed day ${t.start} at ${money(t.rate)}/day. ${q.open?'Rolls over month to month on day '+t.end+'.':'Term ended day '+t.end+'. Current pay continues.'}</p>`:''}
    ${o?`<div class="pay-bid"><strong>${esc(o.name)} · ${money(o.rate)}/day</strong>
      ${q.invite?`<p>Referred by ${esc(q.invite.record.name)} · ${q.invite.label}. They want to work together again.</p>`:''}
      <p>${o.accepted||o.due<=s.day?'Leaving at the next eligible port if funding holds.':'Counter before day '+o.due+' or they will accept and leave at port if funded.'}</p>
      ${!q.blocker?`<button type="button" class="btn-ghost" data-action="release-offer" data-arg="${ref}" ${disabled}>Let them take the job</button>`:''}</div>`:''}
    ${c.raiseAsk?`<p>Raise requested · ${money(c.raiseAsk.amount)}/day. Signing resolves this request.</p>`:''}
    <div class="pay-talk"><button class="link-btn" type="button" data-action="crew-page" data-arg="Life">Posting fit · ${q.fit>0?'favours staying':q.fit<0?'looking elsewhere':'neutral'} → Life</button><p>Morale ${Math.round(c.morale)} · Loyalty ${Math.round(c.loyalty)} · Greed ${Math.round(c.greed)} · Company standing ${s.reputation}</p>
    ${q.blocker?`<p>${q.blocker}</p>`:`<h4>Asking ${money(q.ask)}/day</h4>
    <p>Try a lower salary or a longer commitment. Acceptance replaces current terms today.</p>
    ${controls(q.ask,q.current,'salary-offer',ref,disabled,q.open?Math.ceil((t.end-s.day)/year):1)}`}</div>
    <p class="file-note">Renew in the last two years. Severance is three days plus three per remaining year, prorated up to a whole day. Pay scales and raises still apply. A signed term blocks rival offers. Unsafe work or missed pay can still cost you a crew member.</p>`;
}

export function payrollWatch(s,esc){
  const debts=s.getWageArrears(),forecast=s.getCashProjection(14);
  if(!debts.total && !forecast.earliestGap)return '';
  const rows=wageRisks(s);
  const available=Math.max(0,Math.min(debts.total,Math.floor(s.company.cash)));
  return `<article class="pay-talk">
    <strong>Payroll watch · ${debts.total?money(debts.total)+' overdue':'cash gap projected day '+forecast.earliestGap}</strong>
    <p>Fixed bills over 14 days · ${money(forecast.total)} before future receipts. Protect cash from discretionary spending.</p>
    <label>Operating reserve <select data-action="cash-reserve" ${s.guard()?'disabled':''}>
      ${CASH_RESERVE_DAYS.map(n=>`<option value="${n}" ${s.cashReserveDays===n?'selected':''}>${n?n+' days':'Off'}</option>`).join('')}</select></label>
    ${rows.length?`<p>Earliest departures if unpaid, assuming loyalty otherwise holds. Clear a claim before departure to withdraw wage notice.</p>
    <ul>${rows.slice(0,5).map(r=>`<li>${esc(r.name)} · ${money(r.owed)} · ${r.notice?'notice given':'estimate'} · ${r.exit<=s.day?'next port':'from day '+r.exit}</li>`).join('')}</ul>
    ${rows.length>5?`<small>Plus ${rows.length-5} more at risk</small>`:''}`:''}
    ${debts.total?`<p>Payments settle oldest claims first, including former staff.</p>
    <button type="button" class="btn-secondary" data-action="debt-action" data-arg="wages" ${!available||s.guard()?'disabled':''}>Pay ${money(available)} in back wages</button>`:''}
  </article>`;
}

export function payDesk(s,esc){
  const pending=negotiations(s);
  const staff=s.getRivalStaff();
  const local=staff.filter(r=>r.targets.length).length;
  return `<section class="panel pay-desk"><div class="panel-head"><h2>Contracts &amp; recruitment</h2>
    <span class="subtext">${pending.length} to review · ${local} available here or to your fleet</span></div>
    ${payrollWatch(s,esc)}
    ${pending.map(({c,ship})=>`<div class="pay-ticket"><span>${esc(c.name)} · ${esc(ship.name)}<br>${c.outsideOffer?
      (c.outsideOffer.accepted||s.day>=c.outsideOffer.due?'Leaving at port':'Competing offer · counter before day '+c.outsideOffer.due):c.raiseAsk?'Raise request · '+money(c.raiseAsk.amount)+'/day':'Expires day '+c.employment.end}</span>
      <button class="btn-secondary" type="button" data-action="open-pay" data-arg="${esc(c.name)}">Review pay</button></div>`).join('')}
    <details id="rival-staff"><summary>Recruit from other companies · ${staff.length} contacts</summary>
    <p>Dock a ship with a free berth at their office. The current employer gets five days of pay for a release and the new hire gets three as a bonus. Both are due on signing.</p>
    <label>Search by name, company, job or port<input type="search" id="rival-search" placeholder="Try pilot or Keelbridge"></label>
    <p class="rival-count" aria-live="polite"></p>
    <div class="rival-grid">${staff.map(({firm,c,targets,fee,bonus,wage,pay,retained,token})=>`<article class="pay-talk" data-token="${token}">
      <div class="pay-head">${avatar(c,56,c.age)}<div><strong>${esc(c.name)}</strong> · ${strengths(c)[0].name}<br>${esc(c.archetype)} · Lv ${c.level}</div></div>
      <p>${esc(firm.name)} · ${esc(systemById[firm.home].short)}<br>Paid ${money(pay)}/day · asks ${money(wage)}/day${retained?' · retention premium':''}</p>
      <p class="file-note">${esc(c.traits.join(' · '))} · Loyalty ${Math.round(c.loyalty)}</p>
      ${targets.length?`<p>${money(fee+bonus)} upfront · ${money(fee)} release + ${money(bonus)} bonus</p>
        ${targets[0].floor>wage?`<p>Minimum company pay · ${money(targets[0].floor)}/day</p>`:''}<label>Joining<select class="pay-ship">${targets.map(h=>`<option value="${esc(h.id)}">${esc(h.ship.name)}</option>`).join('')}</select></label>
        ${controls(wage,0,'poach-staff',firm.id,s.guard()||s.company.cash<fee+bonus?'disabled':'')}
        ${s.company.cash<fee+bonus?'<p>Insufficient signing funds.</p>':''}`:'<small>Needs a free berth at this port.</small>'}
    </article>`).join('')}</div></details></section>`;
}
