import {PRIZE as R} from '../data/fieldOps.js';
import {systemById} from '../data/systems.js';
import {SHADOW_PORTS} from '../data/debtRecovery.js';
import {formatTallies as money} from '../currency.js';
import {laneOpen} from './Reach.js';
import {gateBetween} from './Regions.js';
import {chartKnown} from './Contacts.js';
import {isHostile} from './Factions.js';
import {recordPosting} from './CrewCareer.js';
import {identifyCrew} from './CrewRelations.js';
import {releaseShipAssignments} from './Fleet.js';
import {wingPostingBlocker} from './CarrierWing.js';
import {departureReason} from './CrewDepartures.js';
import {bookFlagshipFinance} from './OperatingAccounts.js';

export function captureWindow(s,row,c){
  if(c.enemyHull<R.minHull||s.salvageRegistry.prize||s.tugHasPendingPrize?.())return '';
  const port=s.ship.location;
  s.fieldOps.capture={day:s.day,port,key:row.key,hull:Math.round(c.enemyHull),drive:c.enemyDrive,good:row.good};
  return ' Commandeer the transport here today or leave it to the crew.';
}
export function loadCapture(s,x,b){
  if(x?.day!==s.day||x.port!==s.ship.location||s.ship.travelPlan||s.salvageRegistry.prize||s.pendingCombat||
      !b.spent.includes(x.key)||!b.known.includes(x.key)||!['ore','food','water','parts','medicine'].includes(x.good)||
      !Number.isInteger(x.hull)||x.hull<R.minHull||x.hull>100||!Number.isInteger(x.drive)||x.drive<0||x.drive>100)return null;
  const {day,port,key,hull,drive,good}=x;
  return {day,port,key,hull,drive,good};
}

// Only charted routes within the current region. The owner's HQ, adjacent
// berths and off-book brokers are useful even away from the original lane.
function berths(s,x){
  const home=s.companyHq.active?.port;
  const seen=new Set([x.port]),queue=[{port:x.port,days:0}],ports=[];
  for(const {port,days} of queue){
    const here=systemById[port];
    if(!isHostile(s,port)&&!here.wild){
      const broker=Object.hasOwn(SHADOW_PORTS,port);
      if(broker||home===port||x.port===port||systemById[x.port].connectedSystems.includes(port))
        ports.push({port,days:Math.max(1,days),broker,hq:home===port,name:here.short});
    }
    for(const id of here.connectedSystems){
      const next=systemById[id];
      if(seen.has(id)||next.wild||gateBetween(port,id)||!laneOpen(s,port,id)||!chartKnown(s,next.region))continue;
      seen.add(id);
      queue.push({port:id,days:days+s.laneDays(here,next)});
    }
  }
  return ports.sort((a,b)=>Number(b.broker)-Number(a.broker)||Number(b.hq)-Number(a.hq)||a.days-b.days);
}

export function transportView(s){
  const x=s.fieldOps?.capture;
  if(!x||s.day!==x.day||s.ship.location!==x.port||s.ship.travelPlan||s.ship.activeContract||s.salvageRegistry.prize)return null;
  const crew=s.activeCrew().filter(c=>!c.isFounder&&!c.isCaptain&&!c.request&&!departureReason(c,s.day)&&!wingPostingBlocker(s.ship,c.name))
    .map(c=>({name:c.name,index:s.company.crew.indexOf(c),pilot:Math.round(c.effectiveSkill('navigation')),repair:Math.round(c.effectiveSkill('engineering'))}));
  const patch=x.drive<R.patchDrive;
  const ports=berths(s,x).map(p=>{
    const days=p.days+(patch?1:0);
    return {...p,fly:{days,fee:days*R.flightDay+(patch?R.patch:0)},tow:{days:p.days+1,fee:R.towBase+R.towDay*p.days}};
  });
  return {...x,patch,ports,crew,maximum:Math.max(0,Math.min(2,s.activeCrew().length-1))};
}

export function takeTransport(s,mode,port,indices=[]){
  const fail=m=>s.say(m,false);
  const guard=s.guard();
  if(guard)return guard;
  const v=transportView(s);
  if(!v)return fail('No captured transport alongside.');
  if(mode==='release'){
    s.fieldOps.capture=null;
    return s.say('Released the transport. Cargo already taken remains in your hold.');
  }
  const berth=v.ports.find(p=>p.port===port);
  if(!berth||!['fly','tow'].includes(mode)||s.tugHasPendingPrize?.())return fail('Choose an open berth with no other prize in transit.');
  if(!Array.isArray(indices)||indices.length>v.maximum)return fail('Send at most two fit crew and leave one aboard.');
  const selected=indices.map(i=>v.crew.find(c=>String(c.index)===String(i)));
  if(selected.some(c=>!c)||new Set(selected).size!==selected.length)return fail('Choose distinct available crew.');
  if(mode==='fly'){
    if(v.hull<R.flightHull)return fail('Hull too weak for powered flight. Book a tow.');
    if(!selected.some(c=>c.pilot>=R.pilot))return fail('Choose a pilot with navigation '+R.pilot+' or better.');
    if(v.patch&&!selected.some(c=>c.repair>=R.engineer))return fail('The drive needs an engineer rated '+R.engineer+' or better.');
  }
  const {days,fee}=berth[mode],due=s.day+days;
  if(s.company.cash<fee)return fail('Recovery requires '+money(fee)+'.');
  const id=s.salvageRegistry.next++;
  const name='Prize '+id+' · '+systemById[v.port].short;
  const row=s.fieldOps.runs.find(r=>r.key===v.key);
  if(row){
    s.fieldOps.runs=s.fieldOps.runs.filter(r=>r!==row);
    const power=s.powers.accounts[row.owner];
    const town=[power?.settlement,...power?.outlying??[]].find(t=>t?.port===row.to);
    if(town)town.lost++;
  }
  s.salvageRegistry.prize={id,kind:'transport',taken:s.day,name,hull:v.hull,drive:mode==='fly'?Math.max(v.drive,R.patchDrive):v.drive,
    from:null,port,due,delivery:{mode,good:v.good,units:row?.units??0}};
  const team=selected.map(c=>s.company.crew[c.index]);
  for(const c of team){
    const uid=identifyCrew(s,c);
    const pay=s.crewDailyPay(c);
    s.shoreLeave.push({person:c,port,start:s.day,from:'flagship',post:c.post??null,pay,prizeDue:due});
    if(s.flagshipDeputy===uid)s.flagshipDeputy=null;
    s.company.crew.splice(s.company.crew.indexOf(c),1);
    releaseShipAssignments(s.ship,s.company.crew,c);
    c.post=null;
    recordPosting(s,c,{name},'Prize duty to '+berth.name);
  }
  s.ship.crewCount=s.company.crew.length;
  s.company.cash-=fee;
  bookFlagshipFinance(s,{otherExpense:fee});
  s.fieldOps.capture=null;
  const text=name+(mode==='fly'?' flying to ':' under tow to ')+berth.name+' · ETA day '+due+' · '+money(fee)+'. '+
    (team.length?team.map(c=>c.name).join(' and ')+' on paid prize duty. ':'Hired tug crew aboard. ')+'Meet the hull at its berth. See Bridge → Wrecks and prizes.';
  s.log(text);
  return s.say(text);
}
