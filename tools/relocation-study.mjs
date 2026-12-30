// Identical starting books, hulls, crews and market within each comparison.
// No resets after the decision. The purchase is a standardized yard listing.
import { newFleetCommandGame } from './helpers.mjs';
import { blocker, scan } from '../src/engine/Expansion.js';
import Game from '../src/engine/GameSession.js';
import assert from 'node:assert/strict';

function clear(s){
  for(let n=0;n<30;n++){
    if(s.pendingReport)s.dismissReport();
    else if(s.pendingEvent)s.chooseEventOption(s.getEventOptions().findIndex(x=>!x.disabledReason));
    else if(s.pendingCombat)s.combatRound('run');
    else if(s.pendingFleetCall)s.chooseFleetCallOption(s.pendingFleetCall.recommended);
    else return;
  }
  throw Error('Blocked simulation');
}
function watch(s){
  clear(s);
  const day=s.day;
  s.advanceDay();
  assert.equal(s.day,day+1,s.lastMessage);
}
function start(i){
  const home=['arclight-yard','halvorsen-deep'][i%2];
  const s=newFleetCommandGame({seed:seedBase+113*i,shipCount:4,hulls:['mule','mule','mule']});
  s.ship.location=home;
  s.campaignPace='long';
  for(const e of s.fleet){
    e.ship.location=home;
    assert.ok(s.setFleetOrder(e.id,'mill','best').ok);
  }
  s.processingAction('dispatch','shared');
  for(let d=0;d<30;d++){
    watch(s);
    clear(s);
    if(d>=14 && s.fleet.some(e=>!blocker(s,e)))break;
  }
  return s.toSave();
}
const must=r=>assert.ok(r.ok,r.message);
function buy(s){
  const cash=s.company.cash;
  s.shipMarket[s.ship.location]={day:s.day,listings:[
    {id:'U-study',classId:'mule',name:'Fifth',condition:88,quirks:[],ageYears:3,price:140000,registry:'NC-3999'}
  ]};
  must(s.buyUsedForFleet('U-study',false));
  const extra=s.fleet.at(-1);
  while(extra.crew.length<extra.ship.minCrew){
    if(!s.company.availableCrew.length)s.generateRecruitmentPool();
    const i=s.company.availableCrew.reduce((j,c,k,a)=>c.attributes.command>a[j].attributes.command?k:j,0);
    must(s.hireToFleet(extra.id,i));
  }
  must(s.setFleetOrder(extra.id,'calls','captain'));
  must(s.setFleetOrder(extra.id,'risk','bold'));
  must(s.setFleetOrder(extra.id,'mill','best'));
  return cash-s.company.cash;
}
const net=e=>e.totals.income-e.totals.costs;
const sum=s=>s.fleet.reduce((n,e)=>n+net(e),0);
function run(save,id,mode,to,days){
  const s=Game.fromSave(structuredClone(save)), e=s.getFleetShip(id);
  const opening=sum(s), before=net(e), size=s.fleet.length;
  if(mode==='move')must(s.setFleetOrder(id,'relocate',to));
  const upfront=mode==='buy'?buy(s):0;
  const fuel=s.fleet.map(h=>[h,h.ship.fuel,s.fuelPriceAt(h.ship.location)]);
  for(let d=0;d<days && !s.isOver;d++)watch(s);
  assert.equal(s.fleet.length,size+Number(mode==='buy'));
  const delta=([h,units,price])=>(h.ship.fuel-units)*price;
  const amount=sum(s)-opening+fuel.reduce((n,row)=>n+delta(row),0);
  const selected=net(e)-before+delta(fuel.find(([h])=>h===e));
  return {amount,selected,upfront,arrival:e.mill?.move?.arrived??0,days:s.day-save.day};
}
const seedBase=Number(process.argv[4]??5000);
const days=Number(process.argv[3]??90);
console.log('seed,home,day,ship,to,advice,forecast,transfer,arrival,days,stay,move,delta,selectedStay,selectedMove,buy,buyOutlay');
for(let i=0;i<Number(process.argv[2]??24);i++){
  const save=start(i), s=Game.fromSave(structuredClone(save));
  const e=s.fleet.filter(h=>!blocker(s,h)).sort((a,b)=>(b.idleBill?.cost??0)-(a.idleBill?.cost??0))[0];
  assert.ok(e,'No spare ship');
  const a=scan(s,e), alt=a.pick??a.options[0];
  assert.ok(alt,'No feasible alternative');
  const [stay,move,buying]=['stay','move','buy'].map(mode=>run(save,e.id,mode,alt.home,days));
  assert.equal(Math.min(stay.days,move.days,buying.days),days);
  console.log([seedBase+113*i,e.ship.location,s.day,e.id,alt.home,a.pick?'move':'stay',alt.balance,alt.cost,move.arrival,days,
    stay.amount,move.amount,move.amount-stay.amount,stay.selected,move.selected,buying.amount,buying.upfront].join(','));
}
