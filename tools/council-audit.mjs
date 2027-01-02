// Ledger isolation. No player actions or ordinary AI company upkeep.
// The two policies start with identical crews, hulls, bids and chart seeds.
import {newDerelictGame} from './helpers.mjs';
import {tick,problems,restore} from '../src/engine/ClusterCouncil.js';
import {links} from '../src/engine/Treaties.js';
import {businessProblems} from '../src/engine/CompanyEconomy.js';
import assert from 'node:assert/strict';
const [count=50,years=50,start=31000]=process.argv.slice(2).map(Number);
assert.ok([count,years,start].every(Number.isSafeInteger)&&count>0&&years>=10);
function run(seed,shock) {
  const s=newDerelictGame({seed,tiered:true,pacing:'long'});
  const b=s.atlas,ark=b.offices.ark;
  let minimum=Infinity,peak=0,pre=0,during=0,post=0,cycles=0;
  for(let day=2;day<=365*years;day++){
    if((day-1)%28!==0&&!b.flights.some(f=>f.arrive===day))continue;
    s.day=day;
    // The shock is a renewable embargo at every Arlevak border.
    if(shock&&day>=365*5&&day<365*7&&(day-1)%28===0)
      for(const t of links.ark)b.deals[t.id].hold=day+28;
    const n=ark.rationed;
    tick(s);
    assert.deepEqual(problems(s),[]);
    if((day-1)%28!==0)continue;
    cycles++;
    if(day<365*5)pre+=ark.rationed-n;
    else if(day<365*7)during+=ark.rationed-n;
    else if(day<365*9)post+=ark.rationed-n;
    for(const a of Object.values(b.offices)){
      minimum=Math.min(minimum,a.cash);
      peak=Math.max(peak,a.strain);
    }
    if(cycles%52===0)assert.deepEqual(restore(s,structuredClone(b)),b);
  }
  assert.deepEqual(businessProblems(s),[]);
  const offices=Object.values(b.offices),deals=Object.values(b.deals);
  const sum=(a,f)=>a.reduce((v,o)=>v+o[f],0);
  const bought=sum(offices,'bought'),eaten=sum(offices,'used');
  assert.equal(sum(offices,'store'),210+bought-eaten);
  return {seed,shock,cycles,minimum,peak,pre,during,post,bought,eaten,
    loss:sum(offices,'loss'),rationed:sum(offices,'rationed'),runs:sum(deals,'runs'),
    worst:Math.max(...offices.map(a=>a.rationed)),renewals:sum(deals,'renewals')};
}
for(let i=0;i<count;i++){
  const control=run(start+i,false),embargo=run(start+i,true);
  assert.equal(control.pre,embargo.pre);
  console.log(JSON.stringify(control));
  console.log(JSON.stringify(embargo));
}
