// A cabinet controls a limited reserve procurement account. This ledger is
// distinct from the port market and the port operator's industrial accounts.
import {agreements,governments,states,majors,newcomers} from '../data/sovereigns.js';
import {guardPlan,links,jurisdiction,routes,byTreaty,crossings} from './Treaties.js';
import {COMPANY_BY_ID} from '../data/companies.js';
import {GOODS} from '../data/trade.js';
import {GATES} from '../data/regions.js';
import {systemById,systems,laneDays} from '../data/systems.js';
import * as Commissions from './SurveyCommissions.js';
import * as Operators from './PublicOperators.js';
import {businessCycle} from './BusinessCycle.js';
import {companyAccounts,publicAward} from './CompanyEconomy.js';
import {recoverCargo,holdFree,settleCargoSale} from './Trade.js';
import {bookFlagshipFinance} from './OperatingAccounts.js';
import {geology,inspect} from './BodySurveys.js';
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
const firmId=(id,sector)=>firms.some(m=>m.id===id&&m.sector===sector)?id:null;
function manifest(f){
 return {carrier:firmId(f.carrier,'Freight'),guard:firmId(f.guard,'Protection'),
   raider:firmId(f.raider,'Piracy'),lost:qty(f.lost,12-f.units),
   bill:qty(f.bill,50000),units:f.units,arrive:f.arrive,from:f.from,to:f.to,deal:f.deal};
}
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
    const until=qty(v.until,limit);
    return {until,patrol:firmId(v.patrol,'Protection'),cover:qty(v.cover,Math.min(until,at+guardPlan.days)),escorted:qty(v.escorted,1e9),hold:qty(v.hold,at+56),trust:qty(v.trust,100,60),
      moved:qty(v.moved,1e9),raided:qty(v.raided,1e9),missed:qty(v.missed,1e9),
      progress:qty(v.progress,7),runs:qty(v.runs,1e9),issued:qty(v.issued,at),renewals:qty(v.renewals,1e9)};
  });
  const work=map(majors,m=>{
    const w=raw?.work?.[m.id]??{};
    return {...(newcomers[m.id]?{operator:Operators.loadOperator(m,w.operator,s.day)}:{}),
      runs:qty(w.runs,1e9),paid:qty(w.paid,1e10),last:qty(w.last,at),cost:qty(w.cost,1e10)};
  });
  const flights=[];
  for(const f of Array.isArray(raw?.flights)?raw.flights.slice(0,15):[]){
    const t=byTreaty[f?.deal],g=states[f?.to];
    if(!t?.id||!g?.id||!sourcesFor[g.id].some(r=>r.from===f.from&&r.legs.at(-1)===t&&f.arrive<=at+r.days)||offices[g.id].store+f.units>60||
      !qty(f.units,12)||!qty(f.arrive,at+40)||f.arrive<=at||flights.some(r=>r.to===f.to))continue;
    flights.push(manifest(f));
  }
  const arrivals={};
  for(const g of governments){
    const f=raw?.arrivals?.[g.id];
    if(f?.to===g.id&&qty(f.units,12)&&qty(f.arrive,at)&&sourcesFor[g.id].some(r=>r.from===f.from&&r.legs.at(-1)?.id===f.deal))
      arrivals[g.id]=manifest(f);
  }
  const rights={},wrecks={};
  for(const key of Object.keys(s.bodySurveys??{})){
    const r=raw?.rights?.[key],w=raw?.wrecks?.[key];
    const [port,body]=key.split('|'),p=systemById[port];
    if(p?.wild&&geology(s,p,body).seed%11===0&&qty(w?.day,at)&&w.day>=s.bodySurveys[key].day&&
       (w.outcome==='cut'||w.outcome==='lost')&&(!r||w.day<=r.day))
      wrecks[key]={day:w.day,outcome:w.outcome,units:qty(w.units,12)};
    if(r&&Object.hasOwn(states,r.buyer)&&qty(r.day,at)&&['open','sealed'].includes(r.mode))
      rights[key]={buyer:r.buyer,day:r.day,mode:r.mode,value:qty(r.value,30000)};
  }
  return {arrivals,commissions:Commissions.restore(s,raw?.commissions,rights),lastRound:qty(raw?.lastRound,at),offices,deals,work,flights,rights,wrecks,relief:qty(raw?.relief,1e10),research:qty(raw?.research,1e10)};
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
function usable(s,m,cost){
  if(!m.home)return Operators.checkCapacity(s.atlas.work[m.id].operator,s.day,cost);
  const r=companyAccounts(s,m.id);
  return r?.units>0&&!r.suspended&&r.cash>0;
}
// Compare operating quotes using this cycle's available firms. A departmental
// award records gross receipts and direct costs, not a second corporate wallet.
function tender(s,sector,origin,base,seed){
  let best=null;
  for(const m of firms){
    if(m.sector!==sector)continue;
    const w=s.atlas.work[m.id],cost=Math.round(base*(m.state===origin ? .68 : .86));
    const available=w.operator?Operators.checkCapacity(w.operator,s.day,cost):usable(s,m)&&w.last!==s.day;
    if(!available)continue;
    // Capacity already committed to private freight cannot bid for this round.
    if(sector==='Freight'&&hashString(m.id+'|capacity|'+s.market.rng.seed+'|'+s.day)%100<10+5*m.rank)continue;
    const price=cost+Math.round(base*(12+hashString(seed+'|'+m.id)%39)/100);
    if(!best||price<best.price)best={m,cost,price};
  }
  return best;
}
function settle(s,bid){
  if(!bid)return;
  const {m,price,cost}=bid,w=s.atlas.work[m.id];
  if(w.operator)Operators.post(w.operator,s.day,price,cost);
  else publicAward(s,m.id,price,cost);
  w.runs++;w.paid+=price;w.cost+=cost;w.last=s.day;
}
function processOffice(s,g,turn,cut){
  const book=s.atlas,a=book.offices[g.id];
  const roll=hashString(s.market.rng.seed+'|public|'+g.id+'|'+turn);
  const draw=5+roll%5,used=Math.min(draw,a.store);
  a.store-=used;a.used+=used;
  a.strain=clamp(a.strain+(used===draw?-1:2),0,9);
  if(used<draw)a.rationed++;
  // Local civilian fees scale with actual service delivered, even in isolation.
  credit(a,Math.max(0,Math.min(65000-a.cash,Math.floor((1210+used*100+6*GOODS[g.need].base)*(100-cut)/100))));
  const tight=a.cash<18000;
  // Defer local tenders and run a reduced shift before missing imports.
  const active=a.cash>2200&&debit(a,tight?360:580);
  const localUse=Math.min(a.supply,3);
  a.supply-=localUse;
  a.supply=Math.min(90,a.supply+(active?Math.max(4,(tight?10:11)-a.strain-Math.round(cut/8)):0));
  // Essential tenders leave first call on surplus to local production.
  const sector=['ore','metals'].includes(g.output)?'Mining':g.output==='parts'?'Salvage':'Exploration';
  const project=tender(s,sector,g.id,400,roll);
  if(active&&!tight&&a.supply<46&&project&&debit(a,project.price)){
    a.supply+=3;settle(s,project);
  }
}
function order(s,g,turn){
  const book=s.atlas,a=book.offices[g.id];
  const seed=hashString(s.market.rng.seed+'|freight|'+turn+'|'+g.id);
  if(reserves(s,g.id)>=20||book.flights.some(f=>f.to===g.id))return;
  const sources=[...sourcesFor[g.id]];
  // An empty fast lane cannot keep a port alive. Value a complete
  // shipment first, then prefer the shorter route for equal loads.
  const score=r=>Math.min(18,book.offices[r.from].supply)*6-r.days;
  sources.sort((a,b)=>score(b)-score(a));
  for(const path of sources){
    // Earlier quotes in this round may have closed a shared crossing.
    if(path.legs.some(edge=>book.deals[edge.id].hold>s.day))continue;
    const t=path.legs.at(-1),other=path.from;
    const d=book.deals[t.id],source=book.offices[other];
    const units=Math.min(12,24-a.store,Math.max(0,source.supply-6));
    const price=units*GOODS[g.need].base;
    const quote=tender(s,'Freight',other,320,seed);
    // The packet service sets a real bid ceiling even when firms are busy.
    const hire=quote?.price<=385?quote:null;
    const protectedRoute=path.legs.find(edge=>book.deals[edge.id].cover>s.day);
    const escort=!protectedRoute&&a.cash>=6000&&seed%3===0?tender(s,'Protection',g.id,280,seed):null;
    const paid=path.days*30+price+(hire?.price??385)+(escort?.price??0);
    if(!units||!debit(a,paid)){
      d.missed++;d.trust=Math.max(0,d.trust-9);
      if(d.trust<35){d.hold=s.day+56;d.trust=45;}
      continue;
    }
    credit(source,price);source.supply-=units;
    settle(s,hire);settle(s,escort);d.runs++;
    if(protectedRoute||escort)for(const edge of path.legs)book.deals[edge.id].escorted++;
    const attack=seed%100<(protectedRoute||escort?4:17);
    const pirate=attack?tender(s,'Piracy',other,95,seed):null;
    const lost=pirate?Math.ceil(units/2):0;
    if(lost){
      // The fence takes half. Only the realised proceeds reach the gang.
      pirate.price=Math.floor(lost*GOODS[g.need].base/2);settle(s,pirate);
      d.raided+=lost;a.loss+=lost;d.trust=Math.max(0,d.trust-6);
      if(d.trust<35){d.hold=s.day+56;d.trust=45;}
    }else d.trust=Math.min(100,d.trust+3);
    const arrived=units-lost;
    if(arrived)book.flights.push(manifest({from:other,deal:t.id,to:g.id,units:arrived,arrive:s.day+path.days,
      bill:paid,lost,carrier:hire?.m.id,guard:protectedRoute?book.deals[protectedRoute.id].patrol:escort?.m.id,
      raider:lost?pirate.m.id:null}));
    return;
  }
  // Last resort, small local loads only. No free cargo or negative cash.
  const emergencyRate=GOODS[g.need].base*3+70;
  const n=Math.min(6,Math.floor(a.cash/emergencyRate));
  if(n){debit(a,n*emergencyRate);a.store+=n;a.bought+=n;}
}
export function tick(s){
  const book=s.atlas;
  if(!book)return;
  if(book.commissions.job)Commissions.tick(s,credit,settle,firms,usable);
  if(book.flights.length){
    book.flights=book.flights.filter(f=>{
      if(f.arrive>s.day)return true;
      const a=book.offices[f.to];
      a.store+=f.units;a.bought+=f.units;
      book.arrivals[f.to]=f;
      for(const t of sourcesFor[f.to].find(r=>r.from===f.from).legs)book.deals[t.id].moved+=f.units;
      return false;
    });
  }
  if((s.day-1)%period!==0||book.lastRound===s.day)return;
  book.lastRound=s.day;
  const {cut}=businessCycle(s);
  const turn=cycles(s.day);
  for(const w of Object.values(book.work))if(w.operator)Operators.review(w.operator,s.day,cut);
  for(const g of governments)processOffice(s,g,turn,cut);
  for(let i=0;i<governments.length;i++)order(s,governments[(i+turn)%governments.length],turn);
  for(const t of agreements){
    const d=book.deals[t.id];
    if(d.hold===s.day){d.renewals++;if(d.until>s.day)report(s,routes[t.id][0].a,t.name+' · customs are honouring your certificate again as of day '+s.day+'.','charter-'+t.id+'-clear');}
    if(d.hold===s.day+56&&d.until>s.day)report(s,routes[t.id][0].a,t.name+' · a dispute suspended your certificate on day '+s.day+' until day '+d.hold+'. Check the gate before dispatch.','charter-'+t.id+'-hold');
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
  const lot=s.market.hold[g.need];
  const basis=qty?Math.round(lot.cost*qty/lot.qty):0;
  return {qty,total,price,basis,margin:total-basis,good:g.need,block};
}
export function patrolQuote(s,id){
  const t=typeof id==='string'&&Object.hasOwn(byTreaty,id)?byTreaty[id]:null;
  const g=local(s);
  if(!g||!links[g.id].includes(t))return {block:'Visit a signatory to arrange protection.'};
  const d=s.atlas.deals[id];
  const block=d.hold>s.day?'Trade suspended.':d.until<=s.day?'Earn a certificate first.':
    d.cover>s.day?'Already under escort.':d.until<s.day+guardPlan.days?'Not enough days left on the certificate.':
    s.company.cash<guardPlan.cost?'Insufficient funds.':null;
  const bid=block?null:tender(s,'Protection',g.id,174,s.market.rng.seed+'|guard|'+s.day+'|'+id);
  if(!bid)return {block:block??'No escorts available today.'};
  bid.price=guardPlan.cost;
  return {bid,block:null};
}
export function patrol(s,id){
  const {bid,block}=patrolQuote(s,id);
  if(block)return s.say(block,false);
  const d=s.atlas.deals[id];
  s.company.cash-=guardPlan.cost;
  bookFlagshipFinance(s,{fees:guardPlan.cost});
  settle(s,bid);
  d.cover=s.day+guardPlan.days;
  d.patrol=bid.m.id;
  const message=byTreaty[id].name+' · '+bid.m.name+' received '+money(guardPlan.cost)+' to escort public convoys until day '+d.cover+'.';
  s.log(message);return s.say(message);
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
  const message=t.name+' · '+q.qty+' '+GOODS[q.good].short+' delivered for '+money(q.total)+' · '+money(receipt.profit)+' margin before travel. '+(d.progress?d.progress+'/8 units toward your certificate.':t.cut+'% off this corridor until day '+d.until+'.');
  s.log(message);return s.say(message);
}
export function surveyBid(s){return Commissions.quote(s,local(s),tender);}
export function charter(s,owner,key){
  if(owner==='file')return Commissions.deliver(s,local(s),key);
  return Commissions.sign(s,local(s),owner,key,tender,debit);
}
export function archive(s,key){
  if(typeof key!=='string'||!Object.hasOwn(s.bodySurveys,key))return null;
  const [port,body]=key.split('|'),p=systemById[port],r=s.bodySurveys[key];
  const terrain=geology(s,p,body);
  const trail=!!p.wild&&terrain.seed%11===0;
  const age=s.day-r.day,days=p.wild?21:10;
  const buyer=local(s),sale=s.atlas.rights[key];
  const focus=buyer&&['lanhk','imperial','rha'].includes(buyer.id);
  const wreck=trail?s.atlas.wrecks[key]:null;
  const base=trail?(wreck?.outcome==='cut'?14500:12400):p.wild?12200:terrain.rich?1650:580;
  const price=Math.round(base*(focus?1.2:1)*Math.max(.2,1-age/220));
  return {key,port,body,trail,wreck,sale,age,buyer,price,premium:Math.round(price*1.7),release:r.day+days,
    title:terrain.name,blocked:sale?'Already sold.':s.atlas.commissions.job?.key===key?'Under commission.':!buyer?'Visit a government customs desk.':age<days?'Analysis in progress.':null};
}
// A flight returns to the current anchorage. A dated trace can be sold
// without going aboard. A successful recovery authenticates the manifest.
export function wreckQuote(s,key){
  const r=archive(s,key);
  if(!r?.trail||r.sale||r.wreck)return {block:'No unclaimed evacuation signal here.'};
  const v=inspect(s,r.port,r.body);
  if(!v||v.crew||!v.lead)return {block:v?.crew||'A survey leader is required.'};
  if(holdFree(s)<4)return {block:'Keep four cargo spaces clear.'};
  const risk=clamp(45-Math.floor(v.lead.skill/3),12,45);
  return {risk,fuel:v.g.fuel,lead:v.lead.c.name,seed:v.g.seed,block:null};
}
export function recoverWreck(s,key){
  const q=wreckQuote(s,key);
  if(q.block)return s.say(q.block,false);
  const lost=hashString('whalom|'+q.seed)%100<q.risk;
  s.ship.fuel-=q.fuel;
  const units=lost?0:recoverCargo(s,'salvage',4+q.seed%9);
  if(lost)s.ship.compartments.sensors-=12;
  s.atlas.wrecks[key]={day:s.day,outcome:lost?'lost':'cut',units};
  const message=lost?'Whalom evacuation ship · a broken tether tore the array. Sensors lost 12 points. Only the survey trace survives.':
    'Whalom evacuation ship · '+q.lead+' recovered the passenger manifest and '+units+' salvaged tech. The last launch carried children. No destination is listed.';
  s.log(message);s.advanceDay();return s.say(message);
}
export function publish(s,key,mode){
  const row=archive(s,key);
  if(!row||row.blocked||!['open','sealed'].includes(mode))return s.say(row?.blocked??'Select an unsold survey.',false);
  const {buyer,title}=row,price=mode==='sealed'?row.premium:row.price;
  const a=s.atlas.offices[buyer.id];
  if(a.cash<price+2500)return s.say('No funds after protecting the emergency reserve.',false);
  const ledger=s.atlas.commissions,offset=Math.min(ledger.owed,price);
  debit(a,price);s.atlas.research+=price-offset;s.company.cash+=price-offset;
  ledger.owed-=offset;
  if(price>offset)bookFlagshipFinance(s,{income:price-offset});
  s.atlas.rights[key]={buyer:buyer.id,day:s.day,mode,value:price};
  if(mode==='open')for(const t of links[buyer.id])s.atlas.deals[t.id].trust=Math.min(100,s.atlas.deals[t.id].trust+2);
  const message=title+' · '+buyer.name+' paid '+money(price)+' for '+(mode==='sealed'?'exclusive':'public')+' survey rights.'+(offset?' Repaid '+money(offset)+' on the missed commission.':'');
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
  for(const m of firms){
    if(m.home)continue;
    const x=b.work[m.id]?.operator;
    if(!x||x.cash<0||!Operators.balances(m,x))issues.push('Contractor ledger discrepancy '+m.id);
  }
  if(b.flights.some(f=>f.arrive<=s.day||!byTreaty[f.deal]))issues.push('Invalid cabinet delivery');
  return issues;
}
