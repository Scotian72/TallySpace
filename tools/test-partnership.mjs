// The same fresh career forks at the first staffed port after recovery
// where the operator can actually pay a negotiated settlement.
import Bot from '../src/testing/AutoplayBot.js';
import {newDerelictGame} from './helpers.mjs';
import Game from '../src/engine/GameSession.js';
import {proposal} from '../src/engine/Partnership.js';
for(const seed of [123,129,142,311,741,994]){
  const start=newDerelictGame({pacing:'long',tiered:true,seed,friend:{name:'Ari Green',origin:'sister',specialty:'engineer'}});
  const bot=new Bot({snapshot:start.toSave(),seed});
  const s=bot.session;
  let fork,lastReason='No clear meeting at port';
  for(let i=0;i<260&&s.status!=='lost';i++){
    const r=bot.run(1);
    if(r.invariantFailures.length)throw Error(r.invariantFailures[0].reasons.join(','));
    if(s.derelict?.status!=='rescued'||s.ship.travelPlan||s.guard()||s.ship.activeContract)continue;
    const q=proposal(s,'cash');
    if(!q||q.blocker){lastReason=q?.blocker??'Partner unavailable';continue;}
    fork=JSON.stringify(s.toSave());break;
  }
  if(!fork){console.log(seed,'no fork',s.status,s.day,s.ship.name,s.company.cash,lastReason);continue;}
  for(const mode of ['keep','cash','note','partial']){
    const g=Game.fromSave(JSON.parse(fork));
    const opening=g.company.cash;
    if(mode!=='keep'){
      const r=g.boardAction('preview',mode+'|0|');
      if(!r.ok)throw Error(r.message);
      const t=g.boardAction('sign',g.board.deal.token);
      if(!t.ok)throw Error(t.message);
    }
    const after=g.company.cash;
    const run=new Bot({snapshot:g.toSave(),seed});
    const result=run.run(365);
    if(result.invariantFailures.length)throw Error(result.invariantFailures[0].reasons.join(','));
    const h=run.session;
    console.log(seed,s.day,s.ship.name,mode,opening,after,result.daysCompleted,h.company.cash,Math.ceil(h.loan.balance),h.board.note?.balance??0,h.status,h.endReason??'');
  }
}