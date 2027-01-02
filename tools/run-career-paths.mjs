// Compare matched new saves. Restricts contract selection only. Incidental trade, travel and rescue remain enabled.
import { newDerelictGame } from './helpers.mjs';
import Bot from '../src/testing/AutoplayBot.js';
import Game from '../src/engine/GameSession.js';

const count = Number(process.argv[2] || 5);
for (let i = 0; i < count; i++) {
  for (const workPolicy of process.argv.slice(3).length ? process.argv.slice(3) : ['public','mixed','survey','recovery','outlaw']) {
    const seed = 78001 + i;
    const game = newDerelictGame({ tiered: true, pacing: 'long', archetypeId: 'dockside-engineer',
      difficulty: 'normal', seed, friend: { name: 'Ari North', specialty: 'engineer', pronouns: 'she' } });
    const policy = ['no-bounty','civilian'].includes(workPolicy) ? 'mixed' : workPolicy === 'runner' ? 'outlaw' : workPolicy;
    const bot = new Bot({ snapshot: game.toSave(), seed: seed + 10000, style: 'careful', workPolicy: policy });
    if (workPolicy === 'no-bounty') bot.excludeContracts = ['Bounty Hunt'];
    if (workPolicy === 'civilian') bot.excludeContracts = ['Bounty Hunt','Escort','Piracy','Smuggling'];
    if (workPolicy === 'runner') bot.selectiveRaids = true;
    const s = bot.session;
    const r = bot.run(365);
    Game.fromSave(s.toSave());
    console.log(JSON.stringify({ workPolicy, seed, day: s.day, stop: r.stopReason, cash: r.finalCash,
      healthy: s.day >= 366 && s.company.cash >= 0 && !r.wageArrears && !r.loanInDefault && s.activeCrew().length >= s.ship.minCrew,
      arrears: r.wageArrears, hull: s.derelict.status, issues: r.invariantFailures.length, jobs: r.kinds, heat: s.heat }));
  }
}
