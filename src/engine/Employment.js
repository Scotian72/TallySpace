// Employment terms are base rates, before pay-scale floors and teaching premiums.
// Dates are exclusive at expiry. Negotiations never advance the voyage RNG.
import { COMPANY_CARRIERS, COMPANY_BY_ID } from '../data/companies.js';
import { MAX_DAILY_PAY_RATE as MAX } from '../data/fleetCommand.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { recordPosting } from './CrewCareer.js';
import { marketWage } from './Growth.js';
import { hashString } from './Appearance.js';
import { bookCaptainPay, companyAccounts, creditTransfer } from './CompanyEconomy.js';
import { chartKnown } from './Contacts.js';
import { hiringHulls, reservedNames } from './CrewHiringBoard.js';
import CrewGenerator from './CrewGenerator.js';
import RNG from './RNG.js';

import { connection, lifeView, network, reviewLife } from './CrewLife.js';
import { AMBITIONS, LIFE_RULES as lifeRules } from '../data/crewLife.js';
import { EMPLOYMENT_RULES as rules } from '../data/growth.js';
const YEAR=365, NOTICE=rules.notice;
const firms=Object.keys(COMPANY_CARRIERS);
const company=id=>typeof id==='string' && Object.hasOwn(COMPANY_CARRIERS,id);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const rate=n=>integer(n,1,MAX);
const term=n=>integer(n,1,5);
const employee=c=>c&&!c.isPartner&&!c.isFounder;
const quitting=c=>c.leavingAtPort||c.leavingForPay||c.dismissAtBerth||c.safetyNoticeDay||c.resigning||c.wageArrears?.notice;
const deal=c=>c.employment;
const active=(s,c)=>deal(c)?.end>s.day;
const payroll=(s,c,entry)=>s.crewDailyPay(c,entry);
const carrier=id=>COMPANY_BY_ID[id].name;
export function restoreTerms(c,day){
  const t=c.employment,o=c.outsideOffer;
  delete c.employment;
  delete c.outsideOffer;
  if(!employee(c))return;
  if(term(t?.years)&&integer(t.start,1,day)&&t.end===t.start+YEAR*t.years&&rate(t.rate)&&t.rate<=c.wage)
    c.employment={start:t.start,years:t.years,end:t.end,rate:t.rate};
  if(company(o?.firm)&&rate(o.rate)&&integer(o.day,1,day)&&o.due===o.day+NOTICE
    && (!c.employment||c.employment.end<=o.day))
    c.outsideOffer={day:o.day,firm:o.firm,rate:o.rate,due:o.due,
      ...(typeof o.via==='string'&&/^CD-[1-9]\d{0,7}$/.test(o.via)?{via:o.via}:{}),...(o.accepted===true?{accepted:true}:{})};
}

export function restoreDesks(raw,day){
  return Object.fromEntries(firms.filter(id=>integer(raw?.[id],1,day+rules.replacementDays)).map(id=>[id,raw[id]]));
}

function staff(s){
  const rows=[{id:'flagship',crew:s.company.crew,ship:s.ship},...s.fleet.map(entry=>({id:entry.id,crew:entry.crew,ship:entry.ship,entry}))];
  const office=s.officeRoster();
  if(office)rows.push({...office,id:'office'});
  return rows.flatMap(({crew,ship,id,entry})=>crew.flatMap((c,index)=>employee(c)?[{c,ship,id,index,entry}]:[]));
}

export function payReview(s,c,entry=null){
  const current=payroll(s,c,entry), market=marketWage(c), o=c.outsideOffer;
  const open=active(s,c);
  const blocker=!employee(c)?'Owners share company risk and do not draw a staff salary.':
    quitting(c)?'Notice already given.':o?.accepted||o?.due<=s.day?'Departure agreed.':
    open && deal(c).end-s.day>2*YEAR?'Renewal opens on day '+(deal(c).end-2*YEAR)+'.':null;
  const fit=lifeView(s,c).fit;
  const invite=sponsor(s,c);
  const pressure=Math.max(-.16,Math.min(.24,(invite?(invite.family ? .09 : .06):0)-fit/200+((c.greed??50)-50)/600+(55-c.morale)/500+(50-c.loyalty)/600+(30-s.reputation)/900));
  const outside=o?Math.ceil(o.rate*(1+pressure)):0;
  const ask=Math.max(current,c.raiseAsk?.amount??0,Math.round(market*(1+pressure)),outside);
  const floor=Math.max(current,Math.min(ask,outside),Math.ceil(current+(ask-current)*Math.min(.95,.66+pressure)));
  return {ask,current,market,open,blocker,floor,fit,invite,offer:o?{...o,name:carrier(o.firm)}:null};
}

