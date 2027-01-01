import { bidAction, bidOptions, manageConcession, restoreBids } from './SettlementBids.js';
import RNG from './RNG.js';
import { FACTIONS, FACTION_IDS, FACTION_RULES } from '../data/factions.js';
import { INDUSTRIES as sectors, POLICY as R, CONCESSION as C } from '../data/powerIndustry.js';
import { assignTowns, maxTowns, reviewTowns, territoryRound, towns, updateStrain, wagesDue } from './Territory.js';
import { businessCycle } from './BusinessCycle.js';
import { demands, distressed, readSettlement } from './RivalSettlement.js';
import { systemById } from '../data/systems.js';
import { GOODS } from '../data/trade.js';
import { COMPANY_SITE } from '../data/companyDevelopment.js';
import { MINING_RULES } from '../data/mining.js';
import { standingWith, changeFaction, factionView, ownerOf } from './Factions.js';
import { chartKnown } from './Contacts.js';
import { scoutRound, scoutView, buyFix, loadScouts, publicRace } from './RivalSurvey.js';
import { reserveBalance } from './CashPlan.js';
import { buyBlocker, deliverGoods, holdUsed, normalStock, quote, receiveStock, reservedFor, sellBlocker, settleCargoSale } from './Trade.js';
import { record } from './FrontierAccounts.js';
import {lines} from '../data/fabrication.js';
import { boxedSurplus, outputReserve, exportFloor } from './ResourcePlan.js';
import { COMPANIES, COMPANY_CARRIERS } from '../data/companies.js';
import { BUSINESS } from '../data/companyEconomy.js';
import { OUTPOST_SITES } from '../data/frontierOutpost.js';
import { FRONTIER_COMMERCE } from '../data/frontierCommerce.js';
import { closed as underBlockade } from './Blockade.js';
import { loadHaul, haulAction, haulDay, haulView, freightRoom, receiveFreight } from './FrontierOutpost.js';
import { formatTallies as gt } from '../currency.js';

