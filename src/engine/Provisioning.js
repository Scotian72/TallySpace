import {frames} from '../data/communities.js';
import {originOf,provisions} from '../data/provisions.js';
import {localPeople} from '../data/peoples.js';
import {standingOf} from './Reach.js';

export function personalQuote(s,c){
  const origin=originOf(c),spec=provisions[origin];
  if(!spec)return null;
  const host=localPeople(s.region);
  const home=host===origin, allied=provisions[host]?.ally===origin;
  const discount=home?30:allied?15:0;
  const stock=c.specialStores||0;
  const kit=Math.round(2800*(100-discount)/100);
  const food=Math.round(420*(100-discount)/100);
  const blocker=s.ship.travelPlan||s.currentSystem.wild||!s.company.crew.includes(c)
    ?'Dock at a staffed port.':null;
  const kitBlocker=blocker||(c.outfit?'Already fitted.':!home&&!allied&&standingOf(s,s.ship.location)<60?
    'Import requires 60 local standing.':s.company.cash<kit?'Insufficient funds.':null);
  const foodBlocker=blocker||(stock>60?'Room for 90 duty days.':s.company.cash<food?'Insufficient funds.':null);
  return {spec,kit,food,discount,stock,kitBlocker,foodBlocker};
}
export function provision(s,i,item){
  const stop=s.guard();
  if(stop)return stop;
  const person=s.company.crew[i],kit=item==='kit';
  if(!Number.isSafeInteger(i)||!person||(!kit&&item!=='food'))return s.say('Choose a crew member and supplies.',false);
  const q=personalQuote(s,person);
  if(!q)return s.say('No compatible supplies.',false);
  const blocker=kit?q.kitBlocker:q.foodBlocker;
  if(blocker)return s.say(blocker,false);
  const price=q[item];
  s.company.cash-=price;
  s.trackFinance({otherExpense:price});
  if(kit)person.outfit=originOf(person);
  else person.specialStores=q.stock+30;
  return s.say(person.name+' · '+(kit?q.spec.kit:q.spec.food+' for 30 duty days'));
}
export function fitFrame(s,index,key){
  const stop=s.guard();
  if(stop)return stop;
  const c=s.company.crew[index];
  if(!Number.isSafeInteger(index)||c?.species!=='mubb'||key==='utility'||!Object.hasOwn(frames,key))
    return s.say('Select a Mubb and a specialist frame.',false);
  if(s.ship.travelPlan||!s.hasShipyard())return s.say('Dock at a shipyard.',false);
  const service=c.frame===key;
  if(service&&c.frameCharge===180)return s.say('Frame is fully serviced.',false);
  const cost=service?620:frames[key].price;
  if(s.company.cash<cost)return s.say('Not enough tallies.',false);
  c.frame=key;
  c.frameCharge=180;
  s.company.cash-=cost;
  s.trackFinance({otherExpense:cost});
  return s.say(c.name+' · '+frames[key].name+' frame ready.');
}
export function restoreOutfit(c){
  if(c.species!=='mubb'||!Object.hasOwn(frames,c.frame)||c.frame==='utility'||
    !Number.isInteger(c.frameCharge)||c.frameCharge<0||c.frameCharge>180){
    delete c.frame;delete c.frameCharge;
  }
  if(c.outfit!==originOf(c)||!Object.hasOwn(provisions,c.outfit))delete c.outfit;
  if(!Number.isSafeInteger(c.specialStores)||c.specialStores<1||c.specialStores>90)delete c.specialStores;
}
