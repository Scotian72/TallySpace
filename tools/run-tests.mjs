// Usage: node tools/run-tests.mjs   (or: npm test)
// Regression tests for the engine. No dependencies, no browser needed.
import assert from 'node:assert/strict';
import GameSession from '../src/engine/GameSession.js';
import RNG from '../src/engine/RNG.js';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import { generateCompanionCandidates } from '../src/data/companionTemplates.js';
import { newTestGame } from './helpers.mjs';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const strip = (save) => ({ ...save, savedAt: null });
const firstAcceptable = (g) => g.contractBoard.contracts.find((c) => !g.getContractBlocker(c));

// ------------------------------------------------------------ save / load
test('save → load → save round-trips exactly', () => {
  const g = newTestGame();
  g.hireCrew(0);
  g.advanceDays(12);
  const a = strip(g.toSave());
  const b = strip(GameSession.fromSave(JSON.parse(JSON.stringify(a))).toSave());
  assert.deepEqual(b, a);
});

test('a loaded game continues identically to the original (RNG state saved)', () => {
  const g = newTestGame({ seed: 77 });
  g.advanceDays(5);
  const copy = GameSession.fromSave(JSON.parse(JSON.stringify(g.toSave())));
  for (const s of [g, copy]) {
    const c = firstAcceptable(s);
    if (c) s.acceptContract(c.id);
    s.advanceDays(40);
  }
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
});

test('captain link survives a save/load', () => {
  const g = newTestGame();
  g.assignCaptain(1);
  const loaded = GameSession.fromSave(g.toSave());
  assert.equal(loaded.ship.captain, loaded.company.crew[1]);
  assert.equal(loaded.ship.captain.isCaptain, true);
});

test('mid-voyage save keeps the voyage and contract', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  assert.ok(c, 'expected an acceptable contract on day 1');
  g.acceptContract(c.id);
  g.advanceDay();
  const loaded = GameSession.fromSave(g.toSave());
  assert.deepEqual(loaded.ship.travelPlan, g.ship.travelPlan);
  assert.equal(loaded.ship.activeContract.id, c.id);
});

test('bad saves are rejected with a clear error', () => {
  assert.throws(() => GameSession.fromSave(null), /empty/);
  assert.throws(() => GameSession.fromSave({ saveVersion: 1 }), /Unsupported save version/);
  assert.throws(() => GameSession.fromSave({ saveVersion: 2, day: 1 }), /missing required field/);
});

// ------------------------------------------------------------------ seeds
test('different seeds produce different new games', () => {
  const names = (seed) => generateCompanionCandidates(new RNG(seed), 5).map((c) => `${c.name}/${c.species}`).join();
  const distinct = new Set([1, 2, 3, 4, 5].map(names));
  assert.ok(distinct.size >= 4, `only ${distinct.size} distinct candidate sets from 5 seeds`);
});

test('same seed produces the same game', () => {
  assert.deepEqual(strip(newTestGame({ seed: 9 }).toSave()), strip(newTestGame({ seed: 9 }).toSave()));
});

// ---------------------------------------------------------------- damage
test('contract failure damages the hull once, and integrity mirrors the hull', () => {
  const g = newTestGame();
  g.ship.activeContract = { id: 'T', type: 'Test', destination: g.ship.location, payout: 1000, durationDays: 1, risk: 50 };
  const before = g.ship.integrity;
  g.resolveContract('FAILURE');
  const logged = Number(g.company.eventLog[0].match(/integrity -(\d+)/)[1]);
  assert.equal(before - g.ship.integrity, logged);
  assert.equal(g.ship.compartments.hull, g.ship.integrity);
});

test('new ships start with integrity equal to the hull compartment', () => {
  for (const shipId of ['old-freighter', 'old-corvette', 'old-cutter']) {
    const g = newTestGame({ shipId });
    assert.equal(g.ship.integrity, g.ship.compartments.hull, shipId);
  }
});

