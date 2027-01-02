import {captureWindow,loadCapture} from './TransportPrize.js';
import {escortState} from './ConvoyEscort.js';
import CrewGenerator from './CrewGenerator.js';
import RNG from './RNG.js';
import {hash} from './Professions.js';
import {identifyCrew} from './CrewRelations.js';
import {addHeat} from './Work.js';
import {FIELD as R,ORE_RUNS,PURSUIT,SCREEN,newOps} from '../data/fieldOps.js';
import {FACTIONS} from '../data/factions.js';
import {INDUSTRIES} from '../data/powerIndustry.js';
import {COMPANY_BY_ID} from '../data/companies.js';
import {GOODS} from '../data/trade.js';
import {systemById} from '../data/systems.js';
import {effective,practice} from './Professions.js';
import {note,report,heard,localName,live} from './Dispatches.js';
import {witness} from './PostOffice.js';
import {recordRaid} from './RaidResponse.js';
import {laneOpen,securityOf,changeStanding} from './Reach.js';
import {holdFree,midPrice,receiveStock,GOODS_NAME} from './Trade.js';
import {seizeChain} from './SupplyChain.js';
import {changeFaction} from './Factions.js';

const port=id=>typeof id==='string'&&Object.hasOwn(systemById,id);
const home=s=>!s.ship.travelPlan&&!s.ship.activeContract&&!s.currentSystem.wild&&!s.ship.yardWork;
const locations=a=>a?.settlement?[a.settlement,...a.outlying??[]]:[];
const town=(s,id,to)=>locations(s.powers.accounts[id]).find(c=>c.port===to);
const number=(x,cap=1e10)=>Number.isSafeInteger(x)&&x>=0&&x<=cap;
const short=x=>typeof x==='string'&&x.length>0&&x.length<300;
const list=a=>Array.isArray(a)?a:[];
const at=(s,who)=>who==='flagship'?{ship:s.ship,crew:s.company.crew}:s.getFleetShip(who);
const specialist=e=>e?.crew.find(c=>c.post==='signals'&&c.isFit);
const skill=c=>c?effective(c,'signals'):0;
export function protection(s,who){
  const officer=specialist(at(s,who));
  return Math.min(45,Math.floor(skill(officer)/2));
}
const control=(s,id)=>s.getFleetShip(id)?.ship.captain?.personnelId;
function remember(s,text,source=null){
  const b=s.fieldOps;
  if(source&&source!==s.ship.location){
    report(s,source,text);
    return {ok:true,message:text};
  }
  b.log.unshift({day:s.day,text});b.log.length=Math.min(R.history,b.log.length);
  return note(s,text);
}
function spend(s,n,detail=null){
  if(s.company.cash<n||detail&&detail.remaining<n)return false;
  s.company.cash-=n;s.trackFinance({otherExpense:n});s.fieldOps.stats.spent+=n;
  if(detail)detail.remaining-=n;
  return true;
}

