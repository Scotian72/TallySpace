// A cabinet controls a limited reserve procurement account. This ledger is
// distinct from the port market and the port operator's industrial accounts.
import {agreements,governments,states,majors,newcomers} from '../data/sovereigns.js';
import {links,jurisdiction,routes,byTreaty,crossings} from './Treaties.js';
import {COMPANY_BY_ID} from '../data/companies.js';
import {GOODS} from '../data/trade.js';
import {GATES} from '../data/regions.js';
import {systemById,systems,laneDays} from '../data/systems.js';
import {companyAccounts} from './CompanyEconomy.js';
import {settleCargoSale} from './Trade.js';
import {bookFlagshipFinance} from './OperatingAccounts.js';
import {geology} from './BodySurveys.js';
import {report} from './Dispatches.js';
import {formatTallies as money} from '../currency.js';
import {hashString} from './Appearance.js';
const period=28;
// Cabinet convoys follow the published network. Keep every intermediate
// agreement for embargo checks, accounting and in-flight save validation.
const capitals=Object.fromEntries(governments.map(g=>[g.id,systems.find(p=>p.settledWorld===g.capital).id]));
const privateLanes=new Set(GATES.filter(g=>g.survey||g.wild).flatMap(g=>[g.a+'|'+g.b,g.b+'|'+g.a]));
function supplyPaths(buyer){
  const start=capitals[buyer.id],best=new Map(),queue=[{stops:[start],days:2,legs:[]}];
  while(queue.length){
    queue.sort((a,b)=>b.days-a.days);
    const r=queue.pop(),to=r.stops[0];
    if(best.has(to))continue;
    best.set(to,r);
    for(const from of systemById[to].connectedSystems){
      const lane=from+'|'+to,t=crossings.get(lane);
      if(best.has(from)||privateLanes.has(lane)||!jurisdiction(from))continue;
      if(jurisdiction(from)!==jurisdiction(to)&&!t)continue;
      queue.push({stops:[from,...r.stops],days:r.days+laneDays(systemById[from],systemById[to]),legs:t?[t,...r.legs]:r.legs});
    }
  }
  return governments.filter(g=>g.output===buyer.need&&best.has(capitals[g.id]))
    .map(g=>({from:g.id,...best.get(capitals[g.id])})).sort((a,b)=>a.days-b.days);
}
export const sourcesFor=Object.fromEntries(governments.map(g=>[g.id,supplyPaths(g)]));
const qty=(v,max,def=0)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:def;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const map=(items,f)=>Object.fromEntries(items.map(row=>[row.id,f(row)]));
export const firms=majors.map(m=>{
  const c=COMPANY_BY_ID[m.id],alt=newcomers[m.id];
  return {...m,name:c?.name??alt[0],home:c?.home,state:c?jurisdiction(c.home):alt[1]};
});
export const cycles=day=>Math.floor((day-1)/period);
export function restore(s,raw){
  const at=s.day,limit=at+365;
  const offices=map(governments,g=>{
    const r=raw?.offices?.[g.id]??{};
    const income=qty(r.income,1e10),spent=qty(r.spent,1e10);
    const balanced=52000+income-spent===r.cash&&qty(r.cash,500000,-1)>=0;
    return {cash:balanced?r.cash:52000,store:qty(r.store,60,12+g.index%5),supply:qty(r.supply,90,20),
      strain:qty(r.strain,9),bought:qty(r.bought,1e9),used:qty(r.used,1e9),loss:qty(r.loss,1e9),
      income:balanced?income:0,spent:balanced?spent:0,rationed:qty(r.rationed,1e9)};
  });
  const deals=map(agreements,t=>{
    const v=raw?.deals?.[t.id]??{};
    return {until:qty(v.until,limit),hold:qty(v.hold,at+56),trust:qty(v.trust,100,60),
      moved:qty(v.moved,1e9),raided:qty(v.raided,1e9),missed:qty(v.missed,1e9),
      progress:qty(v.progress,7),runs:qty(v.runs,1e9),issued:qty(v.issued,at),renewals:qty(v.renewals,1e9)};
  });
  const work=map(majors,m=>{
    const w=raw?.work?.[m.id]??{};
    return {runs:qty(w.runs,1e9),paid:qty(w.paid,1e10),last:qty(w.last,at),cost:qty(w.cost,1e10)};
  });
  const flights=[];
  for(const f of Array.isArray(raw?.flights)?raw.flights.slice(0,15):[]){
    const t=byTreaty[f?.deal],g=states[f?.to];
    if(!t?.id||!g?.id||!sourcesFor[g.id].some(r=>r.from===f.from&&r.legs.at(-1)===t&&f.arrive<=at+r.days)||offices[g.id].store+f.units>60||
      !qty(f.units,12)||!qty(f.arrive,at+40)||f.arrive<=at||flights.some(r=>r.to===f.to))continue;
    flights.push({from:f.from,deal:t.id,to:g.id,units:f.units,arrive:f.arrive});
  }
  const rights={};
  for(const key of Object.keys(s.bodySurveys??{})){
    const r=raw?.rights?.[key];
    if(r&&Object.hasOwn(states,r.buyer)&&qty(r.day,at)&&['open','sealed'].includes(r.mode))
      rights[key]={buyer:r.buyer,day:r.day,mode:r.mode,value:qty(r.value,30000)};
  }
  return {offices,deals,work,flights,rights,relief:qty(raw?.relief,1e10),research:qty(raw?.research,1e10)};
}
export const reserves=(s,id)=>s.atlas.offices[id].store+s.atlas.flights.filter(f=>f.to===id).reduce((n,f)=>n+f.units,0);
function debit(a,n){
  if(n>a.cash)return false;
  a.cash-=n;a.spent+=n;return true;
}
function credit(a,n){
  // Above the appropriation ceiling the excess returns to the civil treasury.
  const deposited=Math.min(500000-a.cash,n);
  a.cash+=deposited;a.income+=deposited;
}
function usable(s,m){
  if(!m.home)return true;
  const r=companyAccounts(s,m.id);
  return r?.units>0&&!r.suspended&&r.cash>0;
}
// Compare operating quotes using this cycle's available firms. A departmental
// award records gross receipts and direct costs, not a second corporate wallet.
function tender(s,sector,origin,base,seed){
  let best=null;
  for(const m of firms){
    if(m.sector!==sector||!usable(s,m)||s.atlas.work[m.id].last===s.day)continue;
    const cost=Math.round(base*(m.state===origin?.68:.86));
    const price=cost+Math.round(base*(12+hashString(seed+'|'+m.id)%39)/100);
    if(!best||price<best.price)best={m,cost,price};
  }
  return best;
}
function settle(s,bid){
  if(!bid)return;
  const {m,price,cost}=bid,w=s.atlas.work[m.id];
  w.runs++;w.paid+=price;w.cost+=cost;w.last=s.day;
}
function processOffice(s,g,turn){
  const book=s.atlas,a=book.offices[g.id];
  const roll=hashString(s.market.rng.seed+'|public|'+g.id+'|'+turn);
  const draw=5+roll%5,used=Math.min(draw,a.store);
  a.store-=used;a.used+=used;
  a.strain=clamp(a.strain+(used===draw?-1:2),0,9);
  if(used<draw)a.rationed++;
  // Local civilian fees scale with actual service delivered, even in isolation.
  credit(a,Math.max(0,Math.min(65000-a.cash,1050+used*345)));
  const active=debit(a,580);
  const localUse=Math.min(a.supply,3);
  a.supply-=localUse;
  a.supply=Math.min(90,a.supply+(active?Math.max(4,11-a.strain):0));
  // Essential tenders leave first call on surplus to local production.
  const sector=['ore','metals'].includes(g.output)?'Mining':g.output==='parts'?'Salvage':'Exploration';
  const project=tender(s,sector,g.id,400,roll);
  if(active&&a.supply<46&&project&&debit(a,project.price)){
    a.supply+=3;settle(s,project);
  }
}
function order(s,g,turn){
  const book=s.atlas,a=book.offices[g.id];
  const seed=hashString(s.market.rng.seed+'|freight|'+turn+'|'+g.id);
  if(reserves(s,g.id)>=20||book.flights.some(f=>f.to===g.id))return;
  const sources=sourcesFor[g.id].filter(r=>r.legs.every(edge=>book.deals[edge.id].hold<=s.day));
  // An empty fast lane cannot keep a port alive. Value a complete
  // shipment first, then prefer the shorter route for equal loads.
  const score=r=>Math.min(18,book.offices[r.from].supply)*6-r.days;
  sources.sort((a,b)=>score(b)-score(a));
  for(const path of sources){
    const t=path.legs.at(-1),other=path.from;
    const d=book.deals[t.id],source=book.offices[other];
    const units=Math.min(12,24-a.store,Math.max(0,source.supply-6));
    const price=units*GOODS[g.need].base;
    const hire=tender(s,'Freight',other,320,seed);
    const escort=seed%3===0?tender(s,'Protection',g.id,280,seed):null;
    const paid=path.days*30+price+(hire?.price??445)+(escort?.price??0);
    if(!units||!debit(a,paid)){
      d.missed++;d.trust=Math.max(0,d.trust-9);
      if(d.trust<35){d.hold=s.day+56;d.trust=45;}
      continue;
    }
    credit(source,price);source.supply-=units;
    settle(s,hire);settle(s,escort);d.runs++;
    const attack=seed%100<(escort?4:17);
    const pirate=attack?tender(s,'Piracy',other,95,seed):null;
    const lost=pirate?Math.ceil(units/2):0;
    if(lost){
      pirate.price=lost*GOODS[g.need].base;settle(s,pirate);
      d.raided+=lost;a.loss+=lost;d.trust=Math.max(0,d.trust-6);
      if(d.trust<35){d.hold=s.day+56;d.trust=45;}
    }else d.trust=Math.min(100,d.trust+3);
    const arrived=units-lost;
    if(arrived)book.flights.push({from:other,deal:t.id,to:g.id,units:arrived,arrive:s.day+path.days});
    return;
  }
  // Last resort, small local loads only. No free cargo or negative cash.
  const n=Math.min(6,Math.floor(a.cash/(GOODS[g.need].base*2)));
  if(n){debit(a,n*GOODS[g.need].base*2);a.store+=n;a.bought+=n;}
}
export function tick(s){
  const book=s.atlas;
  if(!book)return;
  if(book.flights.length){
    book.flights=book.flights.filter(f=>{
      if(f.arrive>s.day)return true;
      const a=book.offices[f.to];
      a.store+=f.units;a.bought+=f.units;
      for(const t of sourcesFor[f.to].find(r=>r.from===f.from).legs)book.deals[t.id].moved+=f.units;
      return false;
    });
  }
  if((s.day-1)%period!==0)return;
  const turn=cycles(s.day);
  for(const g of governments)processOffice(s,g,turn);
  for(let i=0;i<governments.length;i++)order(s,governments[(i+turn)%governments.length],turn);
  for(const t of agreements){
    const d=book.deals[t.id];
    if(d.hold===s.day){d.renewals++;if(d.until>s.day)report(s,routes[t.id][0].a,t.name+' · customs are honouring your certificate again.');}
    if(d.hold===s.day+56&&d.until>s.day)report(s,routes[t.id][0].a,t.name+' · a trade dispute suspended your certificate for 56 days. Check the gate before dispatch.');
  }
}
export function local(s){
  return s.ship.travelPlan||s.comeback?.ashore||s.isFleetView||s.flagshipHeld?.()?null:states[jurisdiction(s.ship.location)];
}
export function offer(s,t){
  const g=local(s);
  if(!g||!links[g.id].includes(t))return null;
  const d=s.atlas.deals[t.id],a=s.atlas.offices[g.id];
  const qty=Math.min(8-d.progress,Math.max(0,24-reserves(s,g.id)),s.market.hold[g.need]?.qty??0);
  const price=Math.round(GOODS[g.need].base*(a.store<6?1.8:a.store<14?1.4:1.1));
  const total=qty*price;
  const block=d.hold>s.day?'Trade suspended.':d.until>s.day?'Certificate already active.':
    reserves(s,g.id)>=24?'Reserve covered.':!qty?'Load '+GOODS[g.need].short.toLowerCase()+' in the market.':
    a.cash<total?'The treasury cannot fund this delivery.':null;
  return {qty,total,price,good:g.need,block};
}
export function supply(s,id){
  const t=typeof id==='string'&&Object.hasOwn(byTreaty,id)?byTreaty[id]:null;
  const q=t&&offer(s,t);
  if(!q||q.block)return s.say(q?.block??'Dock in a signatory region first.',false);
  const a=s.atlas.offices[local(s).id],d=s.atlas.deals[id];
  debit(a,q.total);
  const receipt=settleCargoSale(s,q.good,q.qty,q.total);
  s.atlas.relief+=q.total;a.store+=q.qty;a.bought+=q.qty;
  d.progress+=q.qty;
  if(d.progress===8){d.progress=0;d.issued=s.day;d.until=s.day+180;}
  d.trust=Math.min(100,d.trust+q.qty);
  const message=t.name+' · '+q.qty+' '+GOODS[q.good].short+' delivered for '+money(q.total)+' · '+money(receipt.profit)+' above cargo cost. '+(d.progress?d.progress+'/8 units toward your certificate.':t.cut+'% off this corridor until day '+d.until+'.');
  s.log(message);return s.say(message);
}
export function archive(s,key){
  if(typeof key!=='string'||!Object.hasOwn(s.bodySurveys,key))return null;
  const [port,body]=key.split('|'),p=systemById[port],r=s.bodySurveys[key];
  const terrain=geology(s,p,body);
  const trail=!!p.wild&&terrain.seed%11===0;
  const age=s.day-r.day,days=p.wild?21:10;
  const buyer=local(s),sale=s.atlas.rights[key];
  const focus=buyer&&['lanhk','imperial','rha'].includes(buyer.id);
  const base=trail?12600:p.wild?5100:terrain.rich?1650:580;
  const price=Math.round(base*(focus?1.2:1)*Math.max(.2,1-age/220));
  return {key,port,body,trail,sale,age,buyer,price,premium:Math.round(price*1.7),release:r.day+days,
    title:terrain.name,blocked:sale?'Already sold.':!buyer?'Visit a government customs desk.':age<days?'Analysis in progress.':null};
}
export function publish(s,key,mode){
  const row=archive(s,key);
  if(!row||row.blocked||!['open','sealed'].includes(mode))return s.say(row?.blocked??'Select an unsold survey.',false);
  const {buyer,title}=row,price=mode==='sealed'?row.premium:row.price;
  const a=s.atlas.offices[buyer.id];
  if(a.cash<price+2500)return s.say('No funds after protecting the emergency reserve.',false);
  debit(a,price);s.atlas.research+=price;s.company.cash+=price;
  bookFlagshipFinance(s,{income:price});
  s.atlas.rights[key]={buyer:buyer.id,day:s.day,mode,value:price};
  if(mode==='open')for(const t of links[buyer.id])s.atlas.deals[t.id].trust=Math.min(100,s.atlas.deals[t.id].trust+2);
  const message=title+' · '+buyer.name+' paid '+money(price)+' for '+(mode==='sealed'?'exclusive':'public')+' survey rights.';
  s.log(message);return s.say(message);
}
export function problems(s){
  const b=s.atlas;
  if(!b)return ['Missing cabinet accounts'];
  const issues=[];
  for(const g of governments){
    const a=b.offices[g.id];
    if(!a||a.cash<0||a.cash>500000||a.store<0||a.store>60||a.supply<0||a.supply>90||a.cash!==52000+a.income-a.spent)
      issues.push('Reserve ledger discrepancy '+g.id);
  }
  if(b.flights.some(f=>f.arrive<=s.day||!byTreaty[f.deal]))issues.push('Invalid cabinet delivery');
  return issues;
}
