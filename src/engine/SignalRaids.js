import {protection} from './FieldOps.js';
import { SECURITY as R, newWatch } from '../data/signalRaids.js';
import { systemById } from '../data/systems.js';
import { COMPANIES, COMPANY_BY_ID, COMPANY_CARRIERS } from '../data/companies.js';
import { DEMAND_ROUTES } from '../data/demand.js';
import { formatTallies as money } from '../currency.js';
import { holdFree, GOODS_NAME } from './Trade.js';
import { laneOpen } from './Reach.js';
import { note, localName } from './Dispatches.js';
import { witness } from './PostOffice.js';
import { seizeShipment } from './Demand.js';
import RNG from './RNG.js';

const isPort=p=>typeof p==='string'&&Object.hasOwn(systemById,p);
const firm=id=>typeof id==='string'&&Object.hasOwn(COMPANY_BY_ID,id);
const week=s=>1+Math.floor((s.day-1)/7);
const free=cash=>Math.max(0,Math.min(R.vaultCap,Math.floor(cash*R.share/100)));
const home=(s,id)=>id==='player'?s.watch.port:COMPANY_BY_ID[id].home;
const wallet=(s,id)=>{
  if(id==='player')return [s.company,'cash'];
  const op=COMPANY_CARRIERS[id];
  if(!op)return [s.firmBooks[id],'cash'];
  const d=s.demand[op.route];
  if(d.competition.firms[op.key].model==='closed'||(id==='marrow'&&s.reach.rival.status==='gone'))return null;
  return [d.accounts,op.key];
};
function exposed(s,id){
  const w=wallet(s,id);
  return w?free(w[0][w[1]]):0;
}
function pay(s,n){
  if(s.company.cash<n)return false;
  s.company.cash-=n;
  s.trackFinance({otherExpense:n});
  s.watch.stats.spent+=n;
  return true;
}
function credit(s,n){
  s.company.cash+=n;s.trackFinance({income:n});s.watch.stats.stolen+=n;
}
function log(s,text){
  s.watch.log.unshift({day:s.day,text});
  s.watch.log.length=Math.min(R.history,s.watch.log.length);
  return note(s,text);
}
const localFirms=COMPANIES.filter(c=>!COMPANY_CARRIERS[c.id]);
const lanes=Object.entries(COMPANY_CARRIERS);
const carrierId=(route,t)=>lanes.find(([,c])=>c.route===route.id&&c.key===t.booking?.carrierAccount)?.[0];
const dock=s=>!s.ship.travelPlan&&!s.ship.activeContract&&!s.currentSystem.wild&&!s.ship.yardWork;
const range=(s,port)=>s.ship.location===port&&!s.ship.travelPlan;
export function docket(s){
  return {office:s.watch.port,limit:exposed(s,'player')};
}
const sealed=s=>s.watch.secureUntil>=s.day;
const shipFor=(s,id)=>id==='flagship'?s.ship:s.getFleetShip(id)?.ship;
const serial=(ship,c)=>ship.registry+'|'+c.id+'|'+c.origin+'|'+c.destination;
const oreKey=(id,leg)=>'ore|'+id+'|'+leg.from+'|'+leg.to;
const sameLoad=(s,t)=>{
  if(t.load?.startsWith('colony|'))return s.frontierFreight.active.some(r=>'colony|'+r.id===t.load&&r.phase==='transit'&&r.cargo>0);
  if(t.load?.startsWith('ore|')){
    const id=t.load.split('|')[1];
    const h=t.ship==='flagship'?s.mining.hand:s.mining.claims[id]?.assignment;
    return !!h?.cargo&&h.leg&&!h.leg.checked&&oreKey(id,h.leg)===t.load&&(t.ship==='flagship'?h.id===id:h.shipId===t.ship);
  }
  const ship=shipFor(s,t.ship);
  return ship?.activeContract&&serial(ship,ship.activeContract)===t.load;
};
function roll(s,id,salt){
  // Dedicated stream. Reading the screen and reloading cannot reroll a raid.
  return new RNG((s.rng.seed^Math.imul(id,0x45d9f3b)^Math.imul(salt,0x9e3779b1))>>>0).int(1,100);
}
const defended=(s,id)=>s.watch.contacts.some(c=>c.id===id&&c.until>=s.day);

