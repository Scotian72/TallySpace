// Repeatable geography, one deep sample per body. No outcome or random draw
// is exposed in a departure quote. Ships stay on the normal fleet clock.
import { systemById, laneDays } from '../data/systems.js';
import { UNCHARTED_BY_REGION } from '../data/uncharted.js';
import { hashString } from './Appearance.js';
import { findings } from './Ecology.js';
import { bodies, leadFor, groundAt } from './BodySurveys.js';
import { chartKnown } from './Contacts.js';
import { travelDelay, laneOpen } from './Reach.js';
import { canSpendOnWork } from './CashPlan.js';
import { fleetBerth } from './HullLifecycle.js';
import { wages } from './ShipCompanies.js';
import * as Fleet from './Fleet.js';
import { practice } from './Professions.js';
import { regionalCash, payDiscovery } from './BoardFunds.js';
import { formatTallies as gt } from '../currency.js';

export const fresh=()=>({runs:[],returns:[],reports:{},archive:null,scanner:null});
const keyOf=r=>r.port+'|'+r.body;
const counts=['fees','fuel','wages','other'];
export const costs=r=>counts.reduce((sum,k)=>sum+r[k],0);
export const mission=(s,id)=>s.exploration?.runs.find(r=>r.id===id);
export const underway=(s,port,body)=>s.exploration.runs.find(r=>r.port===port&&r.body===body);
export const surveyFund=(s,r)=>regionalCash(s,systemById[r.home].region);
const valid=(s,id)=>Object.hasOwn(systemById,id)&&chartKnown(s,systemById[id].region);
const target=(port,body)=>bodies.includes(body)||(body==='flora'&&!!groundAt(port));
const botanical=(s,port,skill)=>({kind:'flora',title:'Plant survey · '+findings(s,port,skill).length+' species',value:0,status:'catalogued',paid:0,skill});
const fits=(s,r)=>r&&valid(s,r.port)&&valid(s,r.home)&&target(r.port,r.body)&&!systemById[r.home].wild;
const place=r=>systemById[r.port].name+' · '+r.body;
const localDays={flora:3,planet:3,moon:2,belt:2};
const fieldBurn={flora:3,planet:5,moon:3,belt:4};

