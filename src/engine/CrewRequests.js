import {signature} from '../data/wardroom.js';
import { impoundBlocker } from './DebtRecovery.js';
import { report, shipReport, heard } from './Dispatches.js';
import { deposit } from '../data/forge.js';
import { REQUEST_RULES as rules } from '../data/crewLife.js';
import { focusAccepts } from '../data/companyWork.js';
import { POSTS } from '../data/officers.js';
import { systemById } from '../data/systems.js';
import { CONTRACT_TYPES } from '../data/rules.js';
import { formatTallies as money } from '../currency.js';
import { lifeView, network } from './CrewLife.js';
import { identifyCrew } from './CrewRelations.js';
import { departureReason } from './CrewDepartures.js';
import { recordPosting, commandReadiness } from './CrewCareer.js';
import { suitability, WATCH } from './Professions.js';
import { wingPostingBlocker } from './CarrierWing.js';
import { crewStrain } from './CrewSafety.js';
import { updateWagePressure } from './WageArrears.js';

const kinds=['transfer','promotion','leave','danger'];
const {effects}=rules;
const response={grant:'Approved',decline:'Declined',ignored:'No reply',later:'Asked to wait',standDown:'Chose safer duty',
  bonus:'Paid hazard bonus',insist:'Ordered into danger',withdraw:'Circumstances changed'};
const limit=n=>Math.max(0,Math.min(100,n));
const text=v=>typeof v==='string'&&v.length>0&&v.length<=240;
const date=(n,day)=>Number.isSafeInteger(n)&&n>=1&&n<=day;
const port=id=>systemById[id]?.short??'port';
const posts=s=>[{id:'flagship',crew:s.company.crew,ship:s.ship},...s.fleet,
  ...(s.officeRoster()?[{...s.officeRoster(),id:'office'}]:[])];
const available=(s,c)=>!c.isFounder&&!c.isPartner&&c.isFit&&!departureReason(c,s.day)&&!c.outsideOffer?.accepted;
const valid=(q,day)=>q&&kinds.includes(q.kind)&&text(q.reason)&&text(q.title)&&text(q.from)&&date(q.day,day)
  &&date(q.due,q.day+(q.kind==='danger'?rules.objection:rules.reply+(q.delayed?rules.extension:0)))&&q.due>day&&(q.target==null||text(q.target))
  &&(q.kind!=='promotion'||Object.hasOwn(POSTS,q.post)||q.post==='captain'&&text(q.target))
  &&(q.kind!=='transfer'||text(q.target))&&(q.kind!=='danger'||date(q.risk,100));

export function restoreRequests(c,day){
  for(const key of ['request','objection']){
    if(c[key]?.signal&&!/^crew-\d+-\d+-[a-z]+$/.test(c[key].signal))delete c[key].signal;
    if(!valid(c[key],day)||(key==='objection')!==(c[key].kind==='danger'))delete c[key];
  }
  const history=Array.isArray(c.requestLog)?c.requestLog.filter(x=>date(x?.day,day)&&kinds.includes(x.kind)
    &&text(x.title)&&Object.hasOwn(effects,x.answer)&&text(x.from)).slice(0,rules.logSize):[];
  if(history.length)c.requestLog=history;else delete c.requestLog;
}

const readyDay=l=>l.prizeDue??(l.start+rules.leave);
export function loadLeave(s,data,toCrew){
  const used=new Set([...network(s).keys()].map(c=>c.name));
  const rows=[];
  for(const l of Array.isArray(data)?data:[]){
    const prize=Number.isInteger(l?.prizeDue)&&l.prizeDue>l.start&&l.prizeDue<=l.start+365;
    if(!text(l?.person?.name)||used.has(l.person.name)||!l.person.attributes||l.person.isFounder||l.person.isPartner&&!prize||
      !Object.hasOwn(systemById,l.port)||!date(l.start,s.day)||!text(l.from)||(!Number.isSafeInteger(l.pay)||l.pay<0||l.pay>10000000))continue;
    const person=toCrew(l.person);
    delete person.request;
    delete person.objection;
    rows.push({person,...(prize?{prizeDue:l.prizeDue}:l.firstBerth===true?{firstBerth:true}:{}),port:l.port,start:l.start,from:l.from,pay:l.pay,post:Object.hasOwn(POSTS,l.post)?l.post:null});
    used.add(person.name);
  }
  return rows;
}

