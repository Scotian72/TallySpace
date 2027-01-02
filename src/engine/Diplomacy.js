// Pacts and contacts expire on a half-open interval [signed, until).
// Attack offers are funded at deployment and tied to one command, not a name.
import { rings, float, standing, remember, setFunds } from './Underworld.js';
import { bosses, news, guards } from './NetworkRoster.js';
import { hashString } from './Appearance.js';
import { recordPosting } from './CrewCareer.js';
import { identifyCrew } from './CrewRelations.js';
import { protection } from './FieldOps.js';
import { addHeat } from './Work.js';
import { changeStanding } from './Reach.js';
import { formatTallies as money } from '../currency.js';
import { systemById } from '../data/systems.js';

const keys=Object.keys(bosses);
const live=(r,k)=>Object.values(r.ports).includes(k);
const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
const roll=(s,key)=>hashString(s.market.rng.seed+'/'+key)%100;
const port=id=>systemById[id].short;
const name=k=>rings[k].name;
const shipName=(k,i)=>bosses[k].hulls[i][0];
const back=(s,k,n)=>setFunds(s,k,Math.min(18000,float(s,k)+n));
const periods={truce:21,cover:28,alliance:42};
const aliases={
 splice:['Kit Gant','Caro Dias','Ivo Neri'],
 kiln:['Eda Hall','Tomas Brill','Lo Beck'],
 tide:['Ren Marsh','Val Orr','Joss Ahn']
};
const cycle=s=>Math.floor((s.day-1)/28);
const agent=(s,k,n)=>aliases[k][(roll(s,'source/'+k)+n)%3];
const officer=(s,k,n)=>roll(s,'cover/'+k+'/'+n)<25;
const assigned=(r,kind)=>keys.find(k=>r.diplomacy.pacts[k]?.kind===kind);
export const initial=()=>({pacts:{},contacts:{},used:{},offers:{},aid:{},retry:{}});
export function load(raw,r,s){
  const d=initial();
  if(!raw)return d;
  const future=(x,days)=>Number.isSafeInteger(x)&&x>s.day&&x<=s.day+days;
  for(const k of keys){
    if(!live(r,k))continue;
    const a=raw.pacts?.[k],o=r.orders[k];
    if(a&&typeof a.kind==='string'&&Object.hasOwn(periods,a.kind)&&future(a.until,periods[a.kind])&&
       !(o?.against==='player'&&(a.kind!=='cover'||a.port===o.target))&&!(r.hunt?.k===k&&a.kind!=='cover')){
      if(a.kind==='truce')d.pacts[k]={kind:a.kind,until:a.until};
      else if(typeof a.port==='string'&&r.ports[a.port]==='player'&&[0,1,2].includes(a.ship)&&
        a.ship!==o?.ship&&!(r.hunt?.k===k&&r.hunt.ship===a.ship)&&r.ships[k][a.ship].port===a.port&&
        !Object.values(d.pacts).some(v=>v.port===a.port||v.kind==='alliance'&&a.kind==='alliance'))
        d.pacts[k]={kind:a.kind,until:a.until,ship:a.ship,port:a.port};
    }
    if(future(raw.retry?.[k],7))d.retry[k]=raw.retry[k];
    if(raw.used?.[k]===cycle(s))d.used[k]=cycle(s);
    const c=raw.contacts?.[k];
    if(c&&d.used[k]===cycle(s)&&c.period===cycle(s)&&typeof c.checked==='boolean')
      d.contacts[k]={period:c.period,checked:c.checked};
    const b=raw.offers?.[k];
    if(b&&o?.against==='player'&&o.due===b.due&&b.target===o.target&&Number.isSafeInteger(b.person)&&
       typeof b.entry==='string'&&b.entry.length<=100&&Number.isSafeInteger(b.reward)&&b.reward>=1500&&b.reward<=4500)
      d.offers[k]={entry:b.entry,person:b.person,reward:b.reward,target:o.target,due:o.due};
    if(o&&raw.aid?.[k]===o.due&&o.against!=='player')d.aid[k]=o.due;
  }
  return d;
}
export const reserved=(r,k,i)=>r.diplomacy?.pacts[k]?.ship===i;
export function protectedAt(r,k,p){
  const a=r.diplomacy.pacts[k];
  return a&&(a.kind!=='cover'||a.port===p);
}
export function support(s,p,day){
  const r=s.rackets;
  return keys.flatMap(k=>{
    const a=r.diplomacy.pacts[k];
    if(a?.port!==p||day>=a.until)return [];
    const v=r.ships[k][a.ship];
    if(!v.hp||v.ready>day)return [];
    return [{name:shipName(k,a.ship),i:a.ship,ally:k,score:Math.round(bosses[k].hulls[a.ship][2]*v.hp/100)}];
  });
}
function end(s,k,why){
  const r=s.rackets,d=r.diplomacy,a=d.pacts[k];
  if(!a)return;
  if(a.port){
    const v=r.ships[k][a.ship];
    v.ready=Math.max(v.ready,s.day+2);
  }
  delete d.pacts[k];
  news(s,name(k)+' · '+a.kind+' ended. '+why);
}
export function betray(s,k){
  if(!s.rackets.diplomacy.pacts[k])return;
  end(s,k,'You broke the agreement. Two more trust lost and six extra heat.');
  remember(s,k,-2);
  addHeat(s,6,'broken pact');
}