function route(home,port){
  if(home===port)return [home];
  const p=systemById[port],start=systemById[home];
  const region=UNCHARTED_BY_REGION[p.region];
  if(region&&region.staging===home){
    const steps=region.entry===port?[]:Fleet.fleetCourse(region.entry,port,(_,to)=>systemById[to].region===p.region);
    return steps?[home,region.entry,...steps]:null;
  }
  if(!p.wild&&p.region===start.region&&start.connectedSystems.includes(port))return [home,port];
  return null;
}
function travel(s,e,path){
  const view=s.fleetView(e);
  let fuel=0,days=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    const time=view.getVoyageDays(laneDays(systemById[a],systemById[b]))+travelDelay(s,a,b);
    fuel+=view.getVoyageFuel(time);
    days+=time;
  }
  return {fuel,days};
}
const numeric=v=>Math.min(100,Math.max(0,v));
function rating(s,e,lead){
  return numeric(lead.skill+Math.floor((e.ship.compartments.sensors-75)/4)
    +(e.ship.design?.mission==='probes'?10:0)+(s.exploration.scanner?12:0));
}
function chance(s,port,body,skill){
  const mapped=!!s.bodySurveys[port+'|'+body];
  return Math.min(88,18+Math.floor(skill*.55)+(mapped?8:0)+(systemById[port].wild?8:0));
}
function available(s,e){
  return Fleet.workBlocker(s,e)||
    (s.getSurveyAssignment(e.id)||s.getOtherRegularDuty(e.id)||s.getMiningAssignment(e.id)||s.taskFleetFor(e.id)
    ||e.ship.activeContract||e.ship.travelPlan||e.orders.sendTo||e.rescue||s.fleet.some(x=>x.rescue?.helperId===e.id)
    ||e.orders.dispatch&&!e.orders.dispatch.arrived||e.holdUntil>s.day?'Finish current orders first.':null);
}
export function quote(s,e,port,body,stay=false){
  if(!e||!target(port,body)||!valid(s,port))return {blocker:'Choose a charted target and a company ship.'};
  const home=e.ship.location,p=systemById[port],key=port+'|'+body;
  if(s.exploration.reports[key]||underway(s,port,body))return {blocker:'This search is already booked or completed.'};
  const blocked=available(s,e);
  if(blocked)return {blocker:blocked};
  const path=route(home,port);
  if(!path||systemById[home].wild){
    const base=UNCHARTED_BY_REGION[p.region]?.staging;
    return {blocker:base?'Stage at '+systemById[base].name+'.':'Stage at this stop or a neighbouring port in the region.'};
  }
  const view=s.fleetView(e),lead=leadFor(view);
  if(!lead||e.ship.compartments.sensors<55)return {blocker:'Needs a fit observer and sensors at 55%.'};
  const remote=path.length>1;
  if(stay&&(!remote||p.wild))return {blocker:'Rebasing needs another settled port.'};
  if(remote&&path.slice(1).some((to,i)=>!laneOpen(s,path[i],to)||!laneOpen(s,to,path[i])))return {blocker:'Round trip needs an open lane and charted crossing.'};
  const legs=travel(s,e,stay?path:[...path,...path.slice(0,-1).reverse()]);
  const days=legs.days+localDays[body]+(stay?1:2)*(path.length-1);
  const burn=legs.fuel+fieldBurn[body],buffer=remote?view.getDailyFuelBurn()*2:0;
  const units=Math.max(0,burn+buffer-e.ship.fuel),price=s.fuelPriceAt(home);
  const fee=240+days*e.crew.length*14;
  const skill=rating(s,e,lead),odds=chance(s,port,body,skill);
  const estimate=fee+price*burn+days*(Fleet.crewPay(s,e)+wages(e.ship))+
    (days-legs.days)*fleetBerth(s,e.ship);
  const due=fee+units*price;
  let blocker=null;
  if(burn+buffer>view.getFuelCapacity())blocker='Round trip needs a tank of '+(burn+buffer)+' fuel.';
  else if(due>Fleet.fundsToday(s,e))blocker='Above the captain’s daily limit.';
  else if(due>s.company.cash||!canSpendOnWork(s,due))blocker='Insufficient funds above the company reserve.';
  else if(remote)blocker=Fleet.planFleetLeg(s,e,path[1],laneDays(systemById[home],systemById[path[1]]),null,
    {survey:true,extraCost:fee}).blocker;
  return {blocker,lead,skill,odds,days,price,fee,units,due,estimate,home,path};
}
export function track(s,e,amount,category){
  const r=mission(s,e.id);
  if(r&&category==='wages')r.bulk+=wages(e.ship);
  if(r)r[['fees','fuel','wages'].includes(category)?category:'other']+=amount;
}
const finds={
  minerals:['Platinum seams','Iridium nodules','Osmium-bearing rock'],
  ruins:['Buried alien observatory','Sealed alien archive','Abandoned alien transit vault'],
  tech:['Cryogenic sensor array','Phase-stable timing chip','Adaptive spectrometer'],
  empty:['No recoverable signature']
};
function roll(s,port,body,salt){
  return hashString(s.rng.seed+'|'+port+'|'+body+'|'+salt)%100;
}
function discovery(s,r){
  const {port,body}=r;
  if(roll(s,port,body,'assay')>=r.odds)return {kind:'empty',title:finds.empty[0],value:0};
  const sample=roll(s,port,body,'origin');
  const kind=sample<(body==='belt'?68:44)?'minerals':sample<82?'ruins':'tech';
  const title=finds[kind][roll(s,port,body,'type')%3];
  const grade=roll(s,port,body,'grade');
  const base={minerals:3400,ruins:6900,tech:12500}[kind];
  const value=Math.round(base*(.75+grade/180)*(systemById[port].wild?2.4:1));
  return {kind,title,value};
}
export function signal(s,port,body){
  if(!s.exploration.archive||!bodies.includes(body)||!valid(s,port))return null;
  return roll(s,port,body,'origin')>=82?'Unusual circuitry':null;
}
function pay(s,r,e){
  if(!payDiscovery(s,systemById[r.home].region,r.value))return false;
  if(e)Fleet.earn(s,e,r.value);
  else {s.company.cash+=r.value;s.trackFinance({income:r.value});}
  r.paid=r.value;
  r.status='sold';
  return true;
}
export function action(s,op,port,body,id){
  if(!valid(s,port)||!target(port,body)||s.isFleetView)return s.say('Choose a known body.',false);
  const key=port+'|'+body,book=s.exploration,r=book.reports[key],run=underway(s,port,body);
  if(op==='start'||op==='stay'){
    const stay=op==='stay';
    const e=s.getFleetShip(id),q=quote(s,e,port,body,stay);
    if(q.blocker)return s.say(q.blocker,false);
    const row={port,body,id,stay,startCost:e.totals.costs,bulk:0,home:q.home,ship:e.ship.name,lead:q.lead.c.name.slice(0,120),skill:q.skill,odds:q.odds,
      started:s.day,eta:s.day+q.days,initial:e.ship.fuel,price:q.price,
      phase:'outbound',remaining:localDays[body],note:'',fees:0,fuel:0,wages:0,other:0};
    book.runs.push(row);
    Object.assign(e.orders,{hold:true,sendTo:null,dispatch:null});
    e.jobOffers=[];
    Fleet.operatingSpend(s,e,q.fee,'otherExpense');
    Fleet.operatingSpend(s,e,q.units*q.price,'fuel');
    e.ship.refuel(q.units,s.fleetView(e).getFuelCapacity());
    return s.say(row.ship+' assigned to '+place(row)+(stay?'. Staying there from day ':'. Expected home on day ')+row.eta+'.');
  }
  if(op==='recall'&&run&&run.phase==='outbound'){
    run.phase='recall';
    run.note='Returning without a deep sample.';
    return s.say(run.ship+' recalled. Expenses already incurred stand.');
  }
  if(op==='release'&&run&&canRelease(s,run)){
    finish(s,run,s.getFleetShip(run.id),'withdrawn');
    return s.say('Team stood down at the current port. Any unreturned sample was lost.');
  }
  if(!r||r.status!=='held')return s.say('No unsold find here.',false);
  if(op==='sell'){
    if(!pay(s,r,s.getFleetShip(r.id)))return s.say('The regional board cannot afford the report yet.',false);
    return s.say(r.title+' sold for '+gt(r.paid)+'.');
  }
  const slot={tech:'scanner',ruins:'archive'}[r.kind];
  if(op!=='study'||!slot||book[slot])return s.say('Choose an unused discovery.',false);
  book[slot]=key;
  r.status='studied';
  return s.say(slot==='archive'?'Alien frequency index recovered. Future targets can show traces of circuitry.':'Recovered sensor design shared with every survey team. +12 survey skill.');
}