// A longer commitment can bridge a small gap. Outside offers still matter.
export const minimum=(q,years)=>Math.max(q.current,q.floor-Math.floor((q.floor-q.current)*(years-1)*.035));

function sign(s,c,ship,wage,years){
  c.wage=wage;
  c.baseWage=Math.round(wage/(1+.04*(c.level-1)));
  c.employment={start:s.day,years,end:s.day+years*YEAR,rate:wage};
  delete c.outsideOffer;
  c.raiseAsk=null;
  c.raiseRefusals=0;
  c.lastRaiseDay=s.day;
  recordPosting(s,c,ship,years+' yr agreement · '+money(wage)+'/day · through day '+(c.employment.end-1));
}

export function negotiate(s,id,index,wage,years,release=false){
  const row=staff(s).find(r=>r.id===id&&r.index===index);
  if(!row)return s.say('Select an employee on a current ship or in the office.',false);
  const {c,ship,entry}=row,q=payReview(s,c,entry);
  if(q.blocker)return s.say(q.blocker,false);
  if(release){
    if(!q.offer)return s.say('No open outside offer.',false);
    c.outsideOffer.accepted=true;
    return s.say(c.name+' will join '+q.offer.name+' at the next eligible port if funding holds.');
  }
  if(!term(years)||!rate(wage))return s.say('Offer 1–5 whole years and a daily salary of 1–'+money(MAX)+'.',false);
  const counter=minimum(q,years);
  if(wage<counter)return {...s.say(c.name+' counters at '+money(counter)+'/day for '+years+' yr. Your current terms remain in place.',false),counter};
  if(q.open && s.day+years*YEAR<deal(c).end)return s.say('A renewal cannot shorten the signed term.',false);
  const rewarded=!q.open||s.day-deal(c).start>=90;
  sign(s,c,ship,wage,years);
  if(rewarded&&(wage>q.current||q.offer)){
    c.morale=Math.min(100,c.morale+5);
    c.loyalty=Math.min(100,c.loyalty+3);
  }
  const message=c.name+' signed for '+years+' yr at '+money(wage)+'/day'+(q.offer?', declining '+q.offer.name:'')+'.';
  return s.say(message);
}

function funded(s,id,wage){
  const a=companyAccounts(s,id);
  return a?.units>0&&!a.suspended&&a.cash>=wage*rules.rivalSigningDays+rules.reserve;
}
// The invitation belongs to one actual former employee. It lapses if they
// retire, come back or lose that job before the handoff.
export function sponsor(s,c){
  const offer=c.outsideOffer;
  if(!offer?.via)return null;
  const record=s.crewDepartures.cases.find(r=>r.id===offer.via);
  if(record?.outcome!=='placed'||!record.person||record.employer!==offer.firm)return null;
  const tie=connection(s,c,record.person);
  return tie?.close?{record,...tie}:null;
}
function stillInvited(s,c){
  if(!c.outsideOffer?.via||sponsor(s,c))return true;
  delete c.outsideOffer;
  s.log(c.name+' stayed. Their contact no longer has a berth there.');
  return false;
}

function eligible(s,c){
  return !active(s,c)&&!quitting(c)&&c.isFit&&!c.retirementDay&&s.day-(c.joinedDay??1)>=rules.minimumService&&
    s.day-(c.lastRaiseDay??0)>=28&&!(c.civilDutiesThrough>=s.day);
}

function referralRound(s,people){
  const sources=s.crewDepartures.cases.filter(r=>r.person&&r.outcome==='placed'&&company(r.employer)&&
    !r.invited&&!r.followed&&s.day-r.settled>=lifeRules.introductions&&s.day-r.settled<=lifeRules.referralLimit);
  if(!sources.length)return false;
  const net=network(s);
  const picks=[];
  for(const r of sources)for(const {c,entry} of people){
    if(!eligible(s,c))continue;
    const link=connection(s,c,r.person);
    if(!link?.close)continue;
    const {fit,home}=lifeView(s,c,net);
    const current=payroll(s,c,entry);
    const wage=Math.min(MAX,Math.round(marketWage(c)*1.12));
    if(wage<current||!funded(s,r.employer,wage))continue;
    const pull=(link.family?32:8)+link.affinity*2+(60-c.loyalty)*.65+(65-c.morale)*.4+
      Math.min(30,100*(wage/current-1))-fit+(COMPANY_BY_ID[r.employer].home===home?8:0);
    if(pull>=22)picks.push({c,r,link,wage,pull});
  }
  const best=picks.sort((a,b)=>b.pull-a.pull)[0];
  if(!best)return false;
  const {c,r,link,wage}=best;
  r.invited=true;
  c.outsideOffer={firm:r.employer,rate:wage,day:s.day,due:s.day+NOTICE,via:r.id};
  s.log(c.name+' wants to follow their '+link.label+' '+r.name+' to '+carrier(r.employer)+
    ' for '+money(wage)+'/day. Counter before day '+c.outsideOffer.due+'.');
  return true;
}

