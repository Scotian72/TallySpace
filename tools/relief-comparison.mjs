// Staged sister fleets. Same initial ships, crew and cash under both policies.
import assert from 'node:assert/strict';
import { newFleetCommandGame } from './helpers.mjs';
import Game from '../src/engine/GameSession.js';
import { runInvariantChecks } from '../src/testing/InvariantChecker.js';
import { systemById } from '../src/data/systems.js';

function run(seed,search){
  let g=newFleetCommandGame({seed,shipCount:3,hulls:['kestrel','mule']});
  for(const e of g.fleet){
    for(const [key,value] of Object.entries({search,minimumNet:100,spendLimit:5000,debrief:'listen',hold:false})){
      const answer=g.setFleetOrder(e.id,key,value);
      assert.ok(answer.ok,answer.message);
    }
  }
  const start=g.day;
  const stop=start+365;
  let fallback=0;
  const turns=()=>g.day-start;
  for(let count=0;g.day<stop && g.status!=='lost';count++){
    assert.ok(count<365*8);
    if(g.pendingEvent)g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
    else if(g.pendingCombat)g.combatRound('run');
    else if(g.pendingFleetCall)g.delegateFleetCall();
    else if(g.status==='won')g.continueFreePlay();
    else{
      const day=g.day;
      g.advanceDay();
      if(g.day===day)continue;
      fallback+=g.fleet.filter(e=>e.reports.some(l=>l.startsWith('Day '+g.day+': Civilian desk'))).length;
      if(turns()===180)g=Game.fromSave(JSON.parse(JSON.stringify(g.toSave())));
      if(turns()%28===0||turns()===365)assert.deepEqual(runInvariantChecks({day:g.day,company:g.company,ship:g.ship,systemsById:systemById,contracts:g.contractBoard.contracts,session:g,phase:'IDLE'}),[]);
    }
  }
  return [seed,search,turns(),g.fleet.length,fallback,...g.fleet.map(e=>e.totals.income-e.totals.costs)];
}
console.log('seed,search,days,auxiliaries,extraBookings,kestrelNet,muleNet');
for(let i=0;i<Number(process.argv[2]||10);i++){
  for(const search of ['local','civilian'])console.log(run(38101+i,search).join(','));
}