// Additional loads use existing market stock. Ore goes to a refinery
// market and relief goes directly into a named rival settlement's stores.
function manifests(s){
  const b=s.fieldOps;
  const cycle=1+Math.floor((s.day-1)/R.period);
  if(cycle===b.cycle)return;
  b.cycle=cycle;
  const book=(owner,from,to,good,want,cash,escort,settlement=null)=>{
    const shelf=s.market.stations[from]?.[good];
    if(!shelf||cash.cash<8000||want<1)return;
    const danger=s.raidResponse.some(r=>r.until>=s.day&&r.score>=2&&
      (r.region===systemById[from].region||r.region===systemById[to].region));
    const fee=danger&&!escort?SCREEN.hire:0;
    const price=Math.max(1,Math.round(midPrice(s,from,good)));
    const units=Math.min(want,Math.floor(shelf.stock/3),Math.max(0,Math.floor((cash.cash-7000-fee)/price)));
    if(!units)return;
    const cost=units*price+fee;
    shelf.stock-=units;cash.cash-=cost;
    // A convoy is paid for when it sails, even if the cargo is later lost.
    if(settlement){cash.spending+=cost;settlement.spent+=cost;}
    else cash.overhead+=cost;
    if(fee)escort=true;
    b.runs.push({key:'run-'+b.next++,owner,from,to,good,units,escort,due:s.day+6});
  };
  for(const {from,to,owner} of ORE_RUNS){
    if(!laneOpen(s,from,to))continue;
    const r=s.firmBooks[owner];
    if(r?.cash&&r.wear<95)book(owner,from,to,'ore',Math.min(36,18+6*r.units),r,r.units>=2);
  }
  for(const [id,spec] of Object.entries(INDUSTRIES)){
    const a=s.powers.accounts[id];
    if(!a?.ships||a.stock<2)continue;
    for(const c of locations(a)){
      const good=['food','medicine','water','parts'].filter(k=>c.stores[k]<12)
        .sort((x,y)=>c.stores[x]-c.stores[y])[0];
      if(good)book(id,spec.home,c.port,good,12-c.stores[good],a,a.ships>=4,c);
    }
  }
}
function clearRuns(s){
  const b=s.fieldOps;
  for(const r of b.runs){
    if(s.day<r.due)continue;
    if(r.good==='ore')receiveStock(s,r.to,r.good,r.units);
    else{
      const c=town(s,r.owner,r.to);
      if(c){
        const q=Math.min(100-c.stores[r.good],r.units);
        c.stores[r.good]+=q;c.shipped+=q;
      }else receiveStock(s,r.from,r.good,r.units);
    }
  }
  b.runs=b.runs.filter(r=>r.due>s.day);
  manifests(s);
}
function targets(s){
  const rows=s.fieldOps.runs.filter(r=>r.due>s.day&&(r.good==='ore'||town(s,r.owner,r.to)));
  const c=s.supplyChain.current;
  if(c?.phase==='carrier'&&c.leg==='ore'&&c.readyDay>s.day)rows.push({
    key:'windlass-'+s.supplyChain.batch,owner:'windlass',from:'ember-wells',to:'tern-kilns',
    good:'ore',units:c.quantity,due:c.readyDay,escort:false});
  return rows;
}
const onLane=(row,p)=>row.from===p||row.to===p;
const name=r=>COMPANY_BY_ID[r.owner]?.name??FACTIONS[r.owner]?.name??'Carrier';
const label=r=>name(r)+' · '+r.units+' '+GOODS_NAME(r.good)+' → '+localName(r.to)+' before D'+r.due;
function identify(s,row,ship,who){
  const b=s.fieldOps;
  const token='recon-'+row.key;
  if(b.known.includes(row.key))return;
  b.known.push(row.key);
  b.stats.surveys++;
  const officer=specialist(who);
  if(officer)practice(officer,'signals',6);
  report(s,ship.location,ship.name+' identified '+label(row)+(row.escort?' · escorted.':' · unescorted.'),token);
}
const chance=(e,row,method)=>{
  const c=e.ship.compartments;
  const officer=specialist(e);
  const lead=e.ship.captain;
  const tactics=lead?.attributes?.tactical??45;
  return Math.max(12,Math.min(92,Math.floor(22+tactics*.22+skill(officer)*.18+
    (method==='shadow'?c.sensors*.38:c.weaponsBay*.42)-(row.escort?24:0))));
};
function prize(s,row,n){
  const h=s.market.hold[row.good]??={qty:0,cost:0,since:s.day};
  h.qty+=n;
}
function removeCargo(s,row,n){
  if(row.owner==='windlass')return seizeChain(s);
  row.units-=n;
  if(!row.units){
    s.fieldOps.runs=s.fieldOps.runs.filter(t=>t!==row);
    if(row.good!=='ore')town(s,row.owner,row.to).lost++;
  }
}
export function raidTarget(s,c){
  if(!c?.raid||!s.comms.enabled||!s.fieldOps.spent.includes(c.raid)||!s.fieldOps.known.includes(c.raid))return null;
  return targets(s).find(r=>r.key===c.raid&&onLane(r,s.ship.location))??null;
}
export function raidBrief(s,c){
  const row=raidTarget(s,c);
  return row?label(row)+(row.escort?' · escorted':' · unescorted'):'Contact lost';
}
export function openFire(s,c){
  if(c.committed)return;
  const row=raidTarget(s,c);
  if(!row)return;
  c.committed=true;
  witness(s,s.ship.location,true);
  if(row.good!=='ore')changeFaction(s,row.owner,-8);
  const officer=specialist(at(s,'flagship'));
  if(officer)practice(officer,'signals',5);
}
export function resolveRaid(s,c,outcome,secured){
  const row=raidTarget(s,c);
  let result;
  if(!row)result='Contact lost. No cargo transferred.';
  else if(c.enemyHull<=0){
    result=name(row)+' lost the transport and all '+row.units+' '+GOODS_NAME(row.good)+'. Nothing recovered.';
    removeCargo(s,row,row.units);
  }else if(secured){
    const n=Math.min(row.units,Math.floor(holdFree(s)));
    result='Boarding successful. Took '+n+' '+GOODS_NAME(row.good)+' from '+name(row)+'.';
    if(row.owner==='windlass')result+=' Windlass lost the batch.';
    else if(n<row.units)result+=' '+(row.units-n)+' remain aboard.';
    result+=captureWindow(s,row,c);
    removeCargo(s,row,n);
    prize(s,row,n);
    s.fieldOps.stats.wins++;s.fieldOps.stats.units+=n;
  }else{
    const why=outcome==='fled'?'You called off the attack.':c.boarding?'Boarding failed.':outcome==='beaten'?'Your ship was beaten.':'The transport got away.';
    result=why+' '+name(row)+' keeps the shipment.';
  }
  remember(s,result);
  return result;
}
function hit(s,row,e,how,detachment=null){
  const b=s.fieldOps,ship=e.ship,remote=Boolean(detachment);
  const fail=message=>s.say(message,false);
  const room=Math.floor(remote?s.fleetView(e).getCargoCapacity():holdFree(s));
  if(!room)return fail('A cargo bay is required to take a prize.');
  if(!spend(s,R.raid,detachment))return fail('The raid exceeds available funds.');
  const point=ship.location;
  const odds=chance(e,row,how);
  const success=s.rng.int(1,100)<=odds;
  const actor=remote?ship.captain.name+' aboard '+ship.name:'Your boarding team';
  b.stats[remote?'delegated':'led']++;
  if(!remote)witness(s,point,true);
  else {
    s.changeReputation(-3);
    addHeat(s,14,'Company raid identified');
    recordRaid(s,point,detachment.id);
    changeStanding(s,point,-5);
  }
  if(row.good!=='ore')changeFaction(s,row.owner,-8);
  const officer=specialist(e);
  if(officer)practice(officer,'signals',success?10:4);
  if(!success){
    const damage=ship.applyDamage(how==='shadow'?3:9);
    return remember(s,actor+' lost the intercept against '+name(row)+'. Hull damage '+damage+'.',point);
  }
  const n=Math.min(room,how==='shadow'?Math.ceil(row.units/2):row.units);
  removeCargo(s,row,n);
  if(remote){
    const old=b.prizes.find(p=>p.port===point&&p.good===row.good);
    if(old)old.units+=n;
    else b.prizes.push({port:point,good:row.good,units:n});
  }else prize(s,row,n);
  b.stats.wins++;b.stats.units+=n;
  return remember(s,actor+' seized '+n+' '+GOODS_NAME(row.good)+(remote?' · collect at '+localName(point):' · in the hold')+'.',point);
}

