// Usage: node tools/run-tests.mjs   (or: npm test)
// Regression tests for the engine. No dependencies, no browser needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import GameSession from '../src/engine/GameSession.js';
import RNG from '../src/engine/RNG.js';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import { startEvent } from '../src/engine/EventDirector.js';
import { amortizedWeeklyPayment } from '../src/engine/Loan.js';
import { EVENTS } from '../src/data/events.js';
import { generateCompanionCandidates } from '../src/data/companionTemplates.js';
import { DIFFICULTIES, MODULES } from '../src/data/rules.js';
import { newTestGame } from './helpers.mjs';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const strip = (save) => ({ ...save, savedAt: null });
const firstAcceptable = (g) => g.contractBoard.contracts.find((c) => !g.getContractBlocker(c));
const roundTrip = (g) => GameSession.fromSave(JSON.parse(JSON.stringify(g.toSave())));

// Advances n days, answering any event with its first available option.
function play(g, days) {
  const target = g.day + days;
  let guard = 0;
  while (g.day < target && g.status !== 'lost' && guard++ < days * 5) {
    if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason));
    else if (g.status === 'won') g.continueFreePlay();
    else g.advanceDay();
  }
}

// ------------------------------------------------------------ save / load
test('save → load → save round-trips exactly', () => {
  const g = newTestGame();
  g.hireCrew(0);
  play(g, 12);
  assert.deepEqual(strip(roundTrip(g).toSave()), strip(g.toSave()));
});

test('a loaded game continues identically to the original (RNG state saved)', () => {
  const g = newTestGame({ seed: 77 });
  play(g, 5);
  const copy = roundTrip(g);
  for (const s of [g, copy]) {
    const c = firstAcceptable(s);
    if (c) s.acceptContract(c.id);
    play(s, 40);
  }
  assert.deepEqual(strip(copy.toSave()), strip(g.toSave()));
});

test('a pending event survives a save/load and can still be answered', () => {
  const g = newTestGame();
  startEvent(g, 'crew-dispute');
  const loaded = roundTrip(g);
  assert.equal(loaded.pendingEvent.id, 'crew-dispute');
  assert.equal(loaded.advanceDay(), g.day, 'calendar must stay paused');
  assert.equal(loaded.chooseEventOption(0).ok, true);
  assert.equal(loaded.pendingEvent, null);
});

test('captain link survives a save/load', () => {
  const g = newTestGame();
  g.assignCaptain(1);
  const loaded = roundTrip(g);
  assert.equal(loaded.ship.captain, loaded.company.crew[1]);
  assert.equal(loaded.ship.captain.isCaptain, true);
});

test('mid-voyage save keeps the voyage and contract', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  assert.ok(c, 'expected an acceptable contract on day 1');
  g.acceptContract(c.id);
  g.advanceDay();
  const loaded = roundTrip(g);
  assert.deepEqual(loaded.ship.travelPlan, g.ship.travelPlan);
  assert.equal(loaded.ship.activeContract.id, c.id);
});

test('bad saves are rejected with a clear error', () => {
  assert.throws(() => GameSession.fromSave(null), /empty/);
  assert.throws(() => GameSession.fromSave({ saveVersion: 1 }), /Unsupported save version/);
  assert.throws(() => GameSession.fromSave({ saveVersion: 3, day: 1 }), /missing required field/);
});

