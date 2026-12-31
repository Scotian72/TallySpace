import { homeLetter, personalLetter } from './PersonalLetter.js';
import { majorCost, operatingView } from './OperatingAccounts.js';
import { formatTallies as money,formatSignedTallies as signed } from '../currency.js';
import { signature, enquiries, archive, envelope, archiveSize } from '../data/wardroom.js';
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

export function note(s,message,sent=now(s),via='Local desk',meta=null){
  const row={sent,received:now(s),message,via};
  archive(s,row,meta);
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

// Estimate an unsent answer. The ship can leave, the lane can close and a
// passing ship can carry mail sooner. No private packet is read to make this estimate.
export function replyForecast(s,ship,expires){
  if(!s.comms?.enabled||!ship||live(s,ship))return '';
  if(s.ship.travelPlan||ship.travelPlan||Math.min(ship.compartments.bridge,s.ship.compartments.bridge)<25)
    return link(s,ship)+'. Arrival by day '+expires+' uncertain.';
  const trip=route(s,s.ship.location,ship.location);
  if(!trip)return 'No postal route. An answer may miss day '+expires+'.';
  const eta=now(s)+trip.time;
  const prefix=trip.time<DAY?'Radio reply':'Scheduled post';
  if(Math.floor(eta/DAY)<=expires)return prefix+' could arrive '+stamp(eta)+' if both ships stay put.';
  const fast=s.comms.drones>0?route(s,s.ship.location,ship.location,true):null;
  const hint=fast&&Math.floor((now(s)+fast.time)/DAY)<=expires?' Check the dispatch desk for a messenger drone.':'';
  return prefix+' likely too late. Earliest scheduled arrival '+stamp(eta)+', due day '+expires+'.'+hint;
}

function enqueue(s,kind,from,target,body,urgent=false){
  const book=s.comms;
  const p={id:book.next++,kind,from,at:from,target,sent:now(s),until:now(s)+DAY*R.expiry,
    mode:'waiting',due:now(s),via:'Local radio',drone:false,...(!body.token&&!body.letter?docket(s):{}),...body};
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
  // Give signed mail a chance to make its booked crossing. Fix the deadline
  // at first routing so chasing a moving ship cannot keep it alive forever.
  // This never changes the expiry of an order, job, request or distress call.
  if(!p.hop&&p.kind==='report'&&p.letter){
    const days=Math.ceil((time-p.sent+step.time)/DAY)+R.forwardDays;
    p.until=p.sent+Math.min(R.letterMaxDays,Math.max(R.expiry,days))*DAY;
  }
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

export function report(s,from,message,token=null,urgent=false,meta=null){
  const letter=envelope(meta);
  if(!s.comms?.enabled){s.log(message);return;}
  if(from===s.ship.location&&!s.ship.travelPlan&&(!letter||s.ship.compartments.bridge>=25)){
    if(token)s.comms.heard[token+'|flagship']=s.day;
    note(s,message,now(s),'Local desk',letter);return;
  }
  const p=enqueue(s,'report',from,'flagship',{message,token,...(letter?{letter}:{})},urgent);
  plan(s,p,now(s));
  return p;
}

// Shipboard senders can hand over a report alongside or at their next dock.
// A report written under way cannot use the port the sender has left.
export function shipReport(s,id,message,meta,token=null){
  const ship=id==='office'?s.officeRoster()?.ship:vessel(s,id);
  if(!ship||!s.comms.enabled){s.log(message);return;}
  const signer=(id==='office'?s.officeRoster()?.crew:s.getFleetShip(id)?.crew)?.find(c=>c.name===meta?.sender);
  if(signer)meta={...meta,...signature(signer)};
  if(ship===s.ship||id!=='office'&&live(s,ship)){
    if(token)s.comms.heard[token+'|flagship']=s.day;
    note(s,message,now(s),'In person',meta);
  }else if(id!=='office'&&(ship.travelPlan||ship.compartments.bridge<25)){
    enqueue(s,'report',ship.location,'flagship',{message,letter:meta,aboardSource:id,token});
  }else report(s,ship.location,message,token,false,meta);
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

// Questions and answers travel separately. Only the captain at the destination
// can quote the figures, and those figures are fixed at the time of reply.
function answerHail(s,id,topic){
  const entry=s.getFleetShip(id);
  if(!entry?.ship.captain)return s.say('This ship has no captain on watch.',false);
  const {ship,crew}=entry;
  const heading=ship.name+' · '+(ship.travelPlan?'Under way':localName(ship.location))+' · ';
  let text;
  if(topic==='home'){
    text=homeLetter(s,ship.captain);
  }else if(topic==='personal'){
    text=personalLetter(s,ship.captain,'Captain');
  }else if(topic==='books'){
    const v=operatingView(ship,s.day);
    text=v.days?v.days+' days on our books. Receipts '+money(v.income)+', costs '+money(v.costs)+', net '+signed(v.net)+' before financing.':'We have no recorded operations yet.';
    const top=majorCost(ship,s.day);
    if(top)text+=' Largest cost · '+top.label+' at '+money(top.value)+'.';
  }else if(topic==='crew'){
    const injured=crew.filter(p=>p.injuredDays>0).length;
    const low=crew.filter(p=>p.morale<40).length;
    const request=crew.find(p=>p.request||p.objection);
    text=crew.length+' aboard · '+injured+' injured · '+low+' at low morale. '+(request?request.name+' wants to speak with you.':'No outstanding crew requests.');
  }else{
    text=Math.floor(ship.integrity)+'% hull · '+ship.fuel+' fuel. '+(entry.rescue?'We need assistance.':ship.activeContract?'We’re working a '+ship.activeContract.type+' contract.':ship.travelPlan?'Next stop · '+localName(ship.travelPlan.to)+'.':'Standing by at port.');
  }
  const meta={...signature(ship.captain),sender:ship.captain.name,kind:['crew','personal','home'].includes(topic)?'Crew':'Fleet',vessel:id};
  if(live(s,ship))return note(s,heading+text,now(s),'Live link',meta);
  report(s,ship.location,heading+text,null,false,meta);
}
export function hail(s,id,topic){
  const e=s.getFleetShip(id);
  if(!s.comms.enabled||!Object.hasOwn(enquiries,topic)||!e?.ship.captain)
    return s.say('Choose a commissioned ship and a question.',false);
  return transmit(s,'hail',[id,topic])??answerHail(s,id,topic);
}

const actions=['debrief','hail','recon-policy','fleet-order','ship-dispatch','group-dispatch','order','radio-hold','public-distress',
  'relief-ship','combat-relief','ship-job','group-job','itinerary','stand-down-itinerary','pods'];
const recipient=(action,args)=>action==='relief-ship'?args[1]:action==='public-distress'||action==='combat-relief'||action==='pods'?args[2]:args[0];
const forMovement=['ship-dispatch','group-dispatch','radio-hold','itinerary','stand-down-itinerary'];
const slot=(action,args)=>action==='debrief'?'debrief-'+args[1]+'-'+args[2]:action==='hail'?'hail-'+args[1]:forMovement.includes(action)||['hold','sendTo'].includes(args[1])?'movement':
  ['order','fleet-order'].includes(action)?action+'-'+args[1]+'-'+(args[3]??''):action;
function payloadOK(action,args){
  return actions.includes(action)&&Array.isArray(args)&&args.length>=1&&args.length<=5&&
    args.every(a=>typeof a==='string'&&a.length<180||typeof a==='boolean'||Number.isSafeInteger(a)||a==null||
      Array.isArray(a)&&a.length<=12&&a.every(validPort))&&typeof recipient(action,args)==='string'&&
    (action!=='combat-relief'||['assist','patrol-approve','patrol-decline'].includes(args[1]))&&
    (action!=='debrief'||args.length===4&&/^FS-\d+$/.test(args[0])&&typeof args[1]==='string'&&typeof args[2]==='string'&&['backed','heard','dismissed'].includes(args[3]))&&
    (action!=='hail'||args.length===2&&/^FS-\d+$/.test(args[0])&&typeof args[1]==='string'&&Object.hasOwn(enquiries,args[1]))&&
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
  const name=action==='hail'?enquiries[args[1]]:action==='radio-hold'?(String(args[1])==='true'?'Hold position':'Resume work'):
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
    if(p.kind==='report')note(s,p.message,p.sent,p.via,p.letter);
    return;
  }
  const captain=targetShip(s,p.target)?.captain;
  if((captain?.personnelId??null)!==p.captain){
    report(s,p.at,'Order #'+p.id+' rejected after a change of command.');return;
  }
  if(s.guard()){p.mode='waiting';s.comms.packets.push(p);return;}
  if(p.action==='hail'){
    answerHail(s,...p.args);
    return;
  }
  let result;
  s.readingDispatch=p.target;
  try{
    result=p.action==='debrief'?s.reviewCrewJob(...p.args):
      p.action==='fleet-order'?s.setFleetOrder(...p.args):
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
    if(p.aboardSource){
      const source=vessel(s,p.aboardSource);
      if(!source)continue;
      if(source.travelPlan||source.compartments.bridge<25){b.packets.push(p);continue;}
      p.at=p.from=source.location;
      delete p.aboardSource;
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
const validLifetime=p=>p.until===p.sent+R.expiry*DAY||
  (p.kind==='report'&&p.letter&&envelope(p.letter)&&integer((p.until-p.sent)/DAY,R.letterMaxDays)&&
    p.until>p.sent+R.expiry*DAY);
const validPacket=(p,day)=>p&&integer(p.id)&&p.id>0&&validPort(p.from)&&validPort(p.at)&&
  text(p.target)&&text(p.message)&&text(p.via)&&integer(p.sent,(day+1)*DAY-1)&&validLifetime(p)&&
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
    if(!validPacket(p,day)||p.sent>day*DAY+b.minute||ids.has(p.id))continue;
    if(p.aboardSource&&(!text(p.aboardSource)||p.kind!=='report'))continue;
    if(p.letter){if(envelope(p.letter))p.letter=envelope(p.letter);else delete p.letter;}
    if(p.checked!==true)delete p.checked;
    if(!validPort(p.office)||!integer(p.limit,12000)){delete p.office;delete p.limit;}
    ids.add(p.id);b.next=Math.max(b.next,p.id+1);b.packets.push(p);
  }
  if(Array.isArray(raw.inbox))b.inbox=raw.inbox.filter(row=>text(row?.message)&&text(row.via)&&
    integer(row.sent,row.received)&&integer(row.received,day*DAY+b.minute)).slice(0,R.history);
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
  if(!s.cabin||s.cabin.letters.length>archiveSize||s.cabin.letters.some(m=>m.sent>m.received||m.received>now(s)||!envelope(m)))issues.push('Invalid quarters mail');
  if(!integer(b.minute,DAY-1)||!integer(b.drones,R.droneLimit))issues.push('Invalid dispatch clock or drone inventory');
  if(new Set(b.packets.map(p=>p.id)).size!==b.packets.length||b.packets.some(p=>!validPacket(p,s.day)))issues.push('Invalid dispatch bag');
  if(b.mail&&b.mail.boardHold!==b.mail.payout)issues.push('Unfunded courier contract');
  return issues;
}