function temptation(c,reward){
  const trust=c.captainRecord?.trust??50;
  return cap(Math.round(38+(c.greed??50)*.5+Math.min(22,reward/220)+(c.wageArrears?25:0)
    -trust*.38-(c.loyalty??50)*.44-(c.morale??50)*.25),2,95);
}
function watchman(s,b){
  const g=guards(s,b.target).find(x=>x.entry?.id===b.entry);
  const c=g?.ship.captain;
  return c?.personnelId===b.person&&c.isFit?g:null;
}
function wallet(c,n){
  const a=c.forgeAccount??={paid:0,saved:0,used:0,days:0,last:0};
  a.saved+=n;
  a.draws=(a.draws??0)+n;
}
function release(s,k){
  const d=s.rackets.diplomacy,b=d.offers[k];
  if(!b)return;
  delete d.offers[k];
  if(live(s.rackets,k))back(s,k,b.reward);
}
export function solicit(s,k,o){
  if(o.against!=='player')return;
  const reward=1500+30*roll(s,'bid/'+k+'/'+o.due);
  if(float(s,k)<reward+1000)return;
  const g=guards(s,o.target).filter(x=>{
    const c=x.entry?.ship.captain;
    return c?.isFit&&!c.robot&&!c.isFounder&&!c.isPartner;
  }).sort((a,b)=>temptation(b.ship.captain,reward)-temptation(a.ship.captain,reward))[0];
  if(!g)return;
  const c=g.ship.captain;
  setFunds(s,k,float(s,k)-reward);
  s.rackets.diplomacy.offers[k]={entry:g.entry.id,person:identifyCrew(s,c),reward,target:o.target,due:o.due};
  news(s,name(k)+' offered '+c.name+' '+money(reward)+' to stand down at '+port(o.target)+' on day '+o.due+'.');
}
export function decide(s,k){
  const d=s.rackets.diplomacy,b=d.offers[k];
  if(!b)return;
  const g=watchman(s,b);
  if(!g){release(s,k);return;}
  const c=g.ship.captain;
  const sold=roll(s,'bribe/'+k+'/'+b.person+'/'+b.due)<temptation(c,b.reward);
  if(sold){
    delete d.offers[k];
    wallet(c,b.reward);
  }else release(s,k);
  c.loyalty=cap((c.loyalty??50)+(sold?-10:3),0,100);
  const detail=(sold?'Took ':'Refused ')+money(b.reward)+' from '+name(k)+(sold?' and sat out the defence of ':' and defended ')+port(b.target)+'.';
  recordPosting(s,c,g.ship,detail);
  news(s,c.name+' · '+detail);
  return sold?b.entry:undefined;
}
export function mutual(s,k,o){
  const d=s.rackets.diplomacy;
  if(d.pacts[o.against]?.kind==='alliance'){
    if(d.aid[k]===o.due)remember(s,o.against,1);
    else {
      end(s,o.against,'You ignored the call at '+port(o.target)+'. Two trust lost.');
      remember(s,o.against,-2);
    }
  }
  delete d.aid[k];
}
export function tick(s){
  const r=s.rackets,d=r.diplomacy;
  for(const k of keys){
    const a=d.pacts[k],b=d.offers[k],o=r.orders[k];
    if(a){
      if(!live(r,k))end(s,k,'The network dissolved.');
      else if(a.until<=s.day)end(s,k,'Term completed.');
      else if(a.port&&r.ports[a.port]!=='player')end(s,k,'The desk changed hands.');
      else if(a.port&&!r.ships[k][a.ship].hp)end(s,k,'The guard ship was disabled.');
    }
    if(b&&(!o||o.due!==b.due||o.target!==b.target||!watchman(s,b))){
      release(s,k);
      news(s,name(k)+' withdrew its offer at '+port(b.target)+'.');
    }
    if(!live(r,k)||d.used[k]!==cycle(s)){delete d.contacts[k];delete d.used[k];}
    if(!live(r,k)||d.retry[k]<=s.day)delete d.retry[k];
    if(!o||o.due!==d.aid[k])delete d.aid[k];
  }
}