export function rivalNotice(s,c,ship){
  if(!stillInvited(s,c))return false;
  const o=c.outsideOffer;
  if(!o||(!o.accepted&&s.day<o.due)||ship.travelPlan||systemById[ship.location]?.wild)return false;
  if(!funded(s,o.firm,o.rate)){
    delete c.outsideOffer;
    s.log(carrier(o.firm)+' withdrew the unfunded offer to '+c.name+'.');
    return false;
  }
  return true;
}

export function placeEmployee(s,c,record){
  const o=c.outsideOffer;
  if(!o||!bookCaptainPay(s,o.firm,o.rate*rules.rivalSigningDays))return;
  const firm=COMPANY_BY_ID[o.firm];
  const invite=sponsor(s,c);
  if(invite){
    record.followed=invite.record.id;
    recordPosting(s,c,systemById[firm.home],'Followed '+invite.label+' '+invite.record.name+' to '+firm.name);
    s.log(c.name+' followed '+invite.record.name+' to '+firm.name+'.');
  }
  c.wage=o.rate;
  c.baseWage=Math.round(o.rate/(1+.04*(c.level-1)));
  c.raiseAsk=null;
  Object.assign(record,{outcome:'placed',settled:s.day,employer:o.firm,sighting:{port:firm.home,day:s.day},nextSearch:null});
  recordPosting(s,c,systemById[firm.home],'Accepted '+money(o.rate)+'/day at '+firm.name);
  s.log(c.name+' joined '+firm.name+' at '+money(o.rate)+'/day. Find them at '+systemById[firm.home].short+'.');
}

export function negotiations(s){
  return staff(s).filter(({c})=>c.outsideOffer||c.raiseAsk||active(s,c)&&c.employment.end-s.day<=90);
}

export function labourDay(s){
  const people=staff(s);
  reviewLife(s,people);
  for(const {c,ship,entry} of people){
    if(c.employment?.end===s.day){
      recordPosting(s,c,ship,'Month to month at '+money(c.wage)+'/day');
      s.log(c.name+' is staying month to month at the current rate.');
    }
    const o=c.outsideOffer;
    if(o?.via&&!stillInvited(s,c))continue;
    if(o&&!o.accepted && s.day<o.due && (o.via?payroll(s,c,entry)>o.rate:payroll(s,c,entry)>=o.rate)){
      delete c.outsideOffer;
      s.log(c.name+' declined '+carrier(o.firm)+' after a pay increase.');
    }
  }
  if(s.day%lifeRules.introductions||people.some(r=>r.c.outsideOffer))return;
  if(referralRound(s,people)||s.day%rules.reviewInterval)return;
  const net=network(s);
  // Large employers attract headhunters. Only open terms can be targeted.
  const headhunt=s.fleet.length>=4 && s.day>730;
  const candidates=people.flatMap(({c,entry,ship})=>{
    if(!eligible(s,c))return [];
    const life=lifeView(s,c,net);
    const current=payroll(s,c,entry);
    const premium=headhunt && (ship.captain===c || c.level>=6) ? (s.fleet.length>=9 ? .22 : .12) : 0;
    const wage=Math.min(MAX,Math.round(marketWage(c)*(1.12+premium)));
    // Long service earns a retention advantage only while the owner keeps
    // up with market pay, morale and the crew member’s ambitions.
    const continuity=life.met && c.morale>=55 && c.loyalty>=60 && current>=marketWage(c)*.9 &&
      !c.wageArrears ? Math.min(18,Math.floor((s.day-(c.joinedDay??s.day))/365)*4) : 0;
    const pull=-continuity+(wage/current-1)*100+(60-c.morale)*.45+(60-c.loyalty)*.55+(c.greed-50)*.25-life.fit;
    if(wage<=current||pull<9)return [];
    const roll=hashString(s.rng.seed+'|'+s.day+'|'+c.appearance.seed)%100;
    return roll<Math.min(82,pull)?[{c,wage,pull,ship,life}]:[];
  }).sort((a,b)=>b.pull-a.pull);
  for(const {c,wage,ship,life} of candidates){
    const region=systemById[ship.location]?.region;
    const options=firms.filter(id=>COMPANY_BY_ID[id].regions.includes(region)&&funded(s,id,wage));
    if(!options.length)continue;
    const preferred=life.met?[]:options.filter(id=>life.aim==='home'?COMPANY_BY_ID[id].home===life.home:
      life.aim==='vocation'&&COMPANY_BY_ID[id].types.includes(life.work));
    const choices=preferred.length?preferred:options;
    const firm=choices[hashString(c.name+s.day)%choices.length];
    c.outsideOffer={firm,rate:wage,day:s.day,due:s.day+NOTICE};
    s.log(carrier(firm)+' offered '+c.name+' '+money(wage)+'/day. Review Pay in Crew before day '+c.outsideOffer.due+'.');
    break;
  }
}