export function canRelease(s,r){
  const e=s.getFleetShip(r.id);
  return e&&!e.ship.travelPlan&&!systemById[e.ship.location].wild;
}
function finish(s,r,e,reason){
  const book=s.exploration,key=keyOf(r);
  book.runs=book.runs.filter(x=>x!==r);
  if(e){
    // Some crew expenses are recorded directly on the hull (clinic, academy).
    // Bulk watch wages, unlike named crew pay, are only in company payroll.
    r.other+=Math.max(0,e.totals.costs-r.startCost+r.bulk-costs(r));
  }
  const adjustment=e?(r.initial-e.ship.fuel)*r.price:0;
  const common={stay:r.stay,port:r.port,body:r.body,home:r.home,ship:r.ship,id:r.id,lead:r.lead,day:s.day,
    started:r.started,fees:r.fees,fuel:r.fuel,wages:r.wages,other:r.other,adjustment,paid:0};
  if(reason){
    book.returns.unshift({...common,reason});
    book.returns.length=Math.min(24,book.returns.length);
    s.log(r.ship+' · '+place(r)+' · '+reason+' · cash expenses '+gt(costs(r))+'.');
    return;
  }
  const observer=e.crew.find(c=>c.name===r.lead);
  if(observer){
    practice(observer,'research',8);
    s.fleetView(e).grantXp(observer,14,'navigation','Deep survey · '+place(r));
  }
  if(r.body==='flora'){
    const report=book.reports[key]={...common,...botanical(s,r.port,r.skill)};
    Fleet.report(s,e,place(r)+' · '+report.title+' identified by '+r.lead+' · cost '+gt(costs(report)+adjustment)+'.');
    return;
  }
  const sample=discovery(s,r);
  const record=book.reports[key]={...common,...sample,status:sample.value?'held':'empty'};
  if(sample.kind==='minerals')pay(s,record,e);
  // A blank deep assay does not manufacture an ordinary ore deposit.
  if(sample.value&&!s.bodySurveys[key]){
    s.bodySurveys[key]={method:'crew',day:s.day,lead:r.lead,skill:r.skill,taken:0};
  }
  Fleet.report(s,e,place(r)+' · '+sample.title+' · '+(record.status==='held'?'awaiting decision · ':'')+
    'net '+gt(record.paid-costs(record)-adjustment)+'.');
}
// Close after the last captain call so its account belongs to this trip.
export function closeDay(s){
  for(const r of [...s.exploration.runs]){
    const e=s.getFleetShip(r.id);
    if(!e)finish(s,r,null,'lost');
    else if(!e.ship.travelPlan&&r.phase!=='outbound'&&
      (e.ship.location===r.home||r.phase==='return'&&r.stay&&e.ship.location===r.port))
      finish(s,r,e,r.phase==='recall'?'recalled':null);
  }
}
export function workDay(s,e,r){
  const h=e.ship,view=s.fleetView(e),path=route(r.home,r.port);
  const here=h.location,i=path.indexOf(here);
  if(i<0){finish(s,r,e,'diverted');return;}
  const back=r.phase!=='outbound';
  if(back&&here===r.home)return;
  const blocked=Fleet.workBlocker(s,e)||(e.holdUntil>s.day?'Grounded until day '+e.holdUntil:null);
  if(blocked){r.note=blocked;return;}
  if(!back&&here===r.port){
    const lead=leadFor(view);
    if(!lead||h.compartments.sensors<55){r.note='Sensors or watch unavailable. Recall the team.';return;}
    const fuel=fieldBurn[r.body];
    const short=fuel+(r.stay?0:travel(s,e,[...path].reverse()).fuel)-h.fuel;
    if(short>0){
      const price=systemById[here].wild?Infinity:short*s.fuelPriceAt(here);
      if(systemById[here].wild||short+h.fuel>view.getFuelCapacity()||price>Fleet.fundsToday(s,e)||
        s.company.cash<price||!canSpendOnWork(s,price)){
        r.note='Insufficient return fuel. Recall the team.';return;
      }
      Fleet.operatingSpend(s,e,price,'fuel');
      h.refuel(short,view.getFuelCapacity());
    }
    r.note='';
    if(--r.remaining>0)return;
    h.fuel-=fuel;
    r.lead=lead.c.name.slice(0,120);
    r.skill=rating(s,e,lead);
    r.odds=chance(s,r.port,r.body,r.skill);
    r.phase='return';
    return;
  }
  const to=path[i+(back?-1:1)];
  const plan=Fleet.planFleetLeg(s,e,to,laneDays(systemById[here],systemById[to]),null,{survey:true});
  if(plan.blocker){
    r.note=plan.blocker;
    if(plan.shortFuel&&back&&systemById[here].wild){
      const cost=plan.shortFuel*3*r.price;
      if(cost<=Fleet.fundsToday(s,e)&&canSpendOnWork(s,cost)&&s.company.cash>=cost&&plan.shortFuel+h.fuel<=view.getFuelCapacity()){
        Fleet.operatingSpend(s,e,cost,'fuel');
        h.refuel(plan.shortFuel,view.getFuelCapacity());
        r.note='Emergency fuel delivered at triple price.';
      }
    }
    return;
  }
  if(plan.cost>Fleet.fundsToday(s,e)||plan.cost>s.company.cash||!canSpendOnWork(s,plan.cost)){
    r.note='Waiting for travel funds.';return;
  }
  r.note='';
  Fleet.launchFleetLeg(s,e,plan);
}

