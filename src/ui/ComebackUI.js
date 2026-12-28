import { pilotChance } from '../engine/Comeback.js';
import { avatar, shipProfile } from './art.js';
import { COMPANY_BY_ID } from '../data/companies.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';

function renderImpound(s, esc, v, bank, arrears, button) {
  const q = s.getFlagshipSurrenderQuote();
  const b = s.comeback, left = v.funds - bank.cure;
  const transfer = Math.max(0, bank.cure - s.company.cash);
  const release = left < 0 ? 'Short by ' + money(-left) : 'Reinstate loan · ' + money(bank.cure);
  const departing = s.company.crew.filter(c=>!c.isFounder && !c.isPartner).map(c=>esc(c.name));
  const surrender = (id, label) => `<button type="button" class="btn-ghost btn-ghost--danger"
    data-action="debt-action" data-arg="surrender|flagship${id ? '|'+esc(id) : ''}">${label}</button>`;
  return `<section id="impound-counter" class="panel impound-counter" tabindex="-1">
    <div class="desk-label">${esc(s.loan.lender)} · ${esc(bank.holds.find(h=>h.id==='flagship').counter)}</div>
    <h3>Release ${esc(s.ship.name)}</h3>
    <p>Pay ${money(bank.cure)} to lift all bank holds. ${money(s.loan.weeklyPayment)} weekly resumes in seven days if a balance remains.</p>
    <dl>
      <div><dt>Cash and savings</dt><dd>${money(v.funds)}</dd></div>
      <div><dt>After reinstatement</dt><dd>${money(left)}</dd></div>
      <div><dt>After back wages too</dt><dd class="${left < arrears ? 'warning' : 'good'}">${money(left-arrears)}</dd></div>
    </dl>
    <div class="shore-deals">${b.job ? '<p>Finish the posting to release or surrender your ship.</p>' :
      button('release',release,left<0,true)}
      ${left>=0 && !b.job && transfer ? `<small>Transfers ${money(transfer)} from savings to the company, covering any overdraft before payment.</small>` : ''}
      <small>${money(s.getDockFee())}/day berth · ${money(s.dailyWages)}/day flagship wages. Allow for fuel, hiring and repairs.</small>
    </div>
    ${q && !b.job ? `<details class="surrender-review"><summary>Review surrender of ${esc(s.ship.name)}</summary>
      <p>The bank takes the ship with its fittings. ${money(q.toLender)} goes to the loan. ${money(q.cash)} goes to the company.</p>
      <p><strong>${money(Math.max(0,Math.ceil(s.loan.balance)-q.toLender))} debt remains</strong> plus ${money(arrears)} in crew claims. Personal savings stay yours.</p>
      ${q.blocker ? `<p class="warning">${esc(q.blocker)}</p>` : q.replacements.length ?
        q.replacements.map(({id,ship})=>surrender(id,'Surrender and take '+esc(ship.name))).join('') :
        `<p>${departing.length ? 'Leaving payroll · '+departing.join(', ')+'. ' : ''}You can keep working ashore or rent another ship.</p>
         ${surrender(null,'Surrender ship and go ashore')}`}
    </details>` : ''}
  </section>`;
}

