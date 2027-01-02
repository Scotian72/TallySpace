import { systemById, laneDays } from '../data/systems.js';
import { RADIO as R } from '../data/dispatches.js';
import { FACTIONS } from '../data/factions.js';
import { localName, note, listen, expedite } from './Dispatches.js';
import {recordRaid} from './RaidResponse.js';
import { openNeighbours, securityOf, changeStanding } from './Reach.js';
import { changeFaction, ownerOf, standingWith } from './Factions.js';
import * as Funds from './BoardFunds.js';
import { formatTallies as money } from '../currency.js';
import { addHeat } from './Work.js';

const docked=s=>!s.ship.travelPlan&&!s.comeback.ashore&&!s.currentSystem.wild&&!s.ship.activeContract;
const hull=s=>String(s.ship.registry??s.ship.name);
const week=s=>1+Math.floor((s.day-1)/7);
const ports=s=>openNeighbours(s,s.ship.location).filter(id=>!systemById[id].wild);
const price=(s,to)=>Math.max(0,100-securityOf(s,to));
export function listings(s){
  if(!docked(s)||s.comms.mail||s.comms.lastMail===week(s))return [];
  const origin=s.ship.location;
  return ports(s).map(destination=>{
    const days=laneDays(s.currentSystem,systemById[destination]);
    const q={id:'POST-'+s.day,origin,destination,booked:s.day,due:s.day+days+2,
      payout:500+420*days+price(s,destination)*9,ship:hull(s)};
    return {...q,blocked:Funds.quote(s,q).blocked};
  });
}
function settle(s){
  const b=s.comms,q=b.mail;
  if(!q)return;
  const delivered=docked(s)&&s.ship.location===q.destination&&hull(s)===q.ship;
  if(!delivered&&s.day<=q.due&&hull(s)===q.ship)return;
  const ok=delivered&&s.day<=q.due;
  const fee=ok?q.payout:0;
  Funds.settle(s,q,fee);
  if(ok){
    s.company.cash+=fee;s.trackFinance({income:fee});b.fees+=fee;b.delivered++;
    s.changeReputation(1);
  }else {b.late++;s.changeReputation(-2);}
  note(s,'Mail to '+localName(q.destination)+(ok?' delivered · '+money(fee):' missed · client refunded, reputation −2.'));
  b.mail=null;
}

export function warrant(s){
  if(!docked(s))return null;
  const origin=s.ship.location,to=ports(s);
  if(!to.length)return null;
  const issuer=ownerOf(s,origin);
  const authority=FACTIONS[issuer]?.label??'Port authority';
  const standing=issuer?standingWith(s,issuer):s.reputation;
  const licensed=standing>=40&&s.heat<30;
  const target=to[(week(s)+s.rng.seed)%to.length];
  const odds=Math.min(92,Math.max(20,Math.round(30+s.ship.compartments.sensors*.32+(s.ship.compartments.weaponsBay??0)*.13)));
  const bounty={id:'POST-'+s.day,origin,payout:3200};
  return {issuer,authority,licensed,target,odds,bounty,blocked:Funds.quote(s,bounty).blocked};
}
export function witness(s,port,convoy=false){
  if(!s.comms?.enabled||s.comms.witness)return;
  s.comms.witness={port,ship:s.ship.name,due:s.day+1,...(convoy?{registry:hull(s)}:{})};
  note(s,'Witness drone away near '+localName(port)+'. Intercept before day '+(s.day+1)+' or it will transmit your identity.');
}
function expose(s){
  const w=s.comms.witness;
  if(!w)return;
  addHeat(s,22,'Witness drone identified '+w.ship);
  s.changeReputation(-5);
  const faction=ownerOf(s,w.port);
  if(faction)changeFaction(s,faction,-8);
  if(typeof w.registry==='string'&&w.registry.length<=60){
    recordRaid(s,w.port,'flagship',1,{name:w.ship,registry:w.registry});
    changeStanding(s,w.port,-5);
    note(s,'Convoy raid recorded against '+w.ship+' at '+localName(w.port)+'. Three reports in the region trigger a patrol warrant.');
  }
  note(s,w.ship+' identified by witness drone · +22 heat, reputation −5.');
  s.comms.witness=null;
}
export function postDay(s){
  if(!s.comms.enabled)return;
  settle(s);
  const b=s.comms;
  if(b.witness&&b.witness.due<=s.day)expose(s);
  if(b.cache&&b.cache.until<s.day){
    note(s,b.cache.owner+' moved the valuables. The stolen manifest is obsolete.');
    b.cache=null;
  }
}

