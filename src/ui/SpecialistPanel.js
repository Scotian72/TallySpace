import { formatTallies as money } from '../currency.js';
import { recognition } from './Heraldry.js';

const icons = {survey:10, mining:5, recovery:20, security:15};

export function specialistPanel(plans,esc) {
  if (!plans.length) return '';
  const ready = plans.filter(p=>!p.blocker);
  const start = ready.length ? 'From '+money(Math.min(...ready.map(q=>q.total))) : 'Check requirements';
  return `<details class="spx">
    <summary>Hire a specialist watch <span>${start}</span></summary>
    <p>Keep your flagship and crew. Hire a local captain and crew with one fitting. No freight record needed.</p>
    ${plans.map(q=>`<details class="spx-role" data-role="${q.key}">
      <summary>${q.label} <span>${q.roster.length<q.count?'Short crew':money(q.total)}</span></summary>
      <div class="spx-line">
        ${recognition({index:icons[q.key]})}
        <div><b>${q.kitName}</b><br>${q.local.length?'Local brokers · '+q.local.join(', '):'No local jobs of this kind. Expect an empty run to find work.'}</div>
      </div>
      <ol>${q.roster.map((c,i)=>`<li>${i?'':'Captain · '}<b>${esc(c.name)}</b><br>${i?'':'Command '+c.command+' · '}${q.skill} ${c.skill}</li>`).join('')}</ol>
      ${q.trial?'<p>Trial captain · below command standards.</p>':''}
      ${q.roster.length===q.count?`<dl>
        <dt>Hull</dt><dd>${money(q.price)}</dd>
        <dt>Fitting</dt><dd>${money(q.fitting)}</dd>
        <dt>Signing</dt><dd>${money(q.signing)}</dd>
        <dt>Cash left</dt><dd>${money(q.remaining)}</dd>
        <dt>Payroll / day</dt><dd>${money(q.wages)}</dd>
        <dt>Berth / day</dt><dd>${money(q.berth)}</dd>
        <dt>After 28 idle days</dt><dd class="${q.closing<0?'warning':''}">${money(q.closing)}</dd>
      </dl>
      <p>Includes existing bills. Excludes voyages, repairs and future revenue.</p>`:''}
      ${q.blocker ? `<p class="warning">${esc(q.blocker)}</p>` : `
      ${q.closing<0?'<p class="warning">Your cash will run out within four weeks without income.</p>':''}
      <p>Independent orders · steady risk · ${money(q.cap)}/day routine limit. No job booked. Change orders in Fleet.</p>
      <button data-action="staff-specialist" data-arg="${q.token}">Buy, fit &amp; hire ${q.count} · ${money(q.total)}</button>`}
    </details>`).join('')}
  </details>`;
}
