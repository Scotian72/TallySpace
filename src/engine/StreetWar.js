// Criminal organisations fight over brokerage rights, never sovereignty.
// The same purse pays for a fence bid, a courier, repairs and a challenge.
import { FRAMES } from '../data/shipyard.js';
import { systemById } from '../data/systems.js';
import { formatTallies as money } from '../currency.js';
import { hashString } from './Appearance.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { rings, ringAt, remember, standing, float, setFunds, contactCovers } from './Underworld.js';
import { holdFree } from './Trade.js';
import { landingCosts } from './BondedTrade.js';
import { addHeat } from './Work.js';
import { changeStanding, securityOf } from './Reach.js';
import { recordRaid } from './RaidResponse.js';

export const bosses={
  splice:{name:'Anja Quill',role:'signals',motive:'Buys access to inspection logs.',job:'Inspection roster',rival:'kiln',fee:3100,
    hulls:[['Blue Hour','picket',56],['Sideband','sprat',39],['Quiet Wire','light',44]]},
  kiln:{name:'Rafi Serrat',role:'security',motive:'Uses armoured cutters to hold the docks.',job:'Foundry payroll keys',rival:'tide',fee:3460,
    hulls:[['Red Anvil','leeguard',67],['Slag Rain','picket',51],['Rivet','medium',45]]},
  tide:{name:'Mara Venn',role:'navigator',motive:'Pays for schedules and fast couriers.',job:'Convoy departure slate',rival:'splice',fee:3270,
    hulls:[['Salt Widow','medium',60],['Tidepool','sprat',41],['Low Lantern','packet',46]]}
};
const keys=Object.keys(bosses);
const valid=k=>keys.includes(k);
const short=id=>systemById[id].short;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const num=(n,max,d=0)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:d;
const territories=()=>keys.flatMap(k=>rings[k].ports);
const name=k=>k==='player'?'Your outfit':rings[k].name;
const owned=(r,k)=>Object.keys(r.ports).filter(p=>r.ports[p]===k);
const openPost=s=>s.outlawPost&&!s.outlawPost.closed&&s.outlawPost.opens<=s.day;
const draw=(s,key)=>hashString([s.market?.rng?.seed,s.day,key].join('/'))%100;
const active=(s,v)=>v.hp>0&&s.day>=v.ready;
const shortName=(k,i)=>bosses[k].hulls[i][0];
const title=(k,i)=>shortName(k,i)+' · '+rings[k].name;

