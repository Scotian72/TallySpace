// A survey is a local round trip from the flagship's berth. The main
// navigation graph, territory permits and campaign clock remain authoritative.
import { systemById } from '../data/systems.js';
import { UNCHARTED_BY_REGION } from '../data/uncharted.js';
import { OUTPOST_SITES } from '../data/frontierOutpost.js';
import { GOODS } from '../data/trade.js';
import { hashString } from './Appearance.js';
import { chartKnown } from './Contacts.js';
import { effective, practice } from './Professions.js';
import { stores, spendStore } from './FlightEquipment.js';
import { supportsPoweredEquipment } from './ShipPower.js';
import { holdFree, recoverCargo } from './Trade.js';

export const bodies=['planet','moon','belt'];
// One charter per frontier approach. The other two bodies can still be explored.
const moons=new Set(['ashfall-spring','veil-sluice','veil-bench','vesper-vault','rime-well','hush-tarn','mercury-tarn','shadow-cove']);
const belts=new Set(['ashfall-shelf','vesper-spine','hush-trestle','shadow-hearth']);
export function groundAt(port){
  return Object.hasOwn(OUTPOST_SITES,port)?(moons.has(port)?'moon':belts.has(port)?'belt':'planet'):null;
}
export function giant(p){
  return groundAt(p.id)!=='planet'&&(p.id==='new-canaan'||p.yard||hashString(p.id)%3===1);
}
const idOf=(port,body)=>port+'|'+body;
const isTarget=(s,port,body)=>bodies.includes(body)&&Object.hasOwn(systemById,port)&&chartKnown(s,systemById[port].region);
const title={planet:'Planet',moon:'Moon',belt:'Asteroid belt'};

export function geology(s,p,body){
  const seed=hashString(s.rng.seed+'|terrain|'+idOf(p.id,body))>>>0;
  const ground=groundAt(p.id)===body?OUTPOST_SITES[p.id]:null;
  const gas=body==='planet'&&giant(p);
  const ice=ground?!!ground.water:gas||seed%100<({moon:48,planet:56,belt:18})[body];
  const kind=body==='belt'?'belt':gas?'gas':ice?'ice':body==='moon'?'crater':'ridge';
  const terrain={belt:ice?'Comet fragments':'Metallic rubble',gas:'Giant · icy rings',ice:'Glacial shelf',crater:'Crater highlands',ridge:'Volcanic uplands'}[kind];
  return {port:p.id,seed,kind,terrain,good:ice?'water':'ore',ground,
    rich:seed%4===0,base:5+(seed>>>10)%11+(body==='belt'?5:0),
    name:body==='planet'&&p.settledWorld?p.settledWorld+' · '+p.short:p.short+' · '+title[body],fuel:body==='planet'?3:2};
}

