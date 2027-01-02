// Run both groups with BOT_CAPITAL=1 and set BOT_RESERVE_SKIFF=1 only
// for the second group. Reject partial or unmatched runs.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [active,hold,output]=process.argv.slice(2);
assert.ok(active&&hold&&output,'Supply primary and reserve directories and the output CSV path.');
const rows=[];
for(const policy of ['freight','expansion']){
  const groups=[[],[]];
  for(let n=0;n<10;n++){
    const id=n*10+(policy==='freight'?5:8);
    let seed;
    for(const [index,root] of [active,hold].entries()){
      const read=ext=>JSON.parse(readFileSync(join(root,id+ext),'utf8'));
      const r=read('.json'),s=read('-end.save');
      seed??=r.seed;
      assert.equal(r.seed,seed);
      assert.equal(r.profile,policy);
      assert.equal(r.capitalReview,true);
      assert.equal(!!r.reserveSkiff,!!index);
      assert.equal(r.flags.length,0);
      assert.equal(r.days,18250);
      assert.equal(r.report.finalCash,s.company.cash);
      assert.equal(s.day-1,r.report.daysCompleted);
      const finished=r.report.stopReason==='COMPLETED';
      assert.ok(finished?s.day===18251:s.status==='lost');
      const skiff=s.fleet.find(e=>e.ship.templateId==='skiff');
      const row={id,seed,policy,skiffOrder:index?'reserve':'standard',days:s.day-1,finished,
        peakShips:r.maxShips,endingCash:s.company.cash,stop:r.report.stopReason,
        auxiliaryNet:s.fleet.reduce((a,e)=>a+e.totals.income-e.totals.costs,0),
        deployedSkiffNet:skiff?skiff.totals.income-skiff.totals.costs:''};
      rows.push(row);
      groups[index].push(row);
    }
  }
  for(const g of groups){
    console.log(policy,g[0].skiffOrder,g.filter(x=>x.finished).length,'finished',
      g.filter(x=>x.peakShips>=5).length,'reached five',g.filter(x=>x.auxiliaryNet>0).length,'positive fleet net');
  }
  const changed=groups[1].filter((r,i)=>r.finished!==groups[0][i].finished);
  console.log('Reserve gained',changed.filter(r=>r.finished).map(r=>r.id),'lost',changed.filter(r=>!r.finished).map(r=>r.id));
}
writeFileSync(output,[Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(row=>row.join(',')).join('\n')+'\n');
