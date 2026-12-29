import { consumeCargo, midPrice } from './Trade.js';
import { POLICY as R, CONCESSION as C, INDUSTRIES } from '../data/powerIndustry.js';
import { systemById } from '../data/systems.js';
import { formatTallies as gt } from '../currency.js';
import { standingWith } from './Factions.js';
import { inDefault } from './DebtRecovery.js';
import { reserveBalance } from './CashPlan.js';
import { businessCycle } from './BusinessCycle.js';
import { convoyCost, settlementSales, demands, readSettlement, runSettlement } from './RivalSettlement.js';

function logistics(s,d){
  const safe=k=>valid(d?.[k])?d[k]:0;
  return {paidOnly:d?.paidOnly===true,preferred:d?.preferred && s.getFleetShip(d.preferred)?d.preferred:null,
    cases:Math.min(24,safe('cases')),delivered:safe('delivered'),sales:safe('sales'),trips:safe('trips'),freight:safe('freight')};
}
const prices=[78000,117000,156000];
const name=p=>systemById[p].short;
const limits=[0,8000,14000];
const owned=(a,p)=>[a?.settlement,...(a?.outlying??[])].find(t=>t?.port===p);
const matches=(o,id,c)=>o && c && o.id===id && o.port===c.port && o.due===c.review && o.filed===c.filed && o.previous===c.transferred;
const valid=x=>Number.isSafeInteger(x) && x>=0 && x<=1e12;

export function restoreBids(s,b,raw,occupied){
  const o=raw.offer,d=raw.concession,c=d?.town;
  b.awards=valid(raw.awards)?raw.awards:0;
  if(c && b.awards && Object.hasOwn(INDUSTRIES,d.id) && prices.includes(d.price) && limits.includes(d.limit)
    && typeof c.port==='string' && s.outposts.races[c.port]?.claimed && !occupied.has(c.port) && !s.outposts.projects[c.port]
    && valid(c.filed) && c.filed>0 && valid(c.transferred) && c.transferred>=c.filed+R.settlementDays && c.transferred<=s.day
    && valid(c.people) && c.people>0 && c.people<=C.residents){
    b.concession={...logistics(s,d),id:d.id,price:d.price,limit:d.limit,last:valid(Math.abs(d.last))?Number(d.last):0,town:readSettlement({...c,review:0})};
  }
  if(!b.concession && o && Object.hasOwn(INDUSTRIES,o.id) && prices.includes(o.amount) && o.due>s.day
    && matches(o,o.id,owned(b.accounts[o.id],o.port))){
    const {id,port,due,filed,previous,amount}=o;
    b.offer={id,port,due,filed,previous,amount};
  }
}
function blocker(s,id){
  if(!s.companyHq.active)return 'Rent an HQ first.';
  if(inDefault(s) || s.getWageArrears().total)return 'Clear default and wage arrears.';
  if(standingWith(s,id)<35)return 'Needs 35 standing with the operator.';
  if(s.powers.concession)return 'HQ can manage one acquired settlement.';
  return null;
}
// Hold staffing, population and depot prices fixed. A full monthly basket
// with one paid convoy is a planning scenario, never a guaranteed return.
export function operatingEstimate(s,id,c){
  const need=demands(c),home=INDUSTRIES[id].home;
  const sales=settlementSales(c,businessCycle(s).cut);
  const supplies=C.goods.reduce((n,g)=>n+midPrice(s,home,g)*need[g],0);
  const cost=supplies+convoyCost+C.upkeep+C.wage*c.staff;
  return {sales,cost,net:sales-cost};
}
export function transferLots(s,d){
  const c=d.town;
  if(s.comeback.ashore || s.ship.travelPlan || s.ship.location!==c.port)return [];
  const needs=demands(c);
  return C.goods.flatMap(g=>{
    const row=s.market.hold[g];
    if(!row?.qty)return [];
    const qty=Math.min(4*needs[g]-c.stores[g],row.qty);
    if(qty<=0)return [];
    const cost=Math.round(row.cost*qty/row.qty);
    return [{g,qty,cost,receipt:[c.transferred,s.powers.round,g,c.stores[g],qty,cost].join('.')}];
  });
}
const strength=(s,id,i)=>10+9*i+Math.floor(standingWith(s,id)/10)+Math.min(4,s.fleet.length);
export function bidOptions(s,id,c){
  if(!c.review || c.review<=s.day)return [];
  const floor=reserveBalance(s)+R.floor;
  const issue=blocker(s,id) || (s.powers.offer?'One bid at a time.':null);
  return prices.map((amount,i)=>({amount,receipt:[c.review,c.filed,c.transferred,amount].join('.'),
    score:strength(s,id,i),
    blocker:issue || (s.company.cash<floor+amount?'Keep '+gt(floor)+' available.':null)}));
}
function refund(s){
  s.company.cash+=s.powers.offer.amount;
  s.powers.offer=null;
}
function close(s,d){
  if(d.town.arrears)s.wageClaims.push({name:name(d.town.port)+' staff',owed:d.town.arrears,since:s.day});
  s.powers.concession=null;
}
export function bidAction(s,action,id,port,receipt){
  const b=s.powers,d=b.concession,o=b.offer;
  const stale=()=>s.say('Review the current settlement terms.',false);
  if(action==='withdraw'){
    if(!o || o.port!==port || o.id!==id || o.due<=s.day || receipt!==o.due+'.'+o.amount)return stale();
    refund(s);
    return s.say('Bid withdrawn. '+gt(o.amount)+' returned.');
  }
  if(action==='bid'){
    const c=owned(b.accounts[id],port);
    const q=c && bidOptions(s,id,c).find(r=>r.receipt===receipt);
    if(!q || q.blocker)return s.say(q?.blocker || 'This review has expired.',false);
    s.company.cash-=q.amount; // Escrow is neither a sale nor an expense until award.
    b.offer={id,port,due:c.review,filed:c.filed,previous:c.transferred,amount:q.amount};
    return s.say(gt(q.amount)+' in escrow until day '+c.review+'.');
  }
  if(!d || d.id!==id || d.town.port!==port)return stale();
  const key=String(d.town.transferred);
  if(action==='resupply'){
    const lot=transferLots(s,d).find(row=>row.receipt===receipt);
    if(!lot)return stale();
    consumeCargo(s,lot.g,lot.qty);
    d.town.stores[lot.g]+=lot.qty;
    d.town.shipped+=lot.qty;
    d.town.spent+=lot.cost; // Inventory cost paid on acquisition, no second cash charge.
    return s.say('Transferred '+lot.qty+' '+lot.g+' at a book cost of '+gt(lot.cost)+'.');
  }
  if(action==='relinquish' && receipt===key){
    close(s,d);
    return s.say('Operating rights relinquished. Unpaid wages remain due.');
  }
  if(action==='budget'){
    const limit=limits.find(l=>receipt===key+'.'+l);
    if(limit===undefined)return stale();
    d.limit=limit;
    return s.say('Settlement spending capped at '+gt(limit)+' per 28 days.');
  }
  return stale();
}

