// node tools/pump-comparison.mjs ../Balance384/v384/15-end.save ../Balance384/v384/80-end.save
import fs from 'node:fs';
import assert from 'node:assert/strict';
import Bot from '../src/testing/AutoplayBot.js';
import { OUTPOST_SITES } from '../src/data/frontierOutpost.js';

const managed=!process.argv.includes('--unattended');
const measures=['station','colony','repairs','supplies','freight','watch'];
function replay(file,enabled){
  const snapshot=JSON.parse(fs.readFileSync(file,'utf8'));
  const bot=new Bot({snapshot,seed:snapshot.rng?.seed??412005,style:'careful',workPolicy:'mixed'});
  const s=bot.session,p=s.outposts.project;
  if(managed){
    const regular=bot.takeActions.bind(bot);
    bot.exerciseStation=bot.exerciseColony=bot.exerciseColonyTrade=true;
    bot.takeActions=function(){
      bot.manageOutpost();
      regular();
    };
  }
  assert.ok(p.colony.opened && !OUTPOST_SITES[p.port].water);
  if(Boolean(p.station.pauseMachining)===enabled){
    const result=s.outpostAction('station-machining');
    assert.ok(result.ok,result.message);
  }
  const start=s.day;
  const before={...p.accounts.totals},orders={...p.station.machining};
  const report=bot.run(365);
  assert.deepEqual(report.invariantFailures,[]);
  const change=k=>p.accounts.totals[k]-before[k];
  const shop=k=>(p.station.machining?.[k]??0)-(orders[k]??0);
  const expense=measures.reduce((sum,k)=>sum+change(k),0);
  return {enabled,days:s.day-start,site:p.port,units:shop('lots'),receipts:shop('gross'),fitting:shop('wages'),
    sales:change('sales'),expense,net:change('sales')-expense,people:p.colony.population,
    health:p.colony.health,arrears:p.arrears};
}
for(const file of process.argv.slice(2).filter(x=>x!=='--unattended')){
  const off=replay(file,false),on=replay(file,true);
  assert.equal(off.units,0);
  console.log(file,JSON.stringify({managed,off,on,delta:on.net-off.net}));
}