// Long campaign habitat contracts. Each paid lot builds one 28-day section.
// Prepay the unsupported sections up front. This never changes the total price.
import { operatingTrend } from './FrontierAccounts.js';
import { historyView, operatingView } from './OperatingAccounts.js';
import { reserveBalance, cashProjection } from './CashPlan.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { COLONY_RULES as R } from '../data/frontierColony.js';
import { STATION_RULES } from '../data/frontierStation.js';
import { formatTallies as money } from '../currency.js';

export const sections = 36;
export const daysPerSection = 28;
export const minimumDays = sections * daysPerSection;
export const fee = 24000;
const phases = ['Landing pads and power','Water works and shelters','Habitats and commissioning'];
export const phase = days => phases[Math.min(2,Math.floor(days / (12*daysPerSection)))];
export const crewStores = {food:16, water:16, medicine:4};
export const goal = 5;
export const minimumStaff = 24;
export const staffHold = p => p.station.staff < minimumStaff
  ? 'Hire back orbital workers. Habitat construction needs 24 on duty. Fund relief shifts to recover morale.' : null;
export const newWorks = () => ({ days:0, paid:0, paused:false });

export function restoreWorks(c, raw, today){
  if(!raw || c.built)return;
  c.construction=newWorks();
  if(!c.started)return;
  const w=c.construction;
  w.days=Number.isSafeInteger(raw.days)?Math.max(0,Math.min(minimumDays-1,today-c.started,raw.days)):0;
  w.paid=Math.max(1,Math.ceil(w.days/daysPerSection),Number.isSafeInteger(raw.paid)&&raw.paid<=sections?raw.paid:0);
  w.paused=raw.paused===true;
}

export function validWorks(c,today){
  const w=c.construction;
  if(!w)return true;
  if(c.built || typeof w.paused!=='boolean')return false;
  if(!c.started)return w.paid===0 && w.days===0 && !w.paused;
  return Number.isSafeInteger(w.days) && w.days>=0 && w.days<minimumDays && w.days<=today-c.started &&
    Number.isSafeInteger(w.paid) && w.paid>=Math.max(1,Math.ceil(w.days/daysPerSection)) && w.paid<=sections;
}

// Rotating a ship into an idle berth shouldn't create a line of credit.
// Only the last 90 days count. A vessel on site duty cannot also underwrite it.
function offsite(s){
  const assigned=new Set(Object.values(s.outposts.projects).flatMap(p=>Object.keys(p.orders)));
  return s.fleet.filter(e=>!assigned.has(e.id));
}

// Compare the two ledgers separately. A ship may have changed duties this month.
export function coverage(s,p){
  const site=operatingTrend(p,s.day).current;
  const ships=offsite(s);
  const net=ships.reduce((sum,e)=>sum+operatingView(e.ship,s.day).net,0);
  return { net, count:ships.length, site:site.net, days:site.days };
}

export function earnings(s){
  return offsite(s).filter(e=>{
    const ship=e.ship;
    if(ship.laidUp || ship.salvageDisabled || smallCraftOf(ship) ||
       !ship.captain?.isFit || e.crew.filter(c=>c.isFit).length<ship.minCrew)return false;
    const h=historyView(ship,s.day);
    return h?.days>=56 && h.net>=250*h.days;
  }).map(e=>e.ship.name);
}

export function quote(s){
  const earners=earnings(s);
  const paid=sections-7*Math.min(goal,earners.length);
  const runway=Math.max(reserveBalance(s),cashProjection(s,28).total);
  const deposit=paid*fee;
  return {earners,paid,runway,deposit,total:sections*fee};
}

export function financeBlocker(s,q){
  if(s.getWageArrears().total)return 'Settle unpaid crew before signing the surface contract.';
  const gap=q.deposit+q.runway-s.company.cash;
  if(gap>0)return 'Need '+money(gap)+' more to sign and keep 28 days of operating cash. More profitable ships can reduce the deposit.';
  return null;
}

export function nextBill(w){
  return w.days>0 && w.days%daysPerSection===0 && w.days>=w.paid*daysPerSection ? fee : 0;
}

export function needsLot(w){
  return w.days<(sections-1)*daysPerSection+1;
}

export function hold(s,p,protectedWatch){
  const c=p.colony,w=c.construction;
  if(w.paused)return 'Paused by owner';
  if(p.arrears || !p.online)return 'Restore orbital supplies and upkeep';
  if(p.station.integrity<STATION_RULES.minimumIntegrity)return 'Repair station docking';
  if(staffHold(p))return staffHold(p);
  if(p.station.threat && !protectedWatch)return 'Raid warning · post a ready guard or hire coverage';
  if(!w.days || w.days%daysPerSection!==0)return null;
  const missing=Object.entries(R.build).filter(([k,n])=>c.materials[k]<n).map(([k,n])=>(n-c.materials[k])+' '+k);
  for(const [k,n] of Object.entries(crewStores)){
    const gap=R.landing[k]+n-c.stock[k];
    if(gap>0)missing.push(gap+' '+k);
  }
  if(missing.length)return 'Waiting for '+missing.join(', ');
  const cost=nextBill(w);
  if(cost && (s.getWageArrears().total || s.company.cash-cost<reserveBalance(s)))
    return 'Next '+money(cost)+' payment would breach payroll or reserves';
  return null;
}

export function consume(c){
  for(const [k,n] of Object.entries(R.build))c.materials[k]-=n;
  for(const [k,n] of Object.entries(crewStores))c.stock[k]-=n;
}

export function advance(s,p,protectedWatch,pay,note){
  const c=p.colony,w=c.construction;
  if(!w || !c.started || c.started>=s.day || hold(s,p,protectedWatch))return;
  if(w.days && w.days%daysPerSection===0){
    const cost=nextBill(w);
    if(cost){
      pay(cost,'capital');
      w.paid++;
    }
    consume(c);
    if(w.days%(12*daysPerSection)===0)note(phase(w.days)+' underway.');
  }
  if(++w.days===minimumDays){
    c.built=s.day;
    c.growRoom=true;
    delete c.construction;
    note('All 36 sections complete. Check landing stores and book the founding party.');
  }
}
