import { ARTICLES, articleKey, ISSUES } from '../data/partnership.js';
import { computeNetWorth } from './Career.js';
import { network } from './CrewLife.js';
import { portraitIdentity, hashString } from './Appearance.js';
import { holdValueAtCost } from './Trade.js';
import { formatTallies as money } from '../currency.js';

export const bounded=(n,max=100)=>Math.min(max,Math.max(0,Math.round(n)));
const number=(v,max=1e11)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:0;
export const leaders=s=>[s.founder,[...network(s).keys()].find(p=>p.personnelId===s.legacy?.partner)];
export const staff=s=>[{id:'flagship',crew:s.company.crew,ship:s.ship},...s.fleet];
export const keyOf=c=>String(c.personnelId??('face-'+portraitIdentity(c).seed));
export const pct=(n,part)=>Math.floor(n*part/100);
export function log(s,text){
  s.board.events.unshift({day:s.day,text});
  s.board.events.length=Math.min(s.board.events.length,24);
  s.log(text);
}
export function credit(c,amount){
  if(!c||!amount)return;
  const a=c.forgeAccount??={paid:0,saved:0,used:0,days:0,last:0};
  a.saved+=amount;
  a.draws=(a.draws??0)+amount;
}
export function expense(s,n){
  if(!n)return;
  s.company.cash-=n;
  s.trackFinance({otherExpense:n});
}
export function restoreBoard(s,raw){
  const pact=articleKey(s.setupChoices?.friend?.articles);
  const active=!!s.legacy?.partner&&!['cut','bought'].includes(s.legacy.decision);
  const b=raw&&typeof raw==='object'?raw:{};
  const id=k=>number(k,s.crewRelations.next-1)||null;
  const state={
    pact,stake:active?(Number.isInteger(b.stake)&&b.stake>0&&b.stake<=ARTICLES[pact].stake?b.stake:ARTICLES[pact].stake):0,
    silent:active&&b.silent===true, pressure:number(b.pressure,100), salaryDue:number(b.salaryDue),
    draws:number(b.draws),last:number(b.last,s.day),salaryPaid:number(b.salaryPaid),
    paid:number(b.paid),lastReview:number(b.lastReview,s.day)||s.day,
    losses:number(b.losses),settled:number(b.settled,s.day),refusals:number(b.refusals),
    truce:number(b.truce,s.day+365),heir:id(b.heir),handovers:number(b.handovers),
    veto:number(b.veto,s.day+90),issues:Array.isArray(b.issues)?b.issues.filter(k=>Object.hasOwn(ISSUES,k)).slice(0,7):[],
    threats:[],retained:{},note:null,petition:null,deal:null,events:[],
    filing:number(b.filing,s.day),award:number(b.award,100),
  };
  if(!active&&b.note&&number(b.note.balance)&&number(b.note.next,s.day+7)&&number(b.note.weekly))
    state.note={balance:b.note.balance,weekly:b.note.weekly,next:b.note.next,missed:number(b.note.missed)};
  for(const [k,v] of Object.entries(b.retained??{}))if(/^([1-9]\d*|face-\d+)$/.test(k)&&number(v,s.day+90)>=s.day)state.retained[k]=v;
  if(active&&b.petition&&Object.hasOwn(ISSUES,b.petition.kind)&&number(b.petition.deadline,s.day+30))
    state.petition={kind:b.petition.kind,deadline:b.petition.deadline};
  for(const t of Array.isArray(b.threats)?b.threats:[])
    if(typeof t?.ship==='string'&&s.getFleetShip(t.ship)&&number(t.until,s.day+14)&&id(t.captain))
      state.threats.push({ship:t.ship,until:t.until,captain:t.captain});
  for(const e of Array.isArray(b.events)?b.events:[])if(number(e?.day,s.day)&&typeof e.text==='string'&&state.events.length<24)
    state.events.push({day:e.day,text:e.text.slice(0,360)});
  return state;
}

export function operatorValue(f){
  return Math.max(0,f.cash+Math.floor((f.price+(f.spin?.capex??0)-(f.spin?.disposed??0))*f.condition/100)-Math.ceil(f.debt));
}
export function appraisal(s) {
  const q=computeNetWorth(s);
  const inventory=holdValueAtCost(s);
  const property=(s.companyHq.active?.deposit??0)+Math.floor((s.development.spent??0)*.5)+
    Object.values(s.outposts.projects).reduce((n,p)=>n+25000+(p.station?.opened?75000:0)+(p.colony?.opened?125000:0),0);
  const investments=s.forge.firms.reduce((n,f)=>n+(f.closed?0:pct(operatorValue(f),f.share)),0);
  const obligations=Math.ceil(q.loan)+s.getWageArrears().total+(s.board?.note?.balance??0)+(s.board?.salaryDue??0)+(s.companyHq.active?.arrears??0);
  const hulls=q.shipValue+q.moduleValue+q.fleetValue;
  const net=q.cash+hulls+inventory+property+investments-obligations;
  const stake=s.board?.stake??50;
  return {cash:q.cash,hulls,inventory,property,investments,obligations,net,claim:pct(Math.max(0,net),stake)};
}

