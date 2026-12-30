// Controlled 20-year bidding test. Stage the player's endpoint and service
// history each time the lane reopens. The rival has to earn every bid.
import assert from 'node:assert/strict';
import {newDerelictGame,newFleetCommandGame} from './helpers.mjs';
import Game from '../src/engine/GameSession.js';
import {keyOf} from '../src/engine/Equity.js';
import * as Forge from '../src/engine/Forge.js';
import * as Deals from '../src/engine/Accords.js';
import {marketDay} from '../src/engine/Trade.js';
const id='arclight-refit';
for(const seed of [123,142])for(const strong of [false,true]){
  let g=newDerelictGame({pacing:'long',tiered:true,seed,friend:{name:'Ari Green',origin:'sister',specialty:'engineer'}});
  g.ship.location='new-canaan';g.company.cash=520000;g.ship.maxCrew=12;
  g.fleet=newFleetCommandGame({shipCount:2,seed,hulls:['pathfinder']}).fleet;g.fleetNextId=2;
  for(const c of g.fleet[0].crew)assert.ok(g.boardAction('retain',keyOf(c)).ok);
  assert.ok(g.boardAction('preview','split|0|FS-1').ok);
  assert.ok(g.boardAction('sign',g.board.deal.token).ok);
  g.ship.location='arclight-yard';
  g.firmBooks[id].cash=3000000;
  let reviews=0,bids=0;
  for(let i=1;i<=7300;i++){
    g.day++;
    Forge.day(g);marketDay(g);
    if(!g.accords.lines[id]?.award&&i%84===0){
      const a=g.accords;
      a.lines[id]={trust:strong?8:2,won:8,missed:strong?0:1,next:g.day};
      assert.ok(g.accordAction('sign',id).ok);
      Object.assign(a.deal,{until:g.day,open:g.day,strikes:strong?0:1,plan:strong?'r0':'r20'});
      reviews++;
      if(Deals.terms(g,id).challenge)bids++;
    }
    Deals.tick(g);
    if(i%365===0){
      assert.deepEqual(Forge.problems(g),[]);
      g=Game.fromSave(JSON.parse(JSON.stringify(g.toSave())));
      assert.ok(g.forge.firms[0]?.spin);
    }
  }
  const f=g.forge.firms[0],a=f.spin;
  const trips=a.boats.filter(b=>b.charter).length+(a.supplied??0);
  assert.equal(3000000-g.firmBooks[id].cash,trips*Math.floor(Deals.price(Deals.terms(g,id).l,true)*.94));
  console.log([seed,strong?'reliable':'exposed',reviews,bids,a.awards??0,a.supplied??0,3000000-g.firmBooks[id].cash,f.closed??0].join(','));
}
