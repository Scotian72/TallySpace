// Economic periods only. Reset markets monthly to normal to isolate colony bids.
import assert from 'node:assert/strict';
import {newTestGame} from './helpers.mjs';
import {powerDay,powerProblems} from '../src/engine/PowerIndustry.js';
import {normalStock} from '../src/engine/Trade.js';
import {INDUSTRIES,CONCESSION} from '../src/data/powerIndustry.js';
import {UNCHARTED} from '../src/data/uncharted.js';
import {advanceOutposts,openSiteRace} from '../src/engine/FrontierOutpost.js';
// Counterfactual in this isolated process, using the exact same worlds.
if(process.argv.includes('--no-charters'))CONCESSION.charters={};
// In independent mode the player never enters any frontier region.
const independent=process.argv.includes('--independent');
const cases=independent?[null]:[1,13,65,130,195];
const n=Number(process.argv[2]??100);
assert.ok(Number.isInteger(n) && n>0);

for(const start of cases){
 const stats=Object.fromEntries(Object.keys(INDUSTRIES).map(id=>[id,{first:0,settled:0,active:0,helped:0,discounts:0,failed:0}]));
 let noBid=0,delay=0,total=0,settlers=0,abandoned=0;
 const exploration={reports:0,failed:0,first:{},region:{},sponsors:{}};
 for(let i=0;i<n;i++){
   const s=newTestGame({seed:370240+i*131});
   const spec=UNCHARTED.find(region=>region.id==='cinder-veil');
   let first=null;
   for(let period=1;period<=260;period++){
     s.day=period*28+1;
     if(period===start){
       s.uncharted.regions[spec.id].charted=s.day;
       openSiteRace(s,spec);
     }
     if(independent)advanceOutposts(s);
     else for(const r of Object.values(s.outposts.races))if(r.due<=s.day) r.claimed=true;
     for(const {home} of Object.values(INDUSTRIES))
       for(const good of ['parts','water','medicine','food'])s.market.stations[home][good].stock=normalStock(home,good);
     const active=new Set(Object.entries(s.powers.accounts).filter(([,a])=>a.settlement).map(([id])=>id));
     powerDay(s,{explore:independent});
     const accounts=s.powers.accounts;
     for(const id of active) if(!accounts[id].settlement)abandoned++;
     if(!first){
       first=Object.keys(accounts).find(id=>accounts[id].settlement);
       if(first){stats[first].first++;delay+=period-(start??0);}
     }
     if(period%28===0)assert.deepEqual(powerProblems(s),[]);
   }
   if(!first)noBid++;
   if(independent){
     const {reports,failures}=s.outposts.scouts;
     exploration.failed+=failures;
     const add=(table,key)=>{table[key]=(table[key]??0)+1;};
     const regions=Object.keys(reports).sort((x,y)=>reports[x].sent-reports[y].sent);
     if(regions.length)add(exploration.first,regions[0]);
     for(const region of regions){
       exploration.reports++;
       add(exploration.region,region);
       add(exploration.sponsors,reports[region].id);
       assert.equal(s.uncharted.regions[region].charted,null);
     }
     assert.equal(Object.keys(s.outposts.races).length,regions.length);
   }
   for(const [id,a] of Object.entries(s.powers.accounts)){
     assert.equal(a.cash,INDUSTRIES[id].cash+a.sales-a.spending);
     if(a.ships)stats[id].active++;
     if(a.reliefUsed)stats[id].helped++;
     stats[id].discounts+=a.reliefUsed;
     stats[id].failed+=a.failures;
     if(a.settlement?.people){stats[id].settled++;total++;settlers+=a.settlement.people;}
   }
 }
 console.log(JSON.stringify({start,noBid,delay:noBid===n?null:delay/(n-noBid),total,settlers,abandoned,stats,
   ...(independent?{exploration}:{})}));
}
