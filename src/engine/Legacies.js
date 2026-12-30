import { background, familyOrigin, originKey } from '../data/founding.js';
import { species } from '../data/species.js';
import { traits } from '../data/traits.js';
import { FIRST_NAMES } from '../data/names.js';
import { systemById } from '../data/systems.js';
import { specialistOf } from '../data/robotics.js';
import { formatTallies as money } from '../currency.js';
import { hashString, portraitIdentity } from './Appearance.js';
import { DAYS_PER_YEAR as YEAR, careerAge } from './Campaign.js';
import { identifyCrew } from './CrewRelations.js';
import { network, startLife } from './CrewLife.js';
import { recordDeparture } from './CrewDepartures.js';
import { recordPosting } from './CrewCareer.js';
import { profession } from './Professions.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import CrewGenerator from './CrewGenerator.js';
import RNG from './RNG.js';

const ADULT = 18*YEAR;
const clamp = n => Math.min(100,Math.max(0,n));
const skills = ['command','engineering','navigation','tactical'];
const validId = n => Number.isSafeInteger(n) && n>0;
const validPort = p => Object.hasOwn(systemById,p) && !systemById[p].wild;
const cost = 1800;
const limit = 2;
const rows = s => [...network(s)].filter(([,where])=>!where.record);
const event = (s,text) => {
  s.legacy.news.unshift({day:s.day,text});
  s.legacy.news.length=Math.min(30,s.legacy.news.length);
  s.log(text);
};

export function restoreLegacy(s,raw) {
  const origin=originKey(s.setupChoices?.friend?.origin);
  const partner=rows(s).find(([c])=>c.isPartner)?.[0];
  const day=n=>validId(n)&&n<=s.day;
  const id=n=>validId(n)&&n<s.crewRelations.next;
  const book={
    // Classic careers have no co-founder. Preserve the existing order of
    // personnel IDs until a family actually needs a reference to the player.
    origin, founder:s.founder&&(partner||id(raw?.founder))?identifyCrew(s,s.founder):null,
    partner:partner?identifyCrew(s,partner):id(raw?.partner)?raw.partner:null,
    due:validId(raw?.due)?raw.due:s.day+background(origin).review,
    decision:['appointed','relieved','declined','ignored','trained','bought','cut'].includes(raw?.decision)?raw.decision:null,
    trial:(Array.isArray(raw?.trial)?raw.trial:[]).filter(r=>['SUCCESS','PARTIAL','FAILURE'].includes(r)).slice(0,5),
    judged:raw?.judged===true,
    score:Number.isInteger(raw?.score)?Math.max(-60,Math.min(40,raw.score)):0,
    news:(Array.isArray(raw?.news)?raw.news:[]).filter(n=>day(n?.day)&&typeof n.text==='string').slice(0,30)
      .map(({day,text})=>({day,text:text.slice(0,320)})),
    children:[]
  };
  const used=new Set();
  for(const r of Array.isArray(raw?.children)?raw.children:[]){
    if(!day(r?.born)||!id(r.parent)||!validPort(r.home)||!Number.isInteger(r.seed)||r.seed<0||r.seed>0xffffffff||
       typeof r.name!=='string'||!r.name.trim()||typeof r.from!=='string'||!skills.includes(r.skill)||
       !traits.includes(r.trait)||!Object.hasOwn(species,r.species)||!Number.isInteger(r.potential)||
       !Number.isInteger(r.palette)||r.palette<0||r.palette>0xffffffff||used.has(r.seed)||
       (r.id!==null&&(!id(r.id)||r.id===r.parent||used.has('p'+r.id)||s.day-r.born<ADULT)))continue;
    used.add(r.seed);
    if(r.id)used.add('p'+r.id);
    book.children.push({name:r.name.slice(0,48),from:r.from.slice(0,48),born:r.born,parent:r.parent,seed:r.seed,
      home:r.home,species:r.species,palette:r.palette,trait:r.trait,skill:r.skill,potential:clamp(r.potential),
      grant:r.grant===true,id:r.id});
  }
  return book;
}

