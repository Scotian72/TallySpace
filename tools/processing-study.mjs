// Controlled logistics trials. Play through the same two lanes with the same
// recovered hull. Use node tools/processing-study.mjs [seeds] > results.csv.
import {newHangarGame} from './helpers.mjs';
import Game from '../src/engine/GameSession.js';
import {buyers,recipe} from '../src/engine/Processing.js';
import assert from 'node:assert/strict';

function resolve(g) {
  for(let i=0;i<40;i++){
    if(g.pendingCombat) g.combatRound('run');
    else if(g.pendingReport) g.dismissReport();
    else if(g.pendingFleetCall) g.chooseFleetCallOption(g.pendingFleetCall.recommended);
    else if(g.pendingEvent){
      const opts=g.getEventOptions();
      const n=opts.findIndex(o=>!o.disabledReason && /pay them off/i.test(o.label));
      const r=g.chooseEventOption(n<0?opts.findIndex(o=>!o.disabledReason):n);
      if(!r.ok) return false;
    } else return true;
  }
  return false;
}

function run(start,kind,lots,to,process) {
  const g=Game.fromSave(start);
  const initial=g.company.cash, r=recipe(kind,lots);
  function result(status,bid=0,net=0){
    const row=[status,g.day-start.day,bid,net,g.company.cash-initial];
    const incomplete=()=>[...row,'','',''];
    if(!['sold','unsold','full','partial','failed'].includes(status)) return incomplete();
    const fill=()=>{
      if(g.ship.fuel<g.getFuelCapacity())g.refuel();
      return g.ship.fuel===g.getFuelCapacity();
    };
    if(!fill() || !g.travel('arclight-yard').ok) return incomplete();
    for(let i=0;i<24 && g.ship.travelPlan;i++){
      g.advanceDay();
      if(!resolve(g))return incomplete();
    }
    if(g.ship.location!=='arclight-yard' || g.ship.travelPlan || !fill())return incomplete();
    return [...row,g.day-start.day,g.company.cash-initial,g.company.cash-initial-row[4]];
  }
  if (!g.buyGoods(kind,r.input).ok) return result('no-input');
  let bid=0,net=0;
  const won=g.stats.missionsSucceeded, partial=g.stats.missionsPartial;
  if(process) {
    assert.ok(g.processingAction('start',kind,String(lots)).ok);
    for(let i=0;i<r.days;i++){g.advanceDay();if(!resolve(g))return result('blocked');}
    const p=g.processing.order;
    const job=buyers(g,p).find(x=>x.destination===to);
    if(!job) return result('no-bid');
    const q=g.getContractQuote(job);
    bid=q.payout;
    net=q.margin-r.fee-p.basis-p.waitCost;
    if(!g.acceptContract(job.id).ok) return result('held',bid,net);
  } else if(!g.travel(to).ok) return result('held');
  for(let i=0;i<24 && g.ship.travelPlan;i++){
    g.advanceDay();
    if(!resolve(g))return result('blocked',bid,net);
  }
  if(g.ship.location!==to || g.ship.travelPlan) return result('interrupted',bid,net);
  if(!process) return result(g.sellGoods(kind,'all').ok?'sold':'unsold');
  return result(g.stats.missionsSucceeded>won?'full':g.stats.missionsPartial>partial?'partial':'failed',bid,net);
}
console.log('seed,material,lots,buyer,method,outcome,days,full_offer,expected_net,cash_change,return_days_total,return_cash_total,return_and_refuel');
for(let i=0;i<Number(process.argv[2]||20);i++){
  const seed=50+i*113;
  const g=newHangarGame({seed});
  g.ship.location='arclight-yard';
  g.ship.fuel=g.getFuelCapacity();
  g.campaignPace='long';
  const start=g.toSave();
  for(const kind of ['food','ore','metals']) for(const lots of [1,3])
    for(const to of ['new-canaan','hollow-drift']) for(const process of [false,true]){
      const row=run(start,kind,lots,to,process);
      console.log([seed,kind,lots,to,process?'processed':'commodity',...row].join(','));
    }
}
