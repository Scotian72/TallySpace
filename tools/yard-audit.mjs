// Matched snapshots. Quotes include the empty return. No contracts are settled.
import { systems } from '../src/data/systems.js';
import { SHIP_CLASSES } from '../src/data/shipyard.js';
import { newHangarGame } from './helpers.mjs';
import { contractWorld } from '../src/engine/Reach.js';
import { yardComparison } from '../src/engine/YardComparison.js';


const budgets = [250000, 400000, 1000000];
const rounds = Number(process.argv[2] ?? 3);
const tiered = !process.argv.includes('--compact');
const rows = budgets.map(limit=>({ limit, offers:0, covered:0, profitable:0, stressed:0, wins:{}, work:{} }));
const yards = systems.filter(port=>port.yard);
const designs = Object.entries(SHIP_CLASSES).map(([id,h])=>({id,...h}));
let checks=0, feasible=0, fundBlocks=0;
for (let seed=1111;seed<1111+rounds;seed++) {
  for (const port of yards) {
    const s=newHangarGame({seed});
    if(tiered) s.setupChoices.tiered=true;
    s.ship.location=port.id;
    s.company.cash=1200000;
    s.reputation=60;
    s.generateRecruitmentPool();
    s.contractBoard.refreshContracts(s.day,port.id,{reputation:s.reputation,world:contractWorld(s)});
    const view=yardComparison(s,{});
    if(!view) continue;
    const ids=new Set(view.presets.map(([id])=>id));
    for (const {contract} of view.offers) {
      const candidates=[];
      for(const hull of designs.filter(h=>ids.has(h.id))){
        const q=yardComparison(s,{design:hull.design,contractId:contract.id}).quotes[0];
        checks++;
        if(q.blocker) {
          if(q.blocker.includes('sponsor')) fundBlocks++;
          continue;
        }
        feasible++;
        candidates.push({id:hull.id,...q});
      }
      for(const row of rows){
        row.offers++;
        const allowed=candidates.filter(q=>q.price<=row.limit);
        if(!allowed.length)continue;
        row.covered++;
        const best=allowed.sort((a,b)=>b.dailyNet-a.dailyNet||a.price-b.price)[0];
        if(best.dailyNet<=0)continue;
        row.profitable++;
        if(best.delayedNet>0)row.stressed++;
        row.wins[best.id]=(row.wins[best.id]??0)+1;
        const work=row.work[contract.type]??={};
        work[best.id]=(work[best.id]??0)+1;
      }
    }
  }
}
console.log(JSON.stringify({yards:yards.length,tiered,rounds,checks,feasible,fundBlocks,rows},null,2));
