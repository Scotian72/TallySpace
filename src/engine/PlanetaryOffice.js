import { FIRST_NAMES, LAST_NAMES } from '../data/names.js';
import { hashString } from './Appearance.js';
import { departureReason } from './CrewDepartures.js';
import { wingPostingBlocker } from './CarrierWing.js';
import { releaseShipAssignments } from './Fleet.js';
import { recordPosting } from './CrewCareer.js';
import { identifyCrew } from './CrewRelations.js';
import { reserveBalance } from './CashPlan.js';
import { systemById } from '../data/systems.js';

export const offices = {
  governor:{title:'Governor',skill:'command',rate:48},
  works:{title:'Public works',skill:'engineering',rate:24,options:['needs','housing','solar','lines','land']},
  industry:{title:'Industry',skill:'engineering',rate:28,options:['needs','mine','smelter','toolshop','workshop','foundry']},
  services:{title:'Public services',skill:'command',rate:22,options:['needs','farm','water','clinic','scrubber','recycler']}
};
export const departments=['works','industry','services'];
export const term=28;
export const limits=[0,5000,10000,20000,30000,50000];
export const continuityLimits=[0,2500,5000,10000];
export const repairLimits=[0,1800,4500,9000];
export const supplyLimits=[0,15000,30000,50000,75000,100000];
export const floors=[0,10000,25000,50000,100000,250000];
const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export const staffOf=s=>Object.values(s.outposts?.projects??{}).flatMap(p=>
  Object.values(p.cabinet?.staff??{}).flatMap(a=>a.person?[a.person]:[]));
export const interval=rating=>rating>=75?2:rating>=50?3:4;
export const saving=rating=>Math.floor(rating/5);
export const salaries=p=>Object.values(p.cabinet?.staff??{}).reduce((n,a)=>n+a.daily,0);
export const period=(c,day)=>c.opened+Math.floor((day-c.opened)/term)*term;

function candidate(p,role,i){
  const seed=hashString([p.port,p.filed,role,i].join('/'));
  const name=FIRST_NAMES[seed%FIRST_NAMES.length]+' '+LAST_NAMES[(seed>>>8)%LAST_NAMES.length];
  const rating=(i===0?50:75)+(seed>>>16)%20;
  return {name,rating,daily:offices[role].rate+(i?26:0),local:i};
}

export function restore(p,day,raw,toCrew,seen) {
  const start=period(p.colony,day);
  const b={start,cursor:valid(raw?.cursor,2)?raw.cursor:0,staff:{},budgets:{},auto:false,review:day+1,
    continuity:{limit:0,spent:raw?.start===start && valid(raw?.continuity?.spent,10000)?raw.continuity.spent:0},
    repairs:{limit:0,spent:raw?.start===start && valid(raw?.repairs?.spent,9000)?raw.repairs.spent:0},
    supplies:{limit:0,committed:raw?.start===start && valid(raw?.supplies?.committed,100000)?raw.supplies.committed:0},
    floor:floors.includes(raw?.floor)?raw.floor:25000,
    log:(Array.isArray(raw?.log)?raw.log:[]).filter(x=>typeof x==='string').slice(0,10).map(x=>x.slice(0,180))};
  for(const key of departments){
    const old=raw?.budgets?.[key];
    b.budgets[key]={once:old?.once===true,limit:limits.includes(old?.limit)?old.limit:0,
      focus:offices[key].options.includes(old?.focus)?old.focus:'off',
      used:raw?.start===start && valid(old?.used,50000)?old.used:0};
  }
  for(const key of Object.keys(offices)){
    const a=raw?.staff?.[key];
    if(!a || !valid(a.since,day) || a.since<p.colony.opened)continue;
    if([0,1].includes(a.local))b.staff[key]={...candidate(p,key,a.local),since:a.since};
    else {
      const r=a.person;
      if(!r || !toCrew || typeof r.name!=='string' || !r.name || seen.has(r.name) || r.isFounder || r.isPartner ||
        !valid(r.attributes?.[offices[key].skill],100) || !valid(a.daily,100000) || a.daily<offices[key].rate)continue;
      const person=toCrew(r);
      person.setCaptainStatus(false);
      person.post=null;
      seen.add(r.name);
      b.staff[key]={person,name:r.name,rating:r.attributes[offices[key].skill],daily:a.daily,since:a.since};
    }
  }
  if(b.staff.governor){
    b.auto=raw?.auto===true;
    if(continuityLimits.includes(raw?.continuity?.limit))b.continuity.limit=raw.continuity.limit;
    if(repairLimits.includes(raw?.repairs?.limit))b.repairs.limit=raw.repairs.limit;
    if(supplyLimits.includes(raw?.supplies?.limit))b.supplies.limit=raw.supplies.limit;
    if(valid(raw.review,day+4) && raw.review>day)b.review=raw.review;
  }
  return b;
}

