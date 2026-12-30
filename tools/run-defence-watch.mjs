// Isolated, identical attack on a player-held brokerage. Move only the
// assigned guards. Payroll and the rest of the voyage are outside this check.
import {newFleetCommandGame} from './helpers.mjs';
import {tick} from '../src/engine/StreetWar.js';
import Game from '../src/engine/GameSession.js';
const p='hollow-drift';
const options=[['collect',0],['guard',0],['collect',1],['collect',2],['guard',2]];
const totals=options.map(([policy,escorts])=>({policy,escorts,held:0,damage:0,weekly:0}));
for(let i=0;i<100;i++){
 const g=newFleetCommandGame({seed:272+i,shipCount:3,hulls:['warden','warden']});
 g.ship.location=p;
 if(!g.postOrder('build').ok)throw Error(g.lastMessage);
 g.day=14;
 g.rackets.ports[p]='player';g.rackets.claims[p]=7;
 g.rackets.orders.kiln={ship:0,against:'player',target:p,due:15};
 const save=g.toSave();
 for(const row of totals){
   const s=Game.fromSave(save);
   if(!s.streetAction(row.policy,p).ok)throw Error(s.lastMessage);
   s.ship.location='arclight-yard';
   s.fleet.forEach((e,n)=>e.ship.location=n<row.escorts?p:'arclight-yard');
   const hull=()=>s.fleet.reduce((n,e)=>n+e.ship.integrity,0);
   const before=hull();
   if(!s.rackets.orders.kiln)throw Error('Missing attack');
   s.day++;
   tick(s);
   if(s.rackets.ports[p]==='player')row.held++;
   row.damage+=before-hull();
   row.weekly+=s.rackets.received-s.rackets.spent;
 }
}
for(const row of totals)console.log(JSON.stringify({...row,damage:row.damage/100,weekly:Math.round(row.weekly/100)}));