function bond(s,c,leader) {
  if(!leader)return 0;
  const [a,b]=[leader.personnelId,c.personnelId].sort((x,y)=>x-y);
  const pair=s.crewRelations.pairs[a+':'+b]?.affinity??0;
  const family=!!leader.personnelId&&(c.life?.kin===leader.personnelId||s.legacy.children.some(k=>k.id===c.personnelId&&k.parent===leader.personnelId));
  const service=c.career?.captains?.find(r=>r.id?r.id===leader.personnelId:r.name===leader.name)?.jobs??0;
  const mentored=c.apprentice===leader.name||leader.mentorStudent===c.name;
  return pair*3+(family?26:0)+Math.min(16,service)+(mentored?12:0);
}

// Opinions are derived from persistent service and relationships. A preview
// consumes neither the campaign RNG nor an ID from the personnel register.
export function allegiance(s,c,row,heads=leaders(s)){
  const [you,other]=heads;
  const bias=hashString('partners|'+portraitIdentity(c).seed+'|'+s.rng.seed)%35-17;
  const management=bounded(45+bias+bond(s,c,you)+(c.captainRecord?.trust??50)*.2);
  const partner=bounded(49-bias+bond(s,c,other));
  const company=bounded(c.loyalty*.55+c.morale*.25+c.discipline*.2-(c.wageArrears?35:0));
  const captain=row.ship.captain;
  const command=captain&&captain!==c?bounded(50+bond(s,c,captain)):50;
  const attachment=bounded(25+Math.min(40,(c.record?.flightDays??0)/8)+row.crew.filter(m=>m!==c&&bond(s,c,m)>12).length*8);
  const signed=c.employment?.end>s.day;
  const retained=s.board.retained[keyOf(c)]>=s.day;
  const margin=management-partner+(company-50)*.55+(signed?32:0)+(retained?100:0);
  return {management,partner,company,command,attachment,margin,retained,signed,price:Math.max(400,Math.ceil(c.wage*(4+c.greed/25)))};
}

export function payout(s) {
  const b=s.board;
  const surplus=Object.entries(s.ledger).filter(([day])=>Number(day)>Math.max(s.day-28,b.last))
    .reduce((n,[,r])=>n+Object.entries(r).reduce((v,[k,x])=>v+(['income','tradeSell'].includes(k)?x:-x),0),0);
  if(!b.stake||s.getWageArrears().total||b.salaryDue>=7*85||b.note||s.debtRecovery.opened||b.last&&s.day-b.last<28)return 0;
  return Math.max(0,Math.floor(Math.min(surplus/4,s.company.cash-s.getCashProjection(7).total-5000)));
}
export function distribute(s){
  const total=payout(s),b=s.board;
  const [you,p]=leaders(s);
  if(!total||!p||!you)return s.say('No distributable surplus after payroll, reserves and commitments.',false);
  const due=pct(total,b.stake);
  expense(s,total);credit(p,due);credit(you,total-due);
  b.last=s.day;b.draws+=total;b.pressure=bounded(b.pressure-12);
  log(s,'Dividend · '+you.name+' received '+money(total-due)+' and '+p.name+' received '+money(due)+'.');
  return {ok:true,message:s.lastMessage=b.events[0].text};
}

export function review(s){
  const b=s.board;
  const issues=[];
  if(s.getWageArrears().total||b.salaryDue>=7*85)issues.push('wages');
  if(s.stats.missionsFailed-b.losses>=2)issues.push('losses');
  if(s.loan.balance>Math.max(50000,appraisal(s).hulls*.7))issues.push('leverage');
  if(Object.keys(s.pirateProtection.posts).length)issues.push('piracy');
  if(s.day-b.last>180&&payout(s)>2000)issues.push('dividend');
  if(s.legacy.score<0)issues.push('respect');
  b.losses=s.stats.missionsFailed;b.lastReview=s.day;b.issues=issues;
  b.pressure=bounded(b.pressure+(issues.length?issues.length*6+(b.pact==='managing'?2:0):-6));
  if(!b.petition&&b.pressure>=40&&issues.length&&b.truce<s.day){
    b.petition={kind:issues[0],deadline:s.day+28};
    log(s,'Co-founder wants a vote on '+ISSUES[issues[0]].toLowerCase()+' by day '+b.petition.deadline+'.');
  }
}