// Regional offices ship a weekly float. The money is removed from working
// cash until the branch clears it or the packet is physically seized.
export function openWeek(s){
  const b=s.watch;
  if(!s.comms.enabled||b.opened===week(s))return;
  b.opened=week(s);
  const due=(week(s)-1)*7+R.shipmentDays+1;
  if(due<=s.day)return;
  for(const c of localFirms){
    const r=s.firmBooks[c.id];
    const ports=systemById[c.home].connectedSystems.filter(p=>!systemById[p].wild&&laneOpen(s,c.home,p));
    const amount=Math.min(R.chestCap,Math.floor(r.cash*.08));
    if(!ports.length||amount<600||r.wear>=95)continue;
    const to=ports[(week(s)+c.id.length+s.rng.seed)%ports.length];
    r.cash-=amount;
    b.runs.push({firm:c.id,to,amount,due,opened:s.day});
  }
}

// Each carrier manifest refers back to a live booking. No copy of the load
// or its escrow is made. Diversions never appear on the original approach.
function traffic(s){
  const rows=s.watch.runs.filter(r=>r.due>s.day).map(r=>({
    key:'float-'+r.firm+'-'+r.opened,id:r.firm,from:home(s,r.firm),to:r.to,due:r.due,
    cargo:money(r.amount)+' in branch funds',run:r,escort:defended(s,r.firm)
  }));
  for(const route of DEMAND_ROUTES){
    const t=s.demand[route.id]?.tender;
    if(t?.phase!=='carrier'||t.due<=s.day||t.detour)continue;
    const id=carrierId(route,t);
    if(!id||!wallet(s,id))continue;
    rows.push({key:'ship-'+route.id+'-'+t.departed,id,from:route.from,to:route.to,due:t.due,
      cargo:t.units+' '+GOODS_NAME(route.good),route,t,escort:Boolean(t.protection||t.escort)||defended(s,id)});
  }
  return rows;
}
const odds=(s,row,scan=false)=>Math.min(92,Math.max(8,Math.round(30+
  (s.ship.compartments[scan?'sensors':'weaponsBay']??0)*.55-(row.escort?28:0)-(defended(s,row.id)?10:0))));
export function view(s){
  const b=s.watch,rows=traffic(s),atPort=dock(s);
  const available=rows.filter(r=>range(s,r.from)||range(s,r.to)).map(r=>({
    key:r.key,firm:COMPANY_BY_ID[r.id].name,escort:r.escort,due:r.due,chance:odds(s,r,true)
  }));
  const l=b.lead,row=l&&rows.find(r=>r.key===l.key);
  const vault=l&&{id:l.id,port:home(s,l.id),escort:defended(s,l.id)};
  return {atPort,available,secure:sealed(s),vault:exposed(s,'player'),canScan:atPort&&!l&&
    b.lastTry!==week(s)&&!s.comms.witness&&s.comms.lastIntercept!==week(s)&&s.company.cash>=R.raidCost,
    lead:l&&{...l,firm:COMPANY_BY_ID[l.id].name,vault:vault.port,balance:Math.min(l.limit,exposed(s,l.id)),
      vaultOdds:odds(s,vault),row:row&&{from:row.from,to:row.to,cargo:row.cargo,due:row.due,
      escort:row.escort,chance:odds(s,row)}}};
}

