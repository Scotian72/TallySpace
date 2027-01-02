import { peoples } from '../data/peoples.js';
import { specialistOf } from '../data/robotics.js';
import { lifePage } from './LifePage.js';
import { payPage } from './PayDesk.js';
import { bargain, SUBJECTS, DEPARTMENTS, strengths, score, effective, suitability, WATCH } from '../engine/Professions.js';
import { FORMATS, tuition } from '../engine/Academy.js';
import { recommendations, POSTS } from '../engine/Officers.js';
import { marketWage } from '../engine/Growth.js';
import { formatTallies as money } from '../currency.js';
import { avatar } from './art.js';

function heritage(c){
  const key=specialistOf(c)?.identity==='Android'?'robot':c.species;
  const p=peoples[key];
  return p?`<button type="button" class="link-btn" data-action="intel-profile" data-arg="species|${key}">${p.name}</button>`:String(key).replace(/[^a-z]/gi,'');
}
const badges={
  Medical:['#70e9c6','M5 1h4v4h4v4H9v4H5V9H1V5h4z'],
  Military:['#ff927d','M1 1h12v7h-2v2H9v2H8v1H6v-1H5v-2H3V8H1z'],
  Science:['#beafff','M4 1h6v2H9v3h1v2h2v2h1v3H1v-3h1V8h2V6h1V3H4zM5 8h4V7H8V3H6v4H5z'],
  Engineering:['#ffc06e','M1 1h2v3h2V1h2v5H6v2H4v5H2V7H1zM10 1h2v7h1v5H9V8h1z'],
  Navigation:['#83caff','M6 1h2v2h1v2h1v2h1v2h1v2h1v2h-2v-1H9v-1H5v1H3v1H1v-2h1V9h1V7h1V5h1V3h1z'],
  Command:['#f2d484','M1 3h2V2h2V1h4v1h2v1h2v3h-2V5H9V4H5v1H3v1H1zm0 6h2V8h2V7h4v1h2v1h2v3h-2v-1H9v-1H5v1H3v1H1z'],
  Commercial:['#9edc78','M1 2h12v3H1zm2 4h10v3H3zm-2 4h12v3H1z'],
  Logistics:['#fab47a','M1 2h12v11H1zM6 3v4h2V3z'],
  Intelligence:['#86eeff','M1 9h2v4H1zm3-3h2v7H4zm3-3h2v10H7zm3-2h2v12h-2z'],
  Government:['#f5cd7c','M1 4h2V3h2V2h4v1h2v1h2v2H1zm1 3h2v4H2zm4 0h2v4H6zm4 0h2v4h-2zm-9 5h12v1H1z'],
  Civilian:['#a7e79c','M6 1h2v2h2v2h2v2h1v1h-2v5H8V9H6v4H3V8H1V7h1V5h2V3h2z']
};
const badge=name=>`<span class="file-badge" style="color:${badges[name][0]}"><svg aria-hidden="true" viewBox="0 0 14 14" width="16" height="16"><path fill="currentColor" fill-rule="evenodd" d="${badges[name][1]}"/></svg>${name}</span>`;
const meter=(name,value,color)=>`<div class="file-meter" style="--ink:${color}"><span>${name}</span><b>${value}</b><i style="--amt:${value}%"></i></div>`;
export function profileLink(c,esc){
  return `<button class="link-btn open-file" type="button" data-action="crew-file" data-arg="${esc(c.name)}">View profile</button>`;
}
export function captainPlan(s,crew,ship,id,esc){
  const picks=recommendations(crew,ship);
  if(!picks.length)return '';
  return `<details class="watch-plan"><summary>${esc(ship.captain.name)} recommends ${picks.length} appointment${picks.length===1?'':'s'}</summary>
    ${picks.map(x=>`<p>${esc(x.person.name)} · <strong>${POSTS[x.post].name} ${x.rating}</strong></p>`).join('')}
    <small>Only fills open posts. You can change each assignment manually.</small>
    <button class="btn-secondary" type="button" data-action="fill-watch" data-arg="${esc(id)}" ${s.guard()?'disabled':''}>Let captain fill vacancies</button></details>`;
}
const bestFits=c=>Object.keys(POSTS).map(post=>({post,rating:suitability(c,post)})).sort((a,b)=>b.rating-a.rating);
export function summary(c){
  const best=bestFits(c)[0];
  return `${badge(strengths(c)[0].name)} · ${POSTS[best.post].name} ${best.rating} · Talent in ${SUBJECTS[c.profession.talent]}`;
}