function remember(s,c,q,answer){
  const change=effects[answer];
  c.loyalty=limit(c.loyalty+change);
  c.morale=limit(c.morale+change);
  const log=c.requestLog??=[];
  log.unshift({day:s.day,title:q.title,kind:q.kind,from:q.from,answer,...(q.risk?{risk:q.risk}:{})});
  log.length=Math.min(log.length,rules.logSize);
  if(answer==='ignored'&&q.kind==='danger')c.civilDutiesThrough=Math.max(c.civilDutiesThrough??0,s.day+rules.protection-1);
  if(answer!=='later')delete c[q.kind==='danger'?'objection':'request'];
  const message=c.name+' · '+memoryLine(log[0]);
  if(q.signal&&!heard(s,q.signal))shipReport(s,q.from,message,{kind:'Crew',sender:c.name});
  else s.log(message);
  return {ok:true,message};
}

export function memoryLine(item){
  const d=effects[item.answer];
  return item.title+' · '+response[item.answer]+(d?' · '+(d>0?'+':'')+d+' loyalty and morale':'');
}

function ask(s,c,id,proposal){
  identifyCrew(s,c);
  const urgent=proposal.kind==='danger';
  const q=c[urgent?'objection':'request']={day:s.day,due:s.day+(urgent?rules.objection:rules.reply),from:id,...proposal};
  const text=c.name+' · '+q.title+'. Review Crew → Requests before day '+q.due+'.';
  if(s.comms.enabled)q.signal='crew-'+c.personnelId+'-'+s.day+'-'+q.kind;
  shipReport(s,id,text,{kind:'Crew',sender:c.name,...signature(c),expires:q.due-1,urgent:true},q.signal);
  return q;
}

function consider(s,rows,row,c,net){
  const {id,ship,crew}=row;
  const v=lifeView(s,c,net);
  const options=[];
  const aboard=id!=='office';
  const open=other=>other.id!==id&&other.crew.length<other.ship.maxCrew;
  const tie=v.ties.find(t=>t.close&&rows.some(r=>open(r)&&r.crew.includes(t.other)));
  const dest=tie?rows.find(r=>r.crew.includes(tie.other)):v.tension?rows.find(open):null;
  if(dest)options.push({kind:'transfer',target:dest.id,title:'Transfer to '+dest.ship.name,
    reason:tie?'I want to work with my '+tie.label+' '+tie.other.name+'.':'I need a watch away from '+v.ties.find(t=>!t.close&&t.together).other.name+'.'});
  const command=v.aim==='command';
  const vacancy=command&&commandReadiness(c).ready&&rows.find(r=>open(r)&&r.id!=='office'&&r.id!=='flagship'&&!r.ship.captain);
  if(vacancy)options.push({kind:'promotion',post:'captain',target:vacancy.id,title:'Command of '+vacancy.ship.name,
    reason:'I have the watches and the command record. Let me take the vacant berth.'});
  else if(aboard&&(!c.post||command&&c.post!=='executive')){
    const best=Object.keys(POSTS).filter(p=>!crew.some(m=>m.post===p)&&(!c.post||p==='executive'))
      .sort((a,b)=>score(b)-score(a))[0];
    function score(p){return suitability(c,p)+(command&&p==='executive'?50:WATCH[p]?.includes(c.profession.talent)?20:0);}
    if(best)options.push({kind:'promotion',post:best,title:'Promotion to '+POSTS[best].name,
      reason:command&&best==='executive'?'Give me the first officer’s watch. I want a command of my own.':
        'I can cover the vacancy on '+ship.name+'. My rating for this post is '+suitability(c,best)+'/100.'});
  }
  if(aboard&&!c.robot&&(v.aim==='home'||c.life.relation)&&!v.ties.some(t=>t.family&&t.together)){
    const leave={kind:'leave',title:'Family leave at '+port(v.home),
      reason:'I need a week at home'+(c.life.name&&!c.life.kin?' with '+c.life.name:' with my family')+'.'};
    if(v.aim==='home'||c.fatigue>=65)options.unshift(leave);else options.push(leave);
  }
  return options.find(o=>!c.requestLog?.some(x=>x.kind===o.kind&&s.day-x.day<rules.repeat));
}