const kiln = COMPANY_SITE.port;
const valid = (x, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= 0 && x <= max;
const qty = (x, max, fallback = 0) => valid(x, max) ? x : fallback;
const title = id => FACTIONS[id].label;
const known = (s, id) => chartKnown(s, FACTIONS[id]?.contactRegion);
const goods = ['metals','parts','food'];
const ratio = good => good === 'metals' ? MINING_RULES.orePerProduct : 1;
const stage = (s, port) => port === kiln ? s.development.stage === COMPANY_SITE.work.length : !!s.outposts.projects[port]?.station?.opened;
const allowedPort = (s,id,port) => stage(s,port) && (port !== kiln || sectors[id].cargo !== 'food');
const name = port => systemById[port].short;
const period = day => Math.floor((day - 1) / R.period);
const amount = (x, fallback = 0) => qty(x, 1e12, fallback);
const fresh = id => ({
  cash:sectors[id].cash, ships:sectors[id].ships, offices:0, stock:sectors[id].output*2,
  sales:0, spending:0, lastNet:0, wins:0, downs:0, missed:0, lastBuy:0, lastSupply:0,
  built:0, paid:0, supplied:0, delivered:0, aid:0, truce:0, nextAttack:0,
  settlement:null, outlying:[], strain:0, peak:0, lost:0, takeovers:0, failures:0, retry:0, reliefUsed:0, claims:0, shortMonths:0, openings:0,
  decision:'Awaiting the first industrial auction.'
});
export function newPowers(day = 1) {
  return { accounts:Object.fromEntries(FACTION_IDS.map(id=>[id,fresh(id)])), pact:null, transit:null,
    racks:{}, haul:null, awards:0, offer:null, concession:null, round:period(day), bulletin:[], auction:null };
}
function report(s, message, loud=false) {
  s.powers.bulletin.unshift({ day:s.day, message });
  s.powers.bulletin.length=Math.min(12,s.powers.bulletin.length);
  if(loud)s.log(message);
}
export function loadPowers(s,raw) {
  const book=newPowers(s.day);
  if (!raw?.accounts) return book;
  const occupied=new Set();
  for(const id of FACTION_IDS){
    const a=book.accounts[id], b=raw.accounts[id];
    if(!b)continue;
    for(const k of ['cash','sales','spending','wins','downs','built','paid','supplied','delivered','aid'])
      a[k]=amount(b[k],a[k]);
    a.lastNet=valid(Math.abs(b.lastNet),1e9) && Number.isSafeInteger(b.lastNet)?b.lastNet:0;
    a.ships=qty(b.ships,R.ships,a.ships);
    a.offices=qty(b.offices,3);
    a.stock=qty(b.stock,R.inventory,a.stock);
    a.missed=qty(b.missed,3);
    for(const k of ['failures','openings','shortMonths','lost','takeovers'])a[k]=qty(b[k],s.day);
    a.retry=qty(b.retry,s.day+C.cooling*R.period);
    a.reliefUsed=qty(b.reliefUsed,C.charters[id]??0);
    a.claims=amount(b.claims);
    for(const k of ['lastBuy','lastSupply'])a[k]=qty(b[k],s.day);
    for(const k of ['truce','nextAttack'])a[k]=qty(b[k],s.day+R.armistice);
    if(typeof b.decision==='string')a.decision=b.decision.slice(0,160);
    a.peak=qty(b.peak,maxTowns);
    a.strain=qty(b.strain,6);
    const saved=[b.settlement,...(Array.isArray(b.outlying)?b.outlying.slice(0,maxTowns-1):[])];
    const list=[];
    for(const c of saved){
      if(!c || typeof c.port!=='string' || !s.outposts.races[c.port]?.claimed || s.outposts.projects[c.port] ||
        occupied.has(c.port) || !valid(c.filed,s.day) || c.filed===0 || !valid(c.people,C.residents))continue;
      const town=readSettlement({...c,people:s.day>=c.filed+R.settlementDays?c.people:0});
      if(town.transferred<c.filed+R.settlementDays || town.transferred>s.day)town.transferred=0;
      if(town.review<=s.day || town.review>s.day+R.period)town.review=0;
      list.push(town);
      occupied.add(c.port);
    }
    assignTowns(a,list);
  }
  restoreBids(s,book,raw,occupied);
  loadHaul(s,book,raw);
  book.bulletin=Array.isArray(raw.bulletin)?raw.bulletin.filter(b=>b && valid(b.day,s.day) &&
    typeof b.message==='string').slice(0,12).map(b=>({day:b.day,message:b.message.slice(0,240)})):[];
  for(const [port,row] of Object.entries(raw.racks??{})){
    if(!stage(s,port))continue;
    book.racks[port]=Object.fromEntries(goods.map(g=>[g,qty(row?.[g],R.dockCapacity)]));
  }
  const p=raw.pact,t=raw.transit;
  if(p && FACTION_IDS.includes(p.id) && valid(p.since,s.day) && p.since>0){
    book.pact={id:p.id,since:p.since,port:p.port && allowedPort(s,p.id,p.port)?p.port:null,
      status:typeof p.status==='string'?p.status.slice(0,140):''};
  }
  if(t && FACTION_IDS.includes(t.id) && allowedPort(s,t.id,t.port) && t.good===sectors[t.id].cargo
    && t.units===R.lot && valid(t.departed,s.day) && t.departed>0 && valid(t.cost,10000) && t.cost>0){
    book.transit={id:t.id,port:t.port,good:t.good,units:t.units,departed:t.departed,cost:t.cost};
    // Paid cargo already reserved its berth. A malformed save must not
    // fill that space a second time before the freighter arrives.
    const row=book.racks[t.port];
    if(row)row[t.good]=Math.min(row[t.good],R.dockCapacity-t.units);
  }
  const bid=raw.auction;
  if(bid && FACTION_IDS.includes(bid.buyer) && valid(bid.round,book.round) && bid.round===book.round)
    book.auction={buyer:bid.buyer,round:bid.round,filled:bid.filled===true,price:valid(bid.price,3600)&&bid.price>=2200?bid.price:3600};
  return book;
}

function pay(a, cost){
  if(a.cash < cost)return false;
  a.cash-=cost;
  a.spending+=cost;
  return true;
}
function invoice(a, value){
  a.cash+=value;
  a.sales+=value;
}

// A posted price is binding through the month. Buying up the local
// shelves after a tender appears cannot push that price higher.
const servicePrice=order=>order.price??3600;
function tenderPrice(s,id){
  const home=sectors[id].home;
  const available=s.market.stations[home].parts.stock;
  const shortage=Math.max(0,1-available/normalStock(home,'parts'));
  return R.dispatch+Math.round(1400*shortage);
}
function buyService(s,book){
  const order=book.auction;
  if(!order || order.filled)return;
  const a=book.accounts[order.buyer];
  const candidates=FACTION_IDS.filter(id=>id!==order.buyer && sectors[id].cargo==='parts'
    && book.accounts[id].ships && book.accounts[id].stock>=R.lot);
  const score=id=>book.accounts[id].ships+book.accounts[id].offices*2;
  const seller=candidates.sort((x,y)=>score(y)-score(x))[0];
  const price=servicePrice(order), home=sectors[order.buyer].home;
  if(!seller || s.market.stations[home].parts.stock+R.lot>2000 || !pay(a,price))return;
  receiveStock(s,home,'parts',R.lot);
  const winner=book.accounts[seller];
  winner.stock-=R.lot;
  invoice(winner,price);
  winner.wins++;
  if(known(s,seller) && known(s,order.buyer))
    report(s,title(seller)+' filled the '+title(order.buyer)+' parts order for '+gt(price)+'.');
}

function freeShips(s,id){
  return Math.max(0,s.powers.accounts[id].ships-Number(onWatch(s,id))-Number(s.outposts.scouts.flight?.id===id));
}

// Resident stevedores handle cargo for paying industrial carriers. A ticket
// buys either workshop service or cargo handling, never both.
export function terminalCapacity(s,p){
  const c=p.colony,st=p.station;
  if(!c?.opened || !p.online || p.arrears || !st?.visitors || st.staff<24 ||
     st.integrity<55 || c.health<60 || c.habitat<65 || c.approval<50 ||
     c.shortages.length || underBlockade(s,p))return 0;
  return Math.min(10,Math.floor(c.population/2),Math.floor(st.staff/4));
}

// A visiting freighter can provision once on a paid call. Only boxed
// exports are for sale. The shipper pays from its own industrial account.
export function provisionVisitor(s,p,a,value){
  if(!p.commerce?.enabled || !terminalCapacity(s,p))return 0;
  const {food,water}=FRONTIER_COMMERCE.lines;
  const price=food.price+water.price;
  const limit=Math.min(Math.floor(value*.22),a.cash-120000);
  const pairs=Math.min(6,Math.floor(limit/price),boxedSurplus(p,'food'),boxedSurplus(p,'water'));
  if(pairs<=0 || !pay(a,pairs*price))return 0;
  p.commerce.stock.food-=pairs;
  p.commerce.stock.water-=pairs;
  const st=p.station, cash=pairs*price;
  st.provisionLots=(st.provisionLots??0)+pairs;
  st.provisionIncome=(st.provisionIncome??0)+cash;
  s.company.cash+=cash;
  s.trackFinance({income:cash});
  record(p,s.day,'sales',cash);
  return pairs;
}

// Cargo customers can buy up to two replacement parts against the space
// their ticket freed. Preserve factory, defence and owner reserves.
export function sellDockParts(s,p,a,value){
  if(!p.commerce?.enabled || !terminalCapacity(s,p) || !Number.isSafeInteger(a.stock))return 0;
  const price=FRONTIER_COMMERCE.lines.parts.price, st=p.station;
  const spare=st.parts-Math.max(FRONTIER_COMMERCE.factoryReserve,outputReserve(p,'parts'));
  const budget=Math.min(Math.floor(value*.15),a.cash-120000);
  const qty=Math.min(2,R.inventory-a.stock,spare,Math.floor(budget/price));
  if(qty<=0 || !pay(a,qty*price))return 0;
  st.parts-=qty;
  st.dockSales=(st.dockSales??0)+qty;
  a.stock+=qty;
  s.company.cash+=qty*price;
  s.trackFinance({income:qty*price});
  record(p,s.day,'sales',qty*price);
  return qty;
}

export function handleCargo(s,p,a,value){
  const fee=Math.floor(value*.32);
  if(!fee || a.cash-fee<120000 || !pay(a,fee))return false;
  const st=p.station;
  st.handled=(st.handled??0)+1;
  st.handlingIncome=(st.handlingIncome??0)+fee;
  s.company.cash+=fee;
  s.trackFinance({income:fee});
  record(p,s.day,'sales',fee);
  provisionVisitor(s,p,a,value);
  sellDockParts(s,p,a,value);
  return true;
}

// A firm's launch orders cover one weekly pickup across the whole network.
// Pack to order, so there is no unpaid inventory or speculative revenue.
const buyers=COMPANIES.filter(c=>!COMPANY_CARRIERS[c.id] && c.tier!=='local');
// Dry machine shops finish replacement pump assemblies to order. Only a
// solvent buyer can commission a piece. Its payment includes fitting labour.
export function machineOrders(s) {
  if(s.day%7)return;
  const sites=Object.values(s.outposts.projects).filter(p=>(p.station?.product || !OUTPOST_SITES[p.port].water) &&
    p.commerce?.enabled && p.station?.workshop && p.station.running && !p.station.pauseMachining &&
    p.station.machining?.day!==s.day && terminalCapacity(s,p));
  if(!sites.length)return;
  const week=s.day/7,cut=businessCycle(s).cut;
  const used=new Set();
  for(let i=0;i<sites.length;i++){
    const p=sites[(week+i)%sites.length],st=p.station;
    const book=st.machining??={lots:0,gross:0,wages:0};
    Object.assign(book,{day:s.day,last:0,customer:''});
    const spare=st.parts-Math.max(FRONTIER_COMMERCE.factoryReserve,outputReserve(p,'parts'));
    const line=lines[st.product];
    const inputs=line ? (p.stores[line.input]??0)-Math.max(12,exportFloor(p,line.input)) : 5;
    const cap=Math.min(5,terminalCapacity(s,p),spare,inputs);
    if(cap<1)continue;
    for(let j=0;j<buyers.length;j++){
      const c=buyers[(week+j)%buyers.length],r=s.firmBooks[c.id];
      if(used.has(c.id)||!r||r.wear>=BUSINESS.serviceAt||r.units<2||r.cash<52000||
        (s.accords?.sanction?.target===c.id&&s.accords.sanction.until>s.day))continue;
      const demand=BUSINESS.demand[(week+buyers.indexOf(c))%BUSINESS.demand.length];
      if(demand<80+cut)continue;
      if(line&&!line.buyers.includes(c.id))continue;
      const price=Math.min(4200,Math.round(((line?.base??2460)+10*demand)*(1-cut/100)));
      const n=Math.min(cap,r.units,Math.floor((r.cash-48000)/price));
      if(n<1)continue;
      const gross=price*n,wages=540*n;
      r.cash-=gross;
      r.overhead+=gross;
      used.add(c.id);
      st.parts-=n;
      if(line){
        book.product=st.product;
        p.stores[line.input]-=n;
      }else delete book.product;
      book.lots+=n; book.last=n; book.gross+=gross; book.wages+=wages; book.customer=c.name;
      s.company.cash+=gross-wages;
      s.trackFinance({income:gross,otherExpense:wages});
      record(p,s.day,'sales',gross);
      record(p,s.day,'colony',wages);
      break;
    }
  }
}

export function packOrders(s){
  if(s.day%7)return;
  const sites=Object.values(s.outposts.projects).filter(p=>p.commerce?.enabled &&
    p.station?.workshop && !p.station.pauseCanning && p.station.canning?.day!==s.day && terminalCapacity(s,p));
  if(!sites.length)return;
  const week=s.day/7, cycle=businessCycle(s);
  const bids=[];
  for(const [index,c] of buyers.entries()){
    const r=s.firmBooks[c.id];
    if(!r || r.wear>=BUSINESS.serviceAt || r.units<2 || r.cash<50000 ||
        (s.accords?.sanction?.target===c.id && s.accords.sanction.until>s.day))continue;
    const demand=BUSINESS.demand[(week+index)%BUSINESS.demand.length];
    if(demand<75+cycle.cut)continue;
    const price=Math.round((1050+10*demand)*(1-cycle.cut/100));
    const count=Math.min(r.units-1,Math.floor((r.cash-48000)/price));
    if(count)bids.push({c,r,count,price});
  }
  bids.sort((a,b)=>b.price-a.price);
  const orders=sites.map((_,i)=>{
    const p=sites[(week+i)%sites.length],st=p.station;
    const book=st.canning??={lots:0,gross:0,wages:0,tax:0};
    Object.assign(book,{day:s.day,last:0,customer:''});
    const dry=!OUTPOST_SITES[p.port].water;
    const ingredients=dry ? Math.floor(boxedSurplus(p,'food')/3) :
      Math.floor(Math.min(boxedSurplus(p,'food'),boxedSurplus(p,'water'))/2);
    return {p,book,dry,room:Math.min(terminalCapacity(s,p),ingredients)};
  });
  // Rotate the first call between colonies and share the finite bids.
  for(const {r,c,count,price} of bids){
    const line=orders.find(x=>x.room>0);
    if(!line)break;
    const {p,book,dry}=line;
    const n=Math.min(count,line.room),gross=n*(dry?Math.floor(price*.77):price),wages=n*240;
    const tax=Math.floor(wages*(p.colony.tax==='high' ? .30 : p.colony.tax==='local' ? .10 : 0));
    if(r.cash<gross)continue;
    r.cash-=gross;
    r.overhead+=gross;
    p.commerce.stock.food-=(dry?3:2)*n;
    if(!dry)p.commerce.stock.water-=2*n;
    line.room-=n;
    book.last+=n; book.lots+=n; book.gross+=gross; book.wages+=wages; book.tax+=tax;
    book.customer=c.name;
    s.company.cash+=gross-wages+tax;
    s.trackFinance({income:gross,otherExpense:wages-tax});
    record(p,s.day,'sales',gross);
    record(p,s.day,'colony',wages-tax);
    orders.push(orders.shift());
  }
}

function industrialRound(s,explore){
  const b=s.powers;
  buyService(s,b);
  b.round=period(s.day);
  const index=b.round;
  const cycle=businessCycle(s);
  const {cut}=cycle;
  if(s.day===cycle.start-2*R.period)report(s,'Credit warning. Orders will fall on day '+cycle.start+'. Protect payroll and convoy capacity.',true);
  if(s.day===cycle.start)report(s,'Downturn. Industrial orders pay about '+Math.round(cut*.8)+'% less. New freight rates fall '+Math.ceil(cut/2)+'%. Emergency rates hold.',true);
  if(s.day===cycle.recovery)report(s,'Credit returning. Rate cuts halve until day '+cycle.clear+'.',true);
  if(s.day===cycle.clear)report(s,'Credit markets normal. New orders pay standard rates.');
  const local=Object.fromEntries(FACTION_IDS.map(id=>[id,0]));
  for(const port of Object.keys(systemById)){
    const id=ownerOf(s,port);
    if(Object.hasOwn(local,id))local[id]++;
  }
  // Finite civilian demand expires at the end of each round. The most
  // competitive fleets win the available work, one ship at a time.
  const tickets=FACTION_IDS.flatMap((id,i)=>{
    const a=b.accounts[id];
    const market=new RNG((s.rng.seed ^ Math.imul(index,0x9e3779b1) ^ Math.imul(i+1,0x85ebca6b))>>>0).int(0,12);
    const base=(market<3?4800:market<8?11200:15700) + 450*Math.min(6,local[id]);
    const value=Math.round(base*(1-cut/125));
    const available=freeShips(s,id);
    // Additional settlements tie up commercial lift and compete for stock.
    const units=Math.max(0,Math.min(available-a.outlying.length,Math.floor(a.stock/6)));
    const hub=a.settlement?.people && !distressed(a.settlement)?2:0;
    return Array.from({length:units},(_,n)=>({id,value,score:market+2*a.offices-n*3+hub}));
  }).sort((a,b)=>b.score-a.score);
  const winners=tickets.slice(0,16+index%7-Math.floor(cut/11));
  const ports=Object.values(s.outposts.projects).filter(p=>p.online && p.station?.opened && p.station.visitors &&
    p.station.workshop && p.station.staff>=36 && p.station.integrity>=55 && p.station.parts>=2);
  const terminals=Object.values(s.outposts.projects)
    .map(p=>({p,left:terminalCapacity(s,p)})).filter(x=>x.left);
  let visits=0,handled=0;
  for(const id of FACTION_IDS){
    const a=b.accounts[id], spec=sectors[id];
    const before=a.cash;
    const work=winners.filter(t=>t.id===id);
    for(const t of work){
      a.stock-=6;
      invoice(a,t.value);
      a.wins++;
    }
    // Visiting haulers buy certification and repairs out of contracts
    // actually won. One job per ship, at most four visits per port.
    let serviced=0;
    if(ports.length && known(s,id) && standingWith(s,id)>=45 && !a.claims){
      for(const t of work){
        if(visits>=4*ports.length || a.cash<160000)break;
        const site=ports[visits%ports.length],st=site.station;
        const fee=Math.floor(t.value*.38);
        if(st.parts<2 || !pay(a,fee))continue;
        visits++;serviced++;
        st.parts-=2;
        st.visitIncome=(st.visitIncome??0)+fee;
        st.visits=(st.visits??0)+1;
        s.company.cash+=fee;
        s.trackFinance({income:fee});
        record(site,s.day,'sales',fee);
        provisionVisitor(s,site,a,t.value);
      }
    }
    if(terminals.length && !a.claims && known(s,id) && standingWith(s,id)>=35){
      for(const t of work.slice(serviced)){
        const next=terminals[handled%terminals.length];
        if(!handleCargo(s,next.p,a,t.value))break;
        if(!--next.left)terminals.splice(handled%terminals.length,1);
        else handled++;
        if(!terminals.length)break;
      }
    }
    const payroll=2400+5500*a.ships+2500*a.offices+Math.floor(a.cash*0.019);
    const output=Math.min(R.inventory-a.stock,spec.output+2*a.offices);
    // Smelting consumes energy and handling capacity on high volumes.
    const refining=id==='consortium'?Math.max(0,work.length-2)*1250:0;
    let operating=payroll+output*46+refining+1800*a.outlying.length;
    if(a.ships>0 && a.ships<=2 && a.cash<R.floor+operating && a.reliefUsed<(C.charters[id]??0)){
      operating-=Math.min(operating,C.rebate);
      a.reliefUsed++;
    }
    const funded=pay(a,operating);
    if(funded)a.stock+=output;
    else pay(a,a.cash);
    if(a.claims){
      const amount=Math.min(a.cash,a.claims);
      pay(a,amount);
      a.claims-=amount;
    }
    reviewTowns(s,id,a,freeShips(s,id),cut,pay,invoice,report);
    updateStrain(a,freeShips(s,id),payroll);
    a.lastNet=a.cash-before;
    a.missed=a.lastNet<0?Math.min(3,a.missed+1):0;
    a.decision=work.length+' local contracts won';
    const reserve=R.floor+5*payroll+30000*towns(a).length;
    if(!funded || (a.missed>=3 && a.cash<reserve)){
      if(funded && a.outlying.length && a.offices>1 && a.ships<=towns(a).length*2){a.offices--;a.downs++;a.decision='Closed an office to protect convoy capacity';}
      else if(a.ships>1){a.ships--;a.downs++;a.decision='Retired a ship after losses';}
      else if(a.offices){a.offices--;a.downs++;a.decision='Closed an office after losses';}
      else if(!funded){a.ships=0;a.decision='Industrial fleet suspended';}
      a.missed=0;
    }else if(a.claims || towns(a).some(distressed)){
      a.decision='Postponed expansion to cover settlement needs';
    }else if(a.lastNet>0 && a.cash>reserve+70000 && a.offices<Math.min(3,a.ships-1)){
      pay(a,70000);a.offices++;a.decision='Opened a commercial office';
    }else if(a.lastNet>0 && a.ships<R.ships && a.cash>reserve+135000+(b.pact?.id===id?180000:0) && work.length>0 && work.length+a.outlying.length===a.ships && a.stock>=12){
      pay(a,135000);a.stock-=12;a.ships++;a.decision='Expanded the merchant fleet';
    }
  }
  manageConcession(s,report);
  territoryRound(s,FACTION_IDS.filter(id=>known(s,id)),id=>freeShips(s,id),report);
  if(explore)scoutRound(s,id=>freeShips(s,id),pay,report);
  const buyers=FACTION_IDS.filter(id=>known(s,id) && b.accounts[id].ships &&
    b.accounts[id].cash>=R.floor+3600 && s.market.stations[sectors[id].home].parts.stock<normalStock(sectors[id].home,'parts')+R.lot);
  // Let an ally call for help before the player has a yard. Never
  // displace the public rotation two rounds in a row for this priority.
  const partner=b.pact?.id;
  const urgent=index%2===0 && buyers.includes(partner)
    && standingWith(s,partner)>=R.lapseAt && tenderPrice(s,partner)>R.dispatch;
  const buyer=urgent?partner:buyers[index%buyers.length];
  b.auction=buyer?{buyer,round:index,filled:false,price:tenderPrice(s,buyer)}:null;
}

export function rackStock(s,port,good){
  return s.powers.racks[port]?.[good]??0;
}
export function issueMaterials(s,port,good,units){
  const taken=Math.min(units,rackStock(s,port,good));
  if(taken)s.powers.racks[port][good]-=taken;
  return units-taken;
}
function costOf(s,id,port){
  const good=sectors[id].cargo;
  const allied=standingWith(s,id)>=FACTION_RULES.allyAt;
  const local=port===kiln;
  return Math.round(R.lot*GOODS[good].base*(allied ? .78 : .93))+(local?260:680);
}
function supplySuspension(s,id){
  if(standingWith(s,id)<R.lapseAt)return 'Supplier standing below '+R.lapseAt+'.';
  if(!s.powers.accounts[id].ships)return 'Supplier has no active ships.';
  return null;
}
function supplyQuote(s,id,port){
  const a=s.powers.accounts[id],good=sectors[id].cargo,cost=costOf(s,id,port);
  const suspension=supplySuspension(s,id);
  const blocker=!allowedPort(s,id,port)?'No receiving depot.'
    :s.powers.transit?'A delivery is already booked.'
    :suspension?suspension
    :a.stock<R.lot*ratio(good)+Math.min(a.ships,4)*6?'Supplier short of '+(good==='metals'?'ore':good)+'.'
    :a.lastSupply && s.day<a.lastSupply+R.period?'Next slot on day '+(a.lastSupply+R.period)+'.'
    :s.company.cash-cost<reserveBalance(s) || s.company.cash<cost?'Order would exceed available cash.'
    :s.getWageArrears().total?'Clear crew wage claims first.'
    :rackStock(s,port,good)+R.lot>R.dockCapacity?'Receiving racks full. Use stock first.':null;
  return {id,port,good,cost,blocker};
}
function fillOrder(s,pact,port){
  const {id}=pact, {good,cost,blocker}=supplyQuote(s,id,port);
  if(blocker){pact.status=blocker;return false;}
  const a=s.powers.accounts[id], project=s.outposts.projects[port];
  s.company.cash-=cost;
  s.trackFinance({otherExpense:cost});
  if(project){project.spending+=cost;record(project,s.day,'supplies',cost);}
  else s.development.spent+=cost;
  a.stock-=R.lot*ratio(good);
  invoice(a,cost);
  a.lastSupply=s.day;
  a.paid+=cost;
  s.powers.transit={id,port,good,units:R.lot,cost,departed:s.day};
  pact.status='Booked for '+name(port)+'.';
  report(s,title(id)+' shipped '+(R.lot*ratio(good))+' '+(good==='metals'?'ore':good)+' for '+gt(cost)+'.');
  return true;
}
function receiveOrder(s,t){
  const {id,port,good,units}=t;
  if(!stage(s,port)){
    report(s,'Depot closed at '+name(port)+'. The paid shipment was lost.',true);
  }else{
    const row=s.powers.racks[port]??={metals:0,parts:0,food:0};
    row[good]+=units;
    s.powers.accounts[id].supplied+=units;
    if(s.powers.pact?.id===id)changeFaction(s,id,5);
    report(s,name(port)+' received '+units+' '+good+' from '+title(id)+(good==='metals'?' after refining '+units*ratio(good)+' ore.':'.'),true);
  }
  s.powers.transit=null;
}
const shippingDays = t => R.transit+(t.good==='metals'?R.smelt:0);
export function powerDay(s,{explore=true}={}){
  haulDay(s);
  machineOrders(s);
  packOrders(s);
  const b=s.powers;
  if(period(s.day)>b.round)industrialRound(s,explore);
  // Check before giving credit for today's shipment. A paid lot still arrives.
  if(b.pact && supplySuspension(s,b.pact.id)){
    report(s,title(b.pact.id)+' suspended the supply alliance. Paid cargo stays in transit.',true);
    b.pact=null;
  }
  const t=b.transit;
  if(t && s.day>=t.departed+shippingDays(t))receiveOrder(s,t);
  for(const [port,row] of Object.entries(b.racks)){
    if(!stage(s,port)){delete b.racks[port];continue;}
    const p=s.outposts.projects[port];
    if(!p)continue;
    for(const g of goods){
      if(!row[g] || (p.station.yardReserve && g==='metals' && s.designOffice.yards[port]?.built))continue;
      const units=Math.min(row[g],freightRoom(p,g));
      if(units>0){row[g]-=units;receiveFreight(s,p,g,units);}
    }
  }
  const pact=b.pact;
  if(!pact)return;
  if(pact.port && !b.transit){
    if(!allowedPort(s,pact.id,pact.port)){pact.port=null;pact.status='Destination closed.';}
    else fillOrder(s,pact,pact.port);
  }
}

function shipsSold(s){
  return Object.values(s.designOffice.yards).reduce((n,y)=>n+y.sold,0);
}

export function factionBids(s,stats){
  const ally=s.powers.pact?.id;
  const candidates=shipsSold(s)>=3?FACTION_IDS:ally?[ally]:[];
  return candidates.map(id=>quoteHull(s,stats,id,id===ally)).filter(Boolean);
}

function quoteHull(s,stats,id,partner){
  if(!known(s,id) || standingWith(s,id)<R.orderAt)return null;
  const a=s.powers.accounts[id], spec=sectors[id];
  if(a.ships>=R.ships || !a.ships || (a.lastBuy && s.day<a.lastBuy+112))return null;
  if(spec.specialty==='scout'?!stats.probeCapacity:stats.cargoTotal<110)return null;
  const total=Math.round(stats.price*(partner?(standingWith(s,id)>=FACTION_RULES.allyAt?1.09:1.02):0.98));
  if(a.cash-total<R.floor)return null;
  return {id:'power-'+id,power:id,name:FACTIONS[id].name,match:spec.specialty==='scout'?'Survey hull':'Industrial hauler',
    tier:partner?'Alliance order':'Open shipbuilding order',wear:0,total,down:total,weekly:0};
}
export function deliverHull(s,port,line,bid){
  const a=s.powers.accounts[bid.power],yard=s.designOffice.yards[port],job=line.work;
  if(!pay(a,bid.total))return s.say('The treasury cannot cover this hull.',false);
  a.ships++;
  a.lastBuy=s.day;
  a.built++;
  a.delivered+=bid.total;
  yard.sold++;
  yard.soldCost+=job.total;
  yard.collected+=bid.total;
  line.work=null;
  s.company.cash+=bid.total;
  s.trackFinance({income:bid.total});
  if(s.outposts.projects[port])record(s.outposts.projects[port],s.day,'sales',bid.total);
  changeFaction(s,bid.power,6);
  const text=bid.name+' bought '+job.name+' from '+name(port)+' for '+gt(bid.total)+'. Their fleet now has '+a.ships+' ships.';
  report(s,text,true);
  return s.say(text);
}

function reliefBlocker(s,id){
  const order=s.powers.auction;
  if(!order || order.filled || order.buyer!==id)return 'No open request.';
  if(s.ship.travelPlan || s.ship.location!==sectors[id].home || s.comeback.ashore)return 'Dock at '+name(sectors[id].home)+'.';
  if(standingWith(s,id)<FACTION_RULES.hostileBelow)return 'Resolve hostilities first.';
  if(s.market.stations[sectors[id].home].parts.stock+R.lot>2000)return 'The depot has no room.';
  if(s.powers.accounts[id].cash<servicePrice(order))return 'Buyer has run short of cash.';
  if((s.market.hold.parts?.qty??0)<R.lot)return 'Bring '+R.lot+' machine parts.';
  return null;
}

// Optional extra cargo for a voyage the player is considering. The parts
// stay ordinary trade goods until the player explicitly hands them over.
export function industrialFreight(s,job=null,quoted=null){
  const order=s.powers.auction;
  if(!order || order.filled || s.ship.travelPlan || s.comeback.ashore || !known(s,order.buyer))return null;
  const id=order.buyer, home=sectors[id].home, close=(order.round+1)*R.period;
  const here=s.ship.location, price=servicePrice(order), row=s.market.hold.parts;
  const held=Math.min(row?.qty??0,R.lot);
  const basis=held?Math.round(row.cost*held/row.qty):0;
  const offer={id,home,close,price,held,basis};
  if(!job){
    if(here!==home)return null;
    const spot=sellBlocker(s,'parts',R.lot)?null:quote(s,here,'parts',R.lot,'sell').total;
    return {...offer,spot,blocker:reliefBlocker(s,id)};
  }
  if(here===home || job.destination!==home || job.origin!==here || s.ship.activeContract)return null;
  const q=quoted??s.getContractQuote(job);
  if(q.blocker)return null;
  const need=R.lot-held, eta=s.day+q.days;
  const cost=quote(s,here,'parts',need,'buy').total;
  const free=s.getCargoCapacity()-holdUsed(s)-reservedFor(s,job);
  const blocker=eta>close?'Arrival would miss the deadline.'
    :standingWith(s,id)<FACTION_RULES.hostileBelow?'Buyer is hostile.'
    :s.powers.accounts[id].cash<price?'Buyer lacks funding.'
    :need>free?'The main job needs this cargo space.'
    :need?buyBlocker(s,'parts',need):null;
  const fuel=s.fuelPurchase(q.provisions?.fuel ?? q.fuel).cost;
  const escort=s.mining.hand?.hired ? s.getMiningEscortQuote(home,q.days)?.fee ?? 0 : 0;
  const departure=fuel+escort+q.toll+q.robotCost+q.provisionCost+s.getWageArrears().total;
  const reserve=reserveBalance(s);
  const cash=s.company.cash-cost-departure;
  return {...offer,eta,need,cost,margin:price-basis-cost,
    receipt:[order.round,need,cost,price].join('-'),
    blocker:blocker || (need && cash<reserve?'Keep cash for departure, wages and reserves.':null)};
}

// Spot offers are tied to the actual colony, current deficit and billing
// period. There is no advance or guaranteed price on the way out.
function reliefLots(s,id,c){
  const a=s.powers.accounts[id];
  if(!c?.people || !c.stores)return [];
  const need=demands(c);
  return C.goods.flatMap(good=>{
    const units=need[good]-c.stores[good];
    if(units<=0)return [];
    const price=units*GOODS[good].base*2;
    const blocker=standingWith(s,id)<FACTION_RULES.hostileBelow?'Resolve hostilities first.'
      :a.cash-price<wagesDue(a)?'No funds after wages and upkeep.'
      :s.ship.travelPlan || s.ship.location!==c.port || s.comeback.ashore?'Fly to '+name(c.port)+'.'
      :(s.market.hold[good]?.qty??0)<units?'Bring '+units+' '+good+'.':null;
    return [{site:c.port,good,units,price,blocker,receipt:[c.port,c.filed,s.powers.round,units,price].join('-')}];
  });
}

export function industrialAction(s,action,id,port,receipt){
  const b=s.powers;
  if(!FACTION_IDS.includes(id) || !known(s,id))return s.say('Make contact with this power first.',false);
  const a=b.accounts[id];
  if(['supply-town','batch-supply','recall-supply','end-supply'].includes(action))return haulAction(s,action,id,port,receipt);
  if(['bid','withdraw','budget','relinquish','resupply'].includes(action))return bidAction(s,action,id,port,receipt);
  if(action==='fix')return buyFix(s,id,port,receipt,invoice);
  if(action==='load'){
    const job=typeof port==='string' && s.findPostedContract(port);
    const offer=job && industrialFreight(s,job);
    if(!offer || offer.id!==id || !offer.need || offer.receipt!==receipt)
      return s.say('This quote has changed. Review the current jobs.',false);
    if(offer.blocker)return s.say(offer.blocker,false);
    return s.buyGoods('parts',offer.need);
  }
  if(action==='settlement'){
    const lot=towns(a).flatMap(c=>reliefLots(s,id,c)).find(x=>x.good===port && x.receipt===receipt);
    if(!lot)return s.say('The settlement no longer needs this load at that price.',false);
    if(lot.blocker)return s.say(lot.blocker,false);
    const c=towns(a).find(t=>t.port===lot.site);
    pay(a,lot.price);
    c.spent+=lot.price;
    c.stores[lot.good]+=lot.units;
    settleCargoSale(s,lot.good,lot.units,lot.price);
    changeFaction(s,id,2);
    report(s,title(id)+' paid '+gt(lot.price)+' for '+lot.units+' '+lot.good+' at '+name(c.port)+'.',true);
    return s.say('Settlement supplied. The next review includes your delivery.');
  }
  if(action==='parts'){
    const reason=reliefBlocker(s,id);
    if(reason)return s.say(reason,false);
    const price=servicePrice(b.auction);
    pay(a,price);
    deliverGoods(s,'parts',R.lot,price);
    a.aid++;
    b.auction.filled=true;
    changeFaction(s,id,12);
    report(s,title(id)+' paid '+gt(price)+' for your parts delivery.');
    return s.say('Parts delivered. Standing with '+title(id)+' rose.');
  }
  if(action==='cover'){
    const project=s.outposts.projects[port], st=project?.station;
    const bid=project && coverBids(s,project).find(row=>row.id===id);
    if(!bid || receipt!==bid.receipt)return s.say('The relief offer changed. Review the current watch.',false);
    if(bid.blocker)return s.say(bid.blocker,false);
    pay(a,R.cover.launch);
    a.stock-=R.cover.stock;
    invoice(a,bid.fee);
    project.spending+=bid.fee;
    record(project,s.day,'watch',bid.fee);
    s.company.cash-=bid.fee;
    s.trackFinance({otherExpense:bid.fee});
    st.threat.support={id,fee:bid.fee,eta:bid.eta,rating:bid.rating};
    report(s,title(id)+' dispatched a guard to '+name(port)+' for '+gt(bid.fee)+'. Due day '+bid.eta+'.',true);
    return s.say('Relief booked for this attack. The fee covers launch even if the attackers withdraw.');
  }
  if(action==='truce'){
    const station=s.outposts.projects[port]?.station;
    if(station?.threat?.power!==id || s.day>=station.threat.due)return s.say('There is no live ultimatum here.',false);
    if(s.company.cash<R.truce)return s.say('Insufficient funds for the settlement.',false);
    s.company.cash-=R.truce;
    s.trackFinance({otherExpense:R.truce});
    s.outposts.projects[port].spending+=R.truce;
    record(s.outposts.projects[port],s.day,'watch',R.truce);
    invoice(a,R.truce);
    station.threat=null;
    station.nextWarning=s.day+28;
    a.truce=s.day+R.armistice;
    report(s,title(id)+' withdrew from '+name(port)+'. Ceasefire through day '+a.truce+'.',true);
    return s.say('Ceasefire agreed. Other raiders are still active.');
  }
  if(action==='ally'){
    if(b.pact || standingWith(s,id)<R.pactAt || !a.ships)return s.say('Check standing, existing ties and the supplier fleet.',false);
    b.pact={id,since:s.day,port:null,status:'No automatic orders.'};
    report(s,'Signed an industrial alliance with '+title(id)+'.',true);
    return s.say('Alliance signed. Supply purchases need separate orders.');
  }
  if(b.pact?.id!==id)return s.say('There is no active alliance here.',false);
  if(action==='leave'){
    b.pact=null;
    return s.say('Alliance ended. Paid deliveries continue.');
  }
  if(action==='pause'){
    b.pact.port=null;
    b.pact.status='Automatic orders stopped.';
    return s.say(b.pact.status);
  }
  if((action==='once'||action==='repeat') && allowedPort(s,id,port)){
    if(action==='repeat'){
      const suspension=supplySuspension(s,id);
      if(suspension)return s.say(suspension,false);
      b.pact.port=port;
      b.pact.status='Next check tomorrow.';
      return s.say('Authorized one lot per 28 days for '+name(port)+'.');
    }
    const ok=fillOrder(s,b.pact,port);
    return s.say(b.pact.status,ok);
  }
  return s.say('Select an open receiving station.',false);
}

// Each settlement may send one vessel on a paid interception. The bill
// belongs to the live warning so settling or buying peace frees that vessel.
function onWatch(s,id){
  return Object.values(s.outposts.projects).some(p=>p.station?.threat?.support?.id===id);
}

export function coverBids(s,project){
  const raid=project.station?.threat;
  if(!raid || raid.support)return [];
  return FACTION_IDS.flatMap(id=>{
    const a=s.powers.accounts[id];
    const local=towns(a).filter(c=>c.people && systemById[c.port].region===systemById[project.port].region);
    if(id===raid.power || !known(s,id) || !local.length || standingWith(s,id)<R.lapseAt)return [];
    const port=local[0].port;
    const ally=s.powers.pact?.id===id;
    const fee=ally?R.cover.allied:R.cover.standard;
    const rating=28+4*freeShips(s,id)+3*a.offices;
    const eta=s.day+R.cover.travel;
    const blocker=eta>raid.due?'Too late for this interception.'
      :onWatch(s,id)?'Their relief ship is already committed.'
      :towns(a).some(distressed)?'They need their ships for local relief.'
      :freeShips(s,id)<2?'No spare hull.'
      :a.stock<R.cover.stock || a.cash<R.floor+R.cover.launch?'Short of supplies or launch funds.'
      :s.company.cash-fee<reserveBalance(s) || s.getWageArrears().total?'Protect cash reserves and outstanding pay.':null;
    return [{id,port,ally,fee,rating,eta,blocker,receipt:[raid.due,eta,fee,rating].join('-')}];
  }).sort((a,b)=>Number(!!a.blocker)-Number(!!b.blocker)||a.fee-b.fee||b.rating-a.rating);
}

export function readSupport(raw,raid,day){
  if(!raw || raw.id===raid.power || !FACTION_IDS.includes(raw.id)
    || !valid(raw.eta,raid.due) || raw.eta<raid.due-7 || raw.eta>day+R.cover.travel
    || ![R.cover.allied,R.cover.standard].includes(raw.fee)
    || !valid(raw.rating,65) || raw.rating<36)return null;
  return {id:raw.id,eta:raw.eta,rating:raw.rating,fee:raw.fee};
}

export function supportStrength(s,raid){
  const guard=raid?.support;
  if(!guard || s.day<guard.eta)return 0;
  return s.powers.accounts[guard.id].ships?guard.rating:0;
}

// A hostile concession competes for the existing station threat slot.
// It pays to launch even if the owner negotiates or a watch beats it back.
export function challenge(s,project){
  const region=systemById[project.port].region;
  for(const id of FACTION_IDS){
    const a=s.powers.accounts[id];
    if(!towns(a).some(c=>c.people && systemById[c.port].region===region) || towns(a).some(distressed) || onWatch(s,id) ||
      standingWith(s,id)>=FACTION_RULES.hostileBelow || freeShips(s,id)<2 || s.day<=a.truce ||
      s.day<a.nextAttack || a.cash<R.floor+R.attack || !known(s,id))continue;
    pay(a,R.attack);
    a.nextAttack=s.day+112;
    a.decision='Sent a squadron to '+name(project.port);
    return {power:id,rival:FACTIONS[id].name,strength:32+5*freeShips(s,id)+3*a.offices};
  }
  return null;
}

export function battleResult(s,threat,held,loot){
  if(supportStrength(s,threat)){
    const id=threat.support.id,a=s.powers.accounts[id];
    if(!held){
      a.ships--;a.downs++;
      a.decision='Lost the relief ship at your perimeter';
    }else changeFaction(s,id,2);
    report(s,title(id)+(held?' helped hold the station.':' lost a guard in the breach.'),true);
  }
  if(!threat.power)return;
  const a=s.powers.accounts[threat.power];
  if(held){
    a.ships=Math.max(0,a.ships-1);
    a.downs++;
    a.decision='Lost a ship to your watch';
  }else{
    invoice(a,loot*GOODS.parts.base);
    a.decision='Raided your orbital stores';
  }
  report(s,title(threat.power)+' '+a.decision.toLowerCase()+'.');
}

export function industrialView(s){
  const b=s.powers, id=b.pact?.id, t=b.transit;
  const ports=[kiln,...Object.keys(s.outposts.projects)];
  const knownIds=factionView(s).map(f=>f.id);
  const investor=id && b.accounts[id];
  const sold=shipsSold(s);
  const order=b.auction;
  return {supply:haulView(s),offer:b.offer,concession:b.concession,reviews:knownIds.flatMap(id=>towns(b.accounts[id]).filter(c=>c.review>s.day)
      .map(c=>({id,town:c,options:bidOptions(s,id,c)}))),cycle:businessCycle(s),pact:b.pact,bulletin:b.bulletin, sold,role:sold>=3?'Shipbuilding power':sold?'Independent shipbuilder':'Independent operator',
    scouts:scoutView(s),transit:t?{...t,due:t.departed+shippingDays(t)}:null,
    auction:order && knownIds.includes(order.buyer)?{...order,home:sectors[order.buyer].home,close:(order.round+1)*R.period,
      blocker:reliefBlocker(s,order.buyer),price:servicePrice(order)}:null,
    ports:id?ports.filter(p=>allowedPort(s,id,p)).map(port=>({...supplyQuote(s,id,port),stock:rackStock(s,port,sectors[id].cargo)})):[],
    threats:Object.values(s.outposts.projects).flatMap(p=>p.station?.threat?.power?[{port:p.port,...p.station.threat}]:[]),
    powers:Object.fromEntries(knownIds.map(k=>[k,{...b.accounts[k],spec:sectors[k],freeShips:freeShips(s,k),lots:towns(b.accounts[k]).flatMap(c=>reliefLots(s,k,c))}])),
    request:investor && (investor.ships>=R.ships?'Fleet at capacity':investor.lastBuy && s.day<investor.lastBuy+112?
      'Next bid review day '+(investor.lastBuy+112):(sectors[id].specialty==='scout'?'Seeking a hull with probes':'Seeking at least 110 cargo capacity'))};
}

export function powerProblems(s){
  const b=s.powers;
  if(!b || !b.accounts)return ['Missing industrial accounts'];
  const issues=[];
  const scouts=s.outposts.scouts, restored=loadScouts(s,scouts);
  if(!scouts || scouts.next!==restored.next || scouts.failures!==restored.failures ||
    scouts.flight?.port!==restored.flight?.port || Object.keys(scouts.reports).some(id=>{
      const t=restored.reports[id], race=s.outposts.races[t?.port];
      return !t || !race || race.due!==publicRace(t).due || race.rival!==publicRace(t).rival;
    }))issues.push('Invalid rival survey or public claim');
  const occupied=new Set();
  if(b.haul){
    const h=b.haul,goods=Object.values(h.manifest??{});
    if(!s.getFleetShip(h.shipId) || !FACTION_IDS.includes(h.owner) || !s.outposts.races[h.port]?.claimed ||
       !['load','deliver','return'].includes(h.phase) || !valid(h.spent) || !valid(h.cases,24) || !valid(h.price,3600) ||
       goods.some(n=>!valid(n,96)) || goods.reduce((n,q)=>n+q,0)>96 ||
       (h.phase!=='deliver' && goods.some(Boolean)) || (h.phase!=='return' && h.cases))issues.push('Invalid settlement shipment');
  }
  if(b.concession){
    const d=b.concession;
    if(!valid(d.cases,24) || ![d.sales,d.freight,d.trips,d.delivered].every(n=>valid(n)) ||
       d.sales>d.town.earned || d.freight>d.town.spent)issues.push('Invalid settlement freight ledger');
    const c=b.concession.town;
    if(!s.outposts.races[c.port]?.claimed || s.outposts.projects[c.port] || !c.people || b.offer || !b.awards)issues.push("Invalid acquired settlement");
    occupied.add(c.port);
  }
  for(const id of FACTION_IDS){
    const a=b.accounts[id];
    if(!a || !valid(a.cash) || !valid(a.stock,R.inventory) || !valid(a.ships,R.ships) || !valid(a.offices,3)
      || (a.settlement && (!s.outposts.races[a.settlement.port]?.claimed || s.outposts.projects[a.settlement.port])))issues.push('Invalid industrial account '+id);
    if(!a)continue;
    if(!valid(a.reliefUsed,C.charters[id]??0) || !valid(a.claims) || !valid(a.failures) ||
        !valid(a.shortMonths) || !valid(a.retry,s.day+C.cooling*R.period))issues.push('Invalid industrial obligations '+id);
    if(!Array.isArray(a.outlying) || a.outlying.length>=maxTowns || (!a.settlement && a.outlying.length) ||
      !valid(a.strain,6) || !valid(a.peak,maxTowns) || !valid(a.lost) || !valid(a.takeovers))issues.push('Invalid territorial holdings '+id);
    for(const c of towns(a)){
    if(!s.outposts.races[c.port]?.claimed || s.outposts.projects[c.port] || occupied.has(c.port) || !valid(c.people,C.residents) || !valid(c.staff,C.workers) ||
       !valid(c.morale,100) || !valid(c.health,100) || !valid(c.arrears) || !valid(c.spent) || !valid(c.earned) ||
       C.goods.some(g=>!valid(c.stores?.[g],100)))issues.push('Invalid settlement ledger '+id);
    occupied.add(c.port);
    }
  }
  if(b.pact && !FACTION_IDS.includes(b.pact.id))issues.push('Unknown industrial partner');
  if(b.transit && (b.transit.units!==R.lot || b.transit.good!==sectors[b.transit.id]?.cargo ||
    rackStock(s,b.transit.port,b.transit.good)+b.transit.units>R.dockCapacity))issues.push('Invalid industrial bill of lading');
  if(Object.values(b.racks).some(row=>goods.some(g=>!valid(row[g],R.dockCapacity))))issues.push('Invalid receiving rack');
  return issues;
}