function skills(c){
  return `<p class="file-note">Base → on duty. Level and fatigue affect performance. ★ marks a talent with double practice in that specialty.</p>
    <div class="file-depts">${strengths(c).map(({name})=>`<section>${badge(name)}
      ${Object.keys(DEPARTMENTS[name]).map(k=>`<div class="file-meter" style="--ink:${badges[name][0]}"><span>${SUBJECTS[k]}${c.profession.talent===k?' ★':''}</span>
      <b>${score(c,k)} → ${effective(c,k)}</b><i style="--amt:${score(c,k)}%"></i></div>`).join('')}</section>`).join('')}</div>`;
}

function academy(s,row,esc){
  const {person:c,ship,entry,id,index,wage}=row;
  const t=c.study;
  const ref=esc(id)+'|'+index;
  const disabled=s.guard()?'disabled':'';
  const q=Object.entries(FORMATS).map(([key])=>[key,tuition(s,ship,c,key,entry)]);
  return `<h4>Professional studies</h4>
    <p>Intellect ${c.profession.intellect} · Discipline ${Math.round(c.discipline)} · Morale ${Math.round(c.morale)}</p>
    ${t?`<div class="file-summary"><strong>${SUBJECTS[t.key]} · ${FORMATS[t.mode].name}</strong>
    ${meter(t.done+' / '+FORMATS[t.mode].days+' days · '+(t.hard?'Intensive':'Standard'),Math.round(t.done/FORMATS[t.mode].days*100),'#76eaca')}
    ${!c.isFit||c.fatigue>=80?'<p>Paused for recovery.</p>':''}
    <button type="button" class="btn-ghost" data-action="academy-study" data-arg="${ref}|${t.key}|leave|normal" ${disabled}>Withdraw without refund</button></div>`:
    `<div class="file-study"><label>Subject<select class="study-topic">${Object.entries(DEPARTMENTS).map(([dept,list])=>`<optgroup label="${dept}">${Object.entries(list).map(([k,name])=>`<option value="${k}" ${c.profession.talent===k?'selected':''}>${name} · ${score(c,k)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label>Study load<select class="study-load"><option value="normal">Standard · +1 fatigue/day</option><option value="hard">Intensive · +4 fatigue/day</option></select></label>
      ${q.map(([key,f])=>`<section><strong>${key==='online'?'Online · travel allowed':esc(f.school??'Campus')} · ${f.days} days</strong>
        <p>${money(f.fee)} tuition + ${money(wage*f.days)} regular pay over ${f.days} days</p>
        <button type="button" class="btn-secondary" data-action="study-start" data-arg="${ref}" data-format="${key}" ${disabled||f.blocker?'disabled':''}>Enroll · ${money(f.fee)}</button>
        ${f.blocker?`<small>${esc(f.blocker)}</small>`:''}</section>`).join('')}</div>`}
    <p class="file-note">Pass at 55%. Effort, rest, aptitude and morale affect your grade. Up to +4 online or +5 on campus. Injury or fatigue of 80 pauses study. Leaving campus early forfeits tuition. Wages continue.</p>
    ${(c.education??[]).slice().reverse().map(x=>`<p>Day ${x.day} · ${SUBJECTS[x.key]} · ${x.grade}% · ${x.grade>=55?'Passed +'+x.gain:'Failed'}</p>`).join('')}`;
}

function entryCrew(s,row){
  if(row.id==='flagship')return s.activeCrew();
  return row.entry?s.fleetView(row.entry).activeCrew():[];
}

import {supportsPoweredEquipment} from '../engine/ShipPower.js';
import {frames,frameOf,communities,activeBonuses,bonusText} from '../data/communities.js';
import {personalQuote} from '../engine/Provisioning.js';

function supplies(s,c,esc){
  const q=personalQuote(s,c);
  if(!q)return '';
  const {spec,stock,kit,food,discount,kitBlocker,foodBlocker}=q;
  const i=s.company.crew.indexOf(c);
  const bio=communities[c.species];
  const draw=s.ship.modules?.includes('mixed-habitat')&&supportsPoweredEquipment(s.ship)?1:2;
  const access=i>=0&&!s.ship.travelPlan&&s.hasShipyard();
  return `${bio&&!c.specialistId?`<small>Typical lifespan ${bio.life} years · ${bio.trade}</small><small>Species · ${bonusText(activeBonuses(c))} · 20% total</small>`:''}
    ${c.species==='mubb'?`<details><summary>${frameOf(c).name} frame · ${c.frameCharge?Math.ceil(c.frameCharge/draw)+' duty days':'manual controls'}</summary>
      <div class="people-id">${avatar({...c,showPilot:true},96)}<p>${esc(c.name)} · 6 inches tall. A specialist frame redistributes the same 20%. When charge runs out, the utility frame restores ${bonusText(frames.utility.bonus)}.</p></div>
      <p>Fit a replacement at a shipyard on the flagship. The old frame goes back to the guild. A service lasts 90 duty days, or 180 in a powered mixed habitat.</p>
      ${Object.entries(frames).filter(([key])=>key!=='utility').map(([key,f])=>{
        const cost=c.frame===key?620:f.price;
        return `<button type="button" data-action="mubb-frame" data-arg="${i}|${key}" ${!access||cost>s.company.cash||c.frame===key&&c.frameCharge===180?'disabled':''}>${c.frame===key?'Service ':'Fit '}${f.name} · ${bonusText(f.bonus)} · ${money(cost)}</button>`;
      }).join('')}
    </details>`:''}
    <details><summary>Personal supplies · ${stock} duty days${c.outfit?' · '+spec.kit:''}</summary>
    <p>${spec.food} reduces fatigue by 1 per duty day alongside normal ship stores. ${spec.kit} adds 6 percentage points to ${spec.role} effectiveness before strain.</p>
    ${i<0?'Transfer to the flagship to restock.':`<small>${spec.council} · ${discount?discount+'% port discount':'import prices'}</small>
    <div class="controls">
      <button type="button" data-action="personal-food" data-arg="${i}" ${foodBlocker?'disabled':''}>30 days · ${money(food)}</button>
      <button type="button" data-action="personal-kit" data-arg="${i}" ${kitBlocker?'disabled':''}>Fit ${spec.kit} · ${money(kit)}</button>
    </div><small>${[...new Set([foodBlocker,kitBlocker])].filter(Boolean).map(esc).join(' ')}</small>`}
    </details>`;
}

export function dossier(s,row,tab,esc,body){
  const {person:c,ship,role,wage,id}=row;
  const top=strengths(c)[0];
  const tabs=['Overview','Skills','Life','Pay','Academy','Service'];
  const page=tabs.includes(tab)?tab:'Overview';
  const fit=bestFits(c).slice(0,3);
  const age=s.getCrewAge(c);
  const crew=entryCrew(s,row);
  const deal=bargain(crew,ship.captain);
  const duty=c.post==='rescue'?'A fit Rescue Lead rated 65+ saves a day on fleet pod pickups.':
    c.post==='boarding'?'Join the boarding team to use your breaching skills.':
    deal.speaker===c?(id==='flagship'?'Direct counteroffer · +'+(8+deal.bonus)+'% at eligible company offices.':
      'Funded public contracts · +'+deal.bonus+'% in a tiered career.'):'';

  return `<article id="personnel-detail" tabindex="-1" class="crew-file" style="--dept:${badges[top.name][0]}">
    <header><div class="file-image">${avatar(c,96,age.age)}</div><div>
      ${badge(top.name)} <span class="file-level">LV ${c.level}</span><h3>${esc(c.name)}</h3>
      <strong>${esc(role)}</strong> · Age ${age.age}<br>${esc(ship.name)} · ${money(wage)}/day</div></header>
    <div class="file-tabs">${tabs.map(k=>`<button type="button" data-action="crew-page" data-arg="${k}" aria-pressed="${k===page}">${k}</button>`).join('')}</div>
    <div class="file-content">
    ${page==='Life'?lifePage(s,row,esc):page==='Pay'?payPage(s,row,esc):page==='Skills'?skills(c):page==='Academy'?(id==='derelict'?'<p>Return to the ship before starting a course.</p>':academy(s,row,esc)):page==='Service'?body.service:
    `<div class="file-vitals">${meter('Morale',Math.round(c.morale),'#6fe0ac')}${meter('Loyalty',Math.round(c.loyalty),'#8ecbff')}${meter('Fatigue',Math.round(c.fatigue),'#f5b771')}</div>
      <p>${esc(c.archetype)} · ${heritage(c)} · ${c.isFit?'Fit for duty':'Injured · '+c.injuredDays+'d'}</p>
      <div class="tags">${c.traits.map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div>
      ${c.personalHistory?`<p class="file-note">${esc(c.personalHistory)}</p>`:''}
      ${c.profession.field?`<p>Field experience · ${esc(c.profession.field)}</p>`:''}
      ${supplies(s,c,esc)}
      <h4>Strongest posts</h4>
      <div class="file-fits">${fit.map(({post,rating})=>meter(POSTS[post].name,rating,'var(--dept)')).join('')}</div>
      <p>★ ${SUBJECTS[c.profession.talent]} talent · Intellect ${c.profession.intellect}</p>
      ${!c.isFounder&&!c.isPartner?`<p class="file-note">Market estimate · ${money(marketWage(c))}/day</p>`:''}
      ${c.study?`<p>Studying ${SUBJECTS[c.study.key]} · ${c.study.done}/${FORMATS[c.study.mode].days} days</p>`:''}
      ${body.overview}
      ${duty?`<p>${duty}</p>`:''}
      ${c.post && WATCH[c.post]?`<p class="file-note">${POSTS[c.post].name} uses ${WATCH[c.post].map(k=>SUBJECTS[k]).join(' + ')} · ${suitability(c,c.post)}/100</p>`:''}`}
    </div></article>`;
}
