// Replay the long-campaign audit. Each run starts in a separate save.
import { newDerelictGame } from './helpers.mjs';
import { FRIEND_SPECIALTIES } from '../src/data/derelict.js';
import Bot from '../src/testing/AutoplayBot.js';

const specialties = Object.keys(FRIEND_SPECIALTIES);
const tally = {};

function replay(group, mode, seed, events, specialty) {
  const difficulty = mode === 'hard' ? 'hard' : 'normal';
  const start = newDerelictGame({
    tiered: true, pacing: 'long', archetypeId: 'dockside-engineer', difficulty, seed,
    friend: { name: 'Ari North', specialty, pronouns: 'she' }
  });
  if (mode === 'scrap') {
    for (const item of ['surveySuite', 'labStores']) {
      if (!start.sellDerelictSalvage(item).ok) throw Error('Failed to sell ' + item);
    }
    if (!start.stripDerelict().ok) throw Error('Failed to strip the hull');
  }
  const bot = new Bot({
    snapshot: start.toSave(), seed: events, ignoreWreck: mode === 'ignore',
    style: mode === 'reckless' ? 'reckless' : 'careful'
  });
  const result = bot.run(mode === 'hard' ? 100 : 365);
  const s = bot.session;
  const open = result.stopReason === 'COMPLETED';
  const healthy = open && result.finalCash > 0 && s.activeCrew().length >= s.ship.minCrew
    && !result.loanInDefault && !result.wageArrears;
  const key = group + ' ' + mode;
  const row = tally[key] ??= { starts: 0, rescued: 0, open: 0, healthy: 0, bought: 0, defaults: 0, issues: 0 };
  row.starts++;
  row.rescued += Number(s.derelict.status === 'rescued');
  row.open += Number(open);
  row.healthy += Number(healthy);
  row.bought += Number(result.fleetBought > 0);
  row.defaults += Number(result.loanInDefault);
  row.issues += result.invariantFailures.length;
  if (result.invariantFailures.length) process.exitCode = 1;
  console.log(JSON.stringify({ group, mode, seed, events, specialty, stop: result.stopReason,
    day: s.day, cash: result.finalCash, healthy, milestone: s.derelict.stableDay,
    arrears: result.wageArrears, default: result.loanInDefault, fit: s.activeCrew().length,
    min: s.ship.minCrew, purchased: result.fleetBought, issues: result.invariantFailures }));
}

for (const mode of ['normal', 'hard', 'ignore', 'reckless']) {
  for (let i = 0; i < 4; i++) {
    for (const specialty of specialties) replay('matched', mode, 3521 + i, 9123 + i, specialty);
  }
}
for (let i = 0; i < 12; i++) {
  for (const mode of ['normal', 'scrap', 'ignore']) {
    replay('additional', mode, 24111 + i, 31411 + i, specialties[i % specialties.length]);
  }
}
console.table(tally);
