// node tools/combat-trials.mjs [--plot]
// Matched encounters, not career survival probabilities. Rerun after tuning the captain.
import assert from 'node:assert/strict';
import { newTestGame } from './helpers.mjs';
import { startCombat } from '../src/engine/Combat.js';
import { COMBAT_RULES } from '../src/data/combat.js';
import { ORDERS } from '../src/data/commandOrders.js';

function encounter(seed, hull, threat, order) {
  const game = newTestGame({ seed });
  game.ship.integrity = hull;
  startCombat(game, 'raiders', { threat });
  if (process.argv.includes('--plot')) assert.ok(game.plotBattle('open').ok);
  let result;
  if (order === 'always close') {
    for (let i = 0; i < COMBAT_RULES.maxRounds && game.pendingCombat; i++) result = game.combatRound('close');
  } else {
    game.setCommandOrder('objective', order);
    game.setCommandOrder('combat', 'instant');
    if (game.pendingCombat.plot) game.takeCommand('instant');
    result = game.runInstant();
  }
  assert.ok(result.over && !game.pendingCombat, `Unfinished ${order} fight at seed ${seed}`);
  return { outcome: result.outcome, damage: hull - game.ship.integrity };
}

const results = [];
for (const [hull, threat, first] of [[83,53,1], [44,85,26]]) {
  for (const order of ['always close', ...Object.keys(ORDERS.objective[1])]) {
    const row = { hull, threat, order, won: 0, surrendered: 0, fled: 0, drawn: 0, beaten: 0, damage: 0 };
    for (let seed = first; seed < first + 25; seed++) {
      const { outcome, damage } = encounter(seed, hull, threat, order);
      assert.ok(Object.hasOwn(row, outcome));
      row[outcome]++;
      row.damage += damage;
    }
    row.damage = Number((row.damage / 25).toFixed(2));
    results.push(row);
  }
}
console.table(results);