function attempt(s,key){
  const b=s.watch,row=traffic(s).find(r=>r.key===key);
  if(!row||!view(s).canScan||(!range(s,row.to)&&!range(s,row.from))||!pay(s,R.raidCost))
    return s.say('Choose an accessible live dispatch with funds for the attempt.',false);
  b.lastTry=week(s);s.comms.lastIntercept=week(s);
  witness(s,s.ship.location);
  if(s.rng.int(1,100)>odds(s,row,true))return log(s,'Intercept failed. A witness drone got away.');
  b.lead={key,id:row.id,until:s.day+6,limit:exposed(s,row.id)};
  return log(s,COMPANY_BY_ID[row.id].name+' manifest copied · '+row.cargo+' bound for '+localName(row.to)+'. One raid before the firm changes its procedures.');
}
function raid(s,choice){
  const b=s.watch,l=b.lead,vault=choice==='vault';
  if(!l||l.until<s.day||!dock(s)||s.comms.witness)return s.say('Clear the witness or dock with current intelligence.',false);
  const row=traffic(s).find(r=>r.key===l.key&&r.id===l.id);
  const port=vault?home(s,l.id):row?.to;
  if(!range(s,port)||(!vault&&!row))return s.say('Reach the target before it clears.',false);
  const n=Math.min(l.limit,exposed(s,l.id));
  if(vault&&!n)return s.say('The vault is empty.',false);
  if(!vault&&row.t&&holdFree(s)<1)return s.say('Make room for the stolen cargo.',false);
  if(!pay(s,R.raidCost))return s.say('Insufficient cash for the raid.',false);
  const chance=odds(s,vault?{id:l.id,escort:defended(s,l.id)}:row);
  b.lead=null;
  b.contacts=b.contacts.filter(r=>r.id!==l.id);
  b.contacts.push({id:l.id,until:s.day+21});
  witness(s,port);
  const name=COMPANY_BY_ID[l.id].name;
  if(s.rng.int(1,100)>chance)return log(s,name+' repelled the raid and increased security.');
  let amount=n;
  if(vault){
    const [account,key]=wallet(s,l.id);
    account[key]-=amount;
  }else if(row.run){
    amount=row.run.amount;
    b.runs.splice(b.runs.indexOf(row.run),1);
  }else{
    const units=Math.min(Math.floor(holdFree(s)),row.t.units);
    if(!seizeShipment(s,row.route,row.t))return log(s,'The convoy slipped away.');
    const id=row.route.good;
    const stock=s.market.hold[id]??={qty:0,cost:0,since:s.day};
    stock.qty+=units;b.stats.goods+=units;
    return log(s,'Seized '+units+' '+GOODS_NAME(id)+' from '+name+'. '+(units<row.t.units?'The rest was lost. ':'')+'The buyer received nothing.');
  }
  s.firmBooks[l.id].raided+=amount;
  credit(s,amount);
  return log(s,'Took '+money(amount)+' from '+name+(vault?' vault.':' branch shipment.'));
}