// Each carrier has one named senior berth within its normal operating payroll.
// Rebuild the incumbent from the career seed and the last replacement date.
function incumbent(s,id,names){
  const since=s.staffDesks[id]??0;
  const account=companyAccounts(s,id);
  if(since>s.day||!account?.units)return null;
  const firm=COMPANY_BY_ID[id];
  const seed=hashString(s.rng.seed+'|staff|'+id+'|'+since);
  const gen=new CrewGenerator({rng:new RNG(seed),archetypes:s.crewGenerator.archetypes,traits:s.crewGenerator.traits});
  const c=gen.generateCandidate(['Veteran Pilot','Ex-Navy Officer','Dockside Mechanic','Corporate Clerk','Frontier Medic','Security Contractor'],firm.home);
  const base=c.name;
  let suffix=2;
  while(names.has(c.name.normalize('NFC').toLowerCase()))c.name=base+' '+suffix++;
  names.add(c.name.normalize('NFC').toLowerCase());
  c.level=3;
  c.personalHistory='Served with '+firm.name+' at '+systemById[firm.home].short+'.';
  c.career.watches=8;
  c.career.commandJobs=2;
  c.career.reliability=60;
  const pay=Math.max(c.wage,marketWage(c));
  const retained=!account.suspended&&account.cash>pay*35;
  const premium=1.1+(c.loyalty-50)/500+(50-s.reputation)/400+(retained ? .10 : 0);
  const wage=Math.max(pay+1,Math.ceil(pay*premium));
  const fee=pay*rules.releaseDays;
  const bonus=pay*rules.signingDays;
  const targets=hiringHulls(s,firm.home).filter(h=>h.crew.length<h.ship.maxCrew&&!h.ship.salvageDisabled);
  for(const hull of targets)hull.floor=s.payScales?.crew??0;
  return {firm,c,pay,wage,fee,bonus,retained,targets,token:seed};
}
export function rivals(s){
  const names=reservedNames(s);
  return firms.filter(id=>chartKnown(s,systemById[COMPANY_BY_ID[id].home].region))
    .map(id=>incumbent(s,id,names)).filter(Boolean).sort((a,b)=>Number(!!b.targets.length)-Number(!!a.targets.length));
}

export function poach(s,{id,token,target,wage,years},hire){
  const row=rivals(s).find(r=>r.firm.id===id&&r.token===token);
  if(!row)return s.say('That position is no longer available.',false);
  const {firm,c,bonus,fee,targets}=row;
  const hull=targets.find(h=>h.id===target);
  if(!hull)return s.say('Dock with a free berth at '+systemById[firm.home].short+'.',false);
  if(!rate(wage)||!term(years))return s.say('Offer 1–5 whole years and a whole daily wage up to '+money(MAX)+'.',false);
  if(wage<row.wage)return {...s.say(c.name+' would leave '+firm.name+' for '+money(row.wage)+'/day. No money changed hands.',false),counter:row.wage};
  c.wage=wage;
  const result=hire(c,hull.entry,fee+bonus);
  if(!result.ok)return result;
  sign(s,c,hull.ship,wage,years);
  creditTransfer(s,id,fee);
  s.staffDesks[id]=s.day+rules.replacementDays;
  const msg=c.name+' joined '+hull.ship.name+' at '+money(wage)+'/day for '+years+' yr. '+firm.name+' received '+money(fee)+' and the signing bonus was '+money(bonus)+'.';
  return s.say(msg);
}

export function employmentProblems(s){
  const issues=[];
  for(const {c} of staff(s)){
    const copy={...c};
    restoreTerms(copy,s.day);
    if(c.life&&(!Object.hasOwn(systemById,c.life.home)||!Object.hasOwn(AMBITIONS,c.life.aim)||
      (c.life.kin&&c.life.kin===c.personnelId)))issues.push(c.name+': invalid personal record');
    if((c.employment&&!copy.employment)||(c.outsideOffer&&!copy.outsideOffer))issues.push(c.name+': invalid employment terms');
  }
  return issues;
}