function birth(s,c,port) {
  const b=s.legacy, parent=identifyCrew(s,c);
  if(c.isFounder)b.founder=parent;
  let seed=hashString('birth|'+s.rng.seed+'|'+parent+'|'+s.day);
  while(b.children.some(k=>k.seed===seed))seed=(seed+1)>>>0;
  const rng=new RNG(seed);
  const surname=c.name.split(' ').at(-1).slice(0,26);
  const names=s.reservedCrewNames();
  s.company.availableCrew.forEach(p=>names.add(p.name));
  const first=rng.pick(FIRST_NAMES);
  let name=first+' '+surname;
  for(let i=2;names.has(name);i++)name=first+' '+surname+' '+i;
  const inheritable=c.traits.filter(t=>traits.includes(t));
  const face=portraitIdentity(c);
  const child={name,from:c.name,born:s.day,parent,seed,home:validPort(c.life?.home)?c.life.home:validPort(port)?port:'new-canaan',
    species:face.species,palette:face.palette??face.seed,trait:rng.pick(inheritable.length?inheritable:traits),
    skill:skills.slice().sort((a,b)=>c.attributes[b]-c.attributes[a])[0],
    potential:clamp(Math.round(0.45*c.hiddenPotential+0.55*rng.int(20,100))+rng.int(-6,6)),grant:false,id:null};
  b.children.push(child);
  event(s,c.name+' welcomed '+name+' at '+systemById[child.home].short+'. They will be 18 on day '+(s.day+ADULT)+'.');
}

function adult(s,k) {
  const gen=new CrewGenerator({rng:new RNG(k.seed),archetypes:s.crewGenerator.archetypes,traits});
  const c=gen.generateCandidate(null,k.home);
  const forbidden={Reckless:'Cautious',Cautious:'Reckless',Idealist:'Cynical',Cynical:'Idealist'};
  c.traits=[k.trait,...c.traits.filter(t=>t!==k.trait&&t!==forbidden[k.trait])].slice(0,3);
  c.species=k.species;
  c.speciesModifiers={...species[k.species].modifiers};
  c.appearance={version:1,species:k.species,seed:k.seed,palette:k.palette};
  c.bornDay=k.born;
  c.hiddenPotential=k.potential;
  c.attributes[k.skill]=Math.min(85,c.attributes[k.skill]+(k.grant?9:4));
  c.name=k.name;
  const names=s.reservedCrewNames();
  names.delete(k.name);
  for(const p of [...network(s).keys(),...s.company.availableCrew])names.add(p.name);
  for(let i=2;names.has(c.name);i++)c.name=k.name.slice(0,40)+' '+i;
  k.name=c.name;
  const parent=[...network(s).keys()].find(p=>p.personnelId===k.parent);
  const feeling=familyEffect(s,k);
  c.loyalty=clamp(c.loyalty+feeling+(k.grant?14:0));
  c.resolve=Math.round((c.loyalty+c.discipline)/2);
  c.personalHistory='Grew up at '+systemById[k.home].short+'. Child of '+(parent?.name??k.from)+'. '+
    (k.grant?'Studied on a company scholarship. ':'')+(feeling<0?'The founding dispute is still a sore point.':'');
  c.profession=profession(c);
  startLife(s,c,k.home);
  k.id=identifyCrew(s,c);
  recordDeparture(s,c,{location:k.home,name:systemById[k.home].short},'graduate');
  const offer=s.crewDepartures.cases[0];
  // A serious family breach can close the door even to a well-paid offer.
  if(feeling<0 && k.seed%100 < -feeling-(k.grant?20:0))offer.willing=false;
  event(s,c.name+' turned 18. '+(offer.willing?'Offer a berth at '+systemById[k.home].short+' through day '+offer.closes+'.':'They chose to look outside the company.'));
}

export function familyEffect(s,k) {
  const b=s.legacy;
  if(k.parent===b.partner)return b.score;
  if(k.parent===b.founder)return Math.round(b.score*(familyOrigin(b.origin)?0.8:0.25));
  const ancestor=b.children.find(a=>a.id===k.parent);
  return ancestor && [b.partner,b.founder].includes(ancestor.parent)?Math.round(b.score/2):0;
}