function transferBlocker(s,person){
  if(s.ship.travelPlan || s.ship.activeContract) return 'Dock and finish the flagship job first.';
  if(!person)return s.company.crew.length>=s.ship.maxCrew?'Free a bunk on the flagship.':null;
  if(person.isFounder||person.isPartner||person===s.ship.captain)return 'Owners and the serving captain stay aboard.';
  if(person.outsideOffer)return 'Resolve the competing offer before a planetary posting.';
  if(!person.isFit || person.study || person.career?.course || departureReason(person,s.day) || person.safetyNoticeDay ||
     person.wageArrears?.owed)return 'Resolve injury, training, notice or unpaid duties first.';
  if(person.post || person.personnelId && person.personnelId===s.flagshipDeputy)return 'Release their shipboard post or deputy duty first.';
  if(s.activeCrew().length<=s.ship.minCrew)return 'Another fit hand is needed to maintain minimum crew.';
  return wingPostingBlocker(s.ship,person.name);
}

function offer(s,p,key,person,i){
  const office=offices[key];
  const a=person?{person,name:person.name,rating:person.attributes[office.skill],
    daily:Math.max(office.rate,s.crewDailyPay(person)+5)}:candidate(p,key,i);
  const fee=person?0:a.daily*7;
  const blocker=person?transferBlocker(s,person):null;
  return {...a,fee,blocker:blocker || (p.arrears?'Clear local arrears first.':
    s.company.cash-fee<reserveBalance(s)+a.daily*Math.max(1,s.cashReserveDays||0)?'Protect company payroll and reserves.':null)};
}

export function slate(s,p){
  const b=p.cabinet;
  return Object.entries(offices).map(([key,office])=>{
    const staff=b.staff[key];
    const applicants=staff?[]:[0,1].map(i=>offer(s,p,key,null,i));
    if(!staff)s.company.crew.forEach((person,i)=>{
      if(!person.isFounder && !person.isPartner)applicants.push({...offer(s,p,key,person),index:i});
    });
    return {key,...office,staff,applicants,blocker:staff?.person?transferBlocker(s):null};
  });
}

export function entry(p,day,text,note){
  p.cabinet.log.unshift('Day '+day+' · '+text);
  p.cabinet.log.length=Math.min(10,p.cabinet.log.length);
  note(text);
}

