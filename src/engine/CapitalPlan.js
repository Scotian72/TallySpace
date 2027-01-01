// Read-only comparisons. A funded bid, a conditional repeat and a sale
// are different decisions. Never count a sale as new operating income.
import { historyView } from './OperatingAccounts.js';
import { cashProjection, reserveBalance } from './CashPlan.js';
import { businessCycle } from './BusinessCycle.js';
import { ageWearMultiplier } from './ShipBuilder.js';
import { wages } from './ShipCompanies.js';
import { CHARTER_FEE } from './FrontierFreight.js';
import { budgetView } from './SupplyBudget.js';

export function freightChoices(s,book,t){
  const net=q=>q.delivery+q.sale-q.commission-q.cost;
  const budget=budgetView(s);
  const choices=[];
  for(const x of t.own??[]){
    if(!x.trip || x.blocker || t.standing)continue;
    const e=s.getFleetShip(x.id);
    if(!e)continue;
    const extra=x.days*wages(e.ship);
    if(x.trip.cost+extra>budget.ownCap)continue;
    choices.push({type:'own',id:x.id,name:x.name,net:net(x.trip)-extra,days:x.arrivalDays});
  }
  const lease=book.lease;
  const locked=lease && (lease.until>s.day || book.active.some(x=>x.leaseStart===lease.start && !x.landed));
  for(const b of t.bids??[]){
    if(!b.trip)continue;
    const cap=t.standing?budget.outside:book.cash;
    const value=net(b.trip);
    const recent=book.history.filter(o=>o.from===t.from && o.to===t.to &&
      o.firm===b.id && o.landed>s.day-28 && o.landed>0 && o.delivered===o.units && o.landed<=o.due).length;
    if(b.escrow<=cap)choices.push({type:'award',id:b.id,name:b.carrier,net:value,days:b.days+1,leased:b.leased});
    if(!locked && b.saving>0 && b.escrow-b.saving+CHARTER_FEE<=budget.outside){
      const count=Math.ceil(CHARTER_FEE/b.saving);
      // One slot cannot handle overlapping voyages.
      const possible=Math.floor(27/(1+b.days+b.trip.returnDays))+1;
      const runs=Math.min(recent,possible);
      const gain=runs*b.saving-CHARTER_FEE;
      choices.push({type:'lease',id:b.id,name:b.carrier,net:value+b.saving-CHARTER_FEE,
        count,runs,possible,saving:b.saving,gain,days:b.days+1});
    }
  }
  const spot=choices.filter(x=>x.type!=='lease').sort((a,b)=>b.net-a.net)[0];
  const term=choices.filter(x=>x.type==='lease').sort((a,b)=>b.gain-a.gain||b.net-a.net)[0];
  const better=term && term.gain>0 && (!spot ||
    (term.net+CHARTER_FEE-spot.net)*term.runs>CHARTER_FEE);
  return {spot,term,best:better?term:spot};
}

export function investment(s,forecast){
  const cycle=businessCycle(s);
  const reserve=reserveBalance(s);
  const assets=s.fleet.map(e=>({e,history:historyView(e.ship,s.day),
    wear:Math.round((ageWearMultiplier(e.ship,s.day)-1)*100)}));
  const tired=[{e:{ship:s.ship},wear:Math.round((ageWearMultiplier(s.ship,s.day)-1)*100)},...assets].filter(a=>a.wear>=15).sort((a,b)=>b.wear-a.wear);
  const losses=assets.filter(({history:h,e})=>h?.days>=60 && h.net<0 &&
    h.periods.slice(0,2).every(p=>p.net<0) && !s.taskFleetFor(e.id) &&
    !s.getOutpostAssignment(e.id) && !s.getFrontierFreightAssignment(e.id))
    .sort((a,b)=>a.history.net-b.history.net);
  const losing=losses.find(({e})=>!s.getFleetSaleQuote(e).blocker);
  const sale=losing && {...s.getFleetSaleQuote(losing.e),id:losing.e.id,name:losing.e.ship.name,
    net:losing.history.net,days:losing.history.days};
  const watch=tired.map(a=>({name:a.e.ship.name,wear:a.wear}));
  const fixed=cashProjection(s,28);
  const service=fixed.rows.reduce((sum,x)=>sum+(x.service??0),0);
  const exposed=[{crew:s.company.crew,ship:s.ship},...s.fleet].flatMap(x=>x.crew.filter(c=>
    !c.isFounder && !c.isPartner && (c.level>=6 || c===x.ship.captain) &&
    (!c.employment || c.employment.end<=s.day) && !c.retirementDay));
  // Do not confuse a profitable flagship with a self-supporting fleet.
  // Costs recorded on escorts may protect revenue credited elsewhere.
  const fleet=assets.reduce((b,{e,history})=>{
    const net=e.totals.income-e.totals.costs;
    b.net+=net;
    if(net>0)b.earning++;
    if(history?.days>=60 && history.periods.slice(0,2).every(p=>p.net<0))
      b.review.push({name:e.ship.name,net,recent:history.periods.slice(0,2).reduce((a,p)=>a+p.net,0)});
    return b;
  },{count:assets.length,net:0,earning:0,review:[]});
  fleet.review.sort((a,b)=>a.recent-b.recent);
  const result={cycle,reserve,sale,watch,fleet,losses:losses.length,service,
    exposed:s.fleet.length>=4 && s.day>730?exposed.map(c=>c.name):[],
    gap:fixed.earliestGap,headroom:fixed.closingCash-reserve};
  if(!forecast)return {...result,decision:'Dock at a yard for a live purchase quote'};
  const {comparison,budget,fit,staff,wait}=forecast;
  const cash=budget.cash;
  const delayed=comparison.trip;
  const ready=fit.best && fit.best.expires>=s.day+wait;
  const margin=ready?delayed:null;
  const cost=cash.upfront+staff.signing+comparison.charter;
  const payback=margin>0?Math.ceil(cost/margin):null;
  const decision=forecast.stress?.warning??(staff.missing?'Recruit before expanding':
    cash.blocker || cash.firstGap || cash.closing<reserve || forecast.stress?.cash<reserve || fixed.earliestGap?'Keep cash in reserve':
    !ready?'Wait for work that survives delivery':
    !(margin>0)?'Pass on this hull for now':
    losses.length?'Check the losing ships first':
    cycle.cut?'Hold through the credit squeeze':
    fit.profitable<2?'Try a single job before committing':'Consider a cash purchase');
  return {...result,decision,margin,payback,closing:cash.closing};
}
