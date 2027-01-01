// Compare broker choices after the day-132 loss. The historical options
// replay the older day-23 scenario on the v3.7.15 engine.
// No cash, crew, ship or damage edits. Bot seeds change the later simulation.
import assert from 'node:assert/strict';
import { newDerelictGame } from './helpers.mjs';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import GameSession from '../src/engine/GameSession.js';

const historical=process.argv.some(x=>['--historical','--stranded','--matrix'].includes(x));
const start = newDerelictGame({
  seed:historical?372324:372403, tiered:true, pacing:'long', difficulty:'normal',
  archetypeId:'ex-navy-officer', commandStyle:'Measured',
  friend:{name:'Ari North', specialty:'navigator', pronouns:'she'}
});
const run = new AutoplayBot({ snapshot:start.toSave(), seed:historical?872324:872403, style:'reckless', workPolicy:'mixed' });
const s = run.session;
let landing;
const fight = s.combatRound.bind(s);
s.combatRound = (...args) => {
  const result = fight(...args);
  if (s.comeback.ashore && !landing) landing = JSON.stringify(s.toSave());
  return result;
};
assert.deepEqual(run.run(historical?23:133).invariantFailures,[]);
assert.ok(landing, 'The fresh career no longer reaches this loss. Check the seed before comparing results.');
const reload = () => GameSession.fromSave(JSON.parse(landing));
const ashore = reload();
assert.equal(ashore.stats.flagshipsLost,2);
console.log('Ashore', ashore.day, ashore.currentSystem.name, ashore.company.cash, 'GT');
for (const action of ['rent','finance','buy']) {
  let g = reload();
  if(action==='finance'&&g.getWageArrears().total){
    const owed=g.getWageArrears().total;
    assert.equal(g.careerAction('finance').ok,false);
    assert.ok(g.debtAction('wages').ok);
    assert.equal(g.getWageArrears().total,0);
    console.log('Cleared',owed,'GT in back wages before borrowing.');
  }
  // Keep a 3,000 GT hiring and fuel reserve at Hollow Drift. With only the
  // deposit in hand the available contracts may need more fit hands.
  const deposit=action==='buy'?27000:action==='rent'?3600:5400;
  const target=historical?(action==='rent'?0:deposit):deposit+3000;
  while (g.brokerView().funds < target) {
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

// Replay the two actual day-455 strandings. Keep the v3.7.15 policy
// until the comparison point. Money, crew, damage and fuel all emerge in play.
function replayStranding(start,seed) {
  const previous = new AutoplayBot({snapshot:start.toSave(),seed,style:'careful',portWork:false});
  assert.deepEqual(previous.run(365).invariantFailures,[]);
  let g = restore(previous.session);
  assert.equal(g.day,455);
  assert.equal(g.company.cash,seed===1 ? -16613 : -4794);
  assert.equal(g.flagshipHeld(),false);
  assert.equal(g.activeCrew().length,1);
  const registry = g.ship.registry;
  const before = g.stats.missionsSucceeded;
  while (g.brokerView().plan.left<1500) {
    assert.ok(g.day<560);
    ok(g.careerAction('sign',g.brokerView().offers[0].firm));
    g = restore(g);
    ok(g.careerAction('finish'));
    if (g.pendingReport) g.dismissReport();
    ok(g.careerAction('deposit'));
  }
  console.log('Ready to spend', seed,g.day,g.comeback.portJobs,'outside voyages',g.company.cash,'GT');
  ok(g.debtAction('wages'));
  if (g.getDebtRecovery().active) ok(g.debtAction('settle'));
  ok(g.careerAction('patch'));
  ok(g.careerAction('stock'));
  ok(g.careerAction('hire',g.brokerView().plan.hires[0].person.name));
  g.advanceDay();
  g = restore(g);
  assert.equal(g.ship.integrity,55);
  assert.equal(g.ship.registry,registry);
  if (seed===1) ok(g.hireCrew(0)); // The freight job needs three people.
  const contract = g.contractBoard.contracts.find(c=>c.type==='Freight' && !g.getContractQuote(c).blocker);
  assert.ok(contract);
  console.log('Launch',g.day,g.company.cash,'GT',g.ship.fuel,'fuel',g.activeCrew().length,'fit',contract.id);
  ok(g.acceptContract(contract.id));
  g = restore(g);
  while (g.ship.activeContract && g.day<530) {
    if (g.pendingEvent) {
      const answer = {'wp-pirates':2,'wp-patrol':0,'rush-bonus':1,'wp-salvage':1}[g.pendingEvent.id];
      assert.ok(Number.isInteger(answer),g.pendingEvent.id);
      g.chooseEventOption(answer);
    } else {
      assert.ok(g.canAdvance());
      g.advanceDay();
    }
  }
  assert.equal(g.stats.missionsSucceeded,before+1);
  assert.equal(g.ship.registry,registry);
  assert.equal(g.getWageArrears().total,0);
  assert.ok(g.company.cash>0);
  console.log('Delivered',g.day,g.currentSystem.name,g.company.cash,'GT');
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
if(!historical)process.exit(0);

// Same fresh career, before making any recovery decision. This branch pays
// two salaries, finances a Turnstone, misses three bills and reaches customs.
// Preserve the historical v3.7.15 choices up to impoundment.
const trail = new AutoplayBot({snapshot:reload().toSave(),seed:3,style:'careful',portWork:false});
assert.deepEqual(trail.run(47).invariantFailures,[]);
const stopped = trail.session;
assert.ok(stopped.flagshipHeld() && stopped.company.cash < 0);
console.log('Impounded',stopped.day,stopped.currentSystem.name,stopped.company.cash,
  'GT, cure',stopped.getDebtRecovery().cure,'GT, wage claims',stopped.getWageArrears().total,'GT');
const restore = g => GameSession.fromSave(JSON.parse(JSON.stringify(g.toSave())));
const ok = result => assert.ok(result.ok,result.message);
for (const giveUp of [false,true]) {
  let g = restore(stopped);
  const initial = g.ship.registry;
  if (giveUp) {
    const quote = g.getFlagshipSurrenderQuote();
    ok(g.debtAction('surrender','flagship'));
    g = restore(g);
    assert.equal(g.loan.balance,stopped.loan.balance-quote.toLender);
  }
  for (let n=0;n<4;n++) {
    ok(g.careerAction('sign',g.brokerView().offers[0].firm));
    g = restore(g);
    ok(g.careerAction('finish'));
    assert.equal(g.comeback.job,null);
    assert.equal(g.flagshipHeld(),!giveUp);
    console.log(g.day, 'cash',g.company.cash,'savings',g.comeback.savings,
      'after reinstatement', g.brokerView().funds-g.getDebtRecovery().cure);
  }
  if (!giveUp) ok(g.careerAction('release'));
  ok(g.careerAction('deposit'));
  ok(g.debtAction('wages'));
  if (giveUp) {
    ok(g.debtAction('settle'));
    ok(g.careerAction('rent'));
  }
  g = restore(g);
  assert.equal(g.getWageArrears().total,0);
  assert.equal(g.getDebtRecovery().active,false);
  assert.equal(g.ship.registry!==initial,giveUp);
  assert.equal(!!g.comeback.lease,giveUp);
  ok(g.hireCrew(0));
  if (!giveUp) ok(g.refuel(20));
  const job = g.contractBoard.contracts.find(c=>!g.getContractQuote(c).blocker);
  assert.ok(job);
  console.log(g.ship.name,g.day,'cash before launch',g.company.cash,'loan',g.loan.balance,job.id,job.type);
  ok(g.acceptContract(job.id));
  assert.ok(restore(g).ship.travelPlan);
  // Start both options on the same continuation seeds for comparison.
  if (!giveUp && process.argv.includes('--stranded')) for (const seed of [1,4]) replayStranding(g,seed);
  const outcomes = [];
  for (const seed of process.argv.includes('--matrix') ? [1,2,3,4,5] : [3]) {
    const follow = new AutoplayBot({snapshot:g.toSave(),seed,style:'careful'});
    const a = follow.session;
    const r = follow.run(365);
    assert.deepEqual(r.invariantFailures,[]);
    outcomes.push({seed, day:a.day, status:a.endReason ?? a.status, cash:a.company.cash,
      loan:a.loan.balance, successes:a.stats.missionsSucceeded-g.stats.missionsSucceeded, portJobs:a.comeback.portJobs,
      heldPostings:a.comeback.heldJobs-g.comeback.heldJobs, renting:!!a.comeback.lease,
      registry:a.ship.registry, held:a.flagshipHeld(), fit:a.activeCrew().length, needed:a.ship.minCrew});
  }
  console.table(outcomes);
}