export function order(s,p,value,note,pay){
  if(!p.colony?.opened || !p.cabinet || typeof value!=='string')return s.say('Open the colony first.',false);
  const b=p.cabinet;
  const [op,key,arg,...extra]=value.split(':');
  const reject=()=>s.say('Review the current planetary appointments and limits.',false);
  if(extra.length)return reject();
  if(op==='run' && b.staff.governor && ['on','off'].includes(key) && arg===undefined){
    b.auto=key==='on';
    return s.say(b.auto?'Governor authorized for funded departments.':'No further starts. Existing projects continue.');
  }
  if(op==='continuity' && b.staff.governor && continuityLimits.some(n=>String(n)===key) && arg===undefined){
    b.continuity.limit=Number(key);
    delete b.continuity.status;
    return s.say(b.continuity.limit?'Local emergency shifts authorized. Earlier spending still counts.':'Emergency shifts stopped.');
  }
  if(op==='repairs' && b.staff.governor && repairLimits.some(n=>String(n)===key) && arg===undefined){
    b.repairs.limit=Number(key);
    delete b.repairs.status;
    return s.say(b.repairs.limit?'Daily maintenance delegated. Charges this period still count.':'Repairs returned to manual control.');
  }
  if(op==='supplies' && b.staff.governor && supplyLimits.some(n=>String(n)===key) && arg===undefined){
    b.supplies.limit=Number(key);
    delete b.supplies.status;
    return s.say(b.supplies.limit?'Governor will check supply bids daily. Existing commitments still count.':'Supply authority stopped. Awarded freight continues.');
  }
  if(op==='floor' && floors.some(n=>String(n)===key) && arg===undefined){
    b.floor=Number(key);
    return s.say('Governor cash floor updated.');
  }
  if(!Object.hasOwn(offices,key))return reject();
  const budget=b.budgets[key];
  if(op==='limit' && budget && limits.some(n=>String(n)===arg)){
    budget.limit=Number(arg);
    return s.say('Department limit changed. Prior spending still counts.');
  }
  if(op==='mode' && budget && ['once','repeat'].includes(arg)){
    budget.once=arg==='once';
    return s.say(budget.once?'Stop this mandate after the next start.':'Repeat within the department limit.');
  }
  if(op==='focus' && budget && ['off',...offices[key].options].includes(arg)){
    budget.focus=arg;
    return s.say('Construction instructions updated.');
  }
  const a=b.staff[key], title=offices[key].title;
  let line;
  if(op==='release' && a && arg===undefined){
    if(a.person){
      const blocker=transferBlocker(s);
      if(blocker)return s.say(blocker,false);
      s.company.crew.push(a.person);
      s.ship.crewCount=s.company.crew.length;
      recordPosting(s,a.person,s.ship,'Returned from '+title+' at '+systemById[p.port].short);
    }
    delete b.staff[key];
    if(key==='governor'){b.auto=false;b.continuity.limit=0;b.supplies.limit=0;b.repairs.limit=0;}
    line=a.name+(a.person?' returned to the flagship.':' stepped down from '+title+'.');
  }else if(!a && /^(0|[1-9]\d{0,3})$/.test(arg) && (op==='hire'||op==='promote')){
    const person=op==='promote'?s.company.crew[Number(arg)]:null;
    if(op==='promote'?!person:Number(arg)>1)return reject();
    const {fee,blocker,...official}=offer(s,p,key,person,Number(arg));
    if(blocker)return s.say(blocker,false);
    if(fee)pay(fee);
    if(person){
      identifyCrew(s,person);
      releaseShipAssignments(s.ship,s.company.crew,person);
      s.removeCrewMember(person);
      person.setCaptainStatus(false);
      recordPosting(s,person,systemById[p.port],'Promoted to '+title);
    }
    b.staff[key]={...official,since:s.day};
    line=official.name+' appointed to '+title+' at '+systemById[p.port].short+'.';
  }else return reject();
  entry(p,s.day,line,note);
  return s.say(line);
}

export function validCabinet(p,day){
  const b=p.cabinet;
  return p.colony?.opened && b.start===period(p.colony,day) && floors.includes(b.floor) && (!b.auto||!!b.staff.governor)
    && continuityLimits.includes(b.continuity?.limit) && valid(b.continuity.spent,10000) && (!b.continuity.limit||!!b.staff.governor)
    && repairLimits.includes(b.repairs?.limit) && valid(b.repairs.spent,9000) && (!b.repairs.limit||!!b.staff.governor)
    && supplyLimits.includes(b.supplies?.limit) && valid(b.supplies.committed,100000) && (!b.supplies.limit||!!b.staff.governor)
    && departments.every(k=>{
      const d=b.budgets[k];
      return d && valid(d.used,50000) && limits.includes(d.limit) && ['off',...offices[k].options].includes(d.focus);
    }) && Object.entries(b.staff).every(([k,a])=>Object.hasOwn(offices,k) && valid(a.daily,100000) && valid(a.rating,100) && a.since<=day);
}