export function action(s,choice,key){
  const b=s.comms;
  const fail=m=>s.say(m,false);
  if(choice==='enable'&&!b.enabled){b.enabled=true;return note(s,'Delayed communications enabled for this career.');}
  if(!b.enabled)return fail('Enable delayed communications first.');
  if(choice==='listen')return listen(s);
  if(choice==='drone')return expedite(s,key);
  if(choice==='auto'){
    b.emergency=!b.emergency;
    return note(s,b.emergency?'Reserve drones for emergency transmissions.':'Emergency drone spending suspended.');
  }
  if(choice==='book'){
    const q=listings(s).find(x=>x.destination===key);
    if(!q||q.blocked)return fail('That mail bag is unavailable or unfunded.');
    Funds.reserve(s,q);
    b.mail=q;b.lastMail=week(s);
    return note(s,'Sealed mail loaded for '+localName(q.destination)+'. Dock by day '+q.due+' to earn '+money(q.payout)+'.');
  }
  if(choice==='stop'){
    const w=b.witness;
    if(!w||s.day>=w.due||s.ship.travelPlan||s.ship.location!==w.port||s.company.cash<1200)
      return fail('Stay at the scene and have 1,200 GT for an interception attempt.');
    s.company.cash-=1200;s.trackFinance({otherExpense:1200});
    if(s.rng.int(1,100)<=stopChance(s)){b.witness=null;return note(s,'The witness drone broke up before transmitting.');}
    expose(s);return {ok:true,message:'Interception failed. The Patrol has your registry.'};
  }
  if(!docked(s))return fail('Dock at a staffed station first.');
  if(choice==='buy'){
    if(b.drones>=R.droneLimit||s.company.cash<R.dronePrice)return fail('Check magazine space and cash.');
    s.company.cash-=R.dronePrice;s.trackFinance({otherExpense:R.dronePrice});b.drones++;
    return note(s,'One messenger drone purchased for '+money(R.dronePrice)+'.');
  }
  if(choice==='raid'){
    const cache=b.cache;
    if(!cache||cache.port!==s.ship.location||cache.until<s.day||b.witness)return fail('The manifest is stale or the cache is elsewhere.');
    b.cache=null;
    const claim={id:'POST-'+s.day,origin:s.ship.location,payout:cache.value};
    const bank=Funds.quote(s,claim);
    if(bank.blocked)return note(s,'The vault was emptied before you arrived.');
    bank.change(-claim.payout);
    s.company.cash+=claim.payout;s.trackFinance({income:claim.payout});
    witness(s,s.ship.location);
    return note(s,'Seized '+money(cache.value)+' from the cache. A witness drone escaped the vault.');
  }
  const w=warrant(s);
  if(!w||b.lastIntercept===week(s)||b.witness||!['privateer','pirate'].includes(choice))return fail('No fresh intercept available.');
  if(choice==='privateer'&&(!w.licensed||w.blocked))return fail('No funded letter of marque is available.');
  if(choice==='pirate'&&b.cache)return fail('Resolve your existing lead first.');
  b.lastIntercept=week(s);
  const success=s.rng.int(1,100)<=w.odds;
  if(choice==='privateer'){
    if(!success)return note(s,'The wanted dispatch escaped. No bounty paid.');
    Funds.quote(s,w.bounty).change(-w.bounty.payout);
    s.company.cash+=w.bounty.payout;s.trackFinance({income:w.bounty.payout});
    if(w.issuer)changeFaction(s,w.issuer,1);
    b.letter++;
    return note(s,w.authority+' paid '+money(w.bounty.payout)+' for the wanted raider dispatch. Your warrant is spent.');
  }
  witness(s,s.ship.location);
  if(!success)return note(s,'The civilian courier escaped. Its witness drone is transmitting soon.');
  b.cache={port:w.target,owner:w.authority,until:s.day+7,value:6500+price(s,w.target)*32};
  return note(s,'Stolen manifest · '+w.authority+' valuables at '+localName(w.target)+' through day '+b.cache.until+'.');
}
export const stopChance=s=>Math.min(90,Math.max(10,Math.round(15+(s.ship.compartments.weaponsBay??0)*.6+(s.ship.compartments.sensors??0)*.25)));