export function initial(){
  const ports={},ships={};
  for(const k of keys){
    const ids=rings[k].ports;
    ids.forEach(p=>ports[p]=k);
    ships[k]=bosses[k].hulls.map((_,i)=>({port:ids[i],hp:100,ready:0}));
  }
  return {ports,ships,orders:{},paydays:{},raids:{},claims:{},policy:{},paidWatch:{},news:[],job:null,hunt:null,fight:null,
    received:0,spent:0,jobs:0,leaks:0};
}
export function load(raw,s){
  const r=initial(),day=s.day;
  if(!raw)return r;
  for(const p of territories()){
    const k=raw.ports?.[p];
    if(valid(k)||k==='player')r.ports[p]=k;
    if(k==='player'){
      r.claims[p]=num(raw.claims?.[p],day,day);
      if(num(raw.paidWatch?.[p],day+7)>=day)r.paidWatch[p]=raw.paidWatch[p];
      r.policy[p]=['quiet','guard','collect'].includes(raw.policy?.[p])?raw.policy[p]:'collect';
    }
    const attempt=num(raw.raids?.[p],day);
    if(attempt)r.raids[p]=attempt;
    const paid=num(raw.paydays?.[p],day);
    if(paid)r.paydays[p]=paid;
  }
  for(const k of keys){
    r.ships[k].forEach((v,i)=>{
      const a=raw.ships?.[k]?.[i];
      if(!a||!ringAt(a.port))return;
      v.port=a.port;v.hp=num(a.hp,100,100);v.ready=num(a.ready,day+30);
    });
    const o=raw.orders?.[k];
    if(ringAt(o?.target)&&r.ports[o.target]===o.against&&o.against!==k&&
      num(o.due,day+7)>day&&[0,1,2].includes(o.ship)&&owned(r,k).length)
      r.orders[k]={target:o.target,against:o.against,ship:o.ship,due:o.due};
  }
  for(const f of ['received','spent','jobs','leaks'])r[f]=num(raw[f],1e12);
  const j=raw.job;
  if(valid(j?.k)&&ringAt(j.from)&&systemById[j.from].connectedSystems.includes(j.to)&&
    num(j.day,day)&&j.due>=day&&num(j.due,j.day+18)&&num(j.fee,7600)>0)
    r.job={k:j.k,from:j.from,to:j.to,day:j.day,due:j.due,fee:j.fee};
  const h=raw.hunt;
  if(valid(h?.k)&&[0,1,2].includes(h.ship)&&num(h.until,day+14)>=day&&owned(r,h.k).length)
    r.hunt={k:h.k,ship:h.ship,until:h.until};
  const a=raw.fight;
  if(s.pendingCombat?.enemy==='raiders'&&valid(a?.k)&&[0,1,2].includes(a.ship)&&
    (a.kind==='revenge'||(a.kind==='claim'&&r.ports[a.port]===a.k&&s.ship.location===a.port))){
    r.fight={k:a.k,ship:a.ship,kind:a.kind,port:a.port};
    identify(s.pendingCombat,a.k,a.ship);
  }
  if(Array.isArray(raw.news))r.news=raw.news.filter(v=>typeof v==='string').slice(0,8).map(v=>v.slice(0,250));
  return r;
}
function news(s,text,log=true){
  const r=s.rackets;
  r.news.unshift('Day '+s.day+' · '+text);
  r.news.length=Math.min(r.news.length,8);
  if(log)s.log(text);
  return text;
}
function spend(s,k,n){
  const cash=float(s,k);
  if(cash<n)return false;
  setFunds(s,k,cash-n);
  return true;
}
export const carrying=s=>!s.isFleetView&&!!s.rackets?.job;
export function lose(s,why='lost in transit'){
  if(!carrying(s))return;
  const j=s.rackets.job;
  s.rackets.job=null;
  remember(s,j.k,-2);
  if(owned(s.rackets,j.k).length)setFunds(s,j.k,Math.min(18000,float(s,j.k)+j.fee));
  return news(s,bosses[j.k].job+' '+why+'. No fee. '+bosses[j.k].name+' lost two trust.');
}
const odds=(s,id,heat,day)=>clamp(Math.round(4+securityOf(s,id)*.21+heat*.28)
  -(contactCovers(s,id,day)?18:0)-(s.activeCrew().some(c=>c.archetype==='Black Market Runner')?4:0),4,80);
