// Isolate one dispatch. This is a clock and ledger fixture, not a career.
// Relocation assumes another dock is available. No travel or operating
// costs are charged here. Pass an output CSV path to keep individual rows.
import fs from 'node:fs';
import { RADIO } from '../src/data/dispatches.js';
import {newFleetCommandGame} from './helpers.mjs';
import {processMail} from '../src/engine/Dispatches.js';
import * as Watch from '../src/engine/SignalRaids.js';
import assert from 'node:assert/strict';
const policies=['basic','seal','guard','both','move','drone'];
const totals={};const table=[['seed','policy','copied','stopped','fees','stolen','cost']];
for(let seed=1;seed<=100;seed++){
 const g=newFleetCommandGame({shipCount:2,hulls:['mule'],seed});
 g.dispatchAction('enable');g.fleet[0].ship.location='vesta-ring';
 const snap=JSON.stringify(g.toSave());
 for(const policy of policies){
  const s=g.constructor.fromSave(JSON.parse(snap));const cash=s.company.cash;
  const t=totals[policy]??={leaks:0,stops:0,fees:0,lost:0,hit:0};
  const act=(key,arg)=>assert.ok(s.dispatchAction(key,arg).ok,key);
  if(['seal','both'].includes(policy))act('intel-seal');
  assert.ok(s.setFleetOrder('FS-1','hold','false').ok);
  if(policy==='drone'){act('buy');act('drone',1)}
  processMail(s);
  if(s.watch.threats.length){
   if(['guard','both'].includes(policy))act('intel-guard',1);
   if(policy==='move'){s.ship.location='arclight-yard';act('intel-move')}
  }
  s.day+=2;Watch.day(s);
  const a={...s.watch.stats,spent:s.watch.stats.spent+(policy==='drone'?RADIO.dronePrice:0)};assert.equal(cash-s.company.cash,a.spent+a.losses);
  t.leaks+=a.copies;t.stops+=a.stops;t.fees+=a.spent;t.lost+=a.losses;t.hit+=Number(a.losses>0);
  table.push([seed,policy,a.copies,a.stops,a.spent,a.losses,a.spent+a.losses]);
 }
}
console.table(totals);
if(process.argv[2])fs.writeFileSync(process.argv[2],table.map(r=>r.join(',')).join('\n')+'\n');