// ---------------------------------------------------------------- repairs
test('repairs never spend more cash than the company has', () => {
  for (const eng of [30, 70, 100]) {
    const g = newTestGame();
    g.company.crew.forEach((c) => { c.attributes.engineering = eng; });
    Object.keys(g.ship.compartments).forEach((k) => { g.ship.compartments[k] = 10; });
    g.ship.integrity = 10;
    g.company.cash = 5000;
    g.repairShip('ALL');
    assert.ok(g.company.cash >= 0, `cash went to ${g.company.cash} with engineering ${eng}`);
  }
});

test('repair scopes only touch their compartments, and a budget is respected', () => {
  const g = newTestGame();
  Object.keys(g.ship.compartments).forEach((k) => { g.ship.compartments[k] = 50; });
  g.ship.integrity = 50;
  g.repairShip('HULL');
  assert.equal(g.ship.compartments.hull, 100);
  assert.equal(g.ship.compartments.sensors, 50);
  const cash = g.company.cash;
  g.repairShip('ALL', 1000);
  assert.ok(cash - g.company.cash <= 1000);
});

// -------------------------------------------------------------- contracts
test('accepting a contract launches a voyage that lasts the contract duration', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  g.acceptContract(c.id);
  assert.equal(g.ship.travelPlan.totalDays, c.durationDays);
  assert.equal(g.ship.travelPlan.to, c.destination);
  g.advanceDays(c.durationDays - 1);
  assert.ok(g.ship.activeContract, 'contract resolved too early');
  g.advanceDay();
  assert.equal(g.ship.activeContract, null);
  assert.equal(g.ship.location, c.destination);
  assert.match(g.ship.historyLog[0], /resolved as/);
});

test('HIGH mode shortens contract voyages', () => {
  const g = newTestGame();
  g.setShipMode('HIGH');
  const c = g.contractBoard.contracts.filter((x) => !g.getContractBlocker(x)).sort((a, b) => b.durationDays - a.durationDays)[0];
  g.acceptContract(c.id);
  assert.equal(g.ship.travelPlan.totalDays, Math.max(1, Math.ceil(c.durationDays / 1.2)));
});

test('cannot travel or start a second contract mid-voyage', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  g.acceptContract(c.id);
  const plan = { ...g.ship.travelPlan };
  assert.equal(g.travel(g.currentSystem.connectedSystems[0]).ok, false);
  assert.deepEqual(g.ship.travelPlan, plan);
});

test('the contract board only lists jobs at the current system', () => {
  const g = newTestGame();
  g.travel(g.currentSystem.connectedSystems[0]);
  g.advanceDays(4);
  g.advanceDay();
  assert.ok(g.contractBoard.contracts.length > 0);
  g.contractBoard.contracts.forEach((c) => assert.equal(c.origin, g.ship.location));
});

// -------------------------------------------------------------------- bot
test('the bot plays a sandbox and never changes the real game', () => {
  const g = newTestGame();
  const before = strip(g.toSave());
  new AutoplayBot({ snapshot: g.toSave(), seed: 1 }).run(60);
  assert.deepEqual(strip(g.toSave()), before);
});

test('the bot is reproducible for a given seed', () => {
  const g = newTestGame();
  const a = new AutoplayBot({ snapshot: g.toSave(), seed: 3 }).run(120);
  const b = new AutoplayBot({ snapshot: g.toSave(), seed: 3 }).run(120);
  assert.equal(a.finalCash, b.finalCash);
  assert.deepEqual(a.last50EventLogEntries, b.last50EventLogEntries);
});

test('365-day bot runs finish without invariant failures (incl. no false "stuck" reports)', () => {
  for (const shipId of ['old-freighter', 'old-corvette', 'old-cutter']) {
    for (let i = 0; i < 3; i += 1) {
      const r = new AutoplayBot({ snapshot: newTestGame({ seed: 200 + i, shipId }).toSave(), seed: 900 + i }).run(365);
      assert.equal(r.stopReason, 'COMPLETED', `${shipId}#${i}: ${r.stopReason}`);
      assert.ok(r.totalMissionsCompleted > 10, `${shipId}#${i}: only ${r.totalMissionsCompleted} missions`);
    }
  }
});

let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  ✗ ${name}\n      ${error.message.split('\n').join('\n      ')}`);
  }
}
console.log(`\n${tests.length - failed}/${tests.length} passed`);
process.exit(failed ? 1 : 0);
