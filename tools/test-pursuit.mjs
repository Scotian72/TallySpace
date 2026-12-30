// CSV on stdout. Compare identical skiffs and boarding teams on day two.
import assert from 'node:assert/strict';
import {newDerelictGame} from './helpers.mjs';
import {view} from '../src/engine/FieldOps.js';

function attempt(seed,policy){
  const s=newDerelictGame({seed,tiered:true,pacing:'long'});
  s.advanceDay();
  if(s.pendingEvent||s.pendingFleetCall)return null;
  const key=view(s).rows[0]?.key;
  if(!key||!s.dispatchAction('field-scan',key).ok)return null;
  assert.ok(s.dispatchAction('field-pursue',key).ok);
  const initial=s.ship.integrity;
  let rounds=0;
  while(s.pendingCombat&&!s.pendingCombat.boarding){
    assert.ok(rounds<8);
    const tactic=policy==='guns then drive'?(rounds<2?'guns':'drive'):policy;
    assert.ok(s.combatRound(tactic).ok);
    rounds++;
  }
  const q=s.convoyBoardingQuote();
  if(q.team)assert.ok(s.boardConvoy(q.recommended,'stun').ok);
  const result=s.fieldOps.stats.wins?'cargo taken':q.team?'repelled':s.ship.integrity<=25?'disabled':'escaped';
  return [seed,policy,result,rounds,initial-s.ship.integrity,s.fieldOps.stats.units,
    q.chance??'',s.lastEventResult.text.includes('Injured in boarding')];
}
console.log('seed,policy,outcome,exchanges,hullLoss,units,quotedOdds,injuries');
for(const policy of ['drive','guns then drive','hail']){
  let n=0;
  for(let seed=1;n<100&&seed<200;seed++){
    const row=attempt(seed,policy);
    if(row){console.log(row.join(','));n++;}
  }
  assert.equal(n,100);
}
