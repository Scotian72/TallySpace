// Match fresh careers on campaign and player seed. The loadout arm pays
// for the kit before the opening recovery. Both arms use ordinary actions.
import { newDerelictGame } from './helpers.mjs';
import Bot from '../src/testing/AutoplayBot.js';
import Game from '../src/engine/GameSession.js';

const count = Number(process.argv[2] ?? 10);
const policies = { mixed:['command','slate'], survey:['navigation','sextant'], recovery:['engineering','meter'], outlaw:['tactical','sight'] };
for (let i=0;i<count;i++) {
  for (const [workPolicy,[skill,kit]] of Object.entries(policies)) {
    if (process.argv.length > 3 && !process.argv.slice(3).includes(workPolicy)) continue;
    for (const equipped of [false,true]) {
      const seed = 78001+i;
      const game = newDerelictGame({tiered:true,pacing:'long',archetypeId:'dockside-engineer',
        seed, friend:{ name:'Ari North', specialty:'engineer', pronouns:'she' }});
      if (equipped) {
        for (const [action,id] of [['focus',skill],['buy',kit],['issue',kit]]) {
          const result=game.fieldAction(action,id);
          if(!result.ok) throw Error(result.message);
        }
      }
      const bot = new Bot({ snapshot:game.toSave(), seed:seed+10000, style:'careful', workPolicy });
      const r = bot.run(365);
      const s = Game.fromSave(bot.session.toSave());
      const healthy = s.day >= 366 && s.company.cash >= 0 && !r.wageArrears && !r.loanInDefault && s.activeCrew().length >= s.ship.minCrew;
      const level = s.founder?.level;
      const record = s.getCareer().record.filter(row=>row.count).map(row=>[row.id,row.count,row.level]);
      console.log(JSON.stringify({seed,workPolicy,equipped,day:s.day,healthy,cash:s.company.cash,stage:s.derelict.status,
        worth:s.getCareer().netWorth.total, ships:s.fleet.length+1, fines:s.stats.fines??0, heat:s.heat, status:s.status,reason:s.endReason,level,record,wearing:s.founder?.equipment?.kit,issues:r.invariantFailures.length,jobs:r.kinds}));
    }
  }
}