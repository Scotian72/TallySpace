// Replay each first Ember delivery under four protection policies. CSV on stdout.
import assert from 'node:assert/strict';
import GameSession from '../src/engine/GameSession.js';
import {newMiningEscortGame} from './helpers.mjs';

function tick(s){
  const start=s.day;
  for(let i=0;i<5 && s.day===start;i++){
    if(s.pendingEvent)s.chooseEventOption(s.pendingEvent.options.findIndex(o=>!o.disabledReason));
    else if(s.pendingCombat)s.combatRound('run');
    else if(s.pendingFleetCall)s.chooseFleetCallOption(s.pendingFleetCall.recommended);
    else if(s.status==='won')s.continueFreePlay();
    else s.advanceDay();
  }
  assert.equal(s.day,start+1);
}
function crossing(seed,policy){
  const g=newMiningEscortGame({seed});
  assert.ok(g.dispatchAction('enable').ok);
  if(policy==='seal')assert.ok(g.dispatchAction('intel-seal').ok);
  assert.ok(g.miningAction('survey','ember').ok);
  g.day++;
  assert.ok(g.miningAction('claim','ember').ok);
  assert.ok(g.miningAction('assign','ember',g.fleet[0].id).ok);
  if(policy==='escort')assert.ok(g.miningAction('assign-escort','ember',g.fleet[1].id).ok);
  const run=g.mining.claims.ember.assignment;
  for(let n=0;n<18&&!run.leg;n++)tick(g);
  assert.ok(run.leg&&run.cargo>0);
  const copy=g.watch.threats.find(t=>t.load?.startsWith('ore|'));
  if(policy==='guard'&&copy)assert.ok(g.dispatchAction('intel-guard',copy.serial).ok);
  const h=GameSession.fromSave(JSON.parse(JSON.stringify(g.toSave())));
  const refinery=h.mining.kilns['tern-kilns'];
  for(let n=0;n<12&&!refinery.received;n++)tick(h);
  const lost=h.mining.claims.ember.lost;
  assert.equal(lost+refinery.received,run.cargo);
  return [seed,policy,!!copy,h.fieldOps.stats.oreLost,lost,refinery.received];
}
console.log('seed,policy,copied,targetedLoss,totalLoss,received');
for(const policy of ['open','guard','escort','seal']){
  for(let seed=1;seed<=25;seed++)console.log(crossing(seed,policy).join(','));
}
