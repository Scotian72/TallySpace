// After a normal recovery, stage a yard meeting. These are controlled
// comparisons, not a measure of how quickly people acquire extra ships.
import assert from 'node:assert/strict';
import Bot from '../src/testing/AutoplayBot.js';
import {newDerelictGame,newFleetCommandGame} from './helpers.mjs';
import {identifyCrew} from '../src/engine/CrewRelations.js';
import Game from '../src/engine/GameSession.js';
import {problems} from '../src/engine/Forge.js';
import {keyOf} from '../src/engine/Equity.js';

const seed=Number(process.argv[2]??123),mode=process.argv[3]??'contest';
const start=newDerelictGame({seed,pacing:'long',tiered:true,friend:{name:'Ari Green',origin:'sister',specialty:'engineer'}});
const opening=new Bot({seed,snapshot:start.toSave()});
const s=opening.session;
for(let i=0;i<270;i++){
  assert.deepEqual(opening.run(1).invariantFailures,[]);
  if(s.day>=140&&s.derelict?.status==='rescued'&&!s.guard()&&!s.ship.travelPlan&&!s.ship.activeContract&&
     !s.fleet.length&&!s.loan.balance&&s.company.crew.some(c=>c.isPartner))break;
}
assert.equal(s.derelict.status,'rescued');
const g=Game.fromSave(JSON.parse(JSON.stringify(s.toSave())));
const hulls=mode==='pair'||mode==='mixed'?['pathfinder','warden']:mode==='heavy'?['mule']:['pathfinder'];
g.ship.location='new-canaan';
g.company.cash=520000;
const taken=g.reservedCrewNames();
g.fleet=newFleetCommandGame({shipCount:hulls.length+1,hulls,seed}).fleet;
g.fleetNextId=hulls.length+1;
for(const e of g.fleet)for(const c of e.crew){
  // Synthetic crews come from a separate game with its own name pool.
  while(taken.has(c.name))c.name+=' II';
  taken.add(c.name);
  if(mode==='heavy'||mode==='pair'||mode==='mixed'&&e===g.fleet[0]){
    const i=identifyCrew(g,c);
    c.loyalty=15;c.morale=25;
    for(const k of [1,2])g.crewRelations.pairs[k+':'+i]={a:k,b:i,affinity:k===2?12:-12,
      names:[g.company.crew[k-1].name,c.name],day:g.day,moment:'Shipmates'};
  }else assert.ok(g.boardAction('retain',keyOf(c)).ok);
}
const partner=g.company.crew.find(c=>c.isPartner);
if(mode!=='heavy')partner.profession.marks.research=85;
assert.ok(g.boardAction('preview','split|0|'+g.fleet.map(e=>e.id).join(',')).ok);
const signed=g.boardAction('sign',g.board.deal.token);
assert.ok(signed.ok,signed.message);
console.log('Opening',seed,mode,g.day,g.company.cash,g.forge.firms[0].cash);
let saved=g.toSave();
for(let year=1;year<=20;year++){
  const run=new Bot({snapshot:saved,seed});
  run.competeForge=mode!=='passive';
  const result=run.run(365),h=run.session;
  assert.deepEqual(result.invariantFailures.map(x=>x.reasons),[]);
  assert.deepEqual(problems(h),[]);
  const f=h.forge.firms.find(f=>f.spin);
  assert.ok(f);
  console.log([year,h.day,h.status,h.company.cash,f.closed??'-',f.cash,f.spin.boats.length,f.won,f.lost,f.beaten,
    f.revenue-f.expenses,f.spin.capex,f.distributions,f.spin.sold??0,f.spin.sales??0,f.spin.returns??0,f.spin.returnIncome??0,f.spin.awards??0,f.spin.supplied??0,f.spin.bulk??0].join(' '));
  if(h.status==='lost'){console.log('Loss',h.endReason);break;}
  assert.equal(result.daysCompleted,365);
  saved=JSON.parse(JSON.stringify(h.toSave()));
}
