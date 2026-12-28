// Reproduce the day-23 loss and compare the broker choices from one save.
// No cash, crew, ship or damage edits. Bot seeds change the later simulation.
import assert from 'node:assert/strict';
import { newDerelictGame } from './helpers.mjs';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import GameSession from '../src/engine/GameSession.js';

const start = newDerelictGame({
  seed:372324, tiered:true, pacing:'long', difficulty:'normal',
  archetypeId:'ex-navy-officer', commandStyle:'Measured',
  friend:{name:'Ari North', specialty:'navigator', pronouns:'she'}
});
const run = new AutoplayBot({ snapshot:start.toSave(), seed:872324, style:'reckless', workPolicy:'mixed' });
const s = run.session;
let landing;
const fight = s.combatRound.bind(s);
s.combatRound = (...args) => {
  const result = fight(...args);
  if (s.comeback.ashore && !landing) landing = JSON.stringify(s.toSave());
  return result;
};
assert.deepEqual(run.run(23).invariantFailures,[]);
assert.ok(landing, 'The fresh career no longer reaches this loss. Check the seed before comparing results.');
const reload = () => GameSession.fromSave(JSON.parse(landing));
const ashore = reload();
assert.equal(ashore.stats.flagshipsLost,2);
console.log('Ashore', ashore.day, ashore.currentSystem.name, ashore.company.cash, 'GT');
for (const action of ['rent','finance','buy']) {
  let g = reload();
  while (action !== 'rent' && g.brokerView().funds < (action === 'buy' ? 27000 : 5400)) {
    assert.ok(g.comeback.jobs < 20);
    assert.ok(g.careerAction('sign',g.brokerView().offers[0].firm).ok);
    g = GameSession.fromSave(JSON.parse(JSON.stringify(g.toSave())));
    assert.ok(g.careerAction('finish').ok && !g.comeback.job);
  }
  assert.ok(g.careerAction(action).ok);
  console.log(action, 'day', g.day, 'postings', g.comeback.jobs, 'cash', g.company.cash, 'loan', g.loan.balance);
  assert.ok(g.hireCrew(0).ok);
  assert.ok(g.contractBoard.contracts.some(c => !g.getContractQuote(c).blocker));
}

const results = [];
for (let seed=1; seed<=5; seed++) {
  const bot = new AutoplayBot({snapshot:reload().toSave(),seed,style:'careful'});
  const report = bot.run(365), g = bot.session;
  assert.deepEqual(report.invariantFailures,[]);
  results.push({seed, day:g.day, postings:g.comeback.jobs, rebuilt:g.comeback.rebuilt,
    successes:g.stats.missionsSucceeded - ashore.stats.missionsSucceeded, cash:g.company.cash,
    loan:g.loan.balance, inDefault:g.getDebtRecovery().active, holds:g.getDebtRecovery().holds.length});
}
console.table(results);
