// Paired stress test. Uses a damaged Kittiwake to expose the consequence of a choice.
// Run node tools/run-loss-trials.mjs [number of seeds]
import assert from 'node:assert/strict';
import { newHangarGame } from './helpers.mjs';
import { startCombat } from '../src/engine/Combat.js';
import Game from '../src/engine/GameSession.js';
import { runInvariantChecks } from '../src/testing/InvariantChecker.js';
import { systemById } from '../src/data/systems.js';

const count = Number(process.argv[2] ?? 100);
assert.ok(Number.isSafeInteger(count) && count > 0);
for (const tactic of ['close','run']) {
  const summary = { tactic, count, lost:0, disabled:0, deaths:0, pods:0, recovered:0, outcomes:{} };
  for (let seed = 1; seed <= count; seed++) {
    let g = newHangarGame({seed});
    g.ship.applyDamage(g.ship.integrity - 26);
    startCombat(g, 'raiders', { threat:95 });
    let turn = 0;
    while (g.pendingCombat && turn++ < 20) {
      const result = g.combatRound(tactic);
      assert.ok(result.ok, seed + ' ' + result.message);
      if (result.over) summary.outcomes[result.outcome] = (summary.outcomes[result.outcome] ?? 0) + 1;
    }
    assert.ok(!g.pendingCombat);
    g = Game.fromSave(JSON.parse(JSON.stringify(g.toSave())));
    assert.equal(g.isOver,false);
    if (g.stats.destroyedShips) {
      assert.equal(g.ship.name,'Survey Launch');
      summary.lost++;
      summary.deaths += g.stats.crewDeaths ?? 0;
      const row = g.crewDisasters.cases[0];
      const pods = row.people.filter(r => r.fate === 'pods').length;
      summary.pods += pods;
      g.lastEventResult = null;
      if (pods && g.crewDisasterAction('rescue', row.id).ok) summary.recovered += pods;
      g = Game.fromSave(JSON.parse(JSON.stringify(g.toSave())));
    } else if (g.ship.integrity <= 25) summary.disabled++;
    assert.deepEqual(runInvariantChecks({day:g.day,company:g.company,ship:g.ship,systemsById:systemById,contracts:g.contractBoard.contracts,session:g,phase:'IDLE'}), [],'Seed ' + seed);
  }
  console.log(JSON.stringify(summary));
}