const atPort=(s,r)=>r&&!r.ship.travelPlan&&!r.ship.activeContract&&!s.taskFleetFor(r.id)?.run;
function returnTo(s,l){
  return posts(s).filter(r=>r.id!=='office'&&atPort(s,r)&&r.ship.location===l.port
    &&r.ship.integrity>0&&!r.ship.laidUp&&!impoundBlocker(s,r.id,r.ship)
    &&r.crew.length<r.ship.maxCrew&&(r.id!=='flagship'||!s.comeback.ashore&&!s.comeback.job&&s.hasOpenBunk()));
}

function rejoin(s,l,r,automatic=false){
  s.shoreLeave.splice(s.shoreLeave.indexOf(l),1);
  const c=l.person;
  c.post=l.post&&!r.crew.some(m=>m.post===l.post)?l.post:null;
  r.crew.push(c);
  r.ship.crewCount=r.crew.length;
  recordPosting(s,c,r.ship,l.prizeDue?'Rejoined after prize duty':'Returned from family leave');
  if(automatic&&s.comms.enabled){
    shipReport(s,r.id,'I’m back on watch aboard '+r.ship.name+' at '+port(l.port)+'.',
      {kind:'Crew',sender:c.name,...signature(c)});
    return;
  }
  return s.say(c.name+' rejoined '+r.ship.name+' at '+port(l.port)+'.');
}

export function collect(s,personId,id){
  const l=s.shoreLeave.find(x=>x.person.personnelId===personId);
  const ship=l&&s.day>=readyDay(l)&&returnTo(s,l).find(r=>r.id===id);
  return ship?rejoin(s,l,ship):s.say('Dock a free ship with a spare bunk after leave ends.',false);
}

function takeBerth(s,l){
  const ships=returnTo(s,l);
  const pickup=ships.find(r=>r.id===l.from)??(l.firstBerth&&!l.prizeDue?ships[0]:null);
  if(!pickup)return false;
  rejoin(s,l,pickup,true);
  return true;
}

// Busy ships may unload and accept work in a single port call. The morning
// check runs before movement. Check again after docking, without a second
// payroll, fatigue update or reminder. Prize duty has a separate release.
export function collectOnArrival(s){
  if(s.isOver||!s.shoreLeave.length)return;
  for(const l of [...s.shoreLeave]){
    if(!l.prizeDue&&s.day>=readyDay(l))takeBerth(s,l);
  }
}

function leaveDay(s){
  for(const l of [...s.shoreLeave]){
    const c=l.person;
    updateWagePressure(s,c);
    const reason=l.prizeDue&&s.day<l.prizeDue?null:departureReason(c,s.day);
    if(reason){
      s.shoreLeave.splice(s.shoreLeave.indexOf(l),1);
      s.recordCrewDeparture(c,{name:l.prizeDue?'Prize crew':'Family leave',location:l.port},reason);
      s.log(c.name+' left the payroll at '+port(l.port)+' ('+reason+').');
      continue;
    }
    if(l.prizeDue&&s.day<l.prizeDue)continue;
    c.fatigue=Math.max(0,c.fatigue-8);
    if(c.life)c.life.visit=s.day;
    if(s.day<readyDay(l))continue;
    if(!takeBerth(s,l)&&(s.day-readyDay(l))%28===0){
      const text=c.name+' · I’m ready for pickup at '+port(l.port)+'. I’m still on '+money(l.pay)+'/day. '+
        (l.firstBerth?'I can join the first free company ship here.':'Please send a ship with a spare bunk.');
      report(s,l.port,text,null,false,{kind:'Crew',sender:c.name,...signature(c),source:l.port,urgent:true,expires:s.day+27});
    }
  }
}

function met(r,c,q){
  if(q.kind==='transfer')return r.id===q.target;
  if(q.kind==='promotion')return q.post==='captain'?r.ship.captain===c:r.id===q.from&&c.post===q.post;
  return false;
}

export function reconcile(s,r,c){
  for(const q of [c.request,c.objection]){
    if(!q)continue;
    if(met(r,c,q))remember(s,c,q,'grant');
    else if(q.from!==r.id||q.target&&!posts(s).some(t=>t.id===q.target)||r.ship.captain===c&&q.kind!=='danger')
      remember(s,c,q,'withdraw');
    else if(s.day>=q.due)remember(s,c,q,'ignored');
  }
}