export function advanceLegacy(s) {
  const b=s.legacy;
  if(!b)return;
  if(b.partner && !['cut','bought','appointed','relieved'].includes(b.decision)){
    const partner=[s.ship,...s.fleet.map(e=>e.ship)].find(h=>h.captain?.isPartner);
    if(partner)settle(s,partner.captain,'appointed',12,'Took command of '+partner.name+'.');
    else if(s.day===b.due)event(s,'Your co-founder wants a command. Answer in Crew within 90 days.');
    else if(s.day>b.due+90 && !['ignored','declined'].includes(b.decision)){
      const p=rows(s).find(([c])=>c.isPartner)?.[0];
      if(p)settle(s,p,'ignored',-24,'You left the request for command unanswered.');
    }
  }
  // Only a real captain's outcomes count. Breaking a promise after one day
  // cannot bank the full goodwill from a promotion.
  if(b.decision==='appointed'&&!b.judged){
    const captain=[s.ship,...s.fleet.map(e=>e.ship)].find(h=>h.captain?.isPartner);
    if(b.trial.length===5){
      const won=b.trial.filter(r=>r==='SUCCESS').length;
      const failed=b.trial.filter(r=>r==='FAILURE').length;
      const weak=failed>=2;
      const strong=won>=4;
      const impact=weak?-8:strong?4:0;
      b.judged=true;
      b.score=Math.max(-60,Math.min(40,b.score+impact));
      const crew=captain===s.ship?s.company.crew:s.fleet.find(e=>e.ship===captain)?.crew??[];
      for(const c of crew)if(!c.isFounder)c.morale=clamp(c.morale+impact);
      event(s,'Founding command review · '+won+' successes, '+failed+' failures, '+(5-won-failed)+' partial. '+
        (weak?'The watch questions the appointment. Morale −8.':strong?'The crew backs the decision. Morale +4.':'The crew wants a steadier record.'));
    }else if(!captain){
      const p=rows(s).find(([c])=>c.isPartner)?.[0];
      if(p){
        b.judged=true;
        settle(s,p,'relieved',-18,'Lost command before completing five jobs. The broken promise stings.');
      }
    }
  }
  for(const k of b.children)if(!k.id&&s.day>=k.born+ADULT)adult(s,k);
  if(s.day%YEAR!==1)return;
  const year=Math.floor(s.day/YEAR);
  for(const [c,w] of rows(s)){
    if(c.isFounder||c.robot||specialistOf(c)?.identity==='Android'||!Object.hasOwn(species,c.species))continue;
    const age=careerAge(s,c).age;
    if(age<21||age>46||s.day-(c.joinedDay??1)<180)continue;
    const prior=c.personnelId?b.children.filter(k=>k.parent===c.personnelId):[];
    if(prior.length>=limit||prior.some(k=>s.day-k.born<3*YEAR))continue;
    const draw=hashString('household|'+s.rng.seed+'|'+portraitIdentity(c).seed+'|'+year)%100;
    if(draw<(c.isPartner?16:9))birth(s,c,w.ship?.location);
  }
}

function settle(s,c,decision,change,detail) {
  const b=s.legacy;
  const previous=new Map(b.children.map(k=>[k,familyEffect(s,k)]));
  b.decision=decision;
  b.score=Math.min(40,Math.max(-60,b.score+change));
  c.loyalty=clamp(c.loyalty+change);
  c.morale=clamp(c.morale+Math.round(change/2));
  const group=network(s);
  for(const [relative,post] of group){
    if(relative===c||relative.isFounder)continue;
    const child=b.children.find(k=>k.id===relative.personnelId);
    const impact=child?familyEffect(s,child)-previous.get(child):relative.life?.kin===b.partner?change:0;
    if(!impact)continue;
    relative.loyalty=clamp(relative.loyalty+Math.round(impact/2));
    relative.morale=clamp(relative.morale+Math.round(impact/3));
    if(post.record && decision==='cut' && child && familyEffect(s,child)<=-30)post.record.willing=false;
  }
  event(s,c.name+' · '+detail);
}