test('a v1.1 save migrates: same day, cash and voyage, plus a loan and reputation', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/save-v1.1.json', import.meta.url), 'utf8'));
  const g = GameSession.fromSave(old);
  assert.equal(g.day, old.day);
  assert.equal(g.company.cash, old.company.cash);
  assert.deepEqual(g.ship.travelPlan, old.ships[0].travelPlan);
  assert.ok(g.loan.balance > 0);
  assert.equal(g.difficulty, 'normal');
  assert.equal(g.company.crew.filter((c) => c.isFounder).length, 1);
  play(g, 30);
  assert.equal(strip(roundTrip(g).toSave()).saveVersion, 3);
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

// ------------------------------------------------------------ difficulty
test('difficulty sets starting cash, loan size and interest', () => {
  const easy = newTestGame({ difficulty: 'easy' });
  const hard = newTestGame({ difficulty: 'hard' });
  assert.equal(easy.company.cash, DIFFICULTIES.easy.startCash);
  assert.equal(hard.company.cash, DIFFICULTIES.hard.startCash);
  assert.ok(hard.loan.principal > easy.loan.principal);
  assert.ok(hard.loan.weeklyPayment > easy.loan.weeklyPayment);
});

// ------------------------------------------------------------------ loan
test('amortized payments pay a loan off in exactly its term', () => {
  const principal = 100000;
  const apr = 0.08;
  const pay = amortizedWeeklyPayment(principal, apr, 104);
  let balance = principal;
  let weeks = 0;
  while (balance > 0 && weeks < 200) { balance = balance * (1 + apr / 52) - pay; weeks += 1; }
  assert.equal(weeks, 104);
});

test('weekly loan payments come out of cash on the due day', () => {
  const g = newTestGame();
  g.company.crew.forEach((c) => { c.wage = 0; });
  const due = g.loan.nextDueDay;
  const balance = g.loan.balance;
  while (g.day < due) { g.advanceDay(); if (g.pendingEvent) g.chooseEventOption(0); }
  assert.equal(g.loan.paymentsMade, 1);
  assert.ok(g.loan.balance < balance);
  assert.equal(g.loan.nextDueDay, due + 7);
});

test('missed payments add strikes, and hitting the limit repossesses the ship', () => {
  const g = newTestGame();
  const limit = DIFFICULTIES.normal.strikeLimit;
  for (let i = 0; i < limit; i += 1) {
    g.company.cash = 0;
    g.day = g.loan.nextDueDay - 1;
    g.pendingEvent = null;
    g.advanceDay();
  }
  assert.equal(g.loan.strikes, limit);
  assert.equal(g.status, 'lost');
  assert.equal(g.endReason, 'repossessed');
  assert.equal(g.advanceDay(), g.day, 'a lost game does not advance');
  assert.equal(g.refuel().ok, false);
});

test('paying the loan off wins the game, and free play continues', () => {
  const g = newTestGame();
  g.company.cash = g.loan.balance + 50000;
  assert.equal(g.payLoanExtra(g.loan.balance).ok, true);
  assert.equal(g.status, 'won');
  assert.equal(g.loan.paidOffDay, g.day);
  const career = g.getCareer();
  assert.ok(career.lines.some((l) => /paid off/.test(l.label)));
  g.continueFreePlay();
  assert.equal(g.status, 'freeplay');
  const day = g.day;
  play(g, 3);
  assert.ok(g.day > day);
});

test('a week past the overdraft limit closes the company', () => {
  const g = newTestGame();
  g.loan.nextDueDay = 9999;
  g.company.cash = -DIFFICULTIES.normal.creditLimit - 50000;
  play(g, 10);
  assert.equal(g.status, 'lost');
  assert.equal(g.endReason, 'bankrupt');
});

// ---------------------------------------------------------------- events
test('every event can be started and every enabled option resolved', () => {
  for (const event of EVENTS) {
    for (let i = 0; i < event.options.length; i += 1) {
      const g = newTestGame({ seed: 50 + i });
      if (event.context === 'transit') { g.acceptContract(firstAcceptable(g).id); }
      g.company.cash = 20000;
      startEvent(g, event.id);
      const view = g.pendingEvent.options[i];
      assert.ok(view.label, `${event.id} option ${i} has no label`);
      if (view.disabledReason) continue;
      const r = g.chooseEventOption(i);
      assert.equal(r.ok, true, `${event.id} option ${i}: ${r.message}`);
      assert.ok(typeof r.message === 'string' && r.message.length > 0, `${event.id} option ${i}: empty result text`);
      assert.equal(g.pendingEvent, null);
      assert.equal(g.ship.compartments.hull, g.ship.integrity);
      assert.ok(Number.isFinite(g.company.cash));
    }
  }
});

test('a pending event blocks actions until it is answered', () => {
  const g = newTestGame();
  startEvent(g, 'family-news');
  assert.equal(g.refuel().ok, false);
  assert.equal(g.acceptContract(g.contractBoard.contracts[0].id).ok, false);
  g.chooseEventOption(0);
  assert.equal(g.pendingEvent, null);
});

test('events fire during a long voyage', () => {
  let fired = 0;
  for (let seed = 1; seed <= 6; seed += 1) {
    const g = newTestGame({ seed });
    g.loan.nextDueDay = 9999;
    for (let d = 0; d < 60; d += 1) {
      if (!g.ship.travelPlan) g.travel(g.currentSystem.connectedSystems[0]);
      g.ship.fuel = 90;
      g.advanceDay();
      if (g.pendingEvent) { fired += 1; g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason)); }
    }
  }
  assert.ok(fired >= 6, `only ${fired} events in 360 days`);
});