export function adjudicate(s,old,opponent,report){
  const b=s.powers,o=b.offer;
  if(!o)return false;
  const {id,amount,port}=o;
  const eligible=matches(o,id,old?.c) && old.id===id && !blocker(s,id);
  if(eligible && s.day<o.due)return false;
  const score=strength(s,id,prices.indexOf(amount));
  if(!eligible || (opponent && opponent.score>=score)){
    refund(s);
    report(s,name(port)+' · '+(!eligible?'Review cancelled or eligibility lost.':'Outbid '+opponent.score+' to '+score+'.')+' '+gt(amount)+' returned.',true);
    return false;
  }
  b.offer=null;
  s.trackFinance({otherExpense:amount});
  old.a.cash+=amount;
  old.a.sales+=amount;
  const town=readSettlement({...old.c,transferred:s.day,review:0,arrears:0,earned:0,spent:0,paid:0,shipped:0,lost:0});
  b.concession={...logistics(s),id,price:amount,limit:14000,last:0,town};
  b.awards++;
  report(s,'HQ won '+name(port)+' for '+gt(amount)+'. '+town.people+' residents. First operating bill in 28 days.',true);
  return true;
}

// A local service contract supplies the convoy and its spares. Cargo still
// comes out of the original depot. The former operator pays nothing.
export function manageConcession(s,report){
  const d=s.powers.concession;
  if(!d)return;
  const c=d.town, before=s.company.cash;
  const wallet={cash:Math.min(d.limit,Math.max(0,before-reserveBalance(s))),stock:3,offices:1};
  const pay=(a,n)=>{
    if(a.cash<n)return false;
    a.cash-=n;
    s.company.cash-=n;
    if(n)s.trackFinance({otherExpense:n});
    return true;
  };
  const invoice=(a,n)=>{s.company.cash+=n;s.trackFinance({income:n});};
  const reason=runSettlement(s,d.id,wallet,pay,invoice,4,c,businessCycle(s).cut);
  // One paid fabrication batch per healthy review. Buyers take a
  // maximum of 24 certified cases. Nothing pays until cargo returns.
  if(!reason && !c.hardship && c.health>=60 && c.staff>=8 && c.stores.parts>=1 && d.cases<24){
    c.stores.parts--;
    d.cases=Math.min(24,d.cases+Math.min(12,Math.floor(c.staff/3)));
  }
  d.last=s.company.cash-before;
  if(reason){
    close(s,d);
    report(s,name(c.port)+' closed after '+reason+'. Operating rights lost.',true);
  }else if(c.hardship || c.arrears)report(s,name(c.port)+' · '+c.hardship+'/7 periods of hardship. Check supplies and budget.',true);
}
