// Staged survey only. No unrelated contract income, no new hull loan.
// Count full provisioning and main refuel, charge for new damage at the yard
// quote, and give no credit for stores, auxiliary fuel or finds retained.
import {newTerritoryGame} from './helpers.mjs';
import {surveyBid} from '../src/engine/ClusterCouncil.js';
import assert from 'node:assert/strict';

function respond(g){
 if(g.pendingEvent)g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
 else if(g.pendingCombat)g.combatRound('run');
 else if(g.pendingFleetCall)g.chooseFleetCallOption(g.pendingFleetCall.recommended);
 else return false;
 return true;
}
function advance(g,days){
 const target=g.day+days;
 for(let guard=0;g.day<target&&!g.isOver&&guard<days*6;guard++){
   if(!respond(g))g.advanceDay();
 }
 for(let i=0;i<48&&!g.isOver;i++)if(!respond(g))break;
 return g.day>=target&&!g.isOver;
}
function trial(seed,sign){
 const s=newTerritoryGame({territory:'cinder-veil',seed});
 const q=surveyBid(s),start=s.company.cash,d=s.day,home=s.ship.location;
 assert.ok(q&&q.key.startsWith('veil-pivot|'));
 const [port,body]=q.key.split('|');
 const old=s.getRepairQuote('ALL').damage;
 const result=reason=>{
   const back=s.ship.location===home&&!s.ship.travelPlan;
   if(back&&!s.isOver)s.refuel();
   const yard=s.getRepairQuote('ALL');
   const repair=Math.max(0,yard.damage-old)*yard.costPerPoint;
   const liability=s.atlas.commissions.job?.advance??s.atlas.commissions.owed;
   const net=s.company.cash-start-repair-liability;
   return {seed,sign,body,days:s.day-d,back,reason,paid:s.atlas.research,
     repair,liability,net,settled:reason==='paid',profit:reason==='paid'&&net>0};
 };
 if(sign)assert.ok(s.surveyCharter('player',q.key).ok);
 const go=id=>{
    if(!s.travel(id).ok)return false;
    for(let n=0;n<24&&s.ship.travelPlan;n++)if(!advance(s,1))return false;
    return !s.ship.travelPlan&&s.ship.location===id;
 };
 if(!s.territoryAction('pack').ok||!s.territoryAction('reserve').ok)return result('stores');
 if(!go(port))return result('outbound');
 if(!s.surveyBody('crew',port,body).ok)return result('field');
 if(!go(home))return result('return');
 const wait=Math.max(0,21+s.bodySurveys[q.key].day-s.day);
 if(!advance(s,wait))return result('wait');
 const sale=sign?s.surveyCharter('file',q.key):s.sellSurvey(q.key,'sealed');
 return result(sale.ok?'paid':'desk');
}
const [pairs=50,first=1240]=process.argv.slice(2).map(Number);
assert.ok(Number.isSafeInteger(pairs)&&pairs>0&&Number.isSafeInteger(first));
for(let n=first;n<first+pairs;n++){
 for(const sign of [true,false])console.log(JSON.stringify(trial(n,sign)));
}
