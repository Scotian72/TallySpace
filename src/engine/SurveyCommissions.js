// A desk buys one previously unmapped report. One company-wide slot prevents
// stacking advances. A missed advance is recouped from later chart proceeds.
import {systemById as ports} from '../data/systems.js';
import {states,majors} from '../data/sovereigns.js';
import {UNCHARTED} from '../data/uncharted.js';
import {isSurveyCharted} from '../data/surveyRoutes.js';
import {report} from './Dispatches.js';
import {bodies} from './BodySurveys.js';
import {links,jurisdiction} from './Treaties.js';
import {hashString} from './Appearance.js';
import {bookFlagshipFinance} from './OperatingAccounts.js';
import {formatTallies as money} from '../currency.js';

const validInt=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
function target(home,key){
  if(typeof key!=='string'||!Object.hasOwn(ports,home))return false;
  const [id,body]=key.split('|'),p=ports[id];
  return key===id+'|'+body&&bodies.includes(body)&&!!p?.id&&
    (p.wild?UNCHARTED.some(g=>g.staging===home&&g.entry===id):
      ports[home].connectedSystems.includes(id)&&p.region===ports[home].region);
}
export function restore(s,raw,rights){
 const value={job:null,owed:0,next:0,finished:0,missed:0,passed:0};
 for(const k of ['next','owed','finished','missed','passed']){
   const high=k==='next'?s.day+84:k==='owed'?7500:s.day;
   if(validInt(raw?.[k],0,high))value[k]=raw[k];
 }
 const j=raw?.job;
 if(!j||!target(j.home,j.key)||rights[j.key]||!Object.hasOwn(states,j.buyer)||
    jurisdiction(j.home)!==j.buyer||!validInt(j.start,1,s.day)||!validInt(j.due,s.day,j.start+84)||
    !validInt(j.price,1,30000)||!majors.some(m=>m.id===j.bidder&&m.sector==='Exploration')||
    !validInt(j.cost,1,j.price)||!['player','outside'].includes(j.owner)||
    j.advance!==(j.owner==='player'?Math.floor(j.price/4):0))return value;
 const {home,key,buyer,start,due,price,bidder,cost,owner,advance}=j;
 value.job={home,key,buyer,start,due,price,bidder,cost,owner,advance};
 return value;
}
export function quote(s,g,tender){
 const ledger=s.atlas.commissions,home=s.ship.location;
 if(!g||ledger.job||ledger.owed||ledger.next>s.day)return null;
 const frontier=UNCHARTED.find(r=>r.staging===home&&isSurveyCharted(s,r.crossing));
 const targets=frontier?[frontier.entry]:ports[home].connectedSystems.filter(id=>ports[id].region===ports[home].region);
 if(!targets.length)return null;
 const order=hashString('survey-desk|'+s.market.rng.seed+'|'+home+'|'+Math.floor((s.day-1)/28));
 const keys=targets.flatMap(id=>bodies.map(body=>id+'|'+body)).filter(k=>!s.bodySurveys[k]);
 if(!keys.length)return null;
 const key=keys[order%keys.length],p=ports[key.split('|')[0]];
 const bid=tender(s,'Exploration',g.id,frontier?20800:1700,order);
 if(!bid)return null;
 const price=bid.price,advance=Math.floor(price/4);
 if(s.atlas.offices[g.id].cash-price<2500)return null;
 const due=s.day+(p.wild?84:35);
 return {buyer:g.id,key,home,price,advance,bidder:bid.m.id,cost:bid.cost,start:s.day,due};
}
export function title(key){
 const [id,body]=key.split('|');
 return ports[id].short+' · '+body;
}
export function sign(s,g,owner,key,tender,debit){
 const j=quote(s,g,tender);
 if(!j||j.key!==key||!['player','outside'].includes(owner))return s.say('This commission is unavailable.',false);
 const desk=s.atlas.offices[g.id],ledger=s.atlas.commissions;
 if(!debit(desk,j.price))return s.say('The buyer cannot finance this report.',false);
 if(owner==='outside'){
   j.advance=0;
   // The rival has to make a trip too. The lower field time is still
   // bounded by the same 10 or 21 day analysis period.
   j.due=s.day+(ports[j.key.split('|')[0]].wild?35:16);
   ledger.passed++;
 }else{
   s.company.cash+=j.advance;s.atlas.research+=j.advance;
   bookFlagshipFinance(s,{income:j.advance});
 }
 ledger.job={...j,owner};ledger.next=s.day+84;
 const msg=title(j.key)+' · '+(owner==='outside'?'outside surveyor selected.':'advance '+money(j.advance)+'. Return to '+g.name+' by day '+j.due+'.');
 s.log(msg);return s.say(msg);
}
export function tick(s,credit,settle,firms,usable){
 const ledger=s.atlas.commissions,j=ledger.job;
 if(!j||s.day<j.due)return;
 const desk=s.atlas.offices[j.buyer];
 if(j.owner==='outside'){
   const m=firms.find(f=>f.id===j.bidder);
   if(!usable(s,m,j.cost)||hashString(j.key+'|expedition|'+s.market.rng.seed)%6===0){
     credit(desk,j.price);
     report(s,j.home,m.name+' did not return a usable survey of '+title(j.key)+'. The escrow was returned.','survey-refund-'+j.start);
     ledger.job=null;
     return;
   }
   settle(s,{m,price:j.price,cost:j.cost});
   report(s,j.home,m.name+' filed '+title(j.key)+' for '+money(j.price)+'. The desk will accept an independent second survey.','survey-paid-'+j.start);
 }else{
   if(s.day===j.due)return;
   credit(desk,j.price-j.advance);
   ledger.owed+=j.advance;ledger.missed++;
   for(const t of links[j.buyer])s.atlas.deals[t.id].trust=Math.max(0,s.atlas.deals[t.id].trust-8);
   s.log(title(j.key)+' · missed the survey deadline. The next survey sale repays '+money(j.advance)+' before you keep the balance.');
 }
 ledger.job=null;
}
export function deliver(s,g,key){
 const b=s.atlas,ledger=b.commissions,j=ledger.job;
 if(!j||j.owner!=='player'||j.key!==key||g?.id!==j.buyer||s.day>j.due||b.rights[key])
   return s.say('Return to the sponsoring government before the deadline.',false);
 const r=s.bodySurveys[key];
 const delay=ports[key.split('|')[0]].wild?21:10;
 if(!r||r.day<j.start||r.day+delay>s.day)return s.say('Complete the survey and its analysis first.',false);
 const remainder=j.price-j.advance;
 s.company.cash+=remainder;b.research+=remainder;
 bookFlagshipFinance(s,{income:remainder});
 b.rights[key]={buyer:j.buyer,day:s.day,mode:'sealed',value:j.price};
 ledger.job=null;ledger.finished++;
 for(const t of links[j.buyer])s.atlas.deals[t.id].trust=Math.min(100,s.atlas.deals[t.id].trust+4);
 const msg=title(key)+' · paid the remaining '+money(remainder)+' on a '+money(j.price)+' exclusive charter.';
 s.log(msg);return s.say(msg);
}
