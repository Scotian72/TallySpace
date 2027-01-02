// Usage: node tools/run-specialist.mjs [days=90] [runsPerCareer=6] [style=careful|reckless] [difficulty=normal]
import { SPECIALIST_CAREERS } from '../src/data/specialistWork.js';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import { newSpecialistGame } from './helpers.mjs';

const [daysArg = '90', runsArg = '6', style = 'careful', difficulty = 'normal'] = process.argv.slice(2);
const days = Number(daysArg);
const runs = Number(runsArg);
if (!Number.isSafeInteger(days) || days < 1 || !Number.isSafeInteger(runs) || runs < 1
  || !['careful', 'reckless'].includes(style) || !['easy', 'normal', 'hard'].includes(difficulty)) {
  throw new Error('Use positive days and runs, careful or reckless, and easy, normal or hard.');
}

for (const [specialty, career] of Object.entries(SPECIALIST_CAREERS)) {
  const types = new Set(career.jobs.map(({ type }) => type));
  for (let index = 0; index < runs; index++) {
    const game = newSpecialistGame({ specialty, difficulty, seed: 1700 + index });
    const bot = new AutoplayBot({ snapshot: game.toSave(), seed: 7300 + index, style, exerciseSpecialty: specialty, trade: false });
    const result = bot.run(days);
    console.log(JSON.stringify({
      specialty, difficulty, style, seed: 1700 + index, days: result.daysCompleted, stop: result.stopReason,
      startCash: result.startCash, cash: result.finalCash, loan: result.loanBalance, defaults: result.defaults,
      openDefault: result.loanInDefault, arrears: result.wageArrears, integrity: result.finalIntegrity,
      kinds: result.kinds, full: result.commissions.completed, partial: result.missionsPartial,
      failed: result.commissions.failed, receipts: result.commissions.paid,
      surveyFixes: result.surveyFixes, invariantFailures: result.invariantFailures.length
    }));
    if (Object.keys(result.kinds).some((type) => !types.has(type)) || result.invariantFailures.length) process.exitCode = 1;
  }
}
