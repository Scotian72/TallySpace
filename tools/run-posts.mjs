// Paired test of a funded fleet, independent of the fresh career benchmark.
import assert from 'node:assert/strict';
import { newFleetCommandGame } from './helpers.mjs';

function tick(game) {
  const day = game.day;
  for (let i = 0; i < 24 && day === game.day; i++) {
    if (game.pendingEvent) game.chooseEventOption(game.pendingEvent.options.findIndex(o => !o.disabledReason));
    else if (game.pendingCombat) game.combatRound('run');
    else if (game.pendingFleetCall) game.chooseFleetCallOption(game.pendingFleetCall.recommended);
    else if (game.status === 'won') game.continueFreePlay();
    else game.advanceDay();
  }
  assert.equal(game.day, day + 1, 'Calendar held by an unresolved choice');
}

function campaign(seed, pause) {
  const g = newFleetCommandGame({ seed, shipCount: 4, hulls: ['warden', 'warden', 'mule'] });
  g.ship.location = 'hollow-drift';
  g.loan.balance = 0;
  const order = (...args) => assert.ok(g.fleetCommandAction(...args).ok);
  order('create', 'Spare Wake');
  const [group] = g.fleetCommand.groups;
  for (const [i, entry] of g.fleet.entries()) {
    entry.ship.location = g.ship.location;
    order('assign', entry.id, group.id);
    order('order', group.id, 'role', i === 2 ? 'cargo' : 'strike', entry.id);
  }
  order('order', group.id, 'duty', 'raid');
  const before = g.company.cash;
  assert.ok(g.postOrder('build').ok);
  while (g.day < g.outlawPost.opens) tick(g);
  assert.ok(g.postOrder(group.id).ok);
  for (let day = 0; day < 45; day++) {
    tick(g);
    const post = g.outlawPost;
    if (pause && !post.closed && post.sweep && post.group) assert.ok(g.postOrder('pause').ok);
  }
  const { p, running } = g.getOutlawPost();
  return { seed, pause, day: g.day, lost: p.closed, raids: p.runs, gross: p.income,
    attributed: p.income - p.spent - running, cashChange: g.company.cash - before };
}

for (let seed = 1235; seed < 1245; seed++) {
  for (const pause of [false, true]) console.log(JSON.stringify(campaign(seed, pause)));
}
