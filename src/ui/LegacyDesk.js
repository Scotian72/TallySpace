import { familyView, familyEffect } from '../engine/Legacies.js';
import { background } from '../data/founding.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';

export function legacyNotice(s,esc) {
  const b=s.legacy;
  if(!b)return '';
  const due=b.partner&&(!b.decision||b.decision==='trained')&&s.day>=b.due&&s.day<=b.due+90;
  const graduate=b.children.length&&s.crewDepartures.cases.find(r=>r.reason==='graduate'&&r.person&&r.willing&&!r.outcome);
  if(!due&&!graduate)return '';
  const msg=due?'Your co-founder wants command. Answer by day '+(b.due+90)+'.':
    graduate.name+' is taking offers at '+systemById[graduate.port].short+' through day '+graduate.closes+'.';
  return `<div class="alert alert--info"><span>${esc(msg)}</span><button type="button" class="link-btn" data-action="hq-personnel" data-arg="family-register">Review family</button></div>`;
}

export function legacyDesk(s,esc,opened=false){
  if(!s.legacy)return '';
  const b=s.legacy;
  const {people,mate,local,firstRefusal,open,canParent,cost,buyout}=familyView(s);
  const co=mate?.person;
  const block=!!s.guard();
  const btn=(op,label,disabled=false)=>`<button type="button" class="btn-secondary" data-action="legacy" data-arg="${op}" ${disabled||block?'disabled':''}>${label}</button>`;
  const cash=s.company.cash;
  const portrait=(c,label,line)=>`<div class="kin-line">${avatar(c,52)}<div><strong>${esc(c.name)}</strong> · ${esc(label)}<br><span class="subtext">${esc(line)}</span></div></div>`;
  const hiring=new Map(s.getCrewDepartures().filter(r=>r.person).map(r=>[r.person.personnelId,r]));
  const adultCount=b.children.filter(k=>k.id).length;
  const notes={relieved:'Relieved before review',appointed:'Command granted',trained:'Coaching funded',declined:'Command refused',ignored:'Request went unanswered',cut:'Forced split',bought:'Negotiated buyout'};
  const origin=background(b.origin);
  const children=b.children.map(k=>{
    const age=Math.floor((s.day-k.born)/365);
    const p=people.get(k.id);
    const parent=people.get(k.parent)?.person;
    const r=hiring.get(k.id);
    const contact=r?.contact&&systemById[r.contact].short;
    const face=p?.person??{name:k.name,appearance:{version:1,seed:k.seed,palette:k.palette,species:k.species}};
    const place=k.id?(p?.where??'Out of contact'):'Home · '+systemById[k.home].short;
    const line='Child of '+(parent?.name??k.from)+' · '+place;
    const targets=r?.targets.filter(t=>t.free>0)??[];
    const impact=familyEffect(s,k);
    return `<article class="kin-card">
      ${portrait(face,'Age '+age,line)}
      <p>${esc(k.trait)} · ${esc(k.skill)} aptitude${k.grant?' · Scholarship':''}${impact<0?' · Family grievance':impact>0?' · Family goodwill':''}</p>
      ${!k.id?`<p class="subtext">Eligible on day ${k.born+6570}. ${k.grant?'Company funded their studies.':age<12?'Scholarships start at age 12.':'Funding adds 5 skill and 14 starting loyalty.'}</p>
      ${!k.grant&&age>=12?btn('grant|'+k.seed,'Sponsor studies · '+money(cost),cash<cost):''}`:
      r?`<p>${esc(r.person.archetype)} · ${esc(contact||'Unknown port')}</p>
      ${r.outcome==='retired'?'Retired':r.outcome==='owner'?'Independent owner':!r.willing?'Declined a berth with us.':!r.ready?'Available from day '+r.availableFrom:
        `<p class="subtext">${!r.outcome?'Local offers through day '+r.closes+'. ':''}${money(r.terms.wage)}/day · ${money(r.terms.signing)} to sign</p>
        ${targets.length?`<div class="recruit"><select aria-label="Assign ${esc(face.name)}">${targets.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select>
        <button type="button" data-action="rehire-crew" data-arg="${esc(r.id)}" ${block||cash<r.terms.signing?'disabled':''}>Offer berth</button></div>`:'Dock here with a spare bunk.'}`}`:
        p?`<p class="subtext">${esc(face.archetype)} · Level ${face.level} · Loyalty ${face.loyalty}</p>`:''}
      </article>`;
  });
  const notices=firstRefusal?'Command request':b.children.filter(k=>hiring.get(k.id)?.ready).length+' open to offers';
  return `<details class="panel legacy" id="family-register" ${opened?'open':''}>
    <summary>Generations &amp; Legacies <small>${notices}</small></summary>
    ${co?`<article class="kin-card founders">${portrait(co,origin.label,mate.where+' · Command '+co.effectiveSkill('command')+' · Loyalty '+co.loyalty+' · Morale '+co.morale)}
      <p>${esc(origin.story)}</p>
      <p>${notes[b.decision]??'Equal partners'}${open&&(!b.decision||b.decision==='trained')?' · Command review day '+b.due:''}</p>
      ${b.decision==='appointed' || b.trial.length?`<p class="subtext">First five jobs · ${b.trial.length}/5 · ${b.trial.filter(x=>x==='SUCCESS').length} full successes · ${b.trial.filter(x=>x==='FAILURE').length} failed</p>`:''}
      ${b.decision==='appointed'&&!b.judged?'<p>Four successes earn +4 watch morale. Two failures cost 8. Early removal costs 18 loyalty.</p>':''}
      ${firstRefusal?`<blockquote>“I put in half. When do I get to run a ship?”</blockquote>
        <p>Answer by day ${b.due+90}. Silence costs 24 loyalty. Refusing costs 12 to 18. Your captain’s effective Command is ${s.ship.captain?.effectiveSkill('command')??40}. Compare it with ${co.effectiveSkill('command')} before giving up the chair. The first five jobs affect watch morale.</p>
        <div class="controls">${btn('promote','Give flagship command',!local||!co.isFit)}${btn('decline','Decline on merit')}
        ${!b.decision?btn('train','Coach +4 · review in a year · '+money(cost),cash<cost):''}</div>`:''}
      ${open?`<details><summary>End the partnership</summary>
      <p>Relieve them of command and bring them aboard the docked flagship. Settlement costs half your cash plus 2,500 GT per additional ship, minimum 5,000 GT.</p>
      <p>Pay 3,500 GT extra to leave the door open. Forcing a split closes it and hurts relatives’ trust, including future applicants.</p>
      <div class="controls">${btn('bought|'+(buyout+3500),'Agree buyout · '+money(buyout+3500),!local||co.isCaptain||cash<buyout+3500)}
      ${btn('cut|'+buyout,'Force split · '+money(buyout),!local||co.isCaptain||cash<buyout)}</div></details>`:''}</article>`:''}
    <h3>Family register · ${b.children.length-adultCount} dependants · ${adultCount} adults</h3>
    <p>Children grow up ashore. At 18 they choose where to work. Carriers can sign them if you wait.</p>
    ${canParent?`<details><summary>Welcome a child into your family</summary><p>At a staffed port, fund a home ashore. Up to two children, three years apart, before age 65.</p>${btn('parent','Welcome child · '+money(cost),cash<cost||s.ship.travelPlan||s.currentSystem.wild)}</details>`:''}
    <div class="kin-grid">${children.join('')}</div>
    ${b.news.length?`<details><summary>Family log · day ${b.news[0].day}</summary>${b.news.map(n=>`<p>Day ${n.day} · ${esc(n.text)}</p>`).join('')}</details>`:''}
  </details>`;
}