function cancelAttack(s,k){
  const r=s.rackets,o=r.orders[k];
  if(!o)return;
  r.ships[k][o.ship].ready=s.day+7;
  delete r.orders[k];
  delete r.diplomacy.aid[k];
  release(s,k);
}
function peace(s,k,p){
  const r=s.rackets;
  if(r.orders[k]?.against==='player'&&(!p||r.orders[k].target===p))cancelAttack(s,k);
  if(!p&&r.hunt?.k===k){
    r.ships[k][r.hunt.ship].ready=s.day+2;
    r.hunt=null;
  }
}
function bill(s,n){
  s.company.cash-=n;
  s.rackets.spent+=n;
  s.trackFinance({otherExpense:n});
}
export function view(s,k){
  const r=s.rackets,d=r.diplomacy;
  if(!keys.includes(k)||!live(r,k))return null;
  const trust=standing(s,k),pact=d.pacts[k],b=d.offers[k],g=b&&watchman(s,b);
  const c=g?.ship.captain;
  const hunt=r.hunt?.k===k;
  const premium=r.orders[k]?.against==='player'?2400:0;
  const price=Math.round(2400+premium+Math.round(s.heat/5)*50-trust*180+(hunt?1200:0));
  const cover=4800-trust*200,alliance=2800-trust*150;
  const ship=r.ships[k].findIndex((v,i)=>v.hp>=55&&v.ready<=s.day&&r.orders[k]?.ship!==i&&
    !(hunt&&r.hunt.ship===i)&&!reserved(r,k,i));
  const ports=Object.keys(r.ports).filter(p=>r.ports[p]==='player'&&!Object.values(d.pacts).some(a=>a.port===p));
  const contact=d.contacts[k],period=cycle(s);
  const ally=assigned(r,'alliance');
  const calls=Object.entries(r.orders).filter(([,o])=>o.against===k&&pact?.kind==='alliance'&&o.due<pact.until)
    .map(([enemy,o])=>({enemy,...o,paid:d.aid[enemy]===o.due}));
  return {k,pact,trust,hunt,price,premium,cover,alliance,ship,ports,calls,
    offer:c?{...b,captain:c.name,ship:g.name,risk:temptation(c,b.reward),arrears:!!c.wageArrears}:null,
    blocked:trust<3?'Earn 3 trust by honouring dispatches.':ally?'Only one alliance at a time.':null,
    retry:d.retry[k],chance:cap(45+trust*6-Math.floor(s.heat/4),10,90),discount:Math.ceil(price*.7),
    contact,alias:agent(s,k,period),used:d.used[k]===period,refresh:(period+1)*28+1,
    vet:900-protection(s,'flagship')*12,exposed:contact?.checked&&officer(s,k,period),
    target:r.orders[k]?.target};
}
export function action(s,op,k,arg){
  const block=s.guard();if(block)return block;
  const fail=msg=>s.say(msg,false);
  if(s.isFleetView||s.ship.travelPlan||s.currentSystem.wild)return fail('Dock at a port to negotiate.');
  const v=view(s,k);
  if(!v)return fail('No such network here.');
  const r=s.rackets,d=r.diplomacy,ok=msg=>s.say(news(s,msg));
  const afford=n=>s.company.cash>=n;
  if(op==='end'&&v.pact){
    end(s,k,'You withdrew. No refund. One trust lost.');
    remember(s,k,-1);
    return s.say('Agreement ended.');
  }
  if(op==='aid'&&v.calls.some(x=>x.enemy===arg&&!x.paid)&&afford(1200)){
    bill(s,1200);
    d.aid[arg]=r.orders[arg].due;
    return ok('Paid 1,200 GT for reinforcements at '+port(r.orders[arg].target)+' · +35 defence for this attack.');
  }
  if(!v.pact&&['truce','counter','cover','alliance'].includes(op)){
    const kind=op==='counter'?'truce':op,guard=kind!=='truce';
    if(guard&&(!v.ports.includes(arg)||v.ship<0))return fail('Needs a free network ship and a brokerage you control.');
    if(kind==='alliance'&&v.blocked)return fail(v.blocked);
    const cost=op==='counter'?v.discount:kind==='truce'?v.price:v[kind];
    if(!afford(cost))return fail('Insufficient funds.');
    if(op==='counter'){
      if(v.retry>s.day)return fail('The boss refused. Wait until day '+v.retry+'.');
      if(roll(s,'counter/'+k+'/'+s.day)>=v.chance){
        d.retry[k]=s.day+7;
        return ok(bosses[k].name+' refused. No charge. Full terms still available.');
      }
    }
    bill(s,cost);
    back(s,k,cost);
    peace(s,k,kind==='cover'?arg:null);
    const a=d.pacts[k]={kind,until:s.day+periods[kind]};
    if(guard){
      a.port=arg;a.ship=v.ship;
      const ship=r.ships[k][a.ship];
      ship.port=arg;ship.ready=s.day+2;
    }
    return ok(name(k)+' · '+kind+' for '+money(cost)+' through day '+(a.until-1)+'.'+
      (guard?' '+shipName(k,v.ship)+' reaches '+port(arg)+' on day '+(s.day+2)+'.':''));
  }
  if(op==='match'&&v.offer&&afford(v.offer.reward)){
    const b=v.offer,g=watchman(s,b),c=g.ship.captain;
    bill(s,b.reward);
    wallet(c,b.reward);
    release(s,k);
    c.loyalty=cap((c.loyalty??50)+4,0,100);
    recordPosting(s,c,g.ship,'Company matched the '+name(k)+' offer of '+money(b.reward)+'.');
    return ok(c.name+' took your bonus. '+g.name+' will defend if still on station.');
  }
  if(op==='hire'&&!v.used&&afford(850)){
    bill(s,850);
    d.used[k]=cycle(s);
    d.contacts[k]={period:cycle(s),checked:false};
    return ok(v.alias+' is on your payroll through day '+(v.refresh-1)+'. Their identity is unconfirmed.');
  }
  if(v.contact){
    if(op==='check'&&!v.contact.checked&&afford(v.vet)){
      bill(s,v.vet);
      v.contact.checked=true;
      return ok(v.alias+(officer(s,k,cycle(s))?' is an undercover officer. Cut contact to avoid exposure.':' checks out.'));
    }
    if(op==='dismiss'){
      delete d.contacts[k];
      return ok('Cut contact with '+v.alias+'. No further exposure.');
    }
    if(!v.exposed&&((op==='divert'&&v.target)||(op==='escape'&&v.hunt))){
      delete d.contacts[k];
      if(officer(s,k,cycle(s))){
        bill(s,1800);
        s.stats.fines=(s.stats.fines??0)+1800;
        addHeat(s,14,'undercover sting');
        changeStanding(s,s.ship.location,-3);
        return ok('Undercover officer '+v.alias+' exposed you. Orders unchanged. 1,800 GT fine, +14 heat, −3 local standing.');
      }
      if(op==='divert')cancelAttack(s,k);
      else {
        r.ships[k][r.hunt.ship].ready=s.day+2;
        r.hunt=null;
      }
      remember(s,k,-1);
      return ok(v.alias+' sent false orders. '+(op==='divert'?'Attack on '+port(v.target)+' cancelled.':'Pursuit ended.')+' One trust lost.');
    }
  }
  return fail('Check the price and current terms. This action is unavailable.');
}
