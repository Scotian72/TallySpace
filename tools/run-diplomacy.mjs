// Conditional sample: the first 100 organic Cinder House offensives aimed at
// a controlled desk with a funded offer. Replay identical saves in each row.
// Isolate brokerage settlements. This is not a voyage or a full career test.
import assert from 'node:assert/strict';
import {newFleetCommandGame} from './helpers.mjs';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import Game from '../src/engine/GameSession.js';
import {tick} from '../src/engine/StreetWar.js';
import {view} from '../src/engine/Diplomacy.js';
import {remember} from '../src/engine/Underworld.js';

const port='hollow-drift';
const totals=['trust','match','selective','cover','alliance','truce','counter','source','check'].map(policy=>
  ({policy,held:0,bought:0,attacks:0,fines:0,spent:0,damage:0}));
function position(seed){
  const g=newFleetCommandGame({seed,shipCount:3,hulls:['warden','warden']});
  g.ship.location=port;
  assert.ok(g.postOrder('build').ok);
  g.day=22;
  g.rackets.ports[port]='player';
  g.rackets.claims[port]=7;
  g.ship.location='arclight-yard';
  g.fleet[0].ship.location=port;
  tick(g);
  remember(g,'tide',3);
  return g;
}

// The two-month comparison delegates routine work to the normal test player.
// This includes the bot's high-risk captain bonuses and answers to allied calls.
if(process.argv.includes('--season')){
  for(const seed of [272,273,277,280,281,283]){
    const g=position(seed);
    for(const mode of ['independent','alliance']){
      const s=Game.fromSave(g.toSave());
      if(mode==='alliance')assert.ok(s.diplomacyAction('alliance','tide',port).ok);
      const bot=new AutoplayBot({snapshot:s.toSave(),seed});
      const report=bot.run(56),a=bot.session.rackets;
      assert.deepEqual(report.invariantFailures,[]);
      const net=a.received-g.rackets.received-(a.spent-g.rackets.spent);
      console.log(seed,mode,report.daysCompleted,report.stopReason,a.ports[port],net,report.networkDecisions);
    }
  }
}else compareAttacks();

function compareAttacks(){
  let tested=0;
  for(let seed=272;tested<100;seed++){
    assert.ok(seed<1000);
    const g=position(seed);
    if(!g.rackets.diplomacy.offers.kiln)continue;
    tested++;
    const save=g.toSave();
    for(const row of totals){
      const s=Game.fromSave(save),ship=s.fleet[0].ship;
      const act=(op,k='kiln',p)=>assert.ok(s.diplomacyAction(op,k,p).ok);
      const cash=s.company.cash,hull=ship.integrity;
      switch(row.policy){
        case 'trust':break;
        case 'selective':if(view(s,'kiln').offer.risk>=30)act('match');break;
        case 'cover':case 'alliance':act(row.policy,'tide',port);break;
        case 'check':case 'source':
          act('hire');
          if(row.policy==='check')act('check');
          act(view(s,'kiln').exposed?'dismiss':'divert');
          break;
        default:act(row.policy);
      }
      row.spent+=cash-s.company.cash;
      row.fines+=Number((s.stats.fines??0)>(g.stats.fines??0));
      row.attacks+=Number(!!s.rackets.orders.kiln);
      for(let i=0;i<7;i++){s.day++;tick(s);}
      const paid=(ship.captain.forgeAccount?.draws??0)>0;
      const sold=ship.captain.career?.service?.[0]?.detail?.includes('sat out the defence')??false;
      if(!['match','selective'].includes(row.policy))assert.equal(paid,sold);
      row.bought+=Number(sold);
      row.held+=Number(s.rackets.ports[port]==='player');
      row.damage+=hull-ship.integrity;
    }
  }
  for(const row of totals)console.log(JSON.stringify({...row,spent:Math.round(row.spent/tested),damage:row.damage/tested}));
}