const whole=(n,max=1e9)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
function common(s,r){
  if(!fits(s,r)||typeof r.id!=='string'||!whole(r.started,s.day)||!r.started||!/^FS-[1-9]\d{0,6}$/.test(r.id)||
    !counts.every(k=>whole(r[k]))||typeof r.ship!=='string'||typeof r.lead!=='string')return null;
  return {stay:r.stay===true&&!systemById[r.port].wild,port:r.port,body:r.body,home:r.home,started:r.started,id:r.id,
    ship:r.ship.slice(0,90),lead:r.lead.slice(0,120),fees:r.fees,fuel:r.fuel,wages:r.wages,other:r.other};
}
function history(s,r){
  const row=common(s,r);
  return row&&whole(r.day,s.day)&&r.day>=r.started&&whole(Math.abs(r.adjustment))?
    {...row,day:r.day,adjustment:r.adjustment}:null;
}
export function restore(s,raw){
  const book=fresh();
  if(!raw)return book;
  for(const [key,r] of Object.entries(raw.reports??{})){
    const row=history(s,r);
    if(!row||key!==keyOf(row))continue;
    if(r.body==='flora'){
      if(r.kind==='flora'&&r.status==='catalogued'&&whole(r.skill,100))
        book.reports[key]={...row,...botanical(s,r.port,r.skill)};
      continue;
    }
    if(!Object.hasOwn(finds,r.kind))continue;
    const sample=discovery(s,{...row,odds:r.kind==='empty'?0:100});
    if(sample.kind!==r.kind||!['empty','sold','held','studied'].includes(r.status)||
      (r.status==='empty')!==!sample.value)continue;
    const slot={tech:'scanner',ruins:'archive'}[sample.kind];
    if(r.status==='studied'){
      if(!slot||book[slot])continue;
      book[slot]=key;
    }
    book.reports[key]={...row,...sample,status:r.status,paid:r.status==='sold'?sample.value:0};
  }
  for(const r of (Array.isArray(raw.runs)?raw.runs:[])){
    const row=common(s,r);
    if(!row||book.reports[keyOf(r)]||book.runs.some(x=>x.id===r.id||keyOf(x)===keyOf(r)))continue;
    const e=s.getFleetShip(r.id),path=route(r.home,r.port);
    if(!e||!path?.includes(e.ship.location)||e.ship.activeContract||s.getSurveyAssignment(r.id)||
      e.ship.travelPlan&&!path.includes(e.ship.travelPlan.to)||!['outbound','return','recall'].includes(r.phase)||
      !whole(r.remaining,localDays[r.body])||(!r.remaining&&r.phase==='outbound')||
      !whole(r.initial,1e5)||!whole(r.price,1e5)||!whole(r.eta)||!whole(r.skill,100)||!whole(r.odds,88))continue;
    book.runs.push({...row,startCost:whole(r.startCost,e.totals.costs)?r.startCost:e.totals.costs,bulk:whole(r.bulk,r.wages)?r.bulk:0,phase:r.phase,remaining:r.remaining,initial:r.initial,price:r.price,eta:r.eta,
      skill:r.skill,odds:r.odds,note:typeof r.note==='string'?r.note.slice(0,180):''});
  }
  for(const r of (Array.isArray(raw.returns)?raw.returns:[]).slice(0,24)){
    const row=history(s,r);
    if(row&&['recalled','withdrawn','lost','diverted'].includes(r.reason))book.returns.push({...row,paid:0,reason:r.reason});
  }
  return book;
}
export function problems(s){
  const {runs,reports}=s.exploration;
  if(new Set(runs.map(keyOf)).size!==runs.length||new Set(runs.map(r=>r.id)).size!==runs.length||
    runs.some(r=>!s.getFleetShip(r.id)||!common(s,r)||reports[keyOf(r)])||
    Object.entries(reports).some(([k,r])=>k!==keyOf(r)||!history(s,r)||r.paid!==(r.status==='sold'?r.value:0)))
    return ['Invalid deep survey ledger'];
  return [];
}
