// Replay only the freight subsystem from a supplied late-game save.
// Usage: node tools/charter-comparison.mjs ../Balance383/verified/0-end.save
import fs from 'node:fs';
import assert from 'node:assert/strict';
import Game from '../src/engine/GameSession.js';
import { advanceFreight, CHARTER_FEE } from '../src/engine/FrontierFreight.js';
import { packOrders } from '../src/engine/PowerIndustry.js';

const stage=Game.fromSave(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
stage.day+=7-stage.day%7;
packOrders(stage);
assert.ok(stage.frontierFreightAction('fund',{amount:40000}).ok);
const save=stage.toSave();

function run(units,lease){
  let g=Game.fromSave(structuredClone(save));
  const order={from:'slag-hook',to:'veil-basin',units,good:'metals'};
  const start=g.frontierFreight.cash;
  const action=(op,p)=>g.frontierFreightAction(op,p);
  const first=g.frontierFreight.next;
  assert.ok(action('post',order).ok);
  g.day++;
  let awards=0;
  for(let d=0;d<30;d++){
    const t=g.frontierFreight.active[0];
    if(!t && (awards===5 || !action('post',order).ok))break;
    if(t?.phase==='open'){
      const args={id:t.id,carrier:'windlass'};
      if(!awards && lease)assert.ok(action('lease',args).ok);
      assert.ok(action('award',args).ok);
      awards++;
    }
    g.day++;
    advanceFreight(g);
    if(d===7)g=Game.fromSave(g.toSave());
  }
  const book=g.frontierFreight;
  assert.equal(book.active.length,0);
  return {delivered:book.history.filter(t=>t.id>=first).map(t=>t.delivered),
    awards,spent:start-book.cash,saved:book.lease?.saved??0};
}
for(const n of [3,6,8,10,12,16]){
  const spot=run(n,false),lease=run(n,true);
  assert.deepEqual(spot.delivered,lease.delivered);
  assert.equal(spot.spent-lease.spent,lease.saved-CHARTER_FEE);
  console.log(n,spot.awards,spot.delivered.reduce((a,b)=>a+b,0),spot.spent,lease.spent,spot.spent-lease.spent);
}
