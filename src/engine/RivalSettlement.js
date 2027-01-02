import RNG from './RNG.js';
import { CONCESSION as C, INDUSTRIES, POLICY } from '../data/powerIndustry.js';
import { UNCHARTED } from '../data/uncharted.js';
import { midPrice, see } from './Trade.js';

const sites=Object.assign({},...UNCHARTED.map(r=>r.sites));
const bounded=(x,max,fallback=0)=>Number.isSafeInteger(x)&&x>=0&&x<=max?x:fallback;
const target=n=>Math.min(C.workers,C.baseStaff+Math.floor(n/5));
const goods=C.goods;
const riskSeed=(s,id,port)=>new RNG([...id+port].reduce((n,ch)=>Math.imul(n^ch.charCodeAt(0),16777619),
  s.rng.seed^Math.imul(s.powers.round,0x7f4a7c15))>>>0);

// Capital helps up to a point. A local match, spare hulls, supplies and the
// quality of the bid can beat a richer competitor. This never rolls flight RNG.
export function bidScore(s,id,port){
  const a=s.powers.accounts[id], needs=sites[port]?.needs??[];
  const fit=needs.includes(INDUSTRIES[id].cargo)?6:0;
  return riskSeed(s,id,port).int(0,20)+fit+Math.min(4,a.ships)+a.offices+
    Math.min(5,Math.floor((a.cash-POLICY.outlay-POLICY.floor)/50000))+Math.min(3,Math.floor(a.stock/24));
}

export function readSettlement(c){
  const opening=!c.stores;
  return {
    review:bounded(c.review,1e8),port:c.port,filed:c.filed,people:c.people,transferred:bounded(c.transferred,1e8),staff:bounded(c.staff,C.workers,target(c.people)),
    health:bounded(c.health,100,90),morale:bounded(c.morale,100,75),
    stores:Object.fromEntries(goods.map(g=>[g,bounded(c.stores?.[g],100,opening?C.landing[g]:0)])),
    arrears:bounded(c.arrears,1e9),missing:goods.filter(g=>Array.isArray(c.missing)&&c.missing.includes(g)),
    spent:bounded(c.spent,1e12),earned:bounded(c.earned,1e12),lost:bounded(c.lost,1e6),
    resignations:bounded(c.resignations,1e6),relocated:bounded(c.relocated,1e6),hardship:bounded(c.hardship,100),
    shipped:bounded(c.shipped,1e9),paid:bounded(c.paid,1e12)
  };
}

export function distressed(c){
  return !!c && (c.staff<C.floor || c.arrears>0 || c.health<45 || c.morale<=30);
}

export const convoyCost=C.relief+950;
export const settlementSales=(c,cut)=>Math.round(Math.min(12400,95*c.people,c.staff*310)*(1-cut/100));

export function demands(c){
  const n=c.people||C.population;
  return {food:2+Math.ceil(n/20),water:2+Math.ceil(n/20),medicine:Math.ceil(n/70),parts:1+Math.ceil(n/60)};
}

// The home depot actually gives up the goods. Short convoys prioritize
// survival. A lost load still consumes the freight, parts and cash.
function resupply(s,id,a,c,need,spend,roll,available){
  const home=INDUSTRIES[id].home;
  const wanted=goods.filter(g=>c.stores[g]<2*need[g])
    .sort((x,y)=>c.stores[x]/need[x]-c.stores[y]/need[y]);
  if(!available || !wanted.some(g=>s.market.stations[home][g].stock && a.cash>=C.relief+midPrice(s,home,g)) ||
    a.stock<3 || !spend(a===s.powers.accounts[id]?C.relief:convoyCost))return;
  a.stock-=3;
  const lost=roll.int(1,100)<=Math.max(3,13-available-a.offices);
  let space=16+4*available, units=0;
  // Feed everyone before loading reserves. Plan the whole manifest even
  // on a loss so a missing shipment costs exactly what it carried.
  const loaded={...c.stores};
  for(const months of [1,2])for(const g of wanted){
    const shelf=s.market.stations[home][g];
    const price=midPrice(s,home,g);
    const qty=Math.min(space,shelf.stock,months*need[g]-loaded[g],Math.floor(a.cash/price));
    if(qty<=0 || !spend(qty*price))continue;
    shelf.stock-=qty;
    space-=qty;
    loaded[g]+=qty;
    units+=qty;
    if(!lost)c.stores[g]+=qty;
  }
  if(!s.ship.travelPlan && s.ship.location===home)see(s,home);
  if(lost && units)c.lost++;
  else c.shipped+=units;
}

// Returns a reason only when the site has to close. A short period can
// be survived from stores. Sustained neglect drives workers and families out.
export function runSettlement(s,id,a,pay,invoice,available,c=a.settlement,cut=0){
  const spend=n=>{
    if(!pay(a,n))return false;
    c.spent+=n;
    return true;
  };
  const roll=riskSeed(s,id,c.port);
  const need=demands(c);
  const wages=c.arrears+c.staff*C.wage;
  const paid=Math.min(wages,a.cash);
  spend(paid);
  c.paid+=paid;
  c.arrears=wages-paid;
  const maintained=spend(C.upkeep);
  resupply(s,id,a,c,need,spend,roll,available);
  c.missing=[];
  for(const g of goods){
    if(c.stores[g]<need[g])c.missing.push(g);
    c.stores[g]=Math.max(0,c.stores[g]-need[g]);
  }
  const shortage=c.missing.length;
  const understaffed=c.staff<Math.ceil(target(c.people)*0.75);
  const trouble=shortage || c.arrears || !maintained || understaffed;
  const clamp=v=>Math.min(100,Math.max(0,v));
  c.health=clamp(c.health+(shortage?-6-5*shortage:!maintained?-6:understaffed?-3:4));
  c.morale=clamp(c.morale+(trouble?-8-4*shortage-(c.arrears?18:0):6));
  if(c.morale<=30 || c.arrears){
    const left=Math.min(c.staff,Math.ceil(c.staff/5));
    c.staff-=left;
    c.resignations+=left;
  }else if(maintained && !shortage && c.staff<target(c.people)){
    const hires=Math.min(3,target(c.people)-c.staff);
    if(spend(hires*C.hiring))c.staff+=hires;
  }
  const unsafe=trouble || c.health<60 || c.morale<=30;
  // A staffed, paid and supplied clinic can break a spiral even while
  // patients are recovering. Immigration stays closed until they're well.
  c.hardship=trouble || distressed(c)?c.hardship+1:unsafe?Math.max(0,c.hardship-1):0;
  // Hold immigration when a small fleet cannot carry the next cohort's
  // provisions. Existing residents still need feeding after a hull loss.
  const room=16+4*available;
  const inflow=Object.values(need).reduce((a,b)=>a+b,0)+3<=room?3:0;
  c.people=unsafe?Math.max(1,c.people-Math.ceil(c.people/7)):Math.min(C.residents,c.people?c.people+inflow:C.population);
  if(!c.health || !c.staff || c.hardship>=7){
    return c.arrears?'unpaid wages':shortage?'shortages of '+c.missing.join(', '):'loss of workers and upkeep';
  }
  if(!unsafe && available){
    // Fund passages home for surplus staff after a population contraction.
    // Keep a hiring buffer and never send anyone away during a crisis.
    const surplus=Math.min(3,c.staff-target(c.people)-3);
    if(surplus>0 && spend(surplus*C.hiring)){
      c.staff-=surplus;
      c.relocated+=surplus;
    }
    const sales=settlementSales(c,cut);
    invoice(a,sales);
    c.earned+=sales;
  }
  return null;
}
