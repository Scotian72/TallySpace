// Matched freight trials. These are prepared companies, not complete careers.
// node tools/run-mill-freight.mjs 12
import { MILL } from '../src/data/resourcePlan.js';
import assert from 'node:assert/strict';
import { newTerritoryGame, newMiningPatrolGame } from './helpers.mjs';
import { STATION_RULES } from '../src/data/frontierStation.js';
import { OUTPOST_RULES } from '../src/data/frontierOutpost.js';
import * as Mining from '../src/engine/Mining.js';
import * as Freight from '../src/engine/FrontierFreight.js';

const n=Number(process.argv[2]??12);
assert.ok(Number.isInteger(n) && n>=1 && n<=500);
const port='veil-sluice';
function settle(g) {
  for(let i=0;g.hasBlockingEvent && i<20;i++) {
    if(g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
    else if(g.pendingCombat) g.combatRound('run');
    else if(g.pendingFleetCall) g.chooseFleetCallOption(g.pendingFleetCall.recommended);
  }
  assert.ok(!g.hasBlockingEvent);
}
function watch(g,days) {
  for(let i=0;i<days;i++) {
    const before=g.day;
    g.advanceDay();
    settle(g);
    assert.equal(g.day,before+1);
    assert.deepEqual(Mining.miningProblems(g),[]);
    assert.deepEqual(Freight.freightProblems(g),[]);
  }
}
function trial(seed,mode,batches) {
  const g=newTerritoryGame({territory:'cinder-veil',seed,suppliers:1});
  const region=g.uncharted.regions['cinder-veil'];
  region.charted=g.day;
  region.surveyed[port]={day:g.day,observer:g.ship.captain.name};
  const must=r=>assert.ok(r.ok,r.message);
  must(g.outpostAction('file',port));
  const p=g.outposts.project;
  p.started=g.day-OUTPOST_RULES.buildDays;
  p.opened=g.day;
  p.online=true;
  Object.assign(p.stores,OUTPOST_RULES.pantry);
  must(g.outpostAction('station-plan'));
  Object.assign(p.station.materials,STATION_RULES.construction);
  must(g.outpostAction('station-build'));
  watch(g,STATION_RULES.days);
  p.station.nextWarning=g.day+90;
  Object.assign(p.stores,g.getOutpostView().active.target,{metals:0});
  const c=g.mining.claims.ember=newMiningPatrolGame({miners:1,patrol:false}).mining.claims.ember;
  const units=batches*MILL.metal;
  c.stock=batches*MILL.ore;
  const ship=g.fleet[0];
  ship.ship.location='ember-wells';
  ship.ship.fuel=g.fleetView(ship).getFuelCapacity();
  must(g.outpostAction('stock-policy',port+':workshop'));
  must(g.miningAction('mill','ember',batches));
  watch(g,MILL.days*batches);
  must(g.frontierFreightAction('fund',{amount:15000}));
  must(g.frontierFreightAction('post',{from:'ember-wells',to:port,good:'metals',units,mill:'ember'}));
  watch(g,1);
  const t=g.getFrontierFreightView().active[0];
  const offer=mode==='own'?t.own[0]:t.bids.sort((a,b)=>a.quote-b.quote)[0];
  if (offer && !offer.blocker) {
    assert.ok(offer.etaDay > g.day);
    assert.equal(offer.foodDays, Math.floor(p.stores.food/2));
    if (mode==='own') assert.equal(offer.estimate, offer.payroll+offer.fuel+offer.tolls+offer.material+offer.rations);
  }
  const result=offer && g.frontierFreightAction(mode,{id:t.id,carrier:offer.id});
  const status=result?.ok?'awarded':'unavailable';
  let arrival=null;
  for(let i=0;i<36;i++) {
    watch(g,1);
    const receipt=[...g.frontierFreight.active,...g.frontierFreight.history].find(x=>x.id===t.id);
    if(receipt.landed && !arrival) arrival=[receipt.landed-t.posted,Number(p.online),p.stores.food,p.stores.water];
  }
  const row=g.frontierFreight.history.find(x=>x.id===t.id)??g.frontierFreight.active[0];
  assert.ok(row.delivered<=c.works.shipped && c.works.shipped<=units);
  return [seed,units,mode,status,offer?.quote??offer?.estimate??'',row.delivered,row.spent,p.station.made,c.works.stock,row.result??row.phase,...(arrival??['','','','']),offer?.etaDay ? offer.etaDay-t.posted : '',offer?.foodGap??'',offer?.payroll??''];
}
console.log('seed,units,mode,award,quote,delivered,freightSpent,partsMade,metalAtClaim,outcome,daysToLand,onlineAtLanding,foodAtLanding,waterAtLanding,quotedDaysToLand,foodGap,payroll');
for (const lots of MILL.lots) for(let i=0;i<n;i++) {
  for(const mode of ['own','award']) console.log(trial(2197+i,mode,lots).join(','));
}