export function renderCareerDesk(s, esc, expanded = false) {
  const b = s.comeback, v = s.brokerView(), t = v.terms;
  const button = (action, label, disabled = false, primary = false) =>
    `<button type="button" class="${primary ? 'btn-primary' : 'btn-secondary'}" data-action="career-action" data-arg="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  const deposit = b.savings ? button('deposit','Move ' + money(b.savings) + ' to company') : '';
  const toggle = (label) => `<button class="btn-secondary" type="button" data-action="recovery-office">${label}</button>`;
  if (v.held && !expanded) {
    const due = s.getDebtRecovery().cure;
    return `<div class="panel rental-bar impound-alert"><strong>${esc(s.ship.name)} · Impounded</strong>
      <span>${money(due)} for release · ${v.funds < due ? money(due-v.funds)+' short' : 'Funds available'}</span>
      ${toggle('Captain work, release or surrender')}</div>`;
  }
  if (!b.ashore && !v.held) {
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
  const net = j => money((j.wage-t.room-v.overhead)*j.days);
  const lane = j => `${esc(s.currentSystem.short)} → ${esc(systemById[j.to].short)} → ${esc(s.currentSystem.short)}`;
  const rescue = s.crewDisasters.cases.filter(r => r.phase === 'pods' && r.people.some(p=>p.fate==='pods'));
  const next = s.commandReserve();
  return `<div class="panel survivor-header">
    ${avatar(s.founder,78)}
    <div><div class="desk-label">${esc(s.currentSystem.name)} · Day ${s.day}</div>
    <h2>Captain ${esc(s.founder.name)} · ${v.held ? 'Ship impounded' : 'Ashore'}</h2>
    <span>${v.held && !job && !b.heldJobs ? 'Earn a salary while your ship stays in customs.' : esc(b.notes[0] ?? 'Find a posting or take command of another ship.')}</span></div>
    <div class="controls">${v.held && !job ? toggle('Back to ship') + '<button class="btn-secondary counter-jump" type="button" data-action="hq-jump" data-arg="impound-counter">Release terms ↓</button>' : ''}
    ${!job ? button('shift','Dock shift · '+money(t.shift-t.room-v.overhead)+' net',!!v.blocked || !s.founder.isFit) : ''}
    <button class="btn-secondary" type="button" data-action="advance-1" ${!s.canAdvance()?'disabled':''}>Next day</button></div>
  </div>
  ${rescue.map(r=>`<p class="warning">${esc(r.name)} · ${r.people.filter(p=>p.fate==='pods').length} in escape pods. Signal through day ${r.due}. Time on a posting counts. Other ships may respond.</p>`).join('')}
  <div class="panel">
    <div class="shore-balances">
      <div>Personal savings<strong>${money(b.savings)}</strong></div><div>Company cash<strong>${money(s.company.cash)}</strong></div>
      <div>Wages owed<strong>${money(arrears)}</strong></div><div>Loan balance<strong>${money(Math.ceil(s.loan.balance))}</strong></div>
      <div>Credit<strong>${v.credit} / 100</strong></div></div>
    <div class="controls">${deposit}
    ${arrears && s.company.cash>0 && !job ? `<button type="button" class="btn-secondary" data-action="debt-action" data-arg="wages">Pay claims · ${money(Math.max(0,Math.min(arrears,s.company.cash)))}</button>` : ''}
    ${bank.active && !v.held ? `<button type="button" class="btn-secondary" data-action="debt-action" data-arg="settle" ${s.company.cash<bank.cure?'disabled':''}>Clear default · ${money(bank.cure)}</button>` : ''}</div>
    <p class="subtext">Room and meals cost ${money(t.room)} a day${v.held ? ' on a posting' : ''} from savings, then company cash. Old debts and crew claims stay with you.${s.loan.balance && !bank.active ? ' Next bill · '+money(s.loan.weeklyPayment)+' on day '+s.loan.nextDueDay+'.' : ''}</p>
  </div>
  <div class="shore-columns">
    <section class="panel"><div class="desk-label">Employment office · ${b.jobs} completed</div><h3>Relief captain</h3>
    ${job ? `<article><h4>${employer(job)}</h4><p>${job.firm ? lane(job) : 'Local dock shift'}</p>
      <progress max="${job.days}" value="${s.day-job.start}"></progress>
      <p>Paid on day ${job.start+job.days} · ${net(job)} after estimated costs${job.bonus ? ' plus '+money(job.bonus/(job.pilot?2:1))+' if on time' : ''}.</p>
      ${job.firm ? `<p>${job.pilot ? pilotChance(job) : job.chance}% on time · ${job.pilot ? 'Bonus split with local pilot' : 'Your own navigation'}</p>
        ${!job.pilot && s.day === job.start ? button('pilot','Take a pilot · '+pilotChance(job)+'% on time, keep '+money(job.bonus/2)+' bonus') : ''}` : ''}
      ${button('finish','Work to day '+(job.start+job.days),false,true)}</article>` :
      `<p class="subtext">Command an employer’s ship for one round trip. They cover crew and running costs. Salary is guaranteed. A late delivery costs the bonus and two reputation.</p>
      ${v.held ? `<p class="subtext">Estimates deduct ${money(t.room+v.overhead)}/day for meals, lodging, berth and flagship payroll. Interest and other operations can change the result.</p>` : ''}
      ${v.offers.map(j=>`<article><h4>${employer(j)}</h4><p>${lane(j)} · ${j.days} days</p>
        <strong>${money(j.wage)}/day · ${net(j)} net</strong>
        <p class="subtext">${j.chance}% on time · ${money(j.bonus)} bonus</p>
        ${button('sign|'+j.firm,'Sign on for '+j.days+' days',false,true)}</article>`).join('') ||
        `<p>${v.blocked ?? (s.founder.isFit ? 'No funded voyages. Try a local shift.' : 'Rest until fit for duty.')}</p>`}`}
    </section>
    ${v.held ? renderImpound(s,esc,v,bank,arrears,button) : `<section class="panel"><div class="desk-label">Local broker · ${money(v.funds)} available</div><h3>Return to space</h3>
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
    </section>`}</div>
  <details class="panel"><summary>Captain’s record · ${money(b.paid)} earned · ${money(b.living)} living expenses</summary>
    ${b.notes.map(n=>`<p>${esc(n)}</p>`).join('')}</details>`;
}
