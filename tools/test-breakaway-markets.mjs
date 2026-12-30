// Controlled market benchmark. Advance the ports and independent carriers,
// with no intervention by the player. Full careers use test-breakaways.mjs.
import assert from 'node:assert/strict';
import {newDerelictGame,newFleetCommandGame} from './helpers.mjs';
import Game from '../src/engine/GameSession.js';
import * as Forge from '../src/engine/Forge.js';
import {keyOf} from '../src/engine/Equity.js';
import {demandDay} from '../src/engine/Demand.js';
import {marketDay} from '../src/engine/Trade.js';
const live=process.argv.includes('--demand');
const args=process.argv.slice(2).filter(x=>x!=='--demand');
const seeds=args.length?args.map(Number):[123,129,142,211,447,629];
for(const seed of seeds)for(const hull of ['pathfinder','mule'])for(const research of [30,85]){
  let g=newDerelictGame({pacing:'long',tiered:true,seed,friend:{name:'Ari Green',origin:'sister',specialty:'engineer'}});
  g.ship.location='new-canaan';g.company.cash=520000;g.ship.maxCrew=12;
  g.fleet=newFleetCommandGame({shipCount:2,seed,hulls:[hull]}).fleet;g.fleetNextId=2;
  for(const c of g.fleet[0].crew)assert.ok(g.boardAction('retain',keyOf(c)).ok);
  g.company.crew[1].profession.marks.research=research;
  assert.ok(g.boardAction('preview','split|0|FS-1').ok);
  assert.ok(g.boardAction('sign',g.board.deal.token).ok);
  for(let i=1;i<=7300&&!g.forge.firms[0].closed;i++){
    g.day++;
    Forge.day(g);
    marketDay(g);
    if(live)demandDay(g);
    if(i%365===0){
      assert.deepEqual(Forge.problems(g),[]);
      g=Game.fromSave(JSON.parse(JSON.stringify(g.toSave())));
      assert.ok(g.forge.firms[0]?.spin);
    }
  }
  const f=g.forge.firms[0];
  console.log([seed,hull,research,f.closed??0,f.spin.boats.length,f.won,f.lost,f.revenue-f.expenses,
    f.spin.capex,f.cash,f.spin.boats[0].jobs.Survey??0,f.spin.sold??0,f.spin.sales??0,f.spin.returns??0,f.spin.returnIncome??0,f.spin.failedReturns??0,f.spin.growth,f.spin.bulk??0].join(','));
}