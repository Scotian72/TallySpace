import { fieldDesk } from './FieldDesk.js';
import { securityDesk } from './SecurityDesk.js';
import { RADIO } from '../data/dispatches.js';
import { formatTallies as money } from '../currency.js';
import { link, localName, stamp, now } from '../engine/Dispatches.js';
import { listings, warrant, stopChance } from '../engine/PostOffice.js';

const button=(action,label,key='',blocked=false)=>`<button type="button" class="btn-secondary btn-small"
  data-action="dispatch-choice" data-choice="${action}" data-arg="${key}" ${blocked?'disabled':''}>${label}</button>`;

export function witnessAlert(s,esc){
  const w=s.comms.witness;
  return w?`<div class="alert alert--danger"><span>Witness drone · ${esc(localName(w.port))} · before day ${w.due}
    <br>Registry exposure risks +22 heat and −5 reputation.</span>
    ${button('stop','Intercept · 1,200 GT · '+stopChance(s)+'%','',s.company.cash<1200||s.ship.travelPlan||s.ship.location!==w.port)}</div>`:'';
}

export function mailShortcut(s,esc){
  const b=s.comms;
  if(!b.enabled)return '';
  const title=b.mail?esc(localName(b.mail.destination))+' by day '+b.mail.due+' · '+money(b.mail.payout):
    b.packets.some(p=>p.mode==='radio')?'Radio watch':'Paid mail';
  return `<button class="btn-secondary" data-action="dispatch-open">✉ ${title} · HQ</button>`;
}

export function mailMatch(s){
  const jobs=s.comms.enabled?listings(s):[];
  return c=>{
    const loaded=s.comms.mail;
    const job=loaded??jobs.find(q=>!q.blocked&&q.destination===c.destination);
    if(!job)return '';
    if(job.destination!==c.destination)return '<p class="bad">Your sealed mail is bound for '+localName(job.destination)+' by day '+job.due+'. This job goes elsewhere.</p>';
    return `<p class="subtext">✉ ${loaded?'On board':'Optional sealed mail'} · extra ${money(job.payout)} on docking by day ${job.due}. Late delivery costs 2 reputation.
      ${loaded?'':button('book','Load before launch',job.destination)}</p>`;
  };
}