export function requestsDay(s){
  leaveDay(s);
  const rows=posts(s);
  let pending=0;
  const candidates=[];
  for(const r of rows)for(const c of r.crew){
    if(c.request||c.objection)reconcile(s,r,c);
    if(c.request)pending++;
    else if(s.day%rules.interval===0&&s.day-(c.joinedDay??1)>=rules.service&&c!==r.ship.captain&&available(s,c)&&!c.objection&&
      !c.requestLog?.some(x=>x.kind!=='danger'&&s.day-x.day<rules.cooldown))candidates.push([r,c]);
  }
  if(!candidates.length||pending>=3)return;
  const net=network(s);
  candidates.sort((a,b)=>(a[1].requestLog?.[0]?.day??0)-(b[1].requestLog?.[0]?.day??0));
  for(const [r,c] of candidates){
    const proposal=consider(s,rows,r,c,net);
    if(proposal){ask(s,c,r.id,proposal);break;}
  }
}

// One crew spokesperson per ship. A clearance covers comparable work on
// that ship for a week, including a captain's next regenerated offer.
export function concern(s,r,job){
  if(!job||!r?.ship)return null;
  const hazard=job.type==='Escort'||CONTRACT_TYPES[job.type]?.combat||CONTRACT_TYPES[job.type]?.illegal;
  const risk=Math.min(100,Math.round(job.risk??0)+(hazard?7:0));
  const damage=r.ship.integrity<45?20:0;
  if(!risk||risk+damage<55)return null;
  const recent=(c,days,answers)=>c.requestLog?.find(x=>x.kind==='danger'&&s.day-x.day<days&&answers.includes(x.answer));
  if(r.crew.some(c=>{
    const a=recent(c,rules.protection,['bonus','insist']);
    return a?.from===r.id&&a.risk>=risk;
  }))return null;
  const existing=r.crew.find(c=>c.objection?.from===r.id);
  if(existing)return {c:existing,q:existing.objection};
  let best=null;
  for(const c of r.crew){
    if(!available(s,c)||c.objection)continue;
    const strain=crewStrain(c,s.day);
    const pushed=recent(c,rules.rememberPressure,['insist','ignored']);
    const familiar=r.orders?.focus&&r.orders.focus!=='any'&&focusAccepts(r.orders.focus,job.type);
    const margin=risk+damage-(familiar?10:0)+strain*6+(c.fatigue>=70?8:0)+(pushed?10:0)-78-Math.round(c.riskTolerance/3);
    if(margin<0||best&&best.margin>=margin)continue;
    const why=pushed?'You overruled me or left my last warning unanswered.':strain?'I still remember our last bad run.':
      c.fatigue>=70?'I’m exhausted.':r.ship.integrity<45?'The hull needs work.':'That’s a lot of risk for this watch.';
    best={c,margin,q:{kind:'danger',risk,title:job.type+' to '+port(job.destination)+' · risk '+job.risk,
      reason:why+' I’m asking for safer duty.'}};
  }
  return best;
}

export function objectToJob(s,r,job){
  const warning=concern(s,r,job);
  if(!warning)return null;
  const {c,q}=warning;
  if(!c.objection)ask(s,c,r.id,q);
  return c.name+' objects to dangerous work on '+r.ship.name+'. Review Crew → Requests or pick safer work.';
}

function blocked(s,r,c,q,dest){
  if(!available(s,c)||c.study||c.career?.course||c.outsideOffer)return 'Resolve training, recovery or notice first.';
  if(q.from!==r.id||r.ship.captain===c)return 'The posting has changed.';
  if(!atPort(s,r)||dest&&!atPort(s,dest))return 'Finish the current voyage or contract first.';
  const wing=wingPostingBlocker(r.ship,c.name);
  if(wing)return wing;
  if(q.kind==='leave'&&r.ship.location!==c.life?.home)return 'Dock at '+port(c.life?.home)+' to start leave.';
  if(q.target){
    if(!dest)return 'The posting has closed.';
    if(dest.ship.location!==r.ship.location)return 'Bring both postings to the same port.';
    if(dest.crew.length>=dest.ship.maxCrew||dest.id==='flagship'&&!s.hasOpenBunk())return 'No free bunk at the destination.';
    if(q.post==='captain'&&dest.ship.captain)return 'The captain’s berth is filled.';
  }else if(q.post&&r.crew.some(m=>m!==c&&m.post===q.post))return 'This post is already filled.';
  return null;
}