export function inspect(s,id){
  if(!carrying(s)||systemById[id]?.wild)return;
  if(s.marketRng.int(1,100)>odds(s,id,s.heat,s.day))return;
  s.company.cash-=1300;
  bookFlagshipFinance(s,{fees:1300});
  s.stats.fines=(s.stats.fines??0)+1300;
  addHeat(s,10,'intercepted dispatch');
  changeStanding(s,id,-3);
  lose(s,'seized by customs · '+money(1300)+' fine');
}
function offer(s,k,from){
  const b=bosses[k];
  const lanes=systemById[from].connectedSystems.filter(id=>!systemById[id].wild&&s.laneOpen(from,id));
  if(!lanes.length)return null;
  const to=lanes[(hashString(from)+Math.floor((s.day-1)/7))%lanes.length];
  const leg=landingCosts(s,to);
  const due=s.day+Math.min(18,leg.days+3);
  const fee=Math.min(7600,b.fee+1500+Math.round(leg.running*.25)+standing(s,k)*350);
  const ready=(s.rackets.paydays[from]??-6)+7;
  const blocker=s.rackets.hunt?.k===k?'The boss has a ship hunting you.':ready>s.day?'Next consignment on day '+ready+'.':standing(s,k)<=-3?'The boss refuses to hire you.':
    leg.days>18?'The deadline is out of reach.':float(s,k)<fee?'The boss cannot cover the fee.':
    holdFree(s)<1?'Free one cargo unit.':null;
  return {k,from,to,day:s.day,due,fee,blocker,net:fee-leg.running-leg.patrol,risk:odds(s,to,leg.heat,s.day+leg.days)};
}
function rival(s,k){
  const others=[bosses[k].rival,...keys];
  return others.find(id=>id!==k&&owned(s.rackets,id).length&&standing(s,id)>-3);
}
function startHunt(s,k){
  const r=s.rackets;
  const ship=r.ships[k].findIndex((v,i)=>active(s,v)&&r.orders[k]?.ship!==i);
  if(ship<0||!owned(r,k).length||!spend(s,k,1200))return 'No ship could pursue.';
  r.hunt={k,ship,until:s.day+14};
  return shortName(k,ship)+' will intercept your next flight through their territory through day '+r.hunt.until+'.';
}
function settle(s,leak){
  const r=s.rackets,j=r.job;
  if(!j||s.ship.location!==j.to||s.day>j.due)return s.say('Meet the recipient before the deadline.',false);
  const k=j.k,other=rival(s,k);
  const fee=leak?j.fee+1700:j.fee;
  if(leak&&(!other||r.hunt||!spend(s,other,fee)))return s.say('No funded buyer for the leak.',false);
  r.job=null;
  s.company.cash+=fee;
  bookFlagshipFinance(s,{income:fee});
  addHeat(s,leak?12:4,'underworld dispatch');
  if(!leak){
    remember(s,k,2);r.jobs++;
    return s.say(news(s,bosses[k].name+' paid '+money(fee)+' for the sealed '+bosses[k].job.toLowerCase()+'.'));
  }
  r.leaks++;
  remember(s,k,-5);remember(s,other,2);
  const order=r.orders[k];
  if(order){
    r.ships[k][order.ship].ready=s.day+7;
    delete r.orders[k];
  }
  return s.say(news(s,bosses[other].name+' paid '+money(fee)+' for the leak. '+
    (order?'The attack on '+short(order.target)+' was called off. ':'')+startHunt(s,k)));
}
function identify(c,k,i){
  c.name=title(k,i);
  c.ringFrame=bosses[k].hulls[i][1];
  c.ships=FRAMES[c.ringFrame].name;
}
function fight(s,k,ship,kind,port){
  const v=s.rackets.ships[k][ship];
  const threat=Math.max(22,Math.round(bosses[k].hulls[ship][2]*(.55+v.hp*.0045)));
  const c=s.startContactCombat('raiders',threat);
  identify(c,k,ship);
  c.enemyHull=Math.min(c.enemyHull,v.hp);
  c.lines=[c.name+' closes on '+s.ship.name+'. '+(kind==='claim'?'Drive them off to take the brokerage.':'The boss knows who sold the dispatch.')];
  s.rackets.fight={k,ship,kind,port};
  news(s,c.lines[0]);
}
export function intercept(s){
  const r=s.rackets,h=r?.hunt,plan=s.ship.travelPlan;
  if(!h||!plan||s.isFleetView||s.pendingCombat||s.pendingEvent||s.pendingFleetCall||h.until<s.day)return false;
  if(![plan.from,plan.to].some(id=>r.ports[id]===h.k))return false;
  if(!active(s,r.ships[h.k][h.ship]))return false;
  r.hunt=null;
  fight(s,h.k,h.ship,'revenge',plan.to);
  return true;
}
function transfer(s,port,k){
  const r=s.rackets,old=r.ports[port];
  // Accrue the old rate up to transfer day. Never reprice past income.
  for(const id of [old,k])if(valid(id))setFunds(s,id,float(s,id));
  r.ports[port]=k;
  if(k==='player'){r.claims[port]=s.day;r.policy[port]='collect';}
  else {delete r.claims[port];delete r.policy[port];delete r.paidWatch[port];}
  for(const key of keys)if(r.orders[key]?.target===port)delete r.orders[key];
  let msg=name(k)+' took the '+short(port)+' brokerage from '+name(old)+'.';
  if(valid(old)&&!owned(r,old).length){
    delete r.orders[old];
    if(r.hunt?.k===old)r.hunt=null;
    setFunds(s,old,0);
    msg+=' '+bosses[old].name+' dissolved '+name(old)+'.';
  }
  return news(s,msg,old==='player'||k==='player');
}
export function finish(s,outcome){
  const r=s.rackets,a=r?.fight;
  if(!a)return '';
  r.fight=null;
  const {k,ship,kind,port}=a;
  const v=r.ships[k][ship];
  if(outcome==='won'||outcome==='surrendered'){
    v.hp=0;v.ready=s.day+21;
    if(r.hunt?.k===k&&r.hunt.ship===ship)r.hunt=null;
    if(kind==='claim'&&openPost(s)&&r.ports[port]===k)return transfer(s,port,'player');
    return news(s,shortName(k,ship)+' is out of service. The pursuit has ended.');
  }
  v.hp=Math.max(1,Math.min(v.hp,Math.round(s.pendingCombat.enemyHull)));v.ready=s.day+3;
  return news(s,shortName(k,ship)+' held the line. '+(kind==='claim'?'The brokerage stays with '+name(k)+'.':'The pursuit has ended.'));
}

