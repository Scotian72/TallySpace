// Synthetic split after recovery. Only the lead-up uses a fresh start.
// Normalize cash, location and a single transfer-ready secondary vessel.
import Bot from '../src/testing/AutoplayBot.js';
import {newDerelictGame,newFleetCommandGame} from './helpers.mjs';
import {identifyCrew} from '../src/engine/CrewRelations.js';
import Game from '../src/engine/GameSession.js';
import {proposal} from '../src/engine/Partnership.js';
for(const seed of [123,129,142]){
  const start=newDerelictGame({pacing:'long',tiered:true,seed,friend:{name:'Ari Green',origin:'sister',specialty:'engineer'}});
  const bot=new Bot({snapshot:start.toSave(),seed});
  const s=bot.session;
  let save;
  for(let i=0;i<270&&s.status!=='lost';i++){
    const result=bot.run(1);
    if(result.invariantFailures.length)throw Error(result.invariantFailures[0].reasons.join(','));
    if(s.derelict?.status!=='rescued'||s.day<140||s.ship.travelPlan||s.guard()||s.ship.activeContract||
      s.loan.balance||s.fleet.length||s.company.crew.length+3>s.ship.maxCrew)continue;
    save=JSON.stringify(s.toSave());break;
  }
  if(!save){console.log(seed,'No suitable staging point');continue;}
  for(const mode of ['keep','split','walk','force','retained']){
    const g=Game.fromSave(JSON.parse(save));
    g.ship.location='new-canaan';
    g.company.cash=500000;
    g.fleet=newFleetCommandGame({shipCount:2,seed}).fleet;
    g.fleetNextId=2;
    const e=g.fleet[0];
    if(['force','walk','retained'].includes(mode)){
      for(const c of e.crew){
        const i=identifyCrew(g,c);
        c.loyalty=15;c.morale=20;
        for(const k of [1,2])g.crewRelations.pairs[k+':'+i]={a:k,b:i,affinity:k===2?12:-12,
          names:[g.company.crew[k-1].name,c.name],day:1,moment:'Shipmates'};
      }
    }
    if(mode!=='keep'){
      if(mode==='retained')for(const c of e.crew)g.boardAction('retain',c.personnelId);
      const cmd=mode==='retained'?'split':mode;
      const q=proposal(g,cmd,cmd==='force'?[]:[e.id]);
      if(!q||q.blocker){console.log(seed,mode,q?.blocker);continue;}
      g.boardAction('preview',cmd+'|0|'+q.ids.join(','));
      const r=g.boardAction('sign',g.board.deal.token);
      if(!r.ok)throw Error(r.message);
    }
    const run=new Bot({snapshot:g.toSave(),seed,style:'careful'});
    const result=run.run(365);
    if(result.invariantFailures.length)throw Error(result.invariantFailures[0].reasons.join(','));
    const h=run.session,f=h.forge.firms.find(f=>f.spin);
    console.log(seed,mode,result.daysCompleted,h.status,g.company.cash,h.company.cash,h.fleet.length,
      f?.spin.workers.length??'-',f?.won??'-',f?.lost??'-',f?f.revenue-f.expenses:'-',f?.closed??'-');
  }
}