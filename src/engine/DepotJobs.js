// Public depots buy physical goods from a neighbouring producer and offer
// a fixed handling fee. The ship never owns the goods. It bears job risk.
import {STATION_TRADE,GOODS} from '../data/trade.js';
import {systemById,laneDays} from '../data/systems.js';
import {normalStock,quote,receiveStock,see} from './Trade.js';
import * as Funds from './BoardFunds.js';

export function eligible(from,to,good){
  return good!=='arms'&&Object.hasOwn(STATION_TRADE,from)&&Object.hasOwn(STATION_TRADE,to)&&
    systemById[from].connectedSystems.includes(to)&&STATION_TRADE[from].makes.includes(good)&&
    STATION_TRADE[to].needs.includes(good);
}
const fee=(qty,days)=>650+95*qty+350*days;
export function available(s,from,to,space){
  const lots=[];
  for(const good of STATION_TRADE[from]?.makes??[]){
    if(!eligible(from,to,good))continue;
    const spare=s.market.stations[from][good].stock-Math.ceil(normalStock(from,good)*.65);
    const shortage=normalStock(to,good)+18-s.market.stations[to][good].stock;
    const qty=Math.floor(Math.min(space,spare,shortage,24));
    if(qty<8)continue;
    const cost=quote(s,from,good,qty,'buy').total;
    const days=laneDays(systemById[from],systemById[to]);
    const pay=fee(qty,days);
    const bill=Funds.quote(s,{id:'FG-depot',origin:from,type:'Freight',payout:cost+pay});
    if(!bill.blocked)lots.push({good,qty,cost,days,pay});
  }
  return lots.sort((a,b)=>b.pay-a.pay||a.cost-b.cost)[0];
}
export function manifest(job,lot){
  delete job.companyId;
  job.depot={good:lot.good,qty:lot.qty,cost:lot.cost};
  job.cargoUnits=lot.qty;
  job.cargo=GOODS[lot.good].short;
  job.durationDays=lot.days;
  job.premium=false;
  job.payout=lot.pay;
  job.successAdj=6; // sealed pallets on a direct passage
  return job;
}
export function valid(job){
  const {depot:d,origin:a,destination:b}=job??{};
  return !!d&&job.type==='Freight'&&!job.companyId&&eligible(a,b,d.good)&&
    Number.isInteger(d.qty)&&d.qty>=8&&d.qty<=24&&job.cargoUnits===d.qty&&
    Number.isSafeInteger(d.cost)&&d.cost>0&&d.cost<=6*d.qty*GOODS[d.good].base&&
    job.durationDays===laneDays(systemById[a],systemById[b])&&job.payout===fee(d.qty,job.durationDays);
}
// Called immediately after re-quoting the job and reserving the fee.
export function collect(s,c){
  const d=c.depot;
  const fund=Funds.quote(s,{id:'FG-depot',origin:c.origin,type:'Freight',payout:d.cost});
  if(!valid(c)||fund.blocked||s.market.stations[c.origin][d.good].stock<d.qty)throw Error('Invalid depot consignment');
  fund.change(-d.cost);
  s.market.stations[c.origin][d.good].stock-=d.qty;
  if(s.ship.location===c.origin&&!s.ship.travelPlan)see(s,c.origin);
}
export function unload(s,c,result){
  if(!valid(c))return 0;
  const units=result==='SUCCESS'?c.depot.qty:result==='PARTIAL'?Math.floor(c.depot.qty/2):0;
  if(units)receiveStock(s,c.destination,c.depot.good,units);
  return units;
}

export function validVoyage(c,plan){
  return valid(c)&&plan?.contractId===c.id&&plan.from===c.origin&&plan.to===c.destination&&
    /^CT-\d+$/.test(c.id)&&c.boardHold===c.payout&&Number.isSafeInteger(c.advance)&&
    c.advance>=0&&c.advance<=c.payout&&c.successAdj===6;
}
