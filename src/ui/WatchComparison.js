import { WATCH, SUBJECTS, score, suitability } from '../engine/Professions.js';
import {stamp} from './PixelStamps.js';
import {avatar} from './art.js';
import {formatTallies as gt} from '../currency.js';

const ranking={default:'Standard order',tired:'Most fatigued',pay:'Lowest daily pay',term:'Next expiry',
  morale:'Lowest morale',loyalty:'Lowest loyalty',veteran:'Most watches',performance:'Highest reliability'};
const roles={pilot:'Pilot',navigator:'Navigator',engineer:'Engineer',security:'Security',executive:'Executive officer',
  medic:'Medic',science:'Science',quartermaster:'Quartermaster',negotiator:'Negotiator',rescue:'Rescue',
  boarding:'Boarding',signals:'Signals',steward:'Steward'};
export function rankingControl(selected){
  const options=(data,prefix='')=>Object.entries(data).map(([k,v])=>
    '<option value="'+prefix+k+'" '+(selected===prefix+k?'selected':'')+'>'+v+'</option>').join('');
  return '<label><span>Rank crew by</span><select data-action="personnel-sort">'+options(ranking)+
    '<optgroup label="Watch suitability">'+options(roles,'watch-')+'</optgroup>'+
    '<optgroup label="Skill">'+options(SUBJECTS)+'</optgroup></select></label>';
}
function head(s,r,esc){
  const c=r.person;
  return avatar(c,42,s.getCrewAge(c).age)+'<b>'+esc(c.name)+'</b><small>'+esc(r.ship.name)+'</small>';
}
export function personnelLabel(s,r,sort,esc){
  const c=r.person;
  const post=sort?.slice(6);
  const tag=sort?.startsWith('watch-')&&Object.hasOwn(roles,post)?roles[post]+' '+Math.round(suitability(c,post)):
    Object.hasOwn(SUBJECTS,sort)?SUBJECTS[sort]+' '+score(c,sort):
    sort==='veteran'?r.command.watches+' watches':sort==='performance'?r.command.reliability+' reliability':
    sort==='loyalty'?'Loyalty '+Math.round(c.loyalty):'Level '+c.level;
  const alerts=[!c.isFit?'Unfit':'',r.category.notice?'Leaving':'',r.category.bids?'Rival offer':'',
    r.category.raises?'Pay request':'',r.category.renewal?r.term+'d left':'',c.fatigue>=55?'Tired':'',
    r.category.low?'Low morale':'',r.category.command?'Command ready':''].filter(Boolean);
  return `<span class="duty-identity">${avatar(c,42,s.getCrewAge(c).age)}
    <span><strong>${esc(c.name)}</strong><span class="subtext">${stamp(r.primary)}${esc(r.primary)} · ${esc(r.ship.name)} · ${esc(r.role)}</span></span></span>
    <small>${tag} · ${gt(r.wage)}/day · morale ${Math.round(c.morale)} · fatigue ${Math.round(c.fatigue)}</small>
    ${alerts.length?'<span class="watch-flags">'+alerts.join(' · ')+'</span>':''}`;
}
function ready(r){
  if(r.captain)return 'In command';
  if(!r.person.isFit)return 'Unfit';
  if(r.command.ready)return 'Ready';
  return 'Needs '+Object.entries(r.command.met).filter(([,ok])=>!ok).map(([k])=>({skill:'leadership',jobs:'jobs',watches:'watches',reliability:'reliability'})[k]).join(', ');
}
export function compareWatches(s,people,esc){
  if(!people.length)return '';
  const fields=[
    ['Daily pay',r=>gt(r.wage)],['28 days',r=>gt(28*r.wage)],['Command',ready],
    ['Reliability',r=>r.command.reliability],['Morale',r=>Math.round(r.person.morale)],
    ['Fatigue',r=>Math.round(r.person.fatigue)],['Loyalty',r=>Math.round(r.person.loyalty)],
    ['Term',r=>r.term?r.term+'d':r.category.partner?'Owner':'Monthly']
  ];
  const row=(k,vals,highlight=false)=>'<div><span>'+k+'</span>'+vals.map(v=>
    '<b class="'+(highlight&&v===Math.max(...vals)&&vals[0]!==vals[1]?'good':'')+'">'+esc(String(v))+'</b>').join('')+'</div>';
  return `<section id="watch-compare" tabindex="-1">
    <div class="panel-head"><strong>Compare crew</strong><button type="button" data-action="watch-compare-clear">Clear</button></div>
    <div class="watch-heads"><span>On file</span>${people.map(r=>'<div>'+head(s,r,esc)+'</div>').join('')}</div>
    ${people.length===2?`<div class="watch-table">${fields.map(([k,fn])=>row(k,people.map(fn))).join('')}</div>
      <details open><summary>Watch suitability</summary><div class="watch-table">
        ${Object.keys(WATCH).map(k=>row(roles[k],people.map(r=>Math.round(suitability(r.person,k))),true)).join('')}
      </div></details><small>Ratings reflect current ability. Check fitness, location and job restrictions before assigning.</small>`:
    '<p>Choose another crew member, even on a different posting.</p>'}
  </section>`;
}
