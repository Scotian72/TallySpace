// One sealed consignment on the flagship. The seal keeps the lot out of the
// commodity stack until it is surrendered, cleared for ordinary trade or sold.
import { addHeat, patrolFine } from './Work.js';
import { LAW } from '../data/rules.js';
import { contactCovers,lotResult,controller,supplier } from './Underworld.js';
import * as Trade from './Trade.js';
import { GOODS, STATION_TRADE } from '../data/trade.js';
import { SHADOW_PORTS } from '../data/debtRecovery.js';
import { systemById } from '../data/systems.js';
import { bargain, practice } from './Professions.js';
import { changeStanding, securityOf } from './Reach.js';
import { lawMult, onCustomsSeized } from './Factions.js';
import { supportsPoweredEquipment } from './ShipPower.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { formatTallies as money } from '../currency.js';
import { marketRoute, inputMarket } from './Demand.js';
import * as Watches from './ShipCompanies.js';
import * as Robotics from './Robotics.js';
import * as Regions from './Regions.js';
import * as Derelict from './Derelict.js';

export const LOTS={
  medicine:{name:'Unstamped trauma packs',qty:12,rate:1.52,duty:0.27,days:8,story:'A clinic bought surplus ward stock. The batch still needs a release seal.'},
  luxuries:{name:'Bonded orchard spirits',qty:10,rate:1.45,duty:0.26,days:12,story:'The distillery has a buyer. Nobody has paid the excise yet.'},
  salvage:{name:'Rebuilt guidance boards',qty:18,rate:1.65,duty:0.32,days:10,story:'A breaker rebuilt these units. Certification costs extra.'},
  arms:{name:'Unregistered coil assemblies',qty:8,rate:2.38,days:7,story:'The serials have been cut out. No port will issue papers.'}
};
const cap=15000, turnover=450;
const port=id=>typeof id==='string' && Object.hasOwn(STATION_TRADE,id) && systemById[id] && !systemById[id].wild;
const day=(v,today)=>Number.isSafeInteger(v)&&v>=1&&v<=today;
const validGood=g=>typeof g==='string'&&Object.hasOwn(LOTS,g);
const night=id=>Object.hasOwn(SHADOW_PORTS,id);
const book=s=>s.market?.broker;
export const aboard=s=>s.isFleetView?null:book(s)?.lot;
export const illicit=s=>!!aboard(s)&&!aboard(s).cleared;
const empty=()=>({buyers:{},sent:{},lot:null,last:null,accounts:{declared:0,grey:0,black:0,writtenOff:0,receipts:0,basis:0,fines:0}});
const ensure=s=>s.market.broker??=empty();
const remaining=(s,id)=>{
  const row=book(s)?.buyers[id];
  return row?Math.min(cap,row.cash+turnover*(s.day-row.day)):cap;
};
export function loadBroker(data,today){
  if(!data||typeof data!=='object')return null;
  const out=empty();
  for(const k of Object.keys(out.accounts)){
    const n=data.accounts?.[k];
    if(Number.isSafeInteger(n)&&n>=0&&n<=1e12)out.accounts[k]=n;
  }
  for(const [id,b] of Object.entries(data.buyers??{})){
    if(port(id)&&day(b?.day,today)&&Number.isSafeInteger(b.cash)&&b.cash>=0&&b.cash<=cap)out.buyers[id]={cash:b.cash,day:b.day};
  }
  for(const [id,d] of Object.entries(data.sent??{}))if(port(id)&&day(d,today))out.sent[id]=d;
  const a=data.lot;
  if(validGood(a?.good)&&port(a.from)&&day(a.day,today)&&Number.isSafeInteger(a.cost)&&a.cost>0&&a.cost<=50000&&
    Number.isSafeInteger(a.qty)&&a.qty>0&&a.qty<=LOTS[a.good].qty&&(a.good!=='arms'||night(a.from))){
    out.lot={source:supplier(a)??'player',good:a.good,from:a.from,qty:a.qty,day:a.day,cost:a.cost,cleared:a.good!=='arms'&&a.cleared===true};
    out.sent[a.from]=Math.max(a.day,out.sent[a.from]??0);
  }
  if(typeof data.last==='string')out.last=data.last.slice(0,300);
  return out;
}
function note(s,text){
  ensure(s).last='Day '+s.day+' · '+text;
  s.log(text);
  return text;
}
function negotiator(s){
  const crew=s.activeCrew();
  return bargain(crew,crew.includes(s.ship.captain)?s.ship.captain:null);
}
function kit(s,id){return s.activeCrew().some(c=>c.equipment?.kit===id);}
function fitted(s,id){
  return s.ship.design?.hold===id&&s.ship.compartments.cargoBay>=50&&supportsPoweredEquipment(s.ship);
}
function duty(s,a){
  if(a.good==='arms')return null;
  const base=LOTS[a.good].duty*a.qty*GOODS[a.good].base;
  return Math.round(base*(fitted(s,'bonded')?0.6:1)*(kit(s,'seals')?0.9:1)*
    (a.good==='medicine'&&s.ship.design?.frame==='lantern'?0.5:1));
}
export function inspection(s,id,a=aboard(s),heat=s.heat??0,when=s.day){
  if(!a||a.cleared||!port(id))return {chance:0,fine:0};
  const black=a.good==='arms',sec=securityOf(s,id);
  const runner=s.activeCrew().some(c=>c.archetype==='Black Market Runner');
  const base=(black?10:1)+sec*(black?0.41:0.26)+Math.min(30,heat*0.42);
  const reduction=(contactCovers(s,id,when)?18:0)+(runner?4:0)+(fitted(s,'baffled')?9:0)+(s.ship.design?.frame==='sprat'?4:0);
  return {chance:Math.max(black?7:3,Math.min(90,Math.round(base*lawMult(s,id)-reduction))),
    fine:Math.round(a.qty*GOODS[a.good].base*(black?0.9:0.48))};
}
function bid(s,id,a,when=s.day,heat=s.heat??0){
  const row=LOTS[a.good], cash=remaining(s,id);
  const stock=s.market.stations[id][a.good].stock;
  const late=when>a.day+row.days;
  const price=Trade.quote(s,id,a.good,a.qty,'sell').total;
  const offer=Math.round(price*row.rate*(late?0.58:1)*(1+negotiator(s).bonus/100));
  const reason=id===a.from?'Must leave the source port.':
    marketRoute(s,id,a.good)||inputMarket(s,id,a.good)?'Reserved for the public market.':
    stock+a.qty>2000?'Warehouse full.':cash<offer?'Buyer short of '+money(offer-cash)+'.':null;
  return {id,offer,cash,reason,late,net:offer-a.cost,...inspection(s,id,a,heat,when)};
}
export function landingCosts(s,id,extraHeat=0){
  const here=s.ship.location;
  const days=s.voyageDaysFor(id,s.laneDays(systemById[here],systemById[id]));
  const running=Math.round((s.dailyWages+Watches.wages(s.ship)+Derelict.partyWages(s))*days+
    s.getVoyageFuel(days)*s.fuelPriceAt(here)+Regions.tollFor(s,here,id)+Robotics.voyageCost(s,days)+
    Watches.rationEstimate(s,s.ship,days)+(s.getProvisionQuote(id,days)?.cost??0));
  // Patrol settles an outstanding wanted fine first. Customs then sees the reduced heat.
  const patrol=patrolFine(s,id,days,extraHeat);
  const heat=Math.max(0,Math.min(100,(s.heat??0)+extraHeat)-LAW.decayPerDay*days-(patrol?LAW.fineHeatDrop:0));
  return {days,running,patrol,heat,closed:!s.laneOpen(here,id)};
}
function quoteTrip(s,id,a){
  const leg=landingCosts(s,id);
  return {...bid(s,id,a,s.day+leg.days,leg.heat),...leg};
}
function offerAt(s,g){
  const from=s.ship.location, qty=LOTS[g].qty;
  const cost=Math.round(Trade.quote(s,from,g,qty,'buy').total*(night(from)?0.73:0.84)*(kit(s,'glass')?0.95:1));
  const a={from,source:controller(s,from)??'player',day:s.day,good:g,cost,qty,cleared:false};
  const next=(book(s)?.sent[from]??-7)+7;
  const blocker=next>s.day?'New lot on day '+next+'.':s.market.stations[from][g].stock<qty?'Insufficient local stock.':
    Trade.holdFree(s)<qty?'Needs '+qty+' free cargo units.':s.company.cash<cost?'Insufficient cash.':null;
  return {a,blocker};
}
export function brokerView(s,selection){
  const here=s.ship.location, lot=aboard(s);
  const open=port(here)&&!s.ship.travelPlan;
  if(!open&&!lot)return null;
  const options=open?Object.keys(LOTS).filter(g=>(g!=='arms'||night(here))&&!marketRoute(s,here,g)&&!inputMarket(s,here,g)):[];
  const selected=options.includes(selection)?selection:options[0];
  if(!lot&&!selected)return null;
  const {a,blocker}=lot?{a:lot,blocker:null}:offerAt(s,selected);
  const routes=open?systemById[here].connectedSystems.filter(port).map(id=>quoteTrip(s,id,a)):[];
  const {speaker,bonus}=negotiator(s);
  const perks=[speaker? speaker.name+' · +'+bonus+'% bids':'',kit(s,'glass')?'Loupe · 5% off purchases':'',
    kit(s,'seals')?'Punch · 10% off duty':'',s.activeCrew().some(c=>c.archetype==='Black Market Runner')?'Runner · −4 inspection points':'',
    fitted(s,'bonded')?'Vault · 40% off duty':'',fitted(s,'baffled')?'Baffles · −9 inspection points':'',
    s.ship.design?.frame==='sprat'?'Nightjar · −4 inspection points':'',s.ship.design?.frame==='lantern'?'Clinic charter · half medical duty':''].filter(Boolean);
  return {open,options,a,perks,owned:!!lot,blocker,routes,duty:duty(s,a),current:lot&&open?bid(s,here,a):null,
    broker:SHADOW_PORTS[here]?.broker??'Bonded exchange',night:night(here),last:book(s)?.last};
}
function tally(s,cost){
  s.company.cash-=cost;
  bookFlagshipFinance(s,{tradeBuy:cost});
  const st=s.stats.trade??={};
  st.bought=(st.bought??0)+cost;
}
function loss(s,cost){
  const st=s.stats.trade??={};
  st.profit=(st.profit??0)-cost;
}
// Checkpoints, raiders and outright hull loss all remove the same inventory.
export function loseLot(s,share,illegalOnly=false){
  const a=aboard(s);
  if(!a||illegalOnly&&a.cleared)return null;
  const qty=share>=1?a.qty:Math.floor(a.qty*share);
  if(qty<=0)return null;
  const cost=Math.round(a.cost*qty/a.qty);
  a.qty-=qty;a.cost-=cost;
  if(!a.qty){lotResult(s,a,false);book(s).lot=null;}
  loss(s,cost);
  const account=book(s).accounts;
  account.basis+=cost;
  account.writtenOff+=cost;
  const goods=qty+' '+LOTS[a.good].name;
  note(s,'Lost '+goods+' · '+money(cost)+' written off.');
  return goods;
}
export function arrive(s,id){
  const a=aboard(s);
  if(!a||!port(id))return null;
  const {chance,fine}=inspection(s,id);
  if(chance&&s.marketRng.int(1,100)<=chance){
    const cost=a.cost,black=a.good==='arms';
    loseLot(s,1);
    s.company.cash-=fine;
    bookFlagshipFinance(s,{fees:fine});
    book(s).accounts.fines+=fine;
    s.stats.fines=(s.stats.fines??0)+fine;
    addHeat(s,black?20:9,'Customs seizure');
    changeStanding(s,id,black?-6:-3);
    onCustomsSeized(s,id);
    return note(s,'Customs seized '+LOTS[a.good].name+' at '+systemById[id].short+'. Fine '+money(fine)+' · total loss '+money(cost+fine)+' before voyage costs.');
  }
  return note(s,(a.cleared?'Papers accepted. ':'No seizure. ')+'Review the '+LOTS[a.good].name+' bid in Market.');
}
export function brokerAction(s,action,g){
  const fail=text=>s.say(text,false), id=s.ship.location;
  if(!port(id)||s.ship.travelPlan)return fail('Dock at a trading port first.');
  if(!validGood(g))return fail('Choose an available lot.');
  const a=aboard(s);
  if(action==='buy'||action==='declare'){
    if(a)return fail('Settle the shipment aboard first.');
    if((g==='arms'&&!night(id))||marketRoute(s,id,g)||inputMarket(s,id,g))return fail('No lot here.');
    const {a:next,blocker}=offerAt(s,g);
    if(blocker)return fail(blocker);
    if(action==='declare'){
      if(g==='arms')return fail('No papers for weapons.');
      next.cost+=duty(s,next);next.cleared=true;
    }
    if(s.company.cash<next.cost)return fail('Insufficient cash for the lot and duty.');
    const desk=ensure(s);
    desk.sent[id]=s.day;desk.lot=next;
    s.market.stations[id][g].stock-=next.qty;
    Trade.see(s,id);
    tally(s,next.cost);
    return s.say(note(s,'Loaded '+LOTS[g].name+' for '+money(next.cost)+(next.cleared?' with papers.':' without papers.')));
  }
  if(!a||a.good!==g)return fail('That shipment is no longer aboard.');
  if(action==='clear'){
    if(g==='arms'||a.cleared)return fail('Cannot issue papers.');
    const bill=duty(s,a);
    if(s.company.cash<bill)return fail('Insufficient cash for duty.');
    tally(s,bill);a.cost+=bill;a.cleared=true;
    return s.say(note(s,'Duty paid · '+money(bill)+'. Future landings are covered.'));
  }
  if(action==='release'&&a.cleared){
    if(id===a.from)return fail('Break the seal at another trading port.');
    if(Trade.holdUsed(s)>s.getCargoCapacity())return fail('Free space before unpacking the lot.');
    book(s).lot=null;
    Trade.recoverCargo(s,g,a.qty,a.cost);
    return s.say(note(s,'Broke the seal. Sell or use these goods as ordinary cargo.'));
  }
  if(action==='discard'){
    loseLot(s,1);
    return s.say(book(s).last);
  }
  if(action!=='sell')return fail('Choose a valid shipment action.');
  const b=bid(s,id,a);
  if(b.reason)return fail(b.reason);
  const desk=book(s);
  const {speaker}=negotiator(s);
  if(speaker)practice(speaker,'negotiation',6);
  const handler=s.activeCrew().find(c=>c.post==='quartermaster');
  if(handler)practice(handler,'logistics',6);
  desk.buyers[id]={day:s.day,cash:b.cash-b.offer};
  desk.lot=null;
  desk.accounts[a.cleared?'declared':g==='arms'?'black':'grey']++;
  desk.accounts.basis+=a.cost;
  desk.accounts.receipts+=b.offer;
  Trade.receiveStock(s,id,g,a.qty);
  s.company.cash+=b.offer;
  bookFlagshipFinance(s,{tradeSell:b.offer});
  const st=s.stats.trade??={};
  st.sold=(st.sold??0)+b.offer;
  st.profit=(st.profit??0)+b.net;
  st.best=Math.max(st.best??0,b.net);
  lotResult(s,a,true);
  if(!a.cleared)addHeat(s,g==='arms'?10:3,'Off-book sale');
  else if(!b.late&&a.qty===LOTS[g].qty)changeStanding(s,id,1);
  return s.say(note(s,'Delivered '+a.qty+' '+LOTS[g].name+' to '+systemById[id].short+' · '+money(b.offer)+' paid · '+money(b.net)+' margin before travel.'));
}
