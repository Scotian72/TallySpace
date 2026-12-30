// Matched, staffed ships. Counts realized sales only, including failed searches.
import {newFleetCommandGame} from './helpers.mjs';
import {costs} from '../src/engine/DeepSurveys.js';
import {bodies} from '../src/engine/BodySurveys.js';
import assert from 'node:assert/strict';

const n=Number(process.argv[2]||20);
for(const hull of ['pathfinder','mule']){
  for(const policy of ['local','return','stay']){
    const port=policy==='local'?'new-canaan':'arclight-yard';
    const results=[];
    const kinds={},stop={};
    let income=0,outlay=0,fuel=0,days=0,success=0,teamCost=0;
    for(let seed=1;seed<=n;seed++){
      const s=newFleetCommandGame({seed,shipCount:2,hulls:[hull]});
      const e=s.fleet[0],before=e.totals.costs;
      let margin=0;
      for(const body of bodies){
        const order=s.deepSurvey(policy==='stay'&&e.ship.location!==port?'stay':'start',port,body,e.id);
        if(!order.ok){stop[order.message]=(stop[order.message]??0)+1;break;}
        for(let i=0;i<45&&s.exploration.runs.length;i++){
          if(s.hasBlockingEvent)s.chooseEventOption(s.pendingEvent.options.findIndex(x=>!x.disabledReason));
          else if(s.exploration.runs[0].note&&s.day>s.exploration.runs[0].eta+5){
            assert.ok(s.deepSurvey('release',port,body).ok);break;
          }else s.advanceDay();
        }
        const r=s.exploration.reports[port+'|'+body]??s.exploration.returns[0];
        assert.ok(r,JSON.stringify([seed,port,body,s.guard()?.message,s.exploration.runs[0]?.note]));
        if(r.status==='held')s.deepSurvey('sell',port,body);
        const label=r.kind??r.reason;
        kinds[label]=(kinds[label]??0)+1;
        const net=r.paid-costs(r)-r.adjustment;
        if(net>0)success++;
        margin+=net;income+=r.paid;outlay+=costs(r);fuel+=r.adjustment;days+=r.day-r.started;
        if(r.reason)break;
      }
      teamCost+=e.totals.costs-before;
      results.push(margin);
    }
    assert.equal(teamCost,outlay);
    results.sort((a,b)=>a-b);
    const net=income-outlay-fuel;
    console.log(JSON.stringify({hull,policy,n,kinds,stop,days,income,outlay,fuel,net,perDay:Math.round(net/days),positiveJobs:success,
      profitable:results.filter(m=>m>0).length,median:results[Math.floor(n/2)],worst:results[0],best:results.at(-1)}));
  }
}
