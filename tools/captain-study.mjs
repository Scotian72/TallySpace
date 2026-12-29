// Same staffed ship at Arclight, recurring demand, no intervention after orders.
import {newFleetCommandGame} from './helpers.mjs';
import GameSession from '../src/engine/GameSession.js';
import assert from 'node:assert/strict';

function watch(s) {
  for(let n=0;n<20;n++){
    if(s.pendingReport)s.dismissReport();
    else if(s.pendingEvent)s.chooseEventOption(s.getEventOptions().findIndex(x=>!x.disabledReason));
    else if(s.pendingCombat)s.combatRound('run');
    else if(s.pendingFleetCall)s.chooseFleetCallOption(s.pendingFleetCall.recommended);
    else break;
  }
  const day=s.day;
  s.advanceDay();
  assert.ok(s.day>day || s.isOver);
}

function run(start,mode,days){
  let s=GameSession.fromSave(start);
  let e=s.fleet[0];
  const set=(field,value)=>assert.ok(s.setFleetOrder(e.id,field,value).ok);
  set('spendLimit','10000');
  set('millFloor','1000');
  set('backload',mode==='empty'?'off':'allow');
  if(mode==='capped') set('standbyLimit','3000');
  set('mill','best');
  const initial=e.totals.income-e.totals.costs;
  let returns=0,empty=0,held=0,released=0;
  for(let i=1;i<=days && !s.isOver;i++){
    const docked=!e.ship.travelPlan;
    watch(s);
    if(i%10===0)s=GameSession.fromSave(s.toSave());
    e=s.fleet[0];
    if(!e.mill && !released)released=i;
    if(e.mill?.away && docked && e.ship.travelPlan?.to===e.mill.home){
      if(e.ship.activeContract?.backload)returns++;
      else empty++;
    }
    if(e.mill && e.orders.hold) held++;
  }
  const t=e.totals;
  return [mode,s.day-start.day,returns,empty,t.backloadIncome??0,t.millIncome??0,t.millCosts??0,
    (t.millIncome??0)-(t.millCosts??0),t.income-t.costs-initial,held,released,e.ship.fuel];
}
function pressure(seed,port,count,cap,days,mode=null){
  let s=newFleetCommandGame({seed,shipCount:count+1,hulls:Array(count).fill('mule')});
  s.campaignPace='long';
  const start=s.fleet.map(e=>e.totals.income-e.totals.costs);
  if(mode==='divert'||process.argv.includes('--divert'))assert.ok(s.processingAction('dispatch','divert').ok);
  else if(mode==='shared'||process.argv.includes('--coordinate'))assert.ok(s.processingAction('dispatch','shared').ok);
  for(const e of s.fleet){
    e.ship.location=port;
    for(const [key,value] of [['spendLimit','10000'],['standbyLimit',cap],['backload','allow'],['mill','best']])
      assert.ok(s.setFleetOrder(e.id,key,value).ok);
  }
  for(let i=1;i<=days&&!s.isOver;i++){
    watch(s);
    if(i%10===0)s=GameSession.fromSave(s.toSave());
  }
  for(const [i,e] of s.fleet.entries()){
    const t=e.totals;
    console.log([...(mode?[mode]:[]),seed,port,count,cap||'none',i,s.day-1,t.income-t.costs-start[i],(t.millIncome??0)-(t.millCosts??0),
      e.mill?e.orders.hold?'held':'active':'released',e.ship.fuel].join(','));
  }
}

function late(start,days){
  console.log('policy,days,ship_net,receipt_delta,cost_delta,closed_processing_net,release_day,status,fit_crew');
  for(const mode of ['unchanged','standby','ordinary','processing','processing_cap']){
    const s=GameSession.fromSave(start);
    const e=s.fleet[0], t=e.totals, initial={...t};
    const set=(field,value)=>assert.ok(s.setFleetOrder(e.id,field,value).ok);
    if(mode==='standby'||mode==='processing_cap')set('standbyLimit','3000');
    if(!['unchanged','standby'].includes(mode)){
      assert.ok(s.miningAction('release',s.getMiningAssignment(e.id)).ok);
      if(mode==='ordinary')set('hold',false);
      else set('mill','best');
    }
    let released=0;
    for(let i=1;i<=days&&!s.isOver;i++){
      watch(s);
      if(!released&&!s.getMiningAssignment(e.id)&&!e.mill)released=i;
    }
    const income=t.income-initial.income, cost=t.costs-initial.costs;
    console.log([mode,s.day-start.day,income-cost,income,cost,(t.millIncome??0)-(t.millCosts??0),released,
      e.mill?e.orders.hold?'held':'processing':s.getMiningAssignment(e.id)?'mining':'ordinary',e.crew.filter(p=>p.isFit).length].join(','));
  }
}

if(process.argv.includes('--compare')){
  console.log('mode,seed,port,ships,cap,ship,days,ship_net,closed_net,status,fuel');
  for(let i=0;i<Number(process.argv[2]||20);i++)
    for(const cap of ['','3000'])
      for(const mode of ['solo','shared','divert'])
        pressure(50+113*i,'arclight-yard',3,cap,Number(process.argv[3]||90),mode);
} else if(process.argv[2]==='--resume'){
  const {readFileSync}=await import('node:fs');
  late(JSON.parse(readFileSync(process.argv[3],'utf8')),Number(process.argv[4]||90));
} else if(process.argv.includes('--stress')){
  console.log('seed,port,ships,cap,ship,days,ship_net,closed_net,status,fuel');
  for(let i=0;i<Number(process.argv[2]||5);i++)
    for(const [port,n] of [['arclight-yard',3],['lantern-vault',1],['dry-beacon',1]])
      for(const cap of ['','3000'])pressure(50+113*i,port,n,cap,Number(process.argv[3]||90));
  process.exitCode=0;
} else {
console.log('seed,policy,days,paid_bookings,empty_returns,return_income,closed_income,closed_costs,closed_net,ship_net,held_days,released_day,fuel_left');
for(let i=0;i<Number(process.argv[2]||20);i++){
  const seed=50+113*i;
  const s=newFleetCommandGame({seed,shipCount:2,hulls:['mule']});
  s.fleet[0].ship.location='arclight-yard';
  s.campaignPace='long';
  const start=s.toSave();
  for(const mode of ['empty','allow','capped'])console.log([seed,...run(start,mode,Number(process.argv[3]||90))].join(','));
}
}
