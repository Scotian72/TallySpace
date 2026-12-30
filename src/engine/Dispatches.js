import { checkPacket, docket } from './SignalRaids.js';
import { RADIO as R, orbital, newDispatches } from '../data/dispatches.js';
import { systemById, laneDays } from '../data/systems.js';
import { openNeighbours, laneOpen } from './Reach.js';
import { identifyCrew } from './CrewRelations.js';

const DAY=R.day;
const validPort=p=>typeof p==='string'&&Object.hasOwn(systemById,p);
export const localName=p=>systemById[p]?.short??'Uncharted';
export const now=s=>s.day*DAY+s.comms.minute;
export const stamp=t=>'Day '+Math.floor(t/DAY)+' · '+String(Math.floor(t%DAY/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const fleet=(s,id)=>s.fleetCommand.groups.find(g=>g.id===id);
const vessel=(s,id)=>id==='flagship'?s.ship:s.getFleetShip(id)?.ship;
const targetShip=(s,id)=>vessel(s,fleet(s,id)?.commander??id);
const aboard=(s,id)=>id==='flagship'||fleet(s,id)?.members.some(m=>m.id==='flagship');
export const address=ship=>ship?.travelPlan?.to??ship?.location;
const sameStar=(a,b)=>(orbital[a]?.star??a)===(orbital[b]?.star??b);
export function radioMinutes(a,b){
  if(a===b)return 0;
  if(!sameStar(a,b))return null;
  return Math.abs(orbital[a].minutes-orbital[b].minutes);
}
export function live(s,ship){
  if(!s.comms?.enabled||ship===s.ship)return true;
  if(!ship||s.ship.compartments.bridge<25||ship.compartments.bridge<25)return false;
  if(!s.ship.travelPlan&&!ship.travelPlan)return ship.location===s.ship.location;
  return Boolean(s.ship.travelPlan&&ship.travelPlan&&s.ship.travelPlan.from===ship.travelPlan.from&&
    s.ship.travelPlan.to===ship.travelPlan.to&&s.ship.travelPlan.daysRemaining===ship.travelPlan.daysRemaining);
}

export function note(s,message,sent=now(s),via='Local desk'){
  const row={sent,received:now(s),message,via};
  s.comms.inbox.unshift(row);
  s.comms.inbox.length=Math.min(s.comms.inbox.length,R.history);
  s.log('Dispatch · '+message);
  return {ok:true,message};
}

// Route by elapsed delivery time, including one day for a scheduled mail
// ship to collect each bag. A jump drone skips port queues and flies faster.
function route(s,from,to,drone=false){
  if(!validPort(from)||!validPort(to))return null;
  if(sameStar(from,to))return {hop:to,time:radioMinutes(from,to)};
  const todo=[{at:from,time:0}],seen=new Set();
  while(todo.length){
    todo.sort((a,b)=>b.time-a.time);
    const node=todo.pop();
    if(seen.has(node.at))continue;
    seen.add(node.at);
    if(node.at===to)return node;
    for(const next of openNeighbours(s,node.at)){
      if(seen.has(next))continue;
      const days=laneDays(systemById[node.at],systemById[next]);
      const cost=radioMinutes(node.at,next)??(drone?Math.ceil(days/2):days+1)*DAY;
      todo.push({at:next,hop:node.hop??next,time:node.time+cost});
    }
  }
  return null;
}

export function link(s,ship){
  if(live(s,ship))return 'Live link';
  if(ship.compartments.bridge<25||s.ship.compartments.bridge<25)return 'Bridge offline · awaiting repair';
  if(ship?.travelPlan||s.ship.travelPlan)return 'Rendezvous at next port';
  const trip=route(s,s.ship.location,ship.location);
  if(!trip)return 'Waiting for a route';
  return trip.time<DAY?'Radio · '+trip.time+' min':'Mail ship · ~'+Math.ceil(trip.time/DAY)+'d one way';
}

function enqueue(s,kind,from,target,body,urgent=false){
  const book=s.comms;
  const p={id:book.next++,kind,from,at:from,target,sent:now(s),until:now(s)+DAY*R.expiry,
    mode:'waiting',due:now(s),via:'Local radio',drone:false,...(!body.token?docket(s):{}),...body};
  const destination=address(targetShip(s,target));
  if(urgent&&book.emergency&&book.drones>0&&!sameStar(from,destination)){
    book.drones--;book.launched++;p.drone=true;
  }
  book.packets.push(p);
  return p;
}

function plan(s,p,time){
  const ship=targetShip(s,p.target);
  const to=address(ship);
  if(!ship||!to)return 'missing';
  if(p.at===to){
    if(ship.travelPlan&&ship.travelPlan.daysRemaining>0||ship.compartments.bridge<25)return 'waiting';
    return 'arrived';
  }
  const step=route(s,p.at,to,p.drone);
  if(!step)return 'waiting';
  const radio=radioMinutes(p.at,step.hop);
  p.hop=step.hop;
  if(radio!==null){
    p.via='Radio · '+radio+' min';p.mode='radio';p.due=time+radio;
  }else{
    p.mode='pickup';p.due=p.drone?time:time+DAY;
    p.via=p.drone?'Messenger drone':'Mail queue';
  }
  return 'moving';
}

// Catch actual departing ships before the scheduled packet boat sails.
// A bag stays attached to the hull until it docks, even after a diversion.
function embark(s,p,time){
  if(!laneOpen(s,p.at,p.hop)){p.mode='waiting';return false;}
  if(!p.drone){
    const carrier=[{id:'flagship',ship:s.ship},...s.fleet].find(({ship})=>{
      const leg=ship.travelPlan;
      return leg&&leg.from===p.at&&leg.to===p.hop&&leg.daysRemaining===leg.totalDays;
    });
    if(carrier){
      p.mode='carried';p.carrier=carrier.id;p.via=carrier.ship.name;
      p.due=time+carrier.ship.travelPlan.daysRemaining*DAY;return true;
    }
  }
  if(p.due>time)return true;
  const days=laneDays(systemById[p.at],systemById[p.hop]);
  p.mode=p.drone?'drone':'courier';
  p.via=p.drone?'Jump drone #'+p.id:'Postal cutter · '+localName(p.at)+'–'+localName(p.hop);
  p.due+=(p.drone?Math.ceil(days/2):days)*DAY;
  return true;
}

export function report(s,from,message,token=null,urgent=false){
  if(!s.comms?.enabled){s.log(message);return;}
  if(from===s.ship.location&&!s.ship.travelPlan){
    if(token)s.comms.heard[token+'|flagship']=s.day;
    note(s,message);return;
  }
  const p=enqueue(s,'report',from,'flagship',{message,token},urgent);
  plan(s,p,now(s));
}

export const combatKey=g=>'combat-'+g.id+'-'+g.run.contact.callDay;
export function broadcast(s,token,from,message){
  if(!s.comms?.enabled){s.log(message);return;}
  report(s,from,message,token,!token.startsWith('PD-'));
  for(const g of s.fleetCommand.groups){
    if(!g.members.length||aboard(s,g.id))continue;
    const to=address(targetShip(s,g.id));
    if(!to||systemById[to]?.region!==systemById[from].region)continue;
    if(from===to&&!targetShip(s,g.id).travelPlan)s.comms.heard[token+'|'+g.id]=s.day;
    else plan(s,enqueue(s,'beacon',from,g.id,{message,token}),now(s));
  }
}

export function heard(s,token,target='flagship'){
  return !s.comms?.enabled||Boolean(s.comms.heard[token+'|'+(aboard(s,target)?'flagship':target)]);
}

const actions=['recon-policy','fleet-order','ship-dispatch','group-dispatch','order','radio-hold','public-distress',
  'relief-ship','combat-relief','ship-job','group-job','itinerary','stand-down-itinerary','pods'];
const recipient=(action,args)=>action==='relief-ship'?args[1]:action==='public-distress'||action==='combat-relief'||action==='pods'?args[2]:args[0];
const forMovement=['ship-dispatch','group-dispatch','radio-hold','itinerary','stand-down-itinerary'];
const slot=(action,args)=>forMovement.includes(action)||['hold','sendTo'].includes(args[1])?'movement':
  ['order','fleet-order'].includes(action)?action+'-'+args[1]+'-'+(args[3]??''):action;
function payloadOK(action,args){
  return actions.includes(action)&&Array.isArray(args)&&args.length>=1&&args.length<=5&&
    args.every(a=>typeof a==='string'&&a.length<180||typeof a==='boolean'||Number.isSafeInteger(a)||a==null||
      Array.isArray(a)&&a.length<=12&&a.every(validPort))&&typeof recipient(action,args)==='string'&&
    (action!=='combat-relief'||['assist','patrol-approve','patrol-decline'].includes(args[1]))&&
    (action!=='pods'||args[0]==='send');
}

export function transmit(s,action,args){
  if(!s.comms?.enabled||s.readingDispatch||!actions.includes(action))return null;
  if(action==='combat-relief'&&!args[2])return null;
  if(action==='public-distress'&&!heard(s,args[0]))return s.say('No distress signal received yet.',false);
  if(action==='combat-relief'){
    const group=fleet(s,args[0]);
    if(!group?.run?.contact?.callDay||!heard(s,combatKey(group)))return s.say('No combat distress signal received.',false);
  }
  if(action==='pods'&&!heard(s,'pods-'+args[1])&&s.comms.packets.some(p=>p.token==='pods-'+args[1]&&p.target==='flagship'))
    return s.say('No pod signal received yet.',false);
  const target=recipient(action,args);
  const ship=targetShip(s,target);
  if(!ship||aboard(s,target))return null;
  if(!payloadOK(action,args))return s.say('Choose a valid radio order.',false);
  const channel=slot(action,args);
  const old=s.comms.packets.filter(p=>p.kind==='order'&&p.target===target&&p.slot===channel);
  if(live(s,ship)){
    for(const p of old)p.cancelled=true;
    return null;
  }
  if(s.ship.compartments.bridge<25)return s.say('Repair the bridge to send orders.',false);
  if(old.some(p=>!p.cancelled&&JSON.stringify(p.args)===JSON.stringify(args)))return s.say('Already in the dispatch queue.',false);
  for(const p of old)p.cancelled=true;
  const captain=ship.captain?identifyCrew(s,ship.captain):null;
  const name=action==='radio-hold'?(String(args[1])==='true'?'Hold position':'Resume work'):
    action.replaceAll('-',' ')+' '+args.slice(1).join(' ');
  const p=enqueue(s,'order',address(s.ship),target,{action,args:structuredClone(args),slot:channel,captain,
    message:ship.name+' · '+name});
  if(s.ship.travelPlan)p.originTransit=true;
  else plan(s,p,now(s));
  return s.say('Order #'+p.id+' queued for '+ship.name+' · '+link(s,ship)+'. Previous orders remain in force until delivery.');
}

function receive(s,p){
  if(p.kind==='beacon'||p.kind==='report'){
    if(p.token)s.comms.heard[p.token+'|'+p.target]=s.day;
    if(p.kind==='report')note(s,p.message,p.sent,p.via);
    return;
  }
  const captain=targetShip(s,p.target)?.captain;
  if((captain?.personnelId??null)!==p.captain){
    report(s,p.at,'Order #'+p.id+' rejected after a change of command.');return;
  }
  if(s.guard()){p.mode='waiting';s.comms.packets.push(p);return;}
  let result;
  s.readingDispatch=p.target;
  try{
    result=p.action==='fleet-order'?s.setFleetOrder(...p.args):
      p.action==='pods'?s.crewDisasterAction(...p.args):s.fleetCommandAction(p.action,...p.args);
  }finally{delete s.readingDispatch;}
  report(s,p.at,'Order #'+p.id+' '+(result.ok?'acknowledged':'rejected')+' · '+result.message);
}

export function processMail(s){
  if(!s.comms?.enabled)return;
  const b=s.comms,t=now(s);
  const pending=b.packets;b.packets=[];
  for(const p of pending){
    if(p.cancelled)continue;
    if(t<p.until)checkPacket(s,p);
    // An active beacon is still audible to a ship arriving at the scene.
    // Do not make it wait for a cutter that is chasing its previous address.
    if(p.token&&!p.token.startsWith('end-')){
      if(heard(s,p.token,p.target))continue;
      const ship=targetShip(s,p.target);
      const active=s.fleet.some(e=>e.rescue&&p.token==='fuel-'+e.id+'-'+e.rescue.opened)||s.publicDistress.calls.some(c=>c.id===p.token&&!c.outcome&&c.deadline>=s.day)||
        s.fleetCommand.groups.some(g=>g.run?.contact?.callDay&&combatKey(g)===p.token)||
        s.crewDisasters.cases.some(c=>'pods-'+c.id===p.token&&c.phase==='pods');
      if(active&&ship&&!ship.travelPlan&&ship.location===p.from&&ship.compartments.bridge>=25){
        p.via='Local beacon';receive(s,p);continue;
      }
    }
    if(t>=p.until||!targetShip(s,p.target)){
      if(p.kind==='order')note(s,'Undeliverable · '+p.message,p.sent,p.via);
      continue;
    }
    if(p.originTransit){
      if(s.ship.travelPlan){b.packets.push(p);continue;}
      p.at=s.ship.location;delete p.originTransit;
    }
    let time=t;
    if(p.mode==='carried'){
      const ship=vessel(s,p.carrier);
      if(!ship){if(p.kind==='order')note(s,'Lost with mail carrier · '+p.message,p.sent,p.via);continue;}
      if(ship.travelPlan){b.packets.push(p);continue;}
      p.at=ship.location;delete p.carrier;p.mode='waiting';
    }else if(['radio','courier','drone'].includes(p.mode)){
      if(t<p.due){b.packets.push(p);continue;}
      p.at=p.hop;p.mode='waiting';time=p.due;
    }
    if(p.mode==='waiting'&&plan(s,p,time)==='arrived'){receive(s,p);continue;}
    if(p.mode==='pickup')embark(s,p,t);
    b.packets.push(p);
  }
  for(const [key,day] of Object.entries(b.heard))if(s.day-day>45)delete b.heard[key];
}

export function listen(s){
  const next=Math.min(...s.comms.packets.filter(p=>!p.cancelled&&p.mode==='radio'&&p.due<(s.day+1)*DAY).map(p=>p.due));
  if(!Number.isFinite(next))return s.say('No local transmissions due this watch.',false);
  s.comms.minute=Math.max(s.comms.minute,next-s.day*DAY);
  processMail(s);
  return s.say('Radio watch · '+stamp(now(s)));
}

export function expedite(s,id){
  const b=s.comms,p=b.packets.find(x=>x.id===Number(id)&&!x.cancelled&&x.kind==='order');
  if(!p||!b.drones||p.drone||p.mode!=='pickup'||s.ship.travelPlan||p.at!==s.ship.location)return s.say('A drone needs a waiting order and an accessible launch port.',false);
  b.drones--;b.launched++;p.drone=true;p.due=now(s);embark(s,p,now(s));
  return s.say('Messenger drone away with order #'+id+'.');
}

const integer=(n,cap=1e10)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
const text=x=>typeof x==='string'&&x.length<=1600;
const validPacket=(p,day)=>p&&integer(p.id)&&p.id>0&&validPort(p.from)&&validPort(p.at)&&
  text(p.target)&&text(p.message)&&text(p.via)&&integer(p.sent,(day+1)*DAY-1)&&p.until===p.sent+R.expiry*DAY&&
  integer(p.due,(day+100)*DAY)&&['waiting','pickup','carried','radio','courier','drone'].includes(p.mode)&&
  (p.mode==='waiting'||validPort(p.hop))&&(p.mode!=='carried'||text(p.carrier))&&
  (p.kind==='order'?payloadOK(p.action,p.args)&&recipient(p.action,p.args)===p.target&&p.slot===slot(p.action,p.args):
    ['report','beacon'].includes(p.kind)&&(!p.token||text(p.token)));

export function load(raw,day,enabled){
  const b=newDispatches(enabled||raw?.enabled===true);
  if(!raw||!b.enabled)return b;
  for(const k of ['delivered','late','fees','launched','lastMail','lastIntercept','letter'])
    if(integer(raw[k]))b[k]=raw[k];
  if(integer(raw.next)&&raw.next)b.next=raw.next;
  if(integer(raw.minute,DAY-1))b.minute=raw.minute;
  if(integer(raw.drones,R.droneLimit))b.drones=raw.drones;
  b.emergency=raw.emergency===true;
  const ids=new Set();
  for(const p of Array.isArray(raw.packets)?raw.packets:[]){
    if(!validPacket(p,day)||ids.has(p.id))continue;
    if(p.checked!==true)delete p.checked;
    if(!validPort(p.office)||!integer(p.limit,12000)){delete p.office;delete p.limit;}
    ids.add(p.id);b.next=Math.max(b.next,p.id+1);b.packets.push(p);
  }
  if(Array.isArray(raw.inbox))b.inbox=raw.inbox.filter(row=>text(row?.message)&&text(row.via)&&
    integer(row.sent,row.received)&&integer(row.received,(day+1)*DAY-1)).slice(0,R.history);
  for(const [key,value] of Object.entries(raw.heard??{}))if(key.includes('|')&&integer(value,day))b.heard[key]=value;
  const q=raw.mail;
  if(q&&validPort(q.origin)&&validPort(q.destination)&&integer(q.payout,12000)&&q.payout===q.boardHold&&
    /^POST-\d+$/.test(q.id)&&!q.companyId&&integer(q.due,day+30)&&integer(q.booked,day)&&text(q.ship))b.mail=q;
  if(validPort(raw.cache?.port)&&integer(raw.cache.until,day+30)&&text(raw.cache.owner)&&integer(raw.cache.value,12000))b.cache=raw.cache;
  if(integer(raw.witness?.due,day+3)&&validPort(raw.witness.port)&&text(raw.witness.ship))b.witness=raw.witness;
  return b;
}
export function problems(s){
  const b=s.comms;
  if(!b)return ['Missing communications register'];
  const issues=[];
  if(!integer(b.minute,DAY-1)||!integer(b.drones,R.droneLimit))issues.push('Invalid dispatch clock or drone inventory');
  if(new Set(b.packets.map(p=>p.id)).size!==b.packets.length||b.packets.some(p=>!validPacket(p,s.day)))issues.push('Invalid dispatch bag');
  if(b.mail&&b.mail.boardHold!==b.mail.payout)issues.push('Unfunded courier contract');
  return issues;
}
