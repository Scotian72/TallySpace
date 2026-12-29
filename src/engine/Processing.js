import { RECIPES, MESS_PACKS } from '../data/processing.js';
import { WORKS } from '../data/industry.js';
import { systemById, laneDays } from '../data/systems.js';
import { normalStock, tagOf, consumeCargo, see } from './Trade.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { reserveBalance } from './CashPlan.js';
import { businessCycle } from './BusinessCycle.js';
import { launchSkiff } from './Quartermaster.js';
import { formatTallies } from '../currency.js';
import { saleQuote } from './Mining.js';

export const isMillDelivery = job => /^MP-\d+-(food|metals|ore)-[\w-]+$/.test(job?.id);
const valid = (n,max=1e9) => Number.isSafeInteger(n) && n>=0 && n<=max;
export function recipe(kind,lots=1) {
  const base=RECIPES[kind];
  return {...base, input:base.input*lots,fee:base.fee*lots,output:base.output*lots,days:base.days+(lots-1)};
}

const label = id => systemById[id].short;

export function readProcessing(raw,day) {
  const history=Array.isArray(raw?.history) ? raw.history.filter(x=>typeof x==='string').slice(0,8).map(x=>x.slice(0,270)) : [];
  const mode=raw?.coordinated===true?{coordinated:true,...(raw.divert===true?{divert:true}:{})}:{};
  const p=raw?.order;
  if (!p || !Object.hasOwn(RECIPES,p.kind) || !Object.hasOwn(systemById,p.port)
    || ![1,3].includes(p.lots) || !valid(p.start,day) || !p.start || !valid(p.bonus,3) || !valid(p.basis)
    || typeof p.lead!=='string' || !valid(p.waitCost)) return {...mode,history,order:null};
  return {...mode,history,order:{kind:p.kind,lots:p.lots,port:p.port,start:p.start,bonus:p.bonus,
    basis:p.basis,waitCost:p.waitCost,lead:p.lead.slice(0,80)}};
}

function record(s,text) {
  const line='Day '+s.day+' · '+text;
  s.processing.history.unshift(line);
  s.processing.history.length=Math.min(8,s.processing.history.length);
  s.log(line);
}

function portIssue(s) {
  if (s.ship.travelPlan || s.ship.activeContract || s.ship.yardWork || s.currentSystem.wild
    || s.comeback?.ashore || s.ship.laidUp || s.taskFleetFor('flagship')?.run)
    return 'Dock between assignments at a staffed port.';
  return s.getImpoundBlocker('flagship',s.ship);
}

function inputs(s,good,n) {
  const h=s.market.hold[good];
  return h?.qty>=n ? Math.round(h.cost*n/h.qty) : null;
}

// Paid meal batches are a separate locker. No meal is also saleable cargo.
export function mealQuotes(s,ship=s.ship) {
  const basis=inputs(s,'food',10);
  return Object.entries(MESS_PACKS).map(([kind,p])=>{
    const fee=p.fee*10;
    const issue=portIssue(s) || (ship.location!==s.ship.location || ship.travelPlan || ship.laidUp || ship.yardWork ? 'Meet at the same berth.' : ship.pantry?.until>=s.day ? 'Finish the open batch first.'
      : basis===null?'Bring 10 food in the hold.':s.company.cash-fee<reserveBalance(s)?'Keep the HQ reserve.':null);
    return {kind,...p,fee,basis,issue};
  });
}

export function recipeAt(port,kind) {
  return systemById[port].yard || (kind==='food' ? tagOf(port,'food')==='makes' : Object.hasOwn(WORKS,port));
}

export function productionCrew(s) {
  const crew=s.activeCrew();
  const score=c=>Math.floor(c.effectiveSkill('engineering')*0.8+c.effectiveSkill('command')*0.2);
  const lead=crew.sort((a,b)=>score(b)-score(a))[0];
  const skill=lead?score(lead):0;
  const bonus=Number(skill>=45)+Number(skill>=65)+Number(skill>=85);
  return {lead,skill,bonus};
}

export function planBatch(s,kind,lots=1) {
  const r=recipe(kind,lots), port=s.ship.location;
  const hand=kind==='ore' && s.mining.hand?.cargo>=r.input ? s.mining.hand : null;
  // Measure the opportunity cost of claim ore by the actual bid declined.
  const bid=hand && saleQuote(s,hand.id,port,r.input);
  const basis=hand ? (bid?.units===r.input ? bid.total : null) : inputs(s,kind,r.input);
  const {lead,skill,bonus}=productionCrew(s);
  const waitCost=r.days*(s.dailyWages+s.getDockFee());
  const issue=portIssue(s) || (launchSkiff(s)?'Recover or replace the skiff for bonded freight.'
    : s.processing.order?'One processor is already booked.'
    : !recipeAt(port,kind)?(kind==='food'?'Use a food producer or shipyard.':'Use a refinery or shipyard.')
    : !lead?'A fit engineer is needed.'
    : basis===null?(hand?'Bring concentrate to a refinery bidding on the entire batch.':'Bring '+r.input+' '+kind+' in the hold.')
    : s.company.cash-r.fee<reserveBalance(s)?'Fee would break the cash reserve.':null);
  const order={kind,port,lots,lead:lead?.name??'',bonus,basis:basis??0,waitCost,start:s.day};
  return {kind,r,skill,hand,order,issue,basis};
}

// Project stock separately from real offers. Only departure commits buyer funds.
export function demandRoom(s,id,good) {
  const target=normalStock(id,good)+(tagOf(id,good)==='needs'||(systemById[id].yard && good==='parts')?55:25);
  return {target,room:target-s.market.stations[id][good].stock};
}

