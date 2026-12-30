// Isolated territory simulation with game funds and ship rules. The player
// remains outside the conflict. No elapsed-day simulation of other industries.
import {newDerelictGame} from './helpers.mjs';
import {tick,bosses} from '../src/engine/StreetWar.js';
import {float} from '../src/engine/Underworld.js';
const seeds=20;
for(let i=0;i<seeds;i++){
 const s=newDerelictGame({seed:53100+i,tiered:true});
 const r=s.rackets,keys=Object.keys(bosses);
 let turnovers=0,late=0,disabled=0,min=18000,max=0,recovered=0;
 const reduced=new Set();
 for(let d=8;d<=7300;d+=7){
  s.day=d;
  const before={...r.ports};
  tick(s);
  const changes=Object.keys(r.ports).filter(id=>r.ports[id]!==before[id]).length;
  turnovers+=changes;
  if(d>6935)late+=changes;
  for(const k of keys){
    const n=Object.values(r.ports).filter(x=>x===k).length;
    if(!n)throw Error('Uncontested last home lost');
    if(n===1)reduced.add(k);
    if(n>=2&&reduced.delete(k))recovered++;
    max=Math.max(max,n);
    min=Math.min(min,float(s,k));
    disabled+=r.ships[k].filter(v=>v.hp===0).length;
  }
 }
 console.log(JSON.stringify({seed:53100+i,turnovers,late,disabled,min,max,recovered,final:keys.map(k=>Object.values(r.ports).filter(x=>x===k).length)}));
}