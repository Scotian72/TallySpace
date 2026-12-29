// node tools/compare-watches.mjs <career-end.save> [...more saves]
// Both experiments start from the same snapshot. Neither advances the source.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import Bot from '../src/testing/AutoplayBot.js';
import Game from '../src/engine/GameSession.js';

const files=process.argv.slice(2);
if (!files.length) throw Error('Supply at least one career snapshot.');
console.log('sample,day,role,ask_days,independent_days,ask_cash_delta,independent_cash_delta,interrupt');
for (const [index,path] of files.entries()) {
  const snapshot=JSON.parse(fs.readFileSync(path,'utf8'));
  const id=Number(path.match(/(\d+)-end\.save$/)?.[1] ?? index);
  const bot=new Bot({snapshot,seed:50000+id,style:'careful'});
  const s=bot.session, base=bot.takeActions.bind(bot);
  let count=0,previous=0;
  bot.takeActions=()=>{
    if (count<5 && s.day>previous+6 && !s.ship.travelPlan && !s.guard()) {
      const role=['freight','survey','security'].find(r=>!s.watchQuote(r).issue);
      if (role) {
        count++;
        previous=s.day;
        const run=(mode,opportunities)=>{
          const t=Game.fromSave(s.toSave());
          t.setWatchOrder('mode',mode);
          t.setWatchOrder('opportunities',opportunities);
          t.runSchedule(90,role);
          assert.ok(t.day-s.day<=90);
          return t;
        };
        const manual=run('ask','pause'), delegated=run('independent','pass');
        console.log([index,s.day,role,manual.day-s.day,delegated.day-s.day,
          manual.company.cash-s.company.cash,delegated.company.cash-s.company.cash,
          delegated.pendingEvent?.id ?? (delegated.pendingCombat?'contact':'')].join(','));
      }
    }
    return base();
  };
  bot.run(60);
}