export function batchPrice(s,r,units,id,incoming=0) {
  const {target,room}=demandRoom(s,id,r.good);
  if(units+incoming>room)return 0;
  const shortage=Math.min(0.25,(room-incoming)/target*0.4);
  return Math.round(units*r.unit*(0.88+shortage)*(1-businessCycle(s).cut/100));
}

export function buyers(s,p) {
  const r=recipe(p.kind,p.lots), port=systemById[p.port], units=r.output+p.bonus*p.lots;
  return port.connectedSystems.flatMap(id=>{
    const to=systemById[id], market=s.market.stations[id]?.[r.good];
    if (!to || to.wild || to.region!==port.region || !market) return [];
    const payout=batchPrice(s,r,units,id);
    if(!payout)return [];
    const durationDays=laneDays(port,to);
    const job={id:'MP-'+p.start+'-'+p.kind,origin:p.port,destination:id,type:'Freight',
      durationDays,requiredCrewMinimum:3,risk:Math.max(18,100-s.securityOf(id)),requires:{cargoBay:35},
      payout,cargoUnits:units,cargo:r.name,description:r.name+' for '+to.short,notes:[],expiryDay:s.day+1};
    job.id+='-'+id;
    return [job];
  }).sort((a,b)=>b.payout-a.payout);
}

export function millJob(s,id) {
  const p=s.processing.order;
  if (!p || p.port!==s.ship.location || s.day<p.start+recipe(p.kind,p.lots).days || portIssue(s) || launchSkiff(s)) return null;
  return buyers(s,p).find(j=>j.id===id);
}

export function processingAction(s,action,kind,arg) {
  const guard=s.guard();
  if (guard) return guard;
  if (action==='dispatch' && ['shared','solo','divert'].includes(kind)) {
    if(kind==='divert')s.processing.divert=true;
    else delete s.processing.divert;
    if(kind!=='solo')s.processing.coordinated=true;
    else delete s.processing.coordinated;
    for(const e of s.fleet)if(e.mill)delete e.mill.intent;
    return s.say(kind==='divert'?'HQ may book profitable local freight for uncommitted processing ships.':kind==='shared'?'HQ will compare processing orders next watch.':'Captains will price their batches independently.');
  }
  if (action==='pack') {
    const ship=arg && arg!=='flagship'?s.getFleetShip(arg)?.ship:s.ship;
    if (!ship) return s.say('Select an available ship.',false);
    const q=mealQuotes(s,ship).find(x=>x.kind===kind);
    if (!q || q.issue) return s.say(q?.issue || 'Choose a meal pack.',false);
    consumeCargo(s,'food',10);
    s.company.cash-=q.fee;
    bookFlagshipFinance(s,{otherExpense:q.fee});
    ship.pantry={kind,units:10,until:s.day+q.days};
    return s.say('Packed 10 '+q.name+' for '+ship.name+' through day '+ship.pantry.until+'.');
  }
  if (action==='discard' && s.processing.order && String(s.processing.order.start)===kind) {
    s.processing.order=null;
    record(s,'Released the processor. Materials and fees forfeited.');
    return s.say('Batch surrendered.');
  }
  if (action!=='start' || !Object.hasOwn(RECIPES,kind)) return s.say('Unknown mill order.',false);
  if (!['1','3'].includes(arg??'1')) return s.say('Choose one or three lots.',false);
  const q=planBatch(s,kind,Number(arg??1));
  if (q.issue) return s.say(q.issue,false);
  if (q.hand) {
    const claim=s.mining.claims[q.hand.id];
    claim.converted=(claim.converted??0)+q.r.input;
    q.hand.cargo-=q.r.input;
    if (!q.hand.cargo) s.mining.hand=null;
  } else consumeCargo(s,kind,q.r.input);
  s.company.cash-=q.r.fee;
  bookFlagshipFinance(s,{otherExpense:q.r.fee});
  s.processing.order=q.order;
  record(s,q.order.lead+' booked '+q.r.name+' at '+label(q.order.port)+' · fee '+formatTallies(q.r.fee));
  return s.say('Ready day '+(s.day+q.r.days)+'. Return to this desk to book delivery. Prices can change.');
}

export function dispatchLot(s,job) {
  const p=s.processing.order;
  job.production={kind:p.kind,lots:p.lots,basis:p.basis,waitCost:p.waitCost,launch:s.day,
    direct:s.getContractEconomics(job).directCost,lead:p.lead};
  s.processing.order=null;
}

export function closeLot(s,job,result,paid,entry=null) {
  const p=job.production;
  if (!isMillDelivery(job) || !p || !Object.hasOwn(RECIPES,p.kind)) return;
  const r=recipe(p.kind,p.lots), stock=s.market.stations[job.destination][r.good];
  const units=result==='SUCCESS'?job.cargoUnits:result==='PARTIAL'?Math.floor(job.cargoUnits/2):0;
  stock.stock=Math.min(2000,stock.stock+units);
  if (s.ship.location===job.destination) see(s,job.destination);
  if (entry) {
    record(s,entry.ship.name+' · '+r.name+' · '+units+' to '+label(job.destination)+' · '+formatTallies(paid)+' paid.');
    return;
  }
  const margin=paid-r.fee-p.basis-p.direct-p.waitCost;
  record(s,r.name+' · '+units+' to '+label(job.destination)+' · '+formatTallies(paid)+' paid · '+formatTallies(margin)+' vs planned costs.');
}