// One exposure check per physical dispatch. The information is copied, so
// an intercepted order can still arrive and can still be superseded.
function expose(s,source,from,waybill=null,protectedLink=false,limit=R.vaultCap){
  const b=s.watch;
  if(!isPort(from)||(!waybill&&(!exposed(s,'player')||b.threats.some(t=>!t.load))))return;
  const region=systemById[from].region;
  let pool=localFirms.filter(c=>c.regions.includes(region)&&s.firmBooks[c.id].cash>=R.raidCost&&
    s.firmBooks[c.id].wear<95&&c.id!==waybill?.client);
  if(!pool.length&&waybill?.field)pool=localFirms.filter(c=>s.firmBooks[c.id].cash>=R.raidCost&&s.firmBooks[c.id].wear<95&&c.id!==waybill.client);
  if(!pool.length)return;
  const serial=b.serial++,id=pool[(s.rng.seed+serial)%pool.length].id;
  const odds=waybill?Math.min(45,13+Math.floor(waybill.risk/4)):18;
  const scan=roll(s,serial,3);
  if(scan>odds)return;
  const reduction=Math.max(protection(s,'flagship'),waybill?.ship?protection(s,waybill.ship):0);
  const threshold=Math.ceil(odds*(1-reduction/100)*(sealed(s) ? .20 : 1)*(protectedLink ? .30 : 1));
  if(scan>threshold){
    b.stats.blocked++;
    return;
  }
  const target=waybill?{load:waybill.load,ship:waybill.ship,port:waybill.port,label:waybill.label}:
    {port:b.port,label:localName(b.port)+' vault',limit:Math.min(limit,exposed(s,'player'))};
  const t={serial,id,source,...target,due:s.day+R.watchDays};
  b.threats.push(t);b.stats.copies++;
  log(s,COMPANY_BY_ID[id].name+' copied '+source+' · '+t.label+(t.load?.startsWith('ore|')?' at risk at midpoint.':t.load?' at risk on arrival.':' at risk on day '+t.due+'.'));
}
export function oreManifest(s,id,h,entry){
  if(!s.comms?.enabled||!h.leg||!h.cargo)return;
  const {from,to,covered}=h.leg;
  expose(s,'ore manifest',from,{field:true,load:oreKey(id,h.leg),ship:entry?.id??'flagship',port:to,risk:62,
    label:(entry?.ship??s.ship).name+' · '+h.cargo+' ore → '+localName(to)},covered||!!h.escortId);
}
export function oreAmbush(s,id,h,entry){
  if(!s.comms?.enabled)return false;
  const key=oreKey(id,h.leg);
  const t=s.watch.threats.find(t=>t.ship===(entry?.id??'flagship')&&t.load===key);
  return !!t&&contest(s,t,100);
}
export function colonyManifest(s,t,cover){
  if(!s.comms?.enabled||!t.cargo)return;
  expose(s,'supply manifest #'+t.id,t.from,{field:true,load:'colony|'+t.id,ship:t.ship??'outside-'+t.id,
    port:t.to,client:t.firm,risk:60,label:t.cargo+' '+t.good+' → '+localName(t.to)},cover);
}
export function colonyArrival(s,t,entry,cover){
  if(!s.comms?.enabled||!t.cargo)return;
  const threat=s.watch.threats.find(r=>r.load==='colony|'+t.id);
  const chance=entry?82-Math.floor(entry.ship.compartments.weaponsBay*.38):Math.round(78-50*cover);
  if(!threat||!contest(s,threat,Math.max(15,chance)))return;
  const n=Math.ceil(t.cargo*(cover>=.5 ? .2 : .4));
  t.cargo-=n;s.fieldOps.stats.supplyLost+=n;
  log(s,COMPANY_BY_ID[threat.id].name+' took '+n+' '+t.good+' from supply shipment #'+t.id+'. '+t.cargo+' left aboard.');
}
export function checkPacket(s,p){
  if(!s.comms.enabled||p.checked||p.cancelled||p.originTransit||p.kind==='beacon'||p.token)return;
  if(!['pickup','radio','drone','courier','carried'].includes(p.mode))return;
  p.checked=true;
  if(p.office===s.watch.port&&p.limit>0)expose(s,p.kind+' #'+p.id,p.from,null,p.drone||p.mode==='radio',p.limit);
}

// Waybills travel with the actual freight. The load is tied to the hull and
// job, so a different contract cannot be attacked with an expired copy.
export function waybills(s){
  if(!s.comms.enabled)return;
  const b=s.watch;
  b.traffic=b.traffic.filter(t=>sameLoad(s,t));
  b.threats=b.threats.filter(t=>!t.load||sameLoad(s,t));
  for(const {id,ship} of [{id:'flagship',ship:s.ship},...s.fleet]){
    const c=ship.activeContract;
    if(!c||!ship.travelPlan||!['Freight','Emergency Delivery'].includes(c.type)||!isPort(c.origin)||!isPort(c.destination))continue;
    const load=serial(ship,c);
    if(b.traffic.some(r=>r.load===load&&r.ship===id))continue;
    const manifest={load,ship:id,client:c.companyId,port:c.destination,risk:c.risk??30,
      label:ship.name+' · '+(c.cargo??c.type)+' → '+localName(c.destination)};
    b.traffic.push({load,ship:id});
    const escort=DEMAND_ROUTES.some(r=>{
      const t=s.demand[r.id]?.tender;
      return t?.phase==='player'&&t.role==='haul'&&t.protection&&(t.shipId??'flagship')===id;
    });
    expose(s,'waybill '+c.id,c.origin,manifest,escort);
  }
}
function contest(s,t,chance){
  const b=s.watch,firm=s.firmBooks[t.id];
  b.threats=b.threats.filter(x=>x!==t);
  if(firm.cash<R.raidCost){
    log(s,COMPANY_BY_ID[t.id].name+' could no longer finance the raid.');return false;
  }
  firm.cash-=R.raidCost;firm.spent+=R.raidCost;b.stats.attacks++;
  if(roll(s,t.serial,7)>chance){
    b.stats.stops++;log(s,'Defenders repelled '+COMPANY_BY_ID[t.id].name+' at '+t.label+'.');return false;
  }
  return true;
}
export function closeManifest(s,ship,c){
  if(!s.comms?.enabled)return;
  const match=t=>t.load===serial(ship,c)&&shipFor(s,t.ship)===ship;
  s.watch.traffic=s.watch.traffic.filter(t=>!match(t));
  s.watch.threats=s.watch.threats.filter(t=>!match(t));
}