export function queue(s){
  const rows=posts(s);
  const pending=[];
  for(const r of rows)for(const c of r.crew)for(const q of [c.objection,c.request]){
    if(!q||q.signal&&!heard(s,q.signal))continue;
    const dest=rows.find(t=>q.target===t.id);
    const danger=q.kind==='danger';
    const bonus=2*Math.max(60,s.crewDailyPay(c,r));
    const firm=danger&&c.requestLog?.some(x=>x.answer==='insist'&&s.day-x.day<rules.rememberPressure);
    const blocker=danger?null:blocked(s,r,c,q,dest);
    pending.push({q,c,r,dest,bonus,firm,blocker,key:[c.personnelId,q.kind,q.day].join('-')});
  }
  return pending.sort((a,b)=>a.q.due-b.q.due);
}

export function leaveView(s){
  return s.shoreLeave.map(l=>({...l,place:port(l.port),until:readyDay(l),ships:s.day<readyDay(l)?[]:returnTo(s,l)}));
}

export function answer(s,key,action,release){
  const item=queue(s).find(row=>row.key===key);
  if(!item)return s.say('This request has closed.',false);
  const {q,c,r,dest,bonus,firm,blocker}=item;
  const firstBerth=action==='first-berth';
  if(firstBerth){
    if(q.kind!=='leave')return s.say('First berth applies to family leave only.',false);
    action='grant';
  }
  if(s.day>=q.due||q.from!==r.id)return s.say('This request has changed.',false);
  if(q.kind==='danger'){
    if(action==='standDown')c.civilDutiesThrough=Math.max(c.civilDutiesThrough??0,s.day+rules.protection-1);
    else if(action==='bonus'){
      if(s.company.cash<bonus)return s.say('Insufficient funds for hazard pay.',false);
      s.company.cash-=bonus;
      s.trackFinance({wages:bonus});
      deposit(c,bonus,s.day);
      s.log('Hazard pay · '+money(bonus)+' to '+c.name);
    }else if(action!=='insist'||firm)return s.say('Choose safer duty or offer hazard pay.',false);
  }else if(action==='later'&&!q.delayed){
    q.delayed=true;
    q.due+=rules.extension;
  }else if(action==='grant'){
    if(met(r,c,q))return remember(s,c,q,'grant');
    if(blocker)return s.say(blocker,false);
    const index=r.crew.indexOf(c);
    if(q.kind==='leave'){
      const pay=s.crewDailyPay(c,r);
      s.shoreLeave.push({person:c,from:r.id,port:r.ship.location,start:s.day,pay,post:c.post??null,...(firstBerth?{firstBerth:true}:{})});
      if(r.id==='flagship'&&s.flagshipDeputy===c.personnelId)s.flagshipDeputy=null;
      r.crew.splice(index,1);
      release(r.ship,r.crew,c);
      if(r.successor===c.name)r.successor=null;
      if(r.orders?.trainee===c.name)r.orders.trainee=null;
      c.post=null;
      r.ship.crewCount=r.crew.length;
      if(c.objection)remember(s,c,c.objection,'withdraw');
      recordPosting(s,c,r.ship,'Paid family leave at '+port(r.ship.location));
    }else{
      const result=dest?(q.post==='captain'&&r.id==='flagship'?s.appointRouteCaptain(dest.id,c.name):s.transferCrew(r.id,dest.id,index)):
        r.id==='flagship'?s.setPost(index,q.post):s.setFleetPost(r.id,index,q.post);
      if(!result.ok||!c.request)return result;
    }
  }else if(action!=='decline')return s.say('Choose a current response.',false);
  return remember(s,c,q,action);
}

export function alert(s){
  const row=queue(s).find(({q})=>q.day===s.day||q.due===s.day+1);
  if(row)return row.c.name+' · '+row.q.title+'. Review Crew → Requests before day '+row.q.due+'.';
  const pickup=s.shoreLeave.find(l=>readyDay(l)===s.day);
  return pickup?pickup.person.name+' due back at '+port(pickup.port)+'.':null;
}

export function requestProblems(s){
  const issues=[];
  const names=new Set(posts(s).flatMap(r=>r.crew.map(c=>c.name)));
  for(const l of s.shoreLeave){
    if(names.has(l.person.name)||!date(l.start,s.day)||!Number.isSafeInteger(l.pay)||l.pay<0)issues.push('Invalid leave for '+l.person.name);
    names.add(l.person.name);
  }
  for(const {c,q} of queue(s))if(!valid(q,s.day)||!c.personnelId)issues.push('Invalid request for '+c.name);
  return issues;
}