function check(s,r,key){
  if(!r||!Number.isSafeInteger(r.day)||r.day<1||r.day>s.day||
    !['crew','probe'].includes(r.method)||typeof r.lead!=='string'||r.lead.length>120||
    !Number.isInteger(r.skill)||r.skill<0||r.skill>100)return false;
  const [port,body]=key.split('|');
  if(!isTarget(s,port,body)||key!==idOf(port,body))return false;
  const g=geology(s,systemById[port],body);
  return Number.isInteger(r.taken)&&r.taken>=0&&r.taken<=yieldOf(g,r);
}
export function restore(s,raw){
  const book={};
  for(const [key,r] of Object.entries(raw??{})){
    if(!check(s,r,key))continue;
    const {day,method,lead,skill,taken}=r;
    book[key]={day,method,lead,skill,taken};
  }
  return book;
}
export function problems(s){
  return Object.entries(s.bodySurveys).filter(([k,r])=>!check(s,r,k)).map(([k])=>'Invalid orbital survey '+k);
}
const yieldOf=(g,r)=>g.base+(g.rich?6:0)+Math.floor(r.skill/12)+(r.method==='probe'?3:0);
export function leadFor(s){
  return s.activeCrew().map(c=>({c,skill:Math.round(effective(c,'research')*.7+effective(c,'navigation')*.3)}))
    .sort((a,b)=>b.skill-a.skill)[0];
}
function blocker(s,port){
  if(s.ship.travelPlan||s.ship.location!==port)return 'Bring your flagship here to launch a local flight.';
  if(s.isFleetView||s.guard()||!s.canAdvance())return 'Return to command and clear pending decisions first.';
  if(s.flagshipHeld()||s.ship.integrity<=0||s.ship.disabled)return 'The flagship is unavailable.';
  if(s.ship.activeContract||s.course||s.taskFleetFor('flagship')?.run)return 'Finish the current job or cancel the course first.';
  if(s.getTerritoryView().active?.tow)return 'A tow is already on the way.';
  // Apply ordinary grounding, minimum crew, hull, lease and yard rules.
  // A local round trip uses tank fuel directly without buying voyage packs.
  return s.getLaunchBlocker(0,port,1,false);
}
export function inspect(s,port,body){
  if(!isTarget(s,port,body))return null;
  const p=systemById[port],g=geology(s,p,body),key=idOf(port,body);
  const report=s.bodySurveys[key],lead=leadFor(s);
  const site=g.ground?UNCHARTED_BY_REGION[p.region].sites[port]:null;
  const state=site?s.uncharted.regions[p.region]:null;
  const certified=state?.surveyed[port];
  const race=site?s.outposts.races[port]:null;
  const owned=site&&!!s.outposts.projects[port];
  const remaining=report?yieldOf(g,report)-report.taken:0;
  const amount=Math.min(12,remaining,holdFree(s));
  const blocked=blocker(s,port);
  const expedition=port===s.ship.location&&p.wild?s.getTerritoryView().active:null;
  const sensors=s.ship.compartments.sensors??0;
  function flight(fuel){
    if(blocked)return blocked;
    if(s.ship.fuel<fuel)return 'Not enough main tank fuel.';
    if(expedition&&!expedition.home)return 'No return bearing available.';
    if(expedition?.home){
      if(s.ship.fuel-fuel+expedition.reserve<expedition.home.fuel)return 'That flight would consume your return fuel.';
      if(expedition.daysOfStores<=expedition.home.days)return 'Keep enough food and water for the trip home.';
    }
    return null;
  }
  const crew=flight(g.fuel)||(sensors<55?'Repair sensors to 55%.':null);
  const probe=flight(1)||(!stores(s.ship,'probes')?'No probes aboard.':sensors<35||!supportsPoweredEquipment(s.ship)?'Probes need powered sensors at 35%.':null);
  const collect=flight(1)||(!report?'Complete a survey first.':!remaining?'Deposit exhausted.':!amount?'Make room in the hold.':null);
  const certify=blocked||(!site||!report?'Survey this site first.':certified?'Already registered.':race?.claimed?'Another company holds this site.':
    s.ship.fuel<2?'Needs 2 fuel.':!expedition?.home?'No return bearing available.':expedition?.home&&s.ship.fuel-2+expedition.reserve<expedition.home.fuel?'Keep enough return fuel.':
    expedition?.study?.blocker??null);
  return {p,body,g,report,lead,site,certified,race,owned,remaining,amount,crew,probe,collect,certify,
    probes:stores(s.ship,'probes'),expedition};
}

export function act(s,op,port,body){
  const fail=t=>s.say(t,false);
  const v=inspect(s,port,body);
  if(!v||!['crew','probe','collect','certify'].includes(op))return fail('Choose a charted body.');
  if(v[op])return fail(v[op]);
  if(op==='certify')return s.territoryAction('survey');
  const {g,report,lead}=v;
  let message;
  if(op==='collect'){
    const qty=recoverCargo(s,g.good,v.amount);
    if(!qty)return fail('No room for the sample.');
    report.taken+=qty;
    s.ship.fuel--;
    message=g.name+' · recovered '+qty+' '+GOODS[g.good].short+' into the hold.';
  }else{
    if(report)return fail('This body is already mapped.');
    if(op==='probe')spendStore(s.ship,'probes');
    s.ship.fuel-=op==='probe'?1:g.fuel;
    const r=s.bodySurveys[idOf(port,body)]={day:s.day,lead:lead.c.name.slice(0,120),skill:Math.min(100,Math.max(0,lead.skill)),method:op,taken:0};
    practice(lead.c,'research',4);
    s.grantXp(lead.c,8,'navigation','Local survey · '+g.name);
    message=r.lead+' surveyed '+g.name+' · '+yieldOf(g,r)+' '+GOODS[g.good].short+' accessible.'+(v.site?' Frontier site identified.':'');
  }
  s.log(message);
  s.advanceDay();
  return s.say(message);
}

export function journal(s){
  return Object.entries(s.bodySurveys).map(([id,r])=>{
    const [port,body]=id.split('|'),g=geology(s,systemById[port],body);
    return {port,body,day:r.day,name:g.name,good:g.good,left:yieldOf(g,r)-r.taken,
      site:!!g.ground,held:!!s.outposts.projects[port],claimed:!!s.outposts.races[port]?.claimed};
  }).sort((a,b)=>b.day-a.day);
}
