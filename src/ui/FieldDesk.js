import {recoveryPanel} from './PrizeControls.js';
import {FIELD} from '../data/fieldOps.js';
import {view} from '../engine/FieldOps.js';
import {effective} from '../engine/Professions.js';
import {localName} from '../engine/Dispatches.js';
import {GOODS_NAME} from '../engine/Trade.js';
import {formatTallies as money} from '../currency.js';

export function fieldDesk(s,esc,button){
  const v=view(s),b=s.fieldOps,d=b.station,c=v.candidate;
  const low=n=>s.company.cash<n;
  const candidate=c?`<p><b>${esc(c.name)}</b> · Signals ${effective(c,'signals')} · ${money(s.crewDailyPay(c))}/day</p>
    ${button('field-specialist','Hire specialist · '+money(3*s.crewDailyPay(c)),esc(c.name),!s.hasOpenBunk()||low(3*s.crewDailyPay(c)))}
    ${s.hasOpenBunk()?'':'<p class="subtext">Requires a free bunk.</p>'}`:'<p>Specialists sign once per 28 days at staffed ports.</p>';
  const choice=(id,name)=>`<option value="${esc(id)}">${esc(name)}</option>`;
  const scout=e=>`<div class="field-ship"><b>${esc(e.name)}</b> · Capt. ${esc(e.captain)}
    ${e.officer?' · Signals '+esc(e.officer):''}
    <label>Watch port<select class="field-port">${e.ports.map(p=>choice(p,localName(p))).join('')}</select></label>
    <label>Authority<select class="field-policy">
    <option value="watch">Observe only</option>
    <option value="careful">One raid · 65% minimum</option>
    <option value="raid">One raid · 35% minimum</option></select></label>
    ${button('field-send','Send on watch',esc(e.id))}</div>`;
  const contact=r=>`<div class="field-contact"><b>${esc(r.title)}</b>
    ${r.known?`<p>${esc(localName(r.from))} → ${esc(localName(r.to))} · ${r.escort?'Escorted':'Unescorted'}</p>
      ${r.local?`<div class="controls">
        ${button('field-pursue','Pursue · ship combat',r.key,!!v.pursuitBlock||!!s.comms.witness||low(FIELD.raid))}
        ${button('field-shadow','Shadow · '+r.shadow+'%',r.key,!!s.comms.witness||low(FIELD.raid))}
        ${button('field-force','Quick raid · '+r.force+'%',r.key,!!s.comms.witness||low(FIELD.raid))}</div>`:
        '<small>Reach either end of the lane before it clears.</small>'}`:
      `<p>Clears day ${r.due}</p>${button('field-scan','Identify · '+money(FIELD.scan),r.key,low(FIELD.scan)||b.known.includes(r.key))}`}
    </div>`;
  return `<section id="field-office" tabindex="-1">
    <div class="post-strip"><h3>◉ Intelligence &amp; reconnaissance</h3>
      <strong>${b.stats.surveys} identified · ${b.stats.wins} won</strong></div>
    ${recoveryPanel(s,esc)}
    <div class="post-grid">
    <article><h3>Intelligence officer</h3>
      <p>${v.officer?esc(v.officer.name)+' · Signals '+effective(v.officer,'signals')+' · '+v.bonus+'% lower leak risk':'No fit Signals officer on the flagship.'}</p>
      <small>Signing or posting replaces the current Signals officer. Officers train by identifying convoys and improve raid odds.</small>
      ${candidate}
      <details><summary>Appoint crew or hire locally</summary>
      ${v.crew.map(({index,c,value})=>`<div class="post-strip">${esc(c.name)} · ${value}
        ${button('field-post','Appoint',index)}</div>`).join('')}
      ${v.docked?v.recruits.map(({index,c,value})=>`<div class="post-strip">${esc(c.name)} · ${value} · ${money(s.crewDailyPay(c))}/day
        ${button('field-hire','Sign · '+money(s.crewDailyPay(c)),index,!s.hasOpenBunk()||low(s.crewDailyPay(c)))}</div>`).join(''):''}</details>
      <p class="subtext">Ore lost to leaks · ${b.stats.oreLost} units<br>Colony supplies lost · ${b.stats.supplyLost} units</p>
    </article>
    <article><h3>Reconnaissance watch</h3>
      ${d?`<p><strong>${esc(s.getFleetShip(d.id)?.ship.name??'Ship unavailable')} → ${esc(localName(d.port))}</strong><br>
        Through D${d.until} · ${money(d.remaining)} left<br>${d.raid?'One raid at '+d.floor+'% or better':'Observation only'}</p>
        <div class="controls">
        ${d.used||d.remaining<FIELD.raid?'':d.raid?button('field-observe','Hold fire'):
          button('field-authorize','Authorize · ≥65%')+button('field-risk','Authorize · ≥35%')}
        ${button('field-cancel','End watch')}</div>
        <small>Changes apply when the captain receives them. ${d.used?'Raid authority spent.':''}</small>`:
        v.ships.length&&v.docked?v.ships.map(scout).join(''):'<p>Dock alongside an independent, crewed ship with a fit captain, 45 sensors and 40 hull.</p>'}
      <p class="subtext">One ${FIELD.days}-day watch · ${money(FIELD.cap)} limit for scans and raids. Travel and payroll cost extra. The ship holds at the destination afterwards.</p>
      <small>Captain raids expose the company (+14 heat, −3 reputation). Observe only is the default.</small>
    </article>
    <article><h3>Lead a raid</h3>
      <p>Identify a convoy locally or wait for a scout report. Attacking costs ${money(FIELD.raid)} per attempt. Pursue to fight and choose your boarding team. Call off before engaging to avoid a witness drone. Quick raid and Shadow resolve immediately and alert witnesses. Shadow takes up to half. Settlement raids also cost 8 faction standing.</p>
      ${v.pursuitBlock&&v.rows.length?'<p class="warning">'+esc(v.pursuitBlock)+'</p>':''}
      ${v.rows.map(contact).join('')||'<p class="subtext">No confirmed traffic. Watch a refinery or a settlement supplier. Check Hollow Drift or Arclight early each fortnight.</p>'}
      ${v.waiting?'<p>Scout report in transit</p>':''}
    </article>
    <article><h3>Prize lockers</h3>
      ${b.prizes.map(q=>`<div class="post-strip">${esc(localName(q.port))} · ${q.units} ${esc(GOODS_NAME(q.good))}
        ${button('field-collect','Load',q.good,!v.docked||q.port!==s.ship.location)}</div>`).join('')||'<p>Collect a captain’s prizes at the port where the raid took place. Bring cargo space.</p>'}
      <small>You led ${b.stats.led} · Captains led ${b.stats.delegated} · ${b.stats.units} units taken · ${money(b.stats.spent)} spent on scans and raids</small>
      ${b.log.length?`<ol>${b.log.slice(0,3).map(r=>`<li>D${r.day} · ${esc(r.text)}</li>`).join('')}</ol>`:''}
    </article></div></section>`;
}