export function arrival(s,ship,c,result){
  if(!s.comms?.enabled)return result;
  const b=s.watch,t=b.threats.find(r=>r.load===serial(ship,c)&&shipFor(s,r.ship)===ship);
  if(!t)return result;
  const chance=Math.max(12,84-Math.floor(ship.compartments.weaponsBay*.35));
  if(!contest(s,t,chance))return result;
  if(result==='FAILURE')return result;
  const after=result==='SUCCESS'?'PARTIAL':'FAILURE';
  // A sponsor can buy back stolen cargo out of unused board escrow.
  // Leave the deposit and the partial fee protected. No grant, no ransom.
  const buyback=Number.isSafeInteger(c.boardHold)?Math.max(0,Math.min(2400,
    Math.floor(c.payout*.2),c.boardHold-Math.max(c.advance??0,Math.ceil(c.boardHold*.65)))):0;
  if(buyback>0){
    c.boardHold-=buyback;
    s.firmBooks[t.id].cash+=buyback;
    b.stats.buybacks+=buyback;
  }
  b.stats.lostLoads++;
  log(s,COMPANY_BY_ID[t.id].name+' hit '+t.label+'. '+(after==='PARTIAL'?'Only part of the shipment arrived.':'Cargo lost.')+
    (buyback?' Sponsor paid '+money(buyback)+' from unused escrow to recover goods.':''));
  return after;
}
export function day(s){
  if(!s.comms.enabled)return;
  const b=s.watch;
  for(const r of b.runs)if(r.due<=s.day)s.firmBooks[r.firm].cash+=r.amount;
  b.runs=b.runs.filter(r=>r.due>s.day);
  b.contacts=b.contacts.filter(r=>r.until>=s.day);
  if(b.lead&&b.lead.until<s.day){log(s,COMPANY_BY_ID[b.lead.id].name+' changed procedures. Lead expired.');b.lead=null;}
  for(const t of [...b.threats]){
    if(t.load||s.day<t.due)continue;
    if(t.port!==b.port||!contest(s,t,range(s,b.port)?37:72))continue;
    const n=Math.min(t.limit,exposed(s,'player'));
    s.company.cash-=n;s.firmBooks[t.id].cash+=n;
    b.stats.losses+=n;s.trackFinance({otherExpense:n});
    log(s,COMPANY_BY_ID[t.id].name+' took '+money(n)+' from the '+localName(t.port)+' vault.');
  }
  openWeek(s);waybills(s);
}
export function action(s,choice,key){
  if(!s.comms.enabled)return s.say('Enable delayed communications first.',false);
  const b=s.watch;
  if(choice==='seal'){
    if(sealed(s)||!pay(s,R.sealPrice))return s.say('Coverage is active or funds are short.',false);
    b.secureUntil=s.day+R.sealDays-1;
    return log(s,'Secure dispatch service through day '+b.secureUntil+'. Existing copies remain dangerous.');
  }
  if(choice==='guard'){
    const t=b.threats.find(r=>r.serial===Number(key));
    if(!t||t.guarded||!pay(s,R.guardPrice))return s.say('No active threat or insufficient funds.',false);
    if(roll(s,t.serial,11)>R.guardChance){
      t.guarded=true;
      return log(s,'The local detail lost the raiders. Normal defences still apply to '+t.label+'.');
    }
    b.threats=b.threats.filter(r=>r!==t);b.stats.stops++;
    return log(s,'Local security covered '+t.label+' against this raid.');
  }
  if(choice==='move'){
    if(!dock(s)||b.port===s.ship.location||!pay(s,R.relocatePrice))return s.say('Dock at another station with enough moving funds.',false);
    b.port=s.ship.location;
    b.threats=b.threats.filter(t=>t.load);
    return log(s,'Vault transferred to '+localName(b.port)+'. Old vault coordinates are useless.');
  }
  if(choice==='scan')return attempt(s,key);
  if(choice==='vault'||choice==='shipment')return raid(s,choice);
  if(choice==='discard'&&b.lead){b.lead=null;return log(s,'Destroyed the copied instructions.');}
  return s.say('No such counterintelligence order.',false);
}

