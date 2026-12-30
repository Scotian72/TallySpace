import { PASSAGES } from '../data/passages.js';
import { systemById, laneDays } from '../data/systems.js';
import { TRADE_RULES } from '../data/trade.js';
import { chartKnown } from './Contacts.js';
import { tollFor } from './Regions.js';
import { holdFree, usualPrice } from './Trade.js';
import { wages } from './ShipCompanies.js';

const routes=new Map(PASSAGES.map(p=>[systemById[p.stops[0]].region,p]));
// Never use the remote simulation's current inventory or buyer balances.
// Only chart prices and the player's own time-stamped observations are known.
function indicative(s,id,good,side){
  const visit=s.market?.seen?.[id];
  const price=visit?.prices?.[good];
  const age=price?s.day-visit.day:null;
  const basis=age===null||age>14?usualPrice(id,good):price;
  return {price:Math.round(basis*(1+side*TRADE_RULES.spread/2)),age};
}
export function passage(s,region){
  if(!routes.has(region)||!chartKnown(s,region))return null;
  const route=routes.get(region);
  const legs=route.cargo.map((good,i)=>{
    const a=systemById[route.stops[i]],b=systemById[route.stops[i+1]];
    const days=s.getVoyageDays(laneDays(a,b)),fuel=s.getVoyageFuel(days);
    const leg={a,b,days,fuel};
    if(good==='-')return leg;
    const buy=indicative(s,a.id,good,1),sell=indicative(s,b.id,good,-1);
    return {...leg,good,buy,sell,spread:sell.price-buy.price};
  });
  const total=fn=>legs.reduce((v,leg)=>v+fn(leg),0);
  const days=total(l=>l.days),fuel=total(l=>l.fuel);
  const pay=(s.dailyWages+wages(s.ship))*days;
  const burn=total(l=>l.a.fuelPrice*l.fuel);
  const spread=total(l=>l.spread??0);
  const breakEven=spread>0?Math.ceil((pay+burn)/spread):null;
  return {...route,legs,days,fuel,pay,burn,breakEven,spread};
}

// Test a single planned load on every trading leg. Never inspect unvisited
// inventory, actual remote demand, or a future board. Purchases are prepaid.
export function stressRoute(s,p,fill=50,discount=0,wait=0){
  if(!p||!p.legs.some(l=>l.good)||![25,50,75,100].includes(fill)||
     ![0,10,20].includes(discount)||![0,1,3].includes(wait))return null;
  const free=holdFree(s),qty=Math.min(free,Math.ceil(free*fill/100));
  const wage=s.dailyWages+wages(s.ship);
  let balance=0,cash=0,paid=0,revenue=0,delay=0,tolls=0;
  const spend=n=>{balance-=n;cash=Math.max(cash,-balance);};
  for(const leg of p.legs){
    const cost=leg.good?leg.buy.price*qty:0;
    const receipts=leg.good?Math.round(leg.sell.price*qty*(100-discount)/100):0;
    const toll=tollFor(s,leg.a.id,leg.b.id);
    const berth=(wage+s.getDockFee(leg.a.id))*wait;
    spend(cost+toll+berth+leg.fuel*leg.a.fuelPrice+wage*leg.days);
    delay+=berth;tolls+=toll;paid+=cost;revenue+=receipts;
    balance+=receipts;
  }
  const days=p.days+wait*p.legs.length;
  return {free,qty,paid,revenue,tolls,delay,days,cash,net:balance,daily:Math.floor(balance/days),
    short:Math.max(0,cash-s.company.cash),range:p.legs.some(l=>l.fuel>s.getFuelCapacity())};
}