// ---------------------------------------------------------------- damage
test('contract failure damages the hull once, and integrity mirrors the hull', () => {
  const g = newTestGame();
  g.ship.activeContract = { id: 'T', type: 'Freight', destination: g.ship.location, payout: 1000, durationDays: 1, risk: 50, advance: 200 };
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
test('accepting a contract pays a deposit and launches a voyage', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  const cash = g.company.cash;
  g.acceptContract(c.id);
  assert.ok(g.ship.activeContract.advance > 0);
  assert.equal(g.company.cash, cash + g.ship.activeContract.advance);
  assert.equal(g.ship.travelPlan.totalDays, g.getVoyageDays(c.durationDays));
  assert.equal(g.ship.travelPlan.to, c.destination);
  play(g, g.ship.travelPlan.totalDays + 6);
  assert.equal(g.ship.activeContract, null);
  assert.equal(g.ship.location, c.destination);
  assert.match(g.ship.historyLog[0], /resolved as/);
});

test('success pays the posted rate minus the deposit already received', () => {
  const g = newTestGame();
  const c = firstAcceptable(g);
  g.acceptContract(c.id);
  const contract = g.ship.activeContract;
  const expected = Math.round(g.getContractPayout(contract) * g.ship.getOperationModeModifiers().payoutMultiplier) - contract.advance;
  const cash = g.company.cash;
  g.resolveContract('SUCCESS');
  if (!/haul/.test(g.company.eventLog[0])) assert.equal(g.company.cash - cash, expected);
});

test('HIGH mode shortens voyages and LOW mode lengthens them', () => {
  const g = newTestGame();
  const c = g.contractBoard.contracts.filter((x) => !g.getContractBlocker(x)).sort((a, b) => b.durationDays - a.durationDays)[0];
  const normal = g.getVoyageDays(c.durationDays);
  g.setShipMode('HIGH');
  const high = g.getVoyageDays(c.durationDays);
  g.setShipMode('LOW');
  const low = g.getVoyageDays(c.durationDays);
  assert.ok(high <= normal && normal <= low, `${high} / ${normal} / ${low}`);
  assert.ok(g.getDailyFuelBurn() <= g.ship.dailyFuelConsumption);
});

test('ships burn fuel every day in transit', () => {
  const g = newTestGame();
  g.travel(g.currentSystem.connectedSystems[0]);
  const fuel = g.ship.fuel;
  g.advanceDay();
  if (!g.pendingEvent) assert.equal(fuel - g.ship.fuel, g.getDailyFuelBurn());
});

test('contracts check ship systems (Escort needs a working weapons bay)', () => {
  const g = newTestGame();
  const escort = { id: 'E', type: 'Escort', origin: g.ship.location, destination: g.currentSystem.connectedSystems[0], payout: 5000, durationDays: 3, risk: 40, requiredCrewMinimum: 2, requires: { weaponsBay: 50 } };
  g.ship.compartments.weaponsBay = 30;
  assert.match(g.getContractBlocker(escort), /weapons bay/);
  g.ship.compartments.weaponsBay = 80;
  assert.equal(g.getContractBlocker(escort), null);
});

test('the deciding skill changes the odds (navigation decides surveys)', () => {
  const g = newTestGame();
  const survey = { id: 'S', type: 'Survey', origin: g.ship.location, destination: g.currentSystem.connectedSystems[0], payout: 5000, durationDays: 3, risk: 40, requiredCrewMinimum: 2, requires: {} };
  g.company.crew.forEach((c) => { c.attributes.navigation = 30; });
  const low = g.getSuccessChance(survey);
  g.company.crew.forEach((c) => { c.attributes.navigation = 90; });
  assert.ok(g.getSuccessChance(survey) > low + 15);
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
  play(g, 5);
  assert.ok(g.contractBoard.contracts.length > 0);
  g.contractBoard.contracts.forEach((c) => assert.equal(c.origin, g.ship.location));
});

// ---------------------------------------------------------------- modules
test('modules install only at a yard, use a slot, and change the numbers', () => {
  const g = newTestGame();
  g.company.cash = 100000;
  assert.ok(g.currentSystem.yard, 'New Canaan should have a yard');
  const fuelCap = g.getFuelCapacity();
  assert.equal(g.buyModule('extended-tanks').ok, true);
  assert.equal(g.getFuelCapacity(), fuelCap + MODULES['extended-tanks'].effects.fuelCap);
  assert.equal(g.buyModule('extended-tanks').ok, false, 'no duplicates');
  const contract = firstAcceptable(g);
  const before = g.getContractPayout({ ...contract, type: 'Freight' });
  g.buyModule('cargo-pods');
  assert.ok(g.getContractPayout({ ...contract, type: 'Freight' }) > before, 'cargo pods raise freight pay');
  while ((g.ship.modules.length) < g.ship.utilitySlots) g.buyModule(Object.keys(MODULES).find((id) => !g.hasModule(id)));
  assert.match(g.getModuleBlocker(Object.keys(MODULES).find((id) => !g.hasModule(id))), /slots/);
  g.ship.location = 'hollow-drift';
  g.ship.modules = [];
  assert.match(g.getModuleBlocker('armor-plating'), /shipyard/);
});

test('ship quirks and command style feed the modifiers', () => {
  const freighter = newTestGame({ shipId: 'old-freighter' });
  assert.ok(freighter.mod('wearMult') > 1, 'Maintenance hungry');
  const cutter = newTestGame({ shipId: 'old-cutter', commandStyle: 'Defensive' });
  assert.ok(cutter.mod('damageMult') > 1 * 0.85 * 0.99, 'Fragile frame vs Defensive');
  assert.ok(cutter.mod('success_Survey') >= 6);
});

// -------------------------------------------------------------------- crew
test('injured crew are off duty and heal over time', () => {
  const g = newTestGame();
  g.loan.nextDueDay = 9999;
  const c = g.company.crew[1];
  g.injureCrew(c, 3);
  assert.equal(c.isFit, false);
  assert.ok(!g.activeCrew().includes(c));
  play(g, 4);
  assert.equal(c.isFit, true);
});

test('the founder never quits, cannot be fired, and retakes command', () => {
  const g = newTestGame();
  const founder = g.founder;
  founder.morale = 0;
  assert.equal(founder.shouldQuit(g.rng), false);
  assert.equal(g.dismissCrew(g.company.crew.indexOf(founder)).ok, false);
  g.assignCaptain(1);
  const cash = g.company.cash;
  const wage = g.company.crew[1].wage;
  g.dismissCrew(1);
  assert.equal(g.company.cash, cash - wage * 3, 'three days severance');
  assert.equal(g.ship.captain, founder);
});

test('hiring is blocked when every bunk is taken', () => {
  const g = newTestGame({ shipId: 'old-cutter' });
  g.company.cash = 100000;
  while (g.company.crew.length < g.ship.maxCrew) g.company.crew.push(g.crewGenerator.generateCandidate());
  assert.equal(g.hireCrew(0).ok, false);
});

// ---------------------------------------------------------------- quarters
test('a quarterly report is produced every 90 days', () => {
  const g = newTestGame();
  g.company.cash = 900000;
  play(g, 91);
  assert.ok(g.pendingReport, 'expected a report');
  assert.equal(g.pendingReport.quarter, 1);
  assert.ok(g.pendingReport.expenses > 0);
  g.dismissReport();
  assert.equal(g.pendingReport, null);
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

test('365-day bot runs: no invariant failures, and careful play mostly survives', () => {
  let survived = 0;
  let total = 0;
  for (const shipId of ['old-freighter', 'old-corvette', 'old-cutter']) {
    for (let i = 0; i < 3; i += 1) {
      const r = new AutoplayBot({ snapshot: newTestGame({ seed: 200 + i, shipId }).toSave(), seed: 900 + i }).run(365);
      total += 1;
      assert.equal(r.invariantFailures.length, 0, `${shipId}#${i}: ${r.stopReason}`);
      if (r.stopReason === 'COMPLETED') {
        survived += 1;
        assert.ok(r.totalMissionsCompleted > 20, `${shipId}#${i}: only ${r.totalMissionsCompleted} missions`);
      }
    }
  }
  assert.ok(survived >= Math.ceil(total * 2 / 3), `only ${survived}/${total} careful runs survived a year`);
});

test('reckless play is punished: lower scores than careful play', () => {
  let careful = 0;
  let reckless = 0;
  for (let i = 0; i < 4; i += 1) {
    const snap = newTestGame({ seed: 300 + i, shipId: 'old-corvette' }).toSave();
    careful += new AutoplayBot({ snapshot: snap, seed: 40 + i }).run(400).score;
    reckless += new AutoplayBot({ snapshot: snap, seed: 40 + i, style: 'reckless' }).run(400).score;
  }
  assert.ok(careful > reckless, `careful ${careful} vs reckless ${reckless}`);
});

let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  ✗ ${name}\n      ${(error.stack ?? error.message).split('\n').slice(0, 4).join('\n      ')}`);
  }
}
console.log(`\n${tests.length - failed}/${tests.length} passed`);
process.exit(failed ? 1 : 0);