const integer=(x,cap=1e10)=>Number.isSafeInteger(x)&&x>=0&&x<=cap;
const text=x=>typeof x==='string'&&x.length>0&&x.length<=340;
const list=a=>Array.isArray(a)?a:[];
const local=id=>firm(id)&&!COMPANY_CARRIERS[id];
function validRun(r,day){
  return local(r?.firm)&&isPort(r.to)&&systemById[COMPANY_BY_ID[r.firm].home].connectedSystems.includes(r.to)
    &&integer(r.amount,R.chestCap)&&r.amount>=600&&integer(r.opened,day)&&r.opened>0&&r.due>day
    &&r.due===Math.floor((r.opened-1)/7)*7+R.shipmentDays+1;
}
export function load(s,raw){
  const b=newWatch(s.ship.location);
  if(!raw)return b;
  if(isPort(raw.port)&&!systemById[raw.port].wild)b.port=raw.port;
  if(!s.comms.enabled)return b;
  if(integer(raw.secureUntil,s.day+R.sealDays))b.secureUntil=raw.secureUntil;
  if(integer(raw.serial)&&raw.serial)b.serial=raw.serial;
  for(const k of ['lastTry','opened'])if(integer(raw[k],week(s)))b[k]=raw[k];
  for(const k of Object.keys(b.stats))if(integer(raw.stats?.[k]))b.stats[k]=raw.stats[k];
  for(const r of list(raw.runs)){
    if(!validRun(r,s.day)||b.runs.some(x=>x.firm===r.firm))continue;
    const {firm,to,amount,due,opened}=r;
    b.runs.push({firm,to,amount,due,opened});
  }
  for(const t of list(raw.traffic)){
    if(text(t?.ship)&&text(t.load)&&sameLoad(s,t)&&!b.traffic.some(x=>x.ship===t.ship))
      b.traffic.push({ship:t.ship,load:t.load});
  }
  for(const t of list(raw.threats)){
    if(!t||!integer(t.serial,b.serial-1)||!t.serial||!local(t.id)||!isPort(t.port)||!text(t.source)||!text(t.label)||
      !integer(t.due,s.day+R.watchDays)||b.threats.some(x=>x.serial===t.serial||x.ship===t.ship))continue;
    const {serial,id,source,port,label,due}=t;
    const cover=t.guarded===true?{guarded:true}:{};
    if(text(t.load)&&text(t.ship)&&sameLoad(s,t))b.threats.push({serial,id,source,port,label,due,load:t.load,ship:t.ship,...cover});
    else if(!t.load&&port===b.port&&due>=s.day&&integer(t.limit,R.vaultCap))b.threats.push({serial,id,source,port,label,due,limit:t.limit,...cover});
  }
  const l=raw.lead;
  if(l&&firm(l.id)&&text(l.key)&&integer(l.limit,R.vaultCap)&&integer(l.until,s.day+6)&&l.until>=s.day)
    b.lead={key:l.key,id:l.id,limit:l.limit,until:l.until};
  for(const c of list(raw.contacts)){
    if(c&&firm(c.id)&&integer(c.until,s.day+21)&&c.until>=s.day&&!b.contacts.some(x=>x.id===c.id))
      b.contacts.push({id:c.id,until:c.until});
  }
  b.log=list(raw.log).filter(x=>integer(x?.day,s.day)&&text(x.text)).slice(0,R.history).map(({day,text})=>({day,text}));
  return b;
}
export function problems(s){
  const b=s.watch;
  if(!b||!isPort(b.port))return ['Invalid vault address'];
  const errors=[];
  if(b.runs.some(r=>!validRun(r,s.day))||new Set(b.runs.map(r=>r.firm)).size!==b.runs.length)errors.push('Invalid branch remittance');
  if(b.threats.some(t=>!local(t.id)||!isPort(t.port)||!integer(t.serial,b.serial-1)))errors.push('Invalid signal threat');
  if(Object.values(b.stats).some(n=>!integer(n)))errors.push('Invalid security ledger');
  return errors;
}
