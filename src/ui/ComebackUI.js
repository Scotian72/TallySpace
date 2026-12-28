import { pilotChance } from '../engine/Comeback.js';
import { avatar, shipProfile } from './art.js';
import { COMPANY_BY_ID } from '../data/companies.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';

export function renderCareerDesk(s, esc) {
  const b = s.comeback, v = s.brokerView(), t = v.terms;
  const button = (action, label, disabled = false, primary = false) =>
    `<button type="button" class="${primary ? 'btn-primary' : 'btn-secondary'}" data-action="career-action" data-arg="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  const deposit = b.savings ? button('deposit','Move ' + money(b.savings) + ' to company') : '';
  if (!b.ashore) {
    if (!b.lease) return `<div class="controls">${deposit}</div>`;
    const released = s.company.crew.filter(c=>!c.isFounder && !c.isPartner).map(c=>esc(c.name));
    return `<div class="panel rental-bar"><strong>${esc(s.ship.name)} · ${v.due ? 'Rental expired' : 'Rented until day '+b.lease.until}</strong>
      <span>Bond · ${money(t.bond)}. Return in port with empty hold. Returning releases hired crew. Hull damage reduces the refund.</span>
      <div class="controls">${deposit}
      ${v.due ? button('renew','Renew 14 days · '+money(t.rent),v.funds<t.rent) : ''}
      ${button('buyout','Buy with bond · '+money(t.price-t.bond),v.funds<t.price-t.bond)}
      <details><summary>Review return · ${money(v.refund)} back</summary>
        <p>${released.length ? 'Leaving your payroll · ' + released.join(', ') + '. Any unpaid wages remain due.' : 'You’ll return to the employment office.'} Prepaid rent is spent.</p>
        ${button('return','Return ship and go ashore')}</details></div></div>`;
  }
  const arrears = s.getWageArrears().total, bank = s.getDebtRecovery(), job = b.job;
  const employer = j => j.firm ? esc(COMPANY_BY_ID[j.firm].name) : 'Station cargo office';
  const net = j => money((j.wage-t.room)*j.days);
  const lane = j => `${esc(s.currentSystem.short)} → ${esc(systemById[j.to].short)} → ${esc(s.currentSystem.short)}`;
  const rescue = s.crewDisasters.cases.filter(r => r.phase === 'pods' && r.people.some(p=>p.fate==='pods'));
  const next = s.commandReserve();
  return `<div class="panel survivor-header">
    ${avatar(s.founder,78)}
    <div><div class="desk-label">${esc(s.currentSystem.name)} · Day ${s.day}</div>
    <h2>Captain ${esc(s.founder.name)} · Ashore</h2>
    <span>${esc(b.notes[0] ?? 'Find a posting or take command of another ship.')}</span></div>
    <div class="controls">${button('shift','Dock shift · '+money(t.shift-t.room)+' net',!!job || !s.founder.isFit)}
    <button class="btn-secondary" type="button" data-action="advance-1" ${!s.canAdvance()?'disabled':''}>Next day</button></div>
  </div>
  ${rescue.map(r=>`<p class="warning">${esc(r.name)} · ${r.people.filter(p=>p.fate==='pods').length} in escape pods. Signal through day ${r.due}. Time on a posting counts. Other ships may respond.</p>`).join('')}
  <div class="panel">
    <div class="shore-balances">
      <div>Personal savings<strong>${money(b.savings)}</strong></div><div>Company cash<strong>${money(s.company.cash)}</strong></div>
      <div>Wages owed<strong>${money(arrears)}</strong></div><div>Loan balance<strong>${money(Math.ceil(s.loan.balance))}</strong></div>
      <div>Credit<strong>${v.credit} / 100</strong></div></div>
    <div class="controls">${deposit}
    ${arrears ? `<button type="button" class="btn-secondary" data-action="debt-action" data-arg="wages" ${s.company.cash<=0?'disabled':''}>Pay claims · ${money(Math.max(0,Math.min(arrears,s.company.cash)))}</button>` : ''}
    ${bank.active ? `<button type="button" class="btn-secondary" data-action="debt-action" data-arg="settle" ${s.company.cash<bank.cure?'disabled':''}>Clear default · ${money(bank.cure)}</button>` : ''}</div>
    <p class="subtext">Room and meals cost ${money(t.room)} a day from savings, then company cash. Old debts and crew claims stay with you.${s.loan.balance && !bank.active ? ' Next bill · '+money(s.loan.weeklyPayment)+' on day '+s.loan.nextDueDay+'.' : ''}</p>
  </div>
  <div class="shore-columns">
    <section class="panel"><div class="desk-label">Employment office · ${b.jobs} completed</div><h3>Relief captain</h3>
    ${job ? `<article><h4>${employer(job)}</h4><p>${job.firm ? lane(job) : 'Local dock shift'}</p>
      <progress max="${job.days}" value="${s.day-job.start}"></progress>
      <p>Paid on day ${job.start+job.days} · ${net(job)} after room and meals${job.bonus ? ' plus '+money(job.bonus/(job.pilot?2:1))+' if on time' : ''}.</p>
      ${job.firm ? `<p>${job.pilot ? pilotChance(job) : job.chance}% on time · ${job.pilot ? 'Bonus split with local pilot' : 'Your own navigation'}</p>
        ${!job.pilot && s.day === job.start ? button('pilot','Take a pilot · '+pilotChance(job)+'% on time, keep '+money(job.bonus/2)+' bonus') : ''}` : ''}
      ${button('finish','Work to day '+(job.start+job.days),false,true)}</article>` :
      `<p class="subtext">Command an employer’s ship for one round trip. They cover crew and running costs. Salary is guaranteed. A late delivery costs the bonus and two reputation.</p>
      ${v.offers.map(j=>`<article><h4>${employer(j)}</h4><p>${lane(j)} · ${j.days} days</p>
        <strong>${money(j.wage)}/day · ${net(j)} net</strong>
        <p class="subtext">${j.chance}% on time · ${money(j.bonus)} bonus</p>
        ${button('sign|'+j.firm,'Sign on for '+j.days+' days',false,true)}</article>`).join('') ||
        `<p>${s.founder.isFit ? 'No funded voyages. Try a local shift.' : 'Rest until fit for duty.'}</p>`}`}
    </section>
    <section class="panel"><div class="desk-label">Local broker · ${money(v.funds)} available</div><h3>Return to space</h3>
    ${next ? button('resume','Resume on '+esc(next.ship.name),!!job || next.ship.location!==s.ship.location) : ''}
    <div class="skiff-profile">${shipProfile({frame:'light'},{seed:'Turnstone',condition:66})}</div>
    <strong>Turnstone · Five-berth skiff</strong>
    <p class="subtext">66% hull · 44 fuel · 32 cargo · needs 2 crew. Prices draw on savings first. Keep cash for crew and fuel.</p>
    <div class="shore-deals">${button('rent','Rent 14 days · '+money(t.rent+t.bond),!!job || v.funds<t.rent+t.bond)}
    <small>${money(t.rent)} prepaid + ${money(t.bond)} bond. Hull damage costs ${money(t.damageRate)} per point against the bond. Buy, renew or return in port.</small>
    ${button('finance','Finance · '+money(t.down)+' down',!!job || !!v.financeIssue)}
    <small>${money(v.balance)} including old debt · ${money(v.weekly)}/week over ${t.term} weeks at ${Math.round(v.apr*100)}% APR. First bill on day ${s.loan.balance > 0 ? s.loan.nextDueDay : s.day + 14}. ${esc(v.financeIssue??'Credit approved.')}</small>
    ${button('buy','Buy outright · '+money(t.price),!!job || v.funds<t.price)}
    <small>${v.funds >= t.price ? money(v.funds - t.price) + ' left after buying outright.' : 'Save another ' + money(t.price - v.funds) + ' to buy outright.'}</small></div>
    </section></div>
  <details class="panel"><summary>Captain’s record · ${money(b.paid)} earned · ${money(b.living)} living expenses</summary>
    ${b.notes.map(n=>`<p>${esc(n)}</p>`).join('')}</details>`;
}