export function dispatchDesk(s,esc){
  const b=s.comms, q=b.mail, cache=b.cache;
  const title='<section class="panel" id="dispatch-desk" tabindex="-1"><h2>✉ Dispatch office</h2>';
  if(!b.enabled)return title+'<p>Classic communications. Switching to delayed orders is permanent for this save.</p>'+button('enable','Enable delayed communications')+'</section>';
  const jobs=listings(s), w=warrant(s);
  const week=1+Math.floor((s.day-1)/7);
  const pending=b.packets.filter(p=>!p.cancelled&&p.kind==='order');
  const watch=b.packets.some(p=>!p.cancelled&&p.mode==='radio'&&p.due<(s.day+1)*RADIO.day);
  const log=r=>`<li>${esc(r.message)}<br><small>${esc(r.via)} · sent ${stamp(r.sent)} → received ${stamp(r.received)}</small></li>`;
  return title+`<div class="post-strip"><strong>${stamp(now(s))}</strong>
    <button type="button" class="link-btn" data-action="hq-jump" data-arg="security-watch">◈ Counterintelligence</button>
    <button type="button" class="link-btn" data-action="hq-jump" data-arg="field-office">◉ Recon &amp; raids</button>
    ${button('listen',watch?'Receive next signal':'No local signal due','',!watch)}</div>
  <div class="post-grid">
    <article><h3>Sealed mail · ${esc(localName(s.ship.location))}</h3>
    ${q?`<p><strong>Dock at ${esc(localName(q.destination))} by day ${q.due}</strong> · ${money(q.payout)} reserved for ${esc(q.ship)}. Delivery is automatic.</p>
    <div class="post-strip"><button class="btn-secondary btn-small" data-action="goto-tab" data-arg="contracts">Find a matching job</button>
    ${s.ship.travelPlan?'':`<button class="btn-secondary btn-small" data-action="travel" data-arg="${q.destination}">Fly mail only</button>`}</div>`:
    jobs.length?`<p>Book before launching. One bag per week, no cargo space needed. Fly it alongside a job.</p>
    ${jobs.map(j=>`<div class="post-strip"><span>${esc(localName(j.destination))} · by D${j.due}</span>
      ${button('book',j.blocked?'Unfunded':'Load · '+money(j.payout),j.destination,j.blocked)}</div>`).join('')}`:
    `<p>${b.lastMail===week?'New mail on day '+(week*7+1)+'.':'Dock at a connected station for new work.'}</p>`}
    <p class="subtext">On time +1 reputation. Late or lost −2 and no fee.</p>
    <strong>${money(b.fees)} earned · ${b.delivered} delivered · ${b.late} missed</strong></article>
    <article><h3>Fleet traffic · ${pending.length} outbound</h3>
    <p>Captains follow standing orders and decide urgent calls locally. Orders and replies each take time.</p>
    ${s.fleet.map(e=>`<div class="post-strip"><span><b>${esc(e.ship.name)}</b><br>${esc(link(s,e.ship))}</span>
    ${s.fleetCommand.groups.some(g=>g.members.some(m=>m.id===e.id))?'Fleet orders':`<button class="btn-secondary btn-small" data-action="fleet-command" data-arg="radio-hold|${esc(e.id)}|${!e.orders.hold}">${e.orders.hold?'Resume':'Hold'}</button>`}</div>`).join('')}
    ${pending.map(p=>`<p>#${p.id} · ${esc(p.message)}<br><small>Sent ${stamp(p.sent)} · expires ${stamp(p.until)}<br>${esc(p.via)} · ${esc(localName(p.at))} ${p.mode==='waiting'?'· awaiting contact':
      '→ '+esc(localName(p.hop))+' · '+(p.mode==='pickup'?'pickup ':'ETA ')+stamp(p.due)}</small>
      ${p.mode==='pickup'&&!p.drone&&p.at===s.ship.location?button('drone','Send drone',p.id,!b.drones||s.ship.travelPlan):''}</p>`).join('')}
    <details><summary>Jump drones · ${b.drones}/${RADIO.droneLimit} in stock</summary>
    <p>Skip the mail queue and halve flight days, rounded up. Each order or company distress report uses one drone. Fleet stock is shared.</p>
    ${button('buy','Buy · '+money(RADIO.dronePrice),'',!w||s.company.cash<RADIO.dronePrice||b.drones>=RADIO.droneLimit)}
    ${button('auto',b.emergency?'Disable emergency launches':'Allow emergency launches')}</details></article>
  </div>
  ${b.inbox.length?`<ol>${log(b.inbox[0])}</ol>`:''}
  ${b.inbox.length>1?`<details><summary>Earlier dispatches (${b.inbox.length-1})</summary><ol>${b.inbox.slice(1).map(log).join('')}</ol></details>`:''}
  ${fieldDesk(s,esc,button)}
  ${securityDesk(s,esc,button)}
  <details ${cache?'open':''}><summary>Privateer warrants &amp; illicit intelligence</summary>
    ${cache?`<p>${esc(cache.owner)} cache · ${esc(localName(cache.port))} through day ${cache.until}. A raid launches a witness drone.</p>
    ${button('raid','Raid · up to '+money(cache.value),'',s.ship.location!==cache.port||!w||b.witness)}`:''}
    ${w&&b.lastIntercept!==week&&!b.witness?`<p>${esc(w.authority)} · one intercept this week · ${w.odds}% success. A warrant requires standing 40 and heat below 30.</p>
    ${button('privateer',w.blocked?'Warrant unfunded':'Intercept raider · '+money(w.bounty.payout),'',!w.licensed||w.blocked)}
    <p>Steal a civilian manifest for a cache lead. Even a failed attempt launches a witness drone. Spend 1,200 GT to try to stop it before tomorrow or face +22 heat and −5 reputation.</p>
    ${button('pirate','Illegal · seize dispatch','',cache)}`:'<p>Check back at a staffed port next week.</p>'}
  </details></section>`;
}
