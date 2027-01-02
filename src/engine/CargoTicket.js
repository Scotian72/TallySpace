import {quote,buyBlocker,sellBlocker} from './Trade.js';
import {GOOD_IDS} from '../data/trade.js';

// A preview never reserves cargo. The normal trade actions check everything
// again at execution, including the station's cash and factory capacity.
export function cargoTicket(s,view,good,side,units){
  if(!GOOD_IDS.includes(good)||!['buy','sell'].includes(side))return {issue:'Select a cargo and side.'};
  const g=view.goods.find(row=>row.id===good),buy=side==='buy';
  if(!g||view.spotGood&&view.spotGood!==good)return {issue:'This counter does not handle that cargo.'};
  if(!Number.isSafeInteger(units)||units<1)return {issue:'Enter a whole number of units above zero.'};
  const issue=buy?buyBlocker(s,good,units):sellBlocker(s,good,units);
  if(issue)return {issue};
  const {total,avg}=quote(s,view.station,good,units,side);
  const h=s.market.hold[good],basis=buy?0:Math.round(h.cost*units/h.qty);
  const after=s.company.cash+(buy?-total:total);
  return {total,avg,basis,after,profit:buy?null:total-basis,impact:total-g[side]*units,
    free:view.free+(buy?-units:units),held:g.held+(buy?units:-units),
    blended:buy?Math.round(((h?.cost??0)+total)/(units+g.held)):null};
}
export function protectedLot(s,view,good,keep){
  const cap=view.goods.find(g=>g.id===good)?.maxBuy??0;
  if(!Number.isSafeInteger(keep)||keep<0||!cap)return 0;
  let low=0,high=cap;
  while(low<high){
    const n=Math.ceil((low+high)/2);
    if(quote(s,view.station,good,n,'buy').total<=s.company.cash-keep)low=n;
    else high=n-1;
  }
  return low;
}