export function familyView(s){
  const b=s.legacy;
  const group=network(s);
  const people=new Map([...group].filter(([p])=>p.personnelId).map(([person,w])=>[person.personnelId,{person,...w}]));
  const mate=people.get(b.partner);
  const open=mate?.person.isPartner&&!mate.record;
  const local=open&&s.company.crew.includes(mate.person)&&!s.ship.travelPlan&&!s.currentSystem.wild;
  const firstRefusal=open&&!mate.person.isCaptain&&(!b.decision||b.decision==='trained')&&s.day>=b.due;
  const buyout=Math.max(5000,Math.floor(s.company.cash/2)+s.fleet.length*2500);
  const own=b.children.filter(k=>k.parent===b.founder);
  const canParent=s.founder && own.length<limit && !own.some(k=>s.day-k.born<3*YEAR) && careerAge(s,s.founder).age<65;
  return {people,mate,local,open,firstRefusal,buyout,canParent,cost};
}

function announce(s) {
  s.lastMessage=s.legacy.news[0].text;
  return {ok:true,message:s.lastMessage};
}

export function familyAction(s,action,value,buyOut) {
  const b=s.legacy;
  const fail=m=>s.say(m,false);
  const {mate,local,firstRefusal,buyout,canParent}=familyView(s);
  const pay=n=>{s.company.cash-=n; bookFlagshipFinance(s,{otherExpense:n});};
  if(action==='parent'){
    if(!canParent||s.ship.travelPlan||s.currentSystem.wild||s.company.cash<cost)return fail('Need a staffed port, family time and '+money(cost)+'.');
    pay(cost);
    birth(s,s.founder,s.ship.location);
    return announce(s);
  }
  if(action==='grant'){
    const k=b.children.find(a=>String(a.seed)===String(value));
    if(!k||k.grant||k.id||s.day-k.born<12*YEAR||s.day-k.born>=ADULT||s.company.cash<cost)return fail('Scholarships need funds and a student aged 12 to 17.');
    k.grant=true;
    pay(cost);
    event(s,'Funded '+k.name+'’s studies in '+k.skill+' for '+money(cost)+'.');
    return announce(s);
  }
  const c=mate?.person;
  if(!c?.isPartner||mate.record)return fail('No active co-founder.');
  if(action==='cut'||action==='bought'){
    if(!local||s.comeback.ashore||s.ship.captain===c||s.derelict?.crew?.includes(c))return fail('Transfer them to the docked flagship and relieve them of command first.');
    const price=buyout+(action==='bought'?3500:0);
    if(Number(value)!==price||s.company.cash<price)return fail('Check the current price and available cash.');
    const flight=buyOut(c,price);
    if(flight)return fail(flight);
    // A co-owner receives the quoted settlement once, without salary floors.
    const record=s.crewDepartures.cases.find(r=>r.person===c);
    c.wage=c.baseWage=180+10*c.level;
    c.archetype=c.archetype.replace(/^Best friend · /,'');
    const cut=action==='cut';
    record.willing=!cut;
    settle(s,c,action,cut?-60:5,(cut?'Forced split. They refuse to return.':'Left on negotiated terms.')+' Paid '+money(price)+'.');
    recordPosting(s,c,s.ship,b.news[0].text);
    return announce(s);
  }
  if(!firstRefusal)return fail('There is no command request awaiting an answer.');
  if(action==='promote'&&local){
    const result=s.assignCaptain(s.company.crew.indexOf(c));
    if(!result.ok)return result;
    settle(s,c,'appointed',12,'You handed over command of '+s.ship.name+'.');
  }else if(action==='train'&&!b.decision&&s.company.cash>=cost){
    pay(cost);
    c.attributes.command=Math.min(100,c.attributes.command+4);
    b.due=s.day+YEAR;
    settle(s,c,'trained',4,'Funded command coaching. Review again on day '+b.due+'.');
  }else if(action==='decline'){
    settle(s,c,'declined',familyOrigin(b.origin)?-18:-12,'You decided against a promotion. They wanted the chair.');
  }else return fail('Check funds, posting and fitness for command.');
  recordPosting(s,c,mate.ship,b.news[0].text);
  return announce(s);
}

export function legacyProblems(s){
  const b=s.legacy;
  if(!b)return ['Missing family register'];
  const ids=new Set(),seeds=new Set();
  for(const k of b.children){
    if(seeds.has(k.seed)||!validPort(k.home)||!validId(k.parent)||k.born>s.day||
      (k.id&&(ids.has(k.id)||k.id===k.parent||s.day-k.born<ADULT)))return ['Invalid family register'];
    ids.add(k.id);
    seeds.add(k.seed);
  }
  return [];
}