function qualified(s,e){
  return e?.ship.captain?.isFit&&!e.ship.travelPlan&&!e.ship.activeContract&&!e.rescue&&
    e.ship.compartments.sensors>=45&&e.ship.integrity>=40&&
    !s.shipDispatchBlocker(e.id,e.ship.location,'hold')&&s.fleetView(e).activeCrew().length>=e.ship.minCrew;
}
function changes(s,d,e){
  return !e||control(s,d.id)!==d.command||e.orders.dispatch?.port!==d.port||
    e.orders.dispatch?.mode!=='hold'||s.taskFleetFor(d.id)||s.getMiningAssignment(d.id)||s.getSurveyAssignment(d.id);
}
export function day(s){
  if(!s.comms.enabled)return;
  const b=s.fieldOps;
  if(b.capture&&(s.day!==b.capture.day||s.ship.travelPlan||s.ship.location!==b.capture.port))b.capture=null;
  clearRuns(s);
  const rows=targets(s);
  b.known=b.known.filter(k=>rows.some(r=>r.key===k));
  b.spent=b.spent.filter(k=>rows.some(r=>r.key===k));
  const d=b.station;
  if(!d)return;
  const e=s.getFleetShip(d.id);
  if(s.day>d.until||changes(s,d,e)){
    b.station=null;
    remember(s,'Reconnaissance ended · orders changed, command changed or watch expired. Check fleet orders.');
    return;
  }
  if(!qualified(s,e)||e.ship.location!==d.port)return;
  for(const row of rows){
    if(!onLane(row,d.port)||b.spent.includes(row.key))continue;
    if(!b.known.includes(row.key)){
      if(!spend(s,R.scan,d))return;
      identify(s,row,e.ship,e);
    }
    if(!d.raid||chance(e,row,'force')<d.floor||s.company.cash<R.raid||d.remaining<R.raid)continue;
    if(!s.fleetView(e).getCargoCapacity())continue;
    b.spent.push(row.key);
    hit(s,row,e,'force',d);
    d.raid=false;d.used=true;
    return;
  }
}
function applicant(s){
  const period=1+Math.floor((s.day-1)/28);
  if(!home(s)||s.fieldOps.recruit===period)return null;
  const rng=new RNG(hash(s.rng.seed+'|intel|'+s.ship.location+'|'+period));
  const gen=new CrewGenerator({...s.crewGenerator,rng});
  const names=s.reservedCrewNames();
  for(const c of s.company.availableCrew)names.add(c.name);
  const c=gen.generateUniqueBatch(1,names,s.ship.location)[0];
  if(!c)return null;
  c.profession.marks.signals=rng.int(72,91);
  c.wage+=90;
  c.personalHistory+=' Ran intelligence watches for a convoy desk at '+localName(s.ship.location)+'.';
  return c;
}
export function view(s){
  const b=s.fieldOps,here=s.ship.location,flag=at(s,'flagship'),officer=specialist(flag);
  const ranked=pool=>pool.map((c,i)=>({index:i,c,value:skill(c)})).filter(r=>r.c.isFit&&r.c!==s.ship.captain)
    .sort((a,b)=>b.value-a.value);
  const ships=s.fleet.filter(e=>qualified(s,e)&&live(s,e.ship)).map(e=>({
    id:e.id,name:e.ship.name,captain:e.ship.captain.name,officer:specialist(e)?.name,
    ports:[here,...systemById[here].connectedSystems].filter(p=>!s.shipDispatchBlocker(e.id,p,'hold')&&(here===p||laneOpen(s,here,p)))
  }));
  const rows=[];
  for(const r of targets(s)){
    if(b.spent.includes(r.key))continue;
    const local=onLane(r,here)&&home(s);
    const known=b.known.includes(r.key)&&heard(s,'recon-'+r.key);
    if(!local&&!known)continue;
    rows.push({key:r.key,known,local,title:known?label(r):'Unidentified '+(r.good==='ore'?'ore convoy':'colony shipment'),
      due:r.due,from:r.from,to:r.to,escort:r.escort,shadow:chance(flag,r,'shadow'),force:chance(flag,r,'force')});
  }
  const pursuitBlock=s.fieldOps.capture?'Settle the captured hull first.':s.pendingEvent||s.pendingFleetCall?'Clear the pending contact before pursuit.':
    s.ship.integrity<=25?'Repair the flagship above 25 hull.':holdFree(s)<1?'Free space in the hold first.':null;
  return {pursuitBlock,officer,candidate:applicant(s),bonus:protection(s,'flagship'),recruits:ranked(s.company.availableCrew).slice(0,3),
    crew:ranked(s.company.crew).filter(r=>r.c.post!=='signals'),ships,rows,docked:home(s),
    waiting:b.known.filter(k=>!heard(s,'recon-'+k)).length};
}
const modes=['cancel','observe','authorize','risk'];
export function policy(s,id,until,mode){
  const d=s.fieldOps.station;
  if(!d||d.id!==id||d.until!==until||s.day>d.until||!modes.includes(mode)||changes(s,d,s.getFleetShip(id)))
    return s.say('That watch is no longer active.',false);
  if(mode==='cancel'){
    s.fieldOps.station=null;
    return s.say('Watch ended. The ship keeps its navigation orders.');
  }
  if(d.used||d.remaining<R.raid)return s.say('No raid authority or funds left on this watch.',false);
  d.raid=mode!=='observe';
  d.floor=mode==='risk'?35:65;
  return s.say(d.raid?'One raid authorized at '+d.floor+'% or better.':'Hold fire. Observe only.');
}
export function action(s,choice,key,startCombat){
  const b=s.fieldOps,fail=m=>s.say(m,false);
  if(!s.comms.enabled)return fail('Enable delayed communications first.');
  if(modes.includes(choice)&&b.station){
    const d=b.station;
    if(choice!=='cancel'&&(d.used||d.remaining<R.raid))return fail('No raid authorization available.');
    return s.fleetCommandAction('recon-policy',d.id,d.until,choice);
  }
  if(choice==='post'){
    const i=Number(key);
    if(!number(i)||!s.company.crew[i]||s.company.crew[i].post==='signals')return fail('Choose a new officer.');
    return s.setPost(i,'signals');
  }
  if(!home(s))return fail('Dock the flagship before this action.');
  if(choice==='specialist'){
    const c=applicant(s);
    if(!c||!c.isFit||c.name!==key)return fail('The candidate is no longer available.');
    const signed=s.signCrew(c,null,3*s.crewDailyPay(c));
    if(!signed.ok)return signed;
    b.recruit=1+Math.floor((s.day-1)/28);
    const posted=s.setPost(s.company.crew.indexOf(c),'signals');
    return posted.ok?remember(s,signed.message+' Intelligence watch assigned.'):posted;
  }
  if(choice==='hire'){
    const i=Number(key),c=s.company.availableCrew[i];
    if(!number(i)||!c?.isFit)return fail('That candidate is unavailable.');
    const signed=s.hireCrew(i);
    if(!signed.ok)return signed;
    const result=s.setPost(s.company.crew.indexOf(c),'signals');
    return result.ok?remember(s,signed.message+' Posted to intelligence.'):result;
  }
  if(choice==='send'){
    const [id,p,policy]=String(key).split('|'),e=s.getFleetShip(id);
    if(b.station||!['watch','careful','raid'].includes(policy)||!view(s).ships.find(x=>x.id===id)?.ports.includes(p))
      return fail('Choose a fit, independent ship in live contact and an open approach.');
    const sent=s.fleetCommandAction('ship-dispatch',id,p,'hold');
    if(!sent.ok)return sent;
    b.station={id,command:identifyCrew(s,e.ship.captain),port:p,until:s.day+R.days,
      used:false,raid:policy!=='watch',floor:policy==='careful'?65:35,remaining:R.cap};
    return remember(s,e.ship.name+' ordered to watch '+localName(p)+' through day '+b.station.until+
      (b.station.raid?' · one raid authorized.':' · observation only.'));
  }
  if(choice==='collect'){
    const q=b.prizes.find(r=>r.port===s.ship.location&&r.good===key);
    const n=q&&Math.min(q.units,Math.floor(holdFree(s)));
    if(!n)return fail('Reach the prize locker with room in the hold.');
    prize(s,q,n);q.units-=n;
    b.prizes=b.prizes.filter(x=>x.units>0);
    return remember(s,'Collected '+n+' '+GOODS_NAME(key)+' at '+localName(q.port)+'.');
  }
  const row=targets(s).find(r=>r.key===key&&onLane(r,s.ship.location));
  if(!row||b.spent.includes(key))return fail('That convoy has cleared this approach.');
  const e=at(s,'flagship');
  if(choice==='scan'){
    if(b.known.includes(key)||!spend(s,R.scan))return fail('Already surveyed or unable to pay for the scan.');
    identify(s,row,s.ship,e);
    return s.say('Contact confirmed · '+label(row));
  }
  if(!['shadow','force','pursue'].includes(choice)||!b.known.includes(key)||!heard(s,'recon-'+key)||s.comms.witness)
    return fail('Wait for a confirmed contact and clear any witness first.');
  if(choice==='pursue'){
    if(!startCombat||s.pendingCombat)return fail('Pursuit unavailable.');
    const {pursuitBlock}=view(s);
    if(pursuitBlock)return fail(pursuitBlock);
    if(!spend(s,R.raid))return fail('Cannot cover pursuit costs.');
    b.spent.push(key);b.stats.led++;
    const c=startCombat(s,'convoy-hauler',{threat:row.escort?PURSUIT.escorted:PURSUIT.threat});
    Object.assign(c,{raid:key,control:'manual',enemyDrive:PURSUIT.drive,committed:false});
    if(row.escort)Object.assign(c,{escort:escortState(),aim:'transport',enemyGuns:21,enemyGunsMax:21});
    return remember(s,'Pursuing '+label(row)+'.');
  }
  const result=hit(s,row,e,choice);
  if(result.ok)b.spent.push(key);
  return result;
}
export function load(s,raw){
  const b=newOps();
  if(!s.comms.enabled||!raw)return b;
  if(number(raw.recruit,1+Math.floor((s.day-1)/28)))b.recruit=raw.recruit;
  if(number(raw.cycle,1+Math.floor((s.day-1)/R.period)))b.cycle=raw.cycle;
  if(number(raw.next)&&raw.next)b.next=raw.next;
  for(const k in b.stats)if(number(raw.stats?.[k]))b.stats[k]=raw.stats[k];
  for(const r of list(raw.runs)){
    if(!r||!/^run-[1-9]\d{0,8}$/.test(r.key)||!port(r.from)||!port(r.to)||!number(r.due,s.day+6)||r.due<=s.day||
      !number(r.units,36)||!r.units||b.runs.some(q=>q.key===r.key||q.to===r.to&&q.owner===r.owner))continue;
    const {from,to,owner,good,key,due,units}=r;
    if(good==='ore'?!ORE_RUNS.some(q=>q.owner===owner&&q.from===from&&q.to===to):
      !Object.hasOwn(INDUSTRIES,owner)||INDUSTRIES[owner].home!==from||!['food','parts','water','medicine'].includes(good)||units>12||!systemById[to].wild)continue;
    b.runs.push({from,to,owner,good,key,due,units,escort:r.escort===true});
    b.next=Math.max(b.next,Number(key.slice(4))+1);
  }
  const d=raw.station;
  if(d&&short(d.id)&&number(d.command)&&control(s,d.id)===d.command&&port(d.port)&&number(d.until,s.day+R.days)&&d.until>=s.day&&number(d.remaining,R.cap))
    b.station={id:d.id,command:d.command,port:d.port,until:d.until,remaining:d.remaining,used:d.used===true,raid:d.used!==true&&d.raid===true,floor:d.floor===35?35:65};
  for(const p of list(raw.prizes))if(p&&port(p.port)&&Object.hasOwn(GOODS,p.good)&&number(p.units,1e6)&&p.units>0&&
    !b.prizes.some(q=>q.port===p.port&&q.good===p.good))b.prizes.push({port:p.port,good:p.good,units:p.units});
  for(const k of ['known','spent'])b[k]=[...new Set(list(raw[k]).filter(x=>short(x)&&/^(run|windlass)-\d+$/.test(x)))].slice(-60);
  b.capture=loadCapture(s,raw.capture,b);
  b.log=list(raw.log).filter(r=>r&&number(r.day,s.day)&&short(r.text)).slice(0,R.history).map(({day,text})=>({day,text}));
  return b;
}
export function problems(s){
  const b=s.fieldOps;
  if(s.pendingCombat?.raid&&!raidTarget(s,s.pendingCombat))return ['Orphaned convoy pursuit'];
  if(!b||b.runs.some(r=>!port(r.to)||!port(r.from)||!number(r.units,36)||r.units===0)||
    new Set(b.runs.map(r=>r.key)).size!==b.runs.length||b.station&&!number(b.station.remaining,R.cap)||
    b.prizes.some(p=>!number(p.units)||p.units===0)||Object.values(b.stats).some(n=>!number(n)))
    return ['Invalid reconnaissance or prize ledger'];
  return [];
}

export function restorePursuit(s){
  const c=s.pendingCombat,row=raidTarget(s,c);
  if(!row){s.pendingCombat=null;return;}
  if(!row.escort){delete c.escort;delete c.stopped;delete c.aim;return;}
  if(!c.escort&&!c.boarding)c.escort=escortState();
  if(c.boarding&&c.escort&&!c.escort.yielded&&c.escort.enemyHull>12&&c.escort.enemyGuns&&c.escort.enemyDrive>35){
    c.boarding=false;c.stopped=true;c.aim='escort';
  }
}
