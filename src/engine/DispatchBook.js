// Company intentions last one watch. Stock and cash stay on the real market.
// An accepted contract already has escrow. Only count its incoming units.
import { RECIPES } from '../data/processing.js';
import { systemById } from '../data/systems.js';
import { batchPrice, isMillDelivery } from './Processing.js';
import { quote } from './BoardFunds.js';

export function inbound(s) {
  return [s.ship,...s.fleet.map(e=>e.ship)].flatMap(ship=>{
    const job=ship.activeContract;
    const r=RECIPES[job?.production?.kind];
    return isMillDelivery(job) && r?.good && ship.travelPlan ?
      [{ship:ship.name,to:job.destination,good:r.good,units:job.cargoUnits}] : [];
  });
}

export function dispatchBook(s,goods=new Map(),budgets=new Map(),initial=true) {
  const add=(map,key,n)=>map.set(key,(map.get(key)??0)+n);
  if(initial)for(const row of inbound(s))add(goods,row.to+'/'+row.good,row.units);
  return {
    fork:()=>dispatchBook(s,new Map(goods),new Map(budgets),false),
    canFund(job,view) {
      const fund=quote(s,job,view);
      return !fund || fund.cash>=(budgets.get(fund.key)??0)+fund.reserved;
    },
    forecast(job,r) {
      const incoming=goods.get(job.destination+'/'+r.good)??0;
      const price=batchPrice(s,r,job.cargoUnits,job.destination,incoming);
      if(!price)return {issue:systemById[job.destination].short+' has no room after company deliveries.'};
      const fund=quote(s,job);
      if(fund.cash<(budgets.get(fund.key)??0)+fund.reserved)
        return {issue:'Other batches need the remaining regional freight funds.'};
      return {price,incoming,free:fund.cash-(budgets.get(fund.key)??0)};
    },
    count(job,r,launched) {
      add(goods,job.destination+'/'+r.good,job.cargoUnits);
      if(!launched){
        const fund=quote(s,job);
        add(budgets,fund.key,fund.reserved);
      }
    }
  };
}
