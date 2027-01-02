// A single tracked crate, local buying funds and relationships shared across ports.
import { landingCosts,illicit } from './BondedTrade.js';
import { supportsPoweredEquipment } from './ShipPower.js';
import { MODULES } from '../data/rules.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { hashString } from './Appearance.js';
import { holdFree } from './Trade.js';
import { moduleOffer, installFitting } from './FittingMarket.js';
import { addHeat } from './Work.js';
import { changeStanding, securityOf } from './Reach.js';
import { lawMult, onCustomsSeized } from './Factions.js';

export const rings={
  splice:{name:'Splice Union',ports:['hollow-drift','blackline-expanse','breakwater-hook'],wants:'sensor-suite'},
  kiln:{name:'Cinder House',ports:['ember-wells','slag-hook','vane-chain-toll'],wants:'armor-plating'},
  tide:{name:'Low Tide',ports:['pale-reef','wrens-edge','brine-march-flag','breakwater-scuttle'],wants:'engine-tune'}
};
export function controller(s,id){
  const k=s.rackets?.ports[id]??ringAt(id);
  return k==='player'?null:k;
}
export function supplier(a){
  return Object.hasOwn(rings,a?.source)?a.source:a?.source==='player'?null:ringAt(a.from);
}
const goods=['engine-tune','armor-plating','extended-tanks','med-bay','sensor-suite','turret-hardpoint'];
export const ringAt=id=>Object.keys(rings).find(k=>rings[k].ports.includes(id));
const port=id=>typeof id==='string'&&Object.hasOwn(systemById,id)&&!systemById[id].wild;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const clean=()=>({ledger:{bought:0,sold:0,duties:0,bribes:0,papers:0,fines:0},trust:{},funds:{},sales:{},crate:null,paper:null,tip:null,contact:0,last:null});
const record=s=>s.market.underworld??=clean();
export const crate=s=>s.isFleetView?null:s.market?.underworld?.crate;
export const space=s=>crate(s)?4:0;
export function load(raw,day){
  const u=clean();
  for(const key of Object.keys(u.ledger)){
    const n=raw?.ledger?.[key];
    if(valid(n,0,1e12))u.ledger[key]=n;
  }
  for(const k of Object.keys(rings)){
    const t=raw?.trust?.[k],b=raw?.funds?.[k];
    if(valid(t,-5,8))u.trust[k]=t;
    if(valid(b?.day,1,day)&&valid(b.cash,0,18000))u.funds[k]={day:b.day,cash:b.cash};
  }
  for(const [id,n] of Object.entries(raw?.sales??{}))if(ringAt(id)&&valid(n,1,day))u.sales[id]=n;
  const c=raw?.crate,p=raw?.paper,a=raw?.tip;
  if(goods.includes(c?.id)&&typeof c.from==='string'&&Object.hasOwn(systemById,c.from)&&valid(c.cost,0,MODULES[c.id].price)&&valid(c.day,1,day))
    u.crate={source:supplier(c)??'player',id:c.id,from:c.from,cost:c.cost,day:c.day};
  if(ringAt(p?.from)&&typeof p.registry==='string'&&/^OFF-\d+$/.test(p.registry)&&typeof p.entry==='string'&&
    p.entry.length<40&&valid(p.day,1,day)&&day<p.day+30)
    u.paper={source:supplier(p)??ringAt(p.from),entry:p.entry,registry:p.registry,from:p.from,day:p.day,paid:p.paid===true};
  if(valid(raw?.contact,1,day))u.contact=raw.contact;
  if(ringAt(a?.from)&&port(a.to)&&a.day===u.contact&&a.day>0&&day<=a.day+6&&systemById[a.from].connectedSystems.includes(a.to))
    u.tip={from:a.from,to:a.to,day:a.day};
  if(typeof raw?.last==='string')u.last=raw.last.slice(0,320);
  return u;
}
export const standing=(s,k)=>s.market?.underworld?.trust[k]??0;
export function remember(s,k,n){
  if(!k)return;
  const u=record(s);
  u.trust[k]=clamp(standing(s,k)+n,-5,8);
  s.log(rings[k].name+' · trust '+u.trust[k]+' ('+(n>0?'+':'')+n+').');
}
export function lotResult(s,a,delivered){
  if(a.cleared)return;
  const k=supplier(a);
  if(k)remember(s,k,delivered?1:-1);
}
function report(s,msg){
  record(s).last='Day '+s.day+' · '+msg;
  s.log(msg);
  return msg;
}
function cost(s,n,key,fleet=false){
  s.company.cash-=n;
  record(s).ledger[key]+=n;
  const row=key==='fines'?{fees:n}:key==='bought'?{tradeBuy:n}:{otherExpense:n};
  if(fleet)s.trackFinance(row);
  else bookFlagshipFinance(s,row);
  if(key==='fines')s.stats.fines=(s.stats.fines??0)+n;
}
export function contactCovers(s,id,day=s.day){
  const a=s.market?.underworld?.tip;
  return !!a&&!s.isFleetView&&a.to===id&&day<=a.day+6;
}
export function risk(s,id,heat=s.heat??0,day=s.day){
  const runner=s.activeCrew().some(c=>c.archetype==='Black Market Runner');
  const baffles=s.ship.design?.hold==='baffled'&&s.ship.compartments.cargoBay>=50&&supportsPoweredEquipment(s.ship);
  const n=(6+securityOf(s,id)*0.47+Math.min(30,heat*.42))*lawMult(s,id);
  return clamp(Math.round(n)-(runner?4:0)-(baffles?9:0)-(s.ship.design?.frame==='sprat'?4:0)-(contactCovers(s,id,day)?18:0),6,90);
}
export function lose(s,why='lost'){
  const c=crate(s);
  if(!c)return null;
  record(s).crate=null;
  return report(s,MODULES[c.id].name+' '+why+' · '+money(c.cost)+' written off.');
}
export function arrival(s,id){
  if(s.isFleetView||!s.market?.underworld)return null;
  const c=crate(s),u=record(s);
  const caught=c&&port(id)&&s.marketRng.int(1,100)<=risk(s,id);
  if(u.tip){
    if(contactCovers(s,id))s.log('The inspector covered this arrival. The arrangement is over.');
    else s.log('The inspector missed this approach. The payment is gone.');
    u.tip=null;
  }
  if(!caught){
    if(c&&port(id))return report(s,'Arrived at '+systemById[id].short+' with '+MODULES[c.id].name+'. The serial is still flagged.');
    return null;
  }
  const fine=Math.round(MODULES[c.id].price*.34);
  u.crate=null;
  cost(s,fine,'fines');
  addHeat(s,16,'stolen equipment');
  changeStanding(s,id,-5);
  onCustomsSeized(s,id);
  remember(s,supplier(c),-1);
  return report(s,'Customs seized '+MODULES[c.id].name+' · fine '+money(fine)+' · lost '+money(c.cost+fine)+' before travel.');
}
export const wreckPart=w=>goods[(w.seed??w.id)%goods.length];
export function lift(s,w){
  const id=wreckPart(w);
  record(s).crate={id,from:w.from,day:s.day,cost:0};
  return report(s,'Lifted '+MODULES[id].name+' from '+w.name+'. The serial is flagged. Find a fence or pay restitution at a yard.');
}
export function setFunds(s,k,cash){record(s).funds[k]={day:s.day,cash};}
export function float(s,k){
  const b=s.market?.underworld?.funds[k];
  const count=s.rackets?Object.values(s.rackets.ports).filter(x=>x===k).length:3;
  if(!count)return 0;
  const daily=Math.min(420,90+70*count);
  return b?Math.min(18000,b.cash+(s.day-b.day)*daily):18000;
}
export function fence(s,here,c=crate(s)){
  const k=controller(s,here);
  if(!k||!c)return null;
  const t=standing(s,k),preferred=c.id===rings[k].wants;
  const value=Math.round(MODULES[c.id].price*((preferred ? .72 : .53)+t*.018));
  const cash=float(s,k);
  const blocker=here===c.from?'Leave the source port first.':cash<value?'Short '+money(value-cash)+' in buying funds.':null;
  return {k,cash,value,preferred,blocker};
}
export function titleCheck(s,entry){
  const p=s.market?.underworld?.paper;
  if(!p||s.day>=p.day+30||entry.id!==p.entry||entry.ship.registry!==p.registry||entry.ship.prizeTitle!=='off-book')return null;
  const k=supplier(p);
  const chance=clamp(Math.round(12+securityOf(s,entry.ship.location)*.5+(s.heat??0)*.32-standing(s,k)*3-(p.paid?18:0)),10,90);
  return {chance,fine:8500,k,expires:p.day+29};
}
export function auditTitle(s,entry,check){
  record(s).paper=null;
  if(s.marketRng.int(1,100)<=check.chance){
    cost(s,check.fine,'fines',true);
    remember(s,check.k,-3);
    addHeat(s,28,'counterfeit title');
    changeStanding(s,entry.ship.location,-9);
    return report(s,'Registrar rejected the counterfeit for '+entry.ship.name+'. Fine '+money(check.fine)+'. Ship and crew retained.');
  }
  addHeat(s,12,'counterfeit sale');
  remember(s,check.k,2);
  report(s,'The false title passed inspection for '+entry.ship.name+'.');
  return null;
}
export function desk(s){
  const here=s.ship.location,k=controller(s,here),u=s.market?.underworld,c=crate(s);
  if(s.isFleetView||s.ship.travelPlan||!port(here)||(!k&&!c&&!u?.paper&&!u?.last))return null;
  const trust=standing(s,k);
  const id=goods[(hashString(here)+Math.floor((s.day-1)/7))%goods.length];
  const price=Math.round(MODULES[id].price*(.53-trust*.012));
  const next=(u?.sales[here]??-6)+7;
  const buyBlocker=!k?'Find a Night desk.':c?'Resolve the crate aboard.':trust<=-3?'The ring will buy but refuses to supply you.':
    next>s.day?'Next crate on day '+next+'.':holdFree(s)<4?'Free four cargo units.':s.company.cash<price?'Insufficient cash.':null;
  const install=c?moduleOffer(s,c.id,null,c):null;
  const paper=u?.paper&&s.day<u.paper.day+30&&s.fleet.some(e=>titleCheck(s,e))?u.paper:null;
  const titles=k?s.fleet.filter(e=>e.ship.prizeTitle==='off-book'&&e.ship.location===here&&s.canMeetFleetShip(e)).map(e=>({id:e.id,name:e.ship.name})):[];
  const tip=u?.tip&&s.day<=u.tip.day+6?u.tip:null;
  const routes=(!k&&!c?[]:systemById[here].connectedSystems).filter(port).map(to=>{
    const {days,running,patrol,closed,heat}=landingCosts(s,to,c?0:3);
    const deal=fence(s,to,c??{from:here,id});
    return {to,deal,days,running:running+patrol,open:!closed,risk:risk(s,to,heat,s.day+days),
      sting:clamp(Math.round(8+securityOf(s,to)*.26+(s.heat??0)*.25-trust*2),5,65)};
  });
  return {here,k,trust,c,id,ledger:u?.ledger,canTip:!!c||illicit(s)||!!s.rackets?.job,price,buyBlocker,install,paper,titles,tip,routes,local:fence(s,here),
    contacts:Object.keys(rings).map(key=>({key,trust:standing(s,key)})),
    nextTip:u?.contact?u.contact+7:1,last:u?.last};
}
export function action(s,op,arg){
  const guard=s.guard();
  if(guard)return guard;
  const fail=msg=>s.say(msg,false);
  const v=desk(s);
  if(!v)return fail('Dock at a trading port.');
  const {here,k,trust,c,id,price,install,local}=v;
  const done=msg=>s.say(report(s,msg));
  if(op==='buy'&&k&&arg===id&&!v.buyBlocker){
    cost(s,price,'bought');
    const u=record(s);
    u.sales[here]=s.day;u.crate={source:k,id,from:here,day:s.day,cost:price};
    addHeat(s,3,'stolen module');
    return done('Loaded '+MODULES[id].name+' for '+money(price)+'. Customs can trace the serial.');
  }
  if(op==='fence'&&local&&!local.blocker&&arg===c.id){
    const u=record(s);
    u.funds[k]={day:s.day,cash:local.cash-local.value};
    u.crate=null;s.company.cash+=local.value;
    u.ledger.sold+=local.value;
    bookFlagshipFinance(s,{tradeSell:local.value});
    remember(s,k,1);
    addHeat(s,7,'fencing stolen parts');
    return done('Fenced '+MODULES[c.id].name+' · '+money(local.value)+' received, '+money(local.value-c.cost)+' before travel.');
  }
  if(op==='fit'&&c&&arg===c.id&&!install.blocker){
    const result=installFitting(s,c.id,null,c);
    if(!result.ok)return result;
    record(s).ledger.duties+=install.price;
    return done('Returned the serial to the register. '+MODULES[c.id].name+' fitted for '+money(install.price)+' including restitution.');
  }
  if(op==='give'&&c&&arg===c.id){
    record(s).crate=null;
    remember(s,supplier(c),-2);
    return done('Surrendered '+MODULES[c.id].name+' without payment. Heat already earned remains.');
  }
  if(!k)return fail('Find an underground broker.');
  if(op==='tip'){
    const route=v.routes.find(r=>r.to===arg);
    if(!route?.open||route.days>6||v.nextTip>s.day||trust<1||s.company.cash<950||!v.canTip)return fail('No eligible crossing.');
    cost(s,950,'bribes');record(s).contact=s.day;
    if(s.marketRng.int(1,100)<=route.sting){
      addHeat(s,14,'reported payoff');remember(s,k,-1);
      changeStanding(s,here,-3);
      return done('The inspector reported the offer. Lost 950 GT, +14 heat. No cover.');
    }
    record(s).tip={from:here,to:arg,day:s.day};
    return done('The inspector at '+systemById[arg].short+' agreed. Next landing only, through day '+(s.day+6)+'.');
  }
  if((op==='forge'||op==='inside')&&trust>=2&&!v.paper){
    const entry=v.titles.find(e=>e.id===arg);
    const paid=op==='inside',fee=paid?8500:4500;
    if(!entry||s.company.cash<fee)return fail('Meet the eligible hull with enough cash.');
    cost(s,fee,'papers',true);
    record(s).paper={source:k,entry:arg,registry:s.fleet.find(e=>e.id===arg).ship.registry,from:here,day:s.day,paid};
    addHeat(s,5,'false registration');
    return done('False registration for '+entry.name+' through day '+(s.day+29)+'. Review sale at a shipyard. Inspection occurs on confirmation.');
  }
  return fail('That deal is no longer available.');
}
