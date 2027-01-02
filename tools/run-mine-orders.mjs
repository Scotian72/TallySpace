// Earn a claim and a second ship from the Normal Derelict opening.
// Only player actions change the game. The owner keeps taking recovery jobs.
import assert from 'node:assert/strict';
import { newDerelictGame } from './helpers.mjs';
import Bot from '../src/testing/AutoplayBot.js';
import Game from '../src/engine/GameSession.js';
import { SHIP_CLASSES } from '../src/data/shipyard.js';

const worlds = [
  [100001,'dockside-engineer','engineer'], [103531,'ex-navy-officer','navigator'],
  [107061,'corporate-defector','medic'], [208079,'corporate-defector','medic']
];
const [index='0', mode='flex', horizon='7300', site='carrow'] = process.argv.slice(2);
const [seed, archetypeId, specialty] = worlds[index];
assert.ok(['fixed','review','switch','flex','redeploy'].includes(mode));
const start = newDerelictGame({seed,tiered:true,pacing:'long',archetypeId,difficulty:'normal',
  commandStyle:'Measured',friend:{name:'Ari North',specialty,pronouns:'she'}});
const bot = new Bot({snapshot:start.toSave(),seed:seed+500000,style:'careful',workPolicy:'recovery'});
const s = bot.session;
const regular = bot.takeActions.bind(bot);
const milestones = {};
const trace = (...args)=> { if (process.env.TRACE_MINE) console.error(s.day,...args); };
bot.manageFleet = bot.manageService = bot.manageShipyard = ()=>{};
assert.ok(['carrow','ember'].includes(site));
const belt=site==='ember';
const claim = ()=>s.mining.claims[site];
let attempts=0;
bot.takeActions = function () {
  const {ship,company} = s;
  // A stronger control. The player never changes the buyer but immediately
  // puts the same captain back on ordinary sector work after exhaustion.
  if (mode==='redeploy' && milestones.assigned && !milestones.released && !claim()?.assignment && s.fleet[0]) {
    if (s.setFleetOrder(s.fleet[0].id,'hold',false).ok) milestones.released=s.day;
  }
  if (milestones.assigned || s.day<120 || s.day>1500 || ship.travelPlan || ship.activeContract ||
      ship.yardWork || s.loan.balance>0 || (!s.fleet.length && company.cash<95000) || attempts>=180) return regular();
  attempts++;
  function go(to) {
    if (ship.fuel<60) s.refuel();
    const hop=bot.nextHopToward(to);
    if (!hop || !s.travel(hop).ok) return regular();
  }
  if (!claim()?.permit) {
    if (belt && !s.hasGateLicence()) {
      if (company.cash<250000) return regular();
      if (ship.location!=='kejik-gate') return go('kejik-gate');
      const licence=s.buyGateLicence();
      trace(licence.message);
      if (!licence.ok) return regular();
    }
    const port=belt?'ember-wells':'hollow-drift';
    if (ship.location!==port) return go(port);
    if (!claim() && ship.compartments.sensors<55 && s.repairShip('SENSORS').ok) return;
    if (claim()?.scan>s.day) return;
    if (ship.fuel<10) s.refuel();
    const result=s.miningAction(claim()?'claim':'survey',site);
    trace(result.message);
    if (!result.ok) return regular();
    if (claim()?.permit) milestones.claim=s.day;
    return;
  }
  if (!s.fleet.length) {
    const yard=belt?'bellows-station':'arclight-yard';
    if (ship.location!==yard) return go(yard);
    for (const l of s.getShipMarket().filter(l=>l.price+55000<company.cash && l.condition>=65 &&
      ['light','medium','heavy'].includes(SHIP_CLASSES[l.classId].design.frame)).sort((a,b)=>a.price-b.price)) {
      const result=s.buyUsedForFleet(l.id,false);
      trace(l.classId,result.message);
      if (result.ok) { Object.assign(milestones,{bought:s.day,hull:l.classId,price:l.price}); break; }
    }
    if (!s.fleet.length) return regular();
  }
  const e=s.fleet[0];
  if (!e.ship.modules.includes('mining-rig')) {
    const result=s.fleetModuleAction('install',e.id,'mining-rig');
    trace(result.message);
    if (!result.ok) return regular();
  }
  if (!e.ship.captain) {
    const pool=company.availableCrew.map((c,i)=>({i,c})).sort((a,b)=>b.c.attributes.command-a.c.attributes.command);
    for (const {i} of pool) if (s.hireToFleet(e.id,i).ok) break;
    if (!e.ship.captain) { trace('No recruit'); return; }
  }
  const order=s.miningAction('assign',site,e.id);
  trace(order.message);
  if (!order.ok) return;
  milestones.assigned=s.day;
  const must=r=>assert.ok(r.ok,r.message);
  must(s.setFleetOrder(e.id,'authority','sector'));
  must(s.setFleetOrder(e.id,'spendLimit',5000));
  must(s.setFleetOrder(e.id,'calls','captain'));
  must(s.setCashReserveDays(7));
  must(s.miningAction('fleet-cover',site));
  if (belt) must(s.miningAction('buyer',site,'furnace-nine'));
  if (mode!=='fixed' && mode!=='redeploy') must(s.miningAction('policy',site,mode));
};
const checkpoints=[];
function snapshot(){
  const c=claim(),r=c?.orders;
  const x=c?.fleet;
  const direct=x?x.receipts-c.setup-Object.entries(x).reduce((n,[k,v])=>n+(k==='receipts'?0:v),0):0;
  return {day:s.day,cash:s.company.cash,debt:s.loan.balance,ships:1+s.fleet.length,
    ore:c?.sold??0,lost:c?.lost??0,stock:c?.stock??0,direct,standby:r?.standby??0,shipNet:(s.fleet[0]?.totals.income??0)-(s.fleet[0]?.totals.costs??0),sideCash:(r?.income??0)-(r?.costs??0),holds:r?.holds??0,switches:r?.switches??0,jobs:r?.jobs??0,
    delivered:s.stats.missionsSucceeded};
}
const advance=s.advanceDay.bind(s);
s.advanceDay=()=>{
  const before=s.day,r=advance();
  if (before!==s.day && (s.day-1)%365===0) checkpoints.push(snapshot());
  return r;
};
const report=bot.run(Number(horizon));
assert.deepEqual(report.invariantFailures.map(x=>x.reasons),[]);
assert.ok(s.day===Number(horizon)+1 || s.status==='lost',report.stopReason);
const loaded=Game.fromSave(JSON.parse(JSON.stringify(s.toSave())));
assert.equal(loaded.company.cash,s.company.cash);
assert.deepEqual(loaded.mining.claims[site]?.orders,claim()?.orders);
console.log(JSON.stringify({seed,site,mode,stop:report.stopReason,milestones,end:snapshot(),checkpoints}));
