import { savings } from './ForgeDesk.js';
import { memoryLine } from '../engine/CrewRequests.js';
import { familyCandidate, lifeOf, lifeView } from '../engine/CrewLife.js';
import { sponsor } from '../engine/Employment.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';

function relations(view,esc){
  if(!view.ties.length)return '<p class="file-note">No close ties on record yet. Shared work can build friendships or expose rivalries.</p>';
  return view.ties.map(({label,other,where,active,together,close,affinity,family})=>
    `<div class="life-person"><div>${avatar(other,48)}</div><div>
    <strong>${esc(other.name)}</strong> · ${label}${family&&!close?' · strained':''}
    <br>${esc(where)}${together?' · together':''}
    ${affinity?'<br>Rapport '+(affinity>0?'+':'')+affinity+' / 12':''}
    ${active?'<br><button type="button" class="link-btn" data-action="open-life" data-arg="'+esc(other.name)+'">View life</button>':''}
    </div></div>`).join('');
}

export function lifePage(s,row,esc){
  const {person:c,id,index,ship}=row;
  const view=lifeView(s,c), p=lifeOf(c,ship);
  const q=id==='derelict'?null:familyCandidate(s,c,ship);
  const invited=sponsor(s,c);
  const influence=view.fit>=6?'Good fit · +1 morale':view.fit<0?'Unsettled · −1 morale':'Settled · steady morale';
  const unavailable=p.kin&&!view.ties.some(t=>t.family);
  return `<div class="life-goal"><span class="life-status">${view.met?'✓ Fulfilled':'◇ Working toward'}</span>
    <h4>${esc(view.title)}</h4>
    <p>${esc(view.action)}</p>
    <p class="file-note">Home · ${esc(systemById[view.home].short)}${p.visit?' · last visit day '+p.visit:''}</p>
    ${!c.isFounder&&!c.isPartner&&id!=='derelict'?`<strong>${influence}</strong>
    <p class="file-note">Reviewed every 28 days after 90 days of service. ${view.anchor?'Close ties here favour staying. ':''}${view.tension?'A difficult pairing makes leaving more attractive. ':''}Fit also affects pay talks.</p>`:''}</div>
    ${invited?`<div class="pay-bid">${esc(invited.record.name)} recommended ${esc(c.name)} for a job. <button type="button" class="link-btn" data-action="crew-page" data-arg="Pay">Review offer</button></div>`:''}
    ${c.request||c.objection?'<button type="button" class="link-btn" data-action="hq-personnel" data-arg="crew-requests">Review open requests</button>':''}
    ${c.requestLog?.length?'<h4>Decisions remembered</h4>'+c.requestLog.map(x=>'<p class="file-note">Day '+x.day+' · '+esc(memoryLine(x))+'</p>').join(''):''}
    ${savings(c,ship,esc)}
    <h4>Family &amp; friends</h4>
    ${unavailable?'<p>'+esc(p.name??'Relative')+' · no current posting on file</p>':''}
    ${q?`<section class="file-summary">
      <div class="life-person"><div>${avatar(q.person,56)}</div><div><strong>${esc(q.person.name)}</strong> · ${p.relation}<br>${esc(q.person.archetype)}<br>${esc(systemById[q.home].short)}</div></div>
      <p>${esc(q.person.traits.join(' · '))}</p>
      <p>${money(q.pay)}/day · ${money(q.fee)} to sign</p>
      ${q.targets.length?`<label>Joining<select class="family-ship">${q.targets.map(h=>`<option value="${esc(h.id)}">${esc(h.ship.name)}</option>`).join('')}</select></label>
      <button class="btn-secondary" type="button" data-action="family-hire" data-arg="${esc(id)}" data-index="${index}" data-seed="${q.seed}" ${s.guard()||s.company.cash<q.fee?'disabled':''}>Hire ${p.relation} · ${money(q.fee)}</button>${s.company.cash<q.fee?'<p>Insufficient signing funds.</p>':''}`:
      '<p>Dock a ship with a free berth at '+esc(systemById[q.home].short)+'.</p>'}
    </section>`:''}
    ${!q||view.ties.length?relations(view,esc):''}
    ${!view.met&&id!=='derelict'?`<button class="link-btn" type="button" data-action="crew-page" data-arg="${view.aim==='study'?'Academy':'Service'}">${view.aim==='study'?'Choose a course':'Review service & transfers'}</button>`:''}
    <p class="file-note">A relative or friend at another carrier may recommend them for a job. A signed term protects against recruitment.</p>`;
}