function guards(s,p){
  const rows=[];
  function stationed(ship){
    return ship.location===p&&!ship.travelPlan&&!ship.activeContract&&!ship.laidUp&&!ship.yardWork&&ship.integrity>=35;
  }
  if(stationed(s.ship)&&s.activeCrew().length&&!s.getImpoundBlocker('flagship',s.ship))
    rows.push({name:s.ship.name,score:s.getCombatRating(),ship:s.ship});
  for(const e of s.fleet){
    if(!stationed(e.ship)||!e.ship.captain||s.getImpoundBlocker(e.id,e.ship))continue;
    const v=s.fleetView(e);
    if(v.activeCrew().length<e.ship.minCrew)continue;
    rows.push({name:e.ship.name,score:v.getCombatRating(),ship:e.ship});
  }
  return rows.sort((a,b)=>b.score-a.score).slice(0,3);
}
function watch(s,p,k){
  if(k==='player')return guards(s,p);
  const r=s.rackets;
  return r.ships[k].flatMap((v,i)=>v.port===p&&active(s,v)&&r.orders[k]?.ship!==i&&
    !(r.hunt?.k===k&&r.hunt.ship===i)?[{name:shortName(k,i),i,score:Math.round(bosses[k].hulls[i][2]*v.hp/100)}]:[]);
}
function assess(s,k,o){
  const v=s.rackets.ships[k][o.ship];
  const force=bosses[k].hulls[o.ship][2]*v.hp/100+(k==='kiln'?8:0);
  const defenders=watch(s,o.target,o.against);
  const extra=s.rackets.paidWatch[o.target]>=s.day?35:0;
  const strength=defenders.reduce((n,d)=>n+d.score,extra);
  return {defenders,chance:clamp(Math.round(44+(force-strength)*.78),8,91)};
}
function resolve(s,k,o){
  const r=s.rackets,v=r.ships[k][o.ship];
  delete r.orders[k];
  if(r.ports[o.target]!==o.against||!active(s,v))return;
  const {chance,defenders}=assess(s,k,o);
  const victory=draw(s,'attack'+k)<chance;
  const p=o.target,defender=defenders[0];
  const wrecked=!victory&&defender&&draw(s,'disable'+k)<22;
  v.hp=wrecked?0:Math.max(0,v.hp-(victory?18:48));
  v.ready=s.day+(v.hp?4:21);
  if(defender){
    if(o.against==='player'){
      defender.ship.applyDamage(victory?12:4);
      news(s,defender.name+' took fire defending '+short(p)+'.');
    }else{
      const d=r.ships[o.against][defender.i];
      d.hp=victory&&draw(s,'breach'+k)<16?0:Math.max(0,d.hp-(victory?47:16));
      d.ready=s.day+(d.hp?3:21);
    }
  }
  if(victory){
    v.port=p;
    transfer(s,p,k);
  }else news(s,shortName(k,o.ship)+' failed to displace '+name(o.against)+' at '+short(p)+'.',o.against==='player');
}
function deploy(s,k){
  const r=s.rackets;
  if(r.orders[k])return;
  const ship=r.ships[k].findIndex((v,i)=>active(s,v)&&v.hp>=55&&!(r.hunt?.k===k&&r.hunt.ship===i));
  if(ship<0)return;
  const target=territories().filter(p=>{
    const holder=r.ports[p];
    if(holder===k||Object.values(r.orders).some(o=>o.target===p))return false;
    if(holder==='player')return s.day-r.claims[p]>=7;
    // Bosses keep their last safe house until the player comes for it.
    return owned(r,holder).length>1;
  }).sort((a,b)=>priority(b)-priority(a))[0];
  function priority(p){
    const holder=r.ports[p];
    return (holder==='player'?110:holder===bosses[k].rival?58:0)+draw(s,k+p)-watch(s,p,holder).length*24;
  }
  if(!target||float(s,k)<3500||!spend(s,k,1900))return;
  const against=r.ports[target];
  r.orders[k]={target,against,ship,due:s.day+7};
  news(s,bosses[k].name+' sent '+shortName(k,ship)+' after '+short(target)+'. Expected day '+(s.day+7)+'.',against==='player');
}
function service(s,k,ports){
  const r=s.rackets;
  for(const [i,v] of r.ships[k].entries()){
    if(v.ready>s.day||r.orders[k]?.ship===i||(r.hunt?.k===k&&r.hunt.ship===i))continue;
    if(!v.hp){
      if(!spend(s,k,7800))continue;
      v.hp=75;v.ready=s.day+7;
    }else if(!spend(s,k,330)){
      v.ready=s.day+7;
      continue;
    }else if(v.hp<100&&spend(s,k,470))v.hp=Math.min(100,v.hp+22);
    const post=ports[i%ports.length];
    if(v.port!==post){v.port=post;v.ready=Math.max(v.ready,s.day+2);}
  }
}
function management(s,p){
  const r=s.rackets,post=s.outlawPost;
  if(!openPost(s)){
    const former=ringAt(p),live=keys.find(k=>owned(r,k).length);
    transfer(s,p,owned(r,former).length?former:live??former);
    return;
  }
  if(s.day-r.claims[p]<7)return;
  const staff=guards(s,p);
  const policy=r.policy[p];
  const costs=policy==='guard'?2050:1050;
  if(s.company.cash<costs){
    news(s,'Missed payroll at '+short(p)+'. The local crew switched sides.');
    transfer(s,p,keys.find(k=>owned(r,k).length)??ringAt(p));
    return;
  }
  if(policy==='guard')r.paidWatch[p]=s.day+7;
  else delete r.paidWatch[p];
  s.company.cash-=costs;
  s.trackFinance({otherExpense:costs});
  r.spent+=costs;
  const turnover=Math.max(0,2000+draw(s,p)*18-securityOf(s,p)*15+(staff.length?650:0));
  const take=Math.min(post.balance,Math.round(turnover*(policy==='quiet' ? .6:1)));
  post.balance-=take;
  s.company.cash+=take;
  s.trackFinance({income:take});
  r.received+=take;
  if(take&&policy!=='quiet')addHeat(s,2,'illegal brokerage');
  news(s,short(p)+' paid '+money(take)+' less '+money(costs)+' weekly wages.',false);
}
export function tick(s){
  const r=s.rackets;
  if(!r||s.isFleetView)return;
  if(r.job&&s.day>r.job.due)lose(s,'expired');
  if(r.hunt&&s.day>r.hunt.until){
    news(s,shortName(r.hunt.k,r.hunt.ship)+' gave up the hunt.');
    r.hunt=null;
  }
  if(s.day%7!==1)return;
  for(const p of owned(r,'player'))management(s,p);
  for(const [k,o] of Object.entries(r.orders))if(o.due<=s.day)resolve(s,k,o);
  for(const [i,k] of keys.entries()){
    const ports=owned(r,k);
    if(!ports.length)continue;
    service(s,k,ports);
    if((s.day-1)%56===7*(i*2+1))deploy(s,k);
  }
}
export function view(s){
  const r=s.rackets,p=s.ship.location;
  if(!r||s.isFleetView)return null;
  const k=!s.ship.travelPlan?r.ports[p]:null;
  const local=valid(k);
  const targets=Object.entries(r.orders).map(([key,o])=>({...o,k:key,...assess(s,key,o)}));
  const fleet=keys.map(key=>({key,ports:owned(r,key),trust:standing(s,key),cash:float(s,key),ships:r.ships[key]}));
  const defender=local?watch(s,p,k)[0]:null;
  const block=!local?'Dock at a rival brokerage.':!openPost(s)?'Open an outlaw post first.':
    r.raids[p]&&s.day<r.raids[p]+7?'The desk is locked down until day '+(r.raids[p]+7)+'.':
    s.getImpoundBlocker('flagship',s.ship)|| (s.ship.yardWork||s.ship.activeContract||s.ship.integrity<35||!s.activeCrew().length?'Bring a fit flagship off duty.':
    s.company.cash<3500?'Needs 3,500 GT for the operation.':null);
  const other=r.job?rival(s,r.job.k):null;
  return {r,p,k,local,targets,fleet,defender,block,other,
    canLeak:other&&!r.hunt&&float(s,other)>=r.job.fee+1700,
    offer:local&&!r.job?offer(s,k,p):null,
    holdings:owned(r,'player').map(id=>({id,guards:guards(s,id).map(d=>d.name)}))};
}
export function action(s,op,arg){
  const g=s.guard();if(g)return g;
  const fail=msg=>s.say(msg,false);
  if(s.isFleetView||s.ship.travelPlan)return fail('Dock the flagship first.');
  const v=view(s);
  if(!v)return fail('The network is unavailable.');
  const {r,p,k,offer:q,block,defender}=v;
  if(op==='accept'&&q&&q.to===arg&&!q.blocker&&spend(s,k,q.fee)){
    const {to,day,due,fee}=q;
    r.job={from:p,k,to,day,due,fee};
    r.paydays[p]=s.day;
    return s.say(news(s,bosses[k].name+' reserved '+money(fee)+'. Carry the dispatch to '+short(to)+' by day '+due+'.'));
  }
  if(op==='deliver'||op==='leak')return settle(s,op==='leak');
  if(op==='drop'&&r.job)return s.say(lose(s,'destroyed on your orders'));
  if(op==='claim'&&arg===p&&!block){
    r.raids[p]=s.day;
    s.company.cash-=3500;r.spent+=3500;
    s.trackFinance({otherExpense:3500});
    remember(s,k,-5);
    changeStanding(s,p,-6);
    addHeat(s,16,'brokerage raid');
    recordRaid(s,p,'flagship',2);
    if(!defender)return s.say(transfer(s,p,'player'));
    fight(s,k,defender.i,'claim',p);
    return s.say('Fight for '+short(p)+' against '+defender.name+'.');
  }
  if(['guard','quiet','collect'].includes(op)&&r.ports[arg]==='player'){
    r.policy[arg]=op;
    return s.say(news(s,short(arg)+' · '+({guard:'Hired guards',quiet:'Quiet collection',collect:'Full collection'})[op]+' from the next weekly settlement.'));
  }
  if(op==='yield'&&r.ports[arg]==='player'){
    const key=keys.find(id=>owned(r,id).length)??ringAt(arg);
    return s.say(transfer(s,arg,key));
  }
  return fail(block||q?.blocker||'This offer is no longer available.');
}
