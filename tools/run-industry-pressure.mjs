// Seeded operating fixtures, separate from the unassisted careers.
// All costs after setup, finite deposits, normal events, no refilling wallets.
import assert from 'node:assert/strict';
import { newMiningPatrolGame } from './helpers.mjs';
import { industryProblems } from '../src/engine/Industry.js';
import { ORE_REFINERIES } from '../src/data/mining.js';

const horizon = Number(process.argv[2] ?? 180);
assert.ok(Number.isInteger(horizon) && horizon >= 1 && horizon <= 730);
function tick(s) {
  const day = s.day;
  for (let i = 0; i < 50 && s.day === day; i++) {
    if (s.status === 'lost') return;
    if (s.status === 'won') s.continueFreePlay();
    else if (s.pendingReport) s.dismissReport();
    else if (s.pendingFleetCall) s.chooseFleetCallOption(s.pendingFleetCall.recommended);
    else if (s.pendingCombat) s.combatRound('run');
    else if (s.pendingEvent) s.chooseEventOption(s.pendingEvent.options.findIndex(x => !x.disabledReason));
    else s.advanceDay();
  }
  assert.ok(s.day > day, 'day stalled');
}
const policy = process.argv[3] ?? 'fixed';
assert.ok(['fixed','review','switch','flex'].includes(policy));
const seeds = process.argv[4]==='audit' ? [1234,1235,1236,4091,4092,4093] : [1234,1235,1236];
for (const seed of seeds) {
  for (const miners of [1, 2, 3]) {
    for (const mode of miners === 1 ? ['watch','bare','hired'] : ['watch','split']) {
      const split = mode === 'split';
      const watch = split || mode === 'watch';
      const s = newMiningPatrolGame({miners, seed, patrol:watch});
      function order(result) { assert.ok(result.ok,result.message); }
      ['ember','cinders','hook'].slice(0,miners).forEach((id,i) => {
        order(s.miningAction('assign',id,s.fleet[i].id));
        if (policy!=='fixed') order(s.miningAction('policy',id,policy));
        if (mode === 'hired') order(s.miningAction('fleet-cover',id));
        order(s.miningAction('buyer',id,split && i === 1 ? 'furnace-nine' : 'tern-kilns'));
      });
      if (watch) order(s.fleetCommandAction('mining-watch','assign','cinder-belt',s.fleetCommand.groups[0].id));
      const beginning = s.day, opening = s.company.cash;
      let full = 0, low = Infinity;
      while (s.day < beginning + horizon && s.status !== 'lost') {
        tick(s);
        const k = s.mining.kilns['tern-kilns'];
        if (k.line.stock === 16) full++;
        low = Math.min(low,k.orders);
        assert.deepEqual(industryProblems(s),[]);
      }
      const claims = Object.values(s.mining.claims);
      const k = s.mining.kilns['tern-kilns'];
      const value = k.line.made * 690;
      const renewed = value + k.orders - ORE_REFINERIES['tern-kilns'].orders;
      const receipts = claims.reduce((n,c)=>n+c.fleet.receipts,0);
      const spend = account => Object.entries(account).reduce((n,[key,x])=>n+(key==='receipts'?0:x),0);
      const expenses = claims.reduce((n,c)=>n+c.setup+spend(c.fleet)+spend(c.companyEscort),0);
      const patrol = Object.values(s.mining.patrols).reduce((n,w)=>n+spend(w.accounts),0);
      const mineNet = receipts - expenses - patrol;
      assert.equal(k.line.made,k.line.stock+k.line.hull+k.line.service);
      assert.equal(renewed,(k.line.service+k.line.hull)*690);
      if (policy === 'fixed' && horizon === 180 && miners === 2 && !split) assert.ok(renewed > ORE_REFINERIES['tern-kilns'].orders && full > 0);
      const premiums = Object.values(s.firmBooks).reduce((n,r)=>n+r.ore,0);
      assert.ok(premiums <= receipts);
      const tally = key => claims.reduce((n,c)=>n+c.orders[key],0);
      const combined = mineNet + tally('income') - tally('costs') - tally('standby');
      const extra = process.argv[3] ? { policy, combined, standby:tally('standby'), sideCash:tally('income')-tally('costs'),
        switches:tally('switches'), jobs:tally('jobs'), holds:tally('holds') } : {};
      console.log(JSON.stringify({seed,miners,mode,horizon,...extra,premiums,days:s.day-beginning,status:s.status,receipts,expenses,patrol,mineNet,cashChange:s.company.cash-opening,
        sold:claims.reduce((n,c)=>n+c.sold,0),lost:claims.reduce((n,c)=>n+c.lost,0),
        tern:k.received,local:k.line.localOre,full,low,value,renewed,stock:k.line.stock}));
    }
  }
}
