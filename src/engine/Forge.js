import * as Spin from './Breakaways.js';
import { FORGE as R, newForge, deposit } from '../data/forge.js';
import { SHIP_CLASSES } from '../data/shipyard.js';
import { laneDays, systemById } from '../data/systems.js';
import { designStats } from './ShipBuilder.js';
import { amortizedWeeklyPayment, weeklyLoanBill } from './Loan.js';
import { hashString } from './Appearance.js';
import { careerAge } from './Campaign.js';
import { recordPosting } from './CrewCareer.js';
import { identifyCrew } from './CrewRelations.js';
import { departureReason } from './CrewDepartures.js';
import { wingPostingBlocker } from './CarrierWing.js';
import { openNeighbours, securityOf, fuelPriceOf, laneOpen } from './Reach.js';
import * as Trade from './Trade.js';
import * as Funds from './BoardFunds.js';
import { formatTallies as money } from '../currency.js';

const port=id=>systemById[id]?.short??'Unknown port';
const pct=(n,p)=>Math.floor(n*p/100);
const account=(s,f)=>s.crewDepartures.cases.find(r=>r.id===f.id);
const operating=s=>s.forge.firms.filter(f=>!f.closed);
const terms=id=>designStats(SHIP_CLASSES[id].design);
const rate=f=>f.spin?.pay??R.wage*(terms(f.hull).minCrew-1)+45;
const report=(s,message)=>{
  s.forge.events.unshift({day:s.day,message});
  s.forge.events.length=Math.min(R.history,s.forge.events.length);
  s.log('The Forge · '+message);
  return message;
};
const staff=s=>[{id:'flagship',crew:s.company.crew,ship:s.ship},...s.fleet,
  ...(s.officeRoster()?[{...s.officeRoster(),id:'office'}]:[])];

// Separate repossession lots, priced from the same designs as the player yard.
// Looking at a proposal must never draw from the campaign RNG.
export function prospect(c){
  const seed=hashString('Forge|'+(c.appearance?.seed??c.name))>>>0;
  const hull=R.shipClasses[seed%R.shipClasses.length];
  const stats=terms(hull),age=15+(seed%7),condition=68+(seed%13);
  const price=500*Math.round(stats.price*Math.max(.38,1-.032*age)*(.55+.45*condition/100)/500);
  const down=pct(price,R.downPercent),debt=price-down;
  const capital=down+R.reserve;
  return {hull,age,condition,price,down,debt,capital,stake:pct(capital,R.investorPercent),
    weekly:amortizedWeeklyPayment(debt,R.apr),hands:stats.minCrew-1};
}

export function ambition(c,ship){
  return !c.isPartner&&!c.isFounder&&!c.robot&&(c.life?.aim==='command'||ship?.captain===c||
    c.post==='executive'||(c.attributes.command>=55&&c.discipline>=50));
}

// Startup lending comes from a finite loan book. A default can shrink it.
export function capital(s){
  return s.forge.firms.reduce((cash,f)=>f.spin?cash:cash-f.price+pct(f.price,R.downPercent)+f.financing+(f.recovered??0),R.loanFund);
}

function block(s,r,c){
  if(capital(s)<prospect(c).debt)return 'The Forge has no lending capacity for this hull right now.';
  if(operating(s).length>=R.maxOperators)return 'No open Forge operating licences.';
  if(c.employment?.end>s.day)return 'Signed through day '+c.employment.end+'.';
  if(c.wageArrears||c.outsideOffer||departureReason(c,s.day)||!c.isFit||c.study||c.career?.course)
    return 'Resolve wages, notice, study or recovery first.';
  if(r.ship.travelPlan||r.ship.activeContract||s.taskFleetFor(r.id)?.run||systemById[r.ship.location]?.wild)
    return 'Finish the voyage and dock at a staffed port.';
  if(r.id!=='office'){
    if(r.id!=='flagship'&&(s.getMiningAssignment(r.id)||s.getSurveyAssignment(r.id)||s.getOtherRegularDuty(r.id)))return 'Release this ship from regular duty before changing its watch.';
    const wing=wingPostingBlocker(r.ship,c.name);
    if(wing)return wing;
    if(r.crew.filter(m=>m.isFit).length<=r.ship.minCrew)return 'Hire relief first. The ship needs this hand.';
    if(r.id!=='flagship'&&r.ship.captain===c&&!r.crew.some(m=>m.name===r.successor&&m.isFit))
      return 'Name a fit successor first.';
  }
  return null;
}

export function applications(s){
  const proposals=[];
  for(const r of staff(s))for(const c of r.crew){
    const a=c.forgeAccount;
    if(!a?.filed||c.isFounder||c.isPartner||c.robot||a.used)continue;
    const p=prospect(c);
    proposals.push({c,r,...p,key:String(c.personnelId),due:a.filed+R.notice,
      blocker:block(s,r,c),saved:a.saved,need:p.capital-p.stake});
  }
  return proposals;
}

function found(s,a,invest,successor){
  const {c,r}=a;
  const amount=invest?a.stake:0;
  const contribution=a.capital-amount;
  if(a.blocker||a.saved<contribution||s.company.cash<amount&&invest)
    return s.say(a.blocker??'Both parties need their share of the capital in cash.',false);
  const home=r.ship.location;
  const captain=r.ship.captain===c;
  if(r.id==='office')s.detachOfficeInstructor(c);
  r.crew.splice(r.crew.indexOf(c),1);
  r.ship.crewCount=r.crew.length;
  if(r.orders?.trainee===c.name)r.orders.trainee=null;
  if(r.successor===c.name)r.successor=null;
  if(s.flagshipDeputy===c.personnelId)s.flagshipDeputy=null;
  s.recordCrewDeparture(c,r.ship,'founder');
  if(captain){
    if(r.id==='flagship'){
      s.ship.assignCaptain(s.founder);
      s.founder.setCaptainStatus(true);
    }else successor(s,r);
  }
  const record=s.crewDepartures.cases[0];
  Object.assign(record,{outcome:'owner',settled:s.day,willing:false,nextSearch:null});
  const wallet=c.forgeAccount;
  wallet.saved-=contribution;
  wallet.used+=contribution;
  delete wallet.filed;
  if(amount){s.company.cash-=amount;s.trackFinance({otherExpense:amount});}
  const suffix=a.hull==='mule'?'Haulage':'Packet Service';
  const base=c.name.split(' ').at(-1)+' '+suffix;
  const name=s.forge.firms.some(f=>f.name===base)?base+' · '+record.id:base;
  const f={id:record.id,name,owner:c.name,home,opened:s.day,hull:a.hull,age:a.age,condition:a.condition,
    ship:port(home)+' '+['Sparrow','Runner','Promise','Venture','Kite'][c.personnelId%5],
    price:a.price,cash:R.reserve,debt:a.debt,weekly:a.weekly,firstDue:s.day+14,missed:0,
    injection:0,invested:amount,share:invest?R.investorPercent:0,dividends:0,distributions:0,
    revenue:0,expenses:0,financing:0,won:0,lost:0,beaten:0,brokered:0,brokerNet:0,
    next:s.day+2,offer:null,run:null,closed:null};
  s.forge.firms.unshift(f);
  recordPosting(s,c,r.ship,'Founded '+name+' and bought '+f.ship);
  s.reconcileCharacters();
  return {ok:true,message:report(s,c.name+' left to open '+name+' at '+port(home)+'. '+f.ship+' enters service in two days.'+
    (invest?' Your stake cost '+money(amount)+'.':' They financed it independently.'))};
}

function file(s){
  if(operating(s).length>=R.maxOperators||applications(s).length>=3)return;
  for(const r of staff(s))for(const c of r.crew){
    const a=c.forgeAccount;
    if(!a||a.filed||a.days<R.minPayDays||a.used||!ambition(c,r.ship)||c.employment?.end>s.day||c.outsideOffer)continue;
    const p=prospect(c);
    if(departureReason(c,s.day)||c.study||c.career?.course)continue;
    if(a.saved<p.capital-p.stake||!c.isFit||c.wageArrears)continue;
    identifyCrew(s,c);
    a.filed=s.day;
    report(s,c.name+' applied for a '+SHIP_CLASSES[p.hull].name+' loan. Review the proposal under Crew → The Forge.');
    return;
  }
}

// A shipper owns the cargo. The regional freight fund pays for transport.
// Stock leaves only when someone actually accepts the tender.
function list(s,f){
  const stats=terms(f.hull),home=f.home;
  let best;
  const window=R.acceptingDays;
  for(const to of openNeighbours(s,home)){
    if(!s.market?.stations[to]||systemById[to].region!==systemById[home].region)continue;
    for(const good of R.cargo){
      const stock=s.market.stations[home]?.[good]?.stock??0;
      const need=Trade.normalStock(to,good);
      const available=s.market.stations[to][good]?.stock??2000;
      const score=stock-available+Math.max(0,need-available);
      if(score<25||best&&best.score>=score)continue;
      const capacity=Math.min(stats.cargoCapacity,60);
      const units=Math.min(capacity,Math.floor(stock/4),Math.ceil(score/4));
      if(units<10)continue;
      const days=laneDays(systemById[home],systemById[to]);
      const risk=Math.max(10,Math.min(95,100-securityOf(s,to)+8));
      const fuel=Math.ceil(2*days*stats.dailyFuel*stats.fuelUse);
      if(fuel>stats.fuelCapacity)continue;
      const cost=fuel*fuelPriceOf(s,home)+120+Math.round((100-f.condition)*6);
      const payout=Math.round(1500+days*1000+units*24+risk*18);
      const fee=pct(payout,79);
      if(Spin.claimed(s,home,to,'Freight',good))continue;
      const q={id:'FG-'+f.id+'-'+s.day,type:'Freight',origin:home,destination:to,cargoUnits:units,
        cargo:units+' '+Trade.GOODS_NAME(good),good,durationDays:days,risk,expiryDay:s.day+window,
        requiredCrewMinimum:2,requires:{},notes:[],payout,cost,fee,score};
      if(Funds.quote(s,q).blocked)continue;
      best=q;
    }
  }
  return best??null;
}

function locateOffer(s,id){
  for(const f of operating(s)){
    const b=Spin.boats(f).find(item=>item.offer?.id===id);
    if(b)return {f,b};
  }
  return null;
}
export function tender(s,id){
  const q=locateOffer(s,id)?.b.offer;
  if(!q||q.expiryDay<=s.day||!canShip(s,q))return null;
  return {...q,payout:pct(q.payout,94)};
}

function canShip(s,q){
  return laneOpen(s,q.origin,q.destination)&&(!q.good||s.market.stations[q.origin]?.[q.good]?.stock>=q.cargoUnits&&Spin.cargoFunded(s,q));
}
export function take(s,job){
  const {f,b}=locateOffer(s,job.id);
  if(job.good)Spin.loadFreight(s,job);
  b.offer=null;
  f.beaten++;
  if(b!==f)b.beaten++;
  b.next=s.day+4;
  if(f.spin)b.reason='Underbid by your company';
  report(s,'You underbid '+f.name+' for '+job.cargo+' to '+port(job.destination)+'.');
}

export function unload(s,job,result){
  if(!job.id?.startsWith('FG-'))return;
  const units=result==='SUCCESS'?job.cargoUnits:result==='PARTIAL'?Math.floor(job.cargoUnits/2):0;
  if(!job.good){report(s,job.cargo+' · '+result);return;}
  if(units)Trade.receiveStock(s,job.destination,job.good,units);
  report(s,'Your Forge shipment delivered '+units+' of '+job.cargo+' to '+port(job.destination)+'.');
}

function chance(s,f,q,b){
  if(f.spin)return Spin.odds(s,f,b,q);
  const owner=account(s,f).person;
  return Math.min(97,Math.max(30,72+(f.alliedUntil>=s.day?5:0)+Math.round(owner.attributes.command/5)+Math.round(f.condition/6)-Math.round(q.risk/3)));
}

function send(s,f,hire,b=f){
  const q=b.offer;
  if(!q||!canShip(s,q)||Funds.quote(s,q).blocked)return false;
  if(f.cash+(hire?q.fee:0)<q.cost||hire&&s.company.cash<q.fee)return false;
  Funds.reserve(s,q);
  if(q.good)Spin.loadFreight(s,q);
  if(hire){
    s.company.cash-=q.fee;
    s.trackFinance({otherExpense:q.fee});
    f.brokered++;f.brokerNet-=q.fee;
    f.cash+=q.fee;f.revenue+=q.fee;if(b!==f)b.revenue+=q.fee;
  }
  f.cash-=q.cost;f.expenses+=q.cost;
  if(b!==f)b.expenses+=q.cost;
  b.run={...q,hire,chance:chance(s,f,q,b),arrival:s.day+q.durationDays};
  b.offer=null;
  b.next=s.day+2*q.durationDays;
  if(f.spin)b.reason='Returning to '+port(f.home);
  report(s,f.name+' dispatched '+q.cargo+' for '+port(q.destination)+(hire?' on your account.':' on a direct contract.'));
  return true;
}

function complete(s,f,b){
  const q=b.run;
  // Stable roll across reloads. Do not perturb the player's combat stream.
  const success=(hashString(s.rng.seed+'|'+q.id+'|'+f.owner+'|'+f.home)>>>0)%100<q.chance;
  const paid=success?q.payout:0;
  Funds.settle(s,q,paid);
  if(success){
    if(f.spin&&q.cargoUnits>70)f.spin.bulk=(f.spin.bulk??0)+1;
    if(q.good)Trade.receiveStock(s,q.destination,q.good,q.cargoUnits);
    f.won++;
    if(q.hire){s.company.cash+=paid;s.trackFinance({income:paid});f.brokerNet+=paid;}
    else {f.cash+=paid;f.revenue+=paid;}
  }else f.lost++;
  if(f.spin)Spin.accountTrip(s,f,b,q,success,paid);
  else f.condition=Math.max(0,f.condition-(success?2:14));
  const text=success?' delivered '+q.cargo+' at '+port(q.destination):' lost '+q.cargo+' bound for '+port(q.destination);
  report(s,f.name+text+(q.hire?'. Your net '+money(paid-q.fee):'. Carrier earned '+money(paid))+'.');
  b.run=null;
  if(f.spin)Spin.collectReturn(s,f,b,q);
}

function ownerDraw(s,f,amount){
  const a=account(s,f).person.forgeAccount;
  a.draws=(a.draws??0)+amount;
  a.saved+=amount;
}

export function releaseDivision(s,f){
  for(const id of f.spin?.workers??[]){
    const r=s.crewDepartures.cases.find(row=>row.id===id&&row.outcome==='seconded');
    if(r)Object.assign(r,{outcome:'moved',settled:s.day,nextSearch:s.day+21,willing:r.person.loyalty>=30,
      sighting:{port:f.home,day:s.day}});
  }
}
function close(s,f,retire){
  const row=account(s,f);
  releaseDivision(s,f);
  f.closed=s.day;
  for(const b of Spin.boats(f))b.offer=null;
  const disposition=retire?'Retired and sold the hull':'The Forge repossessed the hull';
  const proceeds=Math.max(0,f.cash+Math.floor((f.price+(f.spin?.capex??0)-(f.spin?.disposed??0))*f.condition/150));
  f.recovered=Math.min(proceeds,f.debt);
  const residual=proceeds-f.recovered;
  const refund=pct(residual,f.share);
  ownerDraw(s,f,residual-refund);
  if(refund){s.company.cash+=refund;s.trackFinance({income:refund});f.dividends+=refund;}
  f.cash=0;
  f.reason=disposition;
  Object.assign(row,{outcome:retire?'retired':'moved',settled:s.day,willing:!retire,
    sighting:{port:f.home,day:s.day},nextSearch:retire?null:s.day+21});
  recordPosting(s,row.person,systemById[f.home],disposition+' · '+f.name);
  report(s,f.name+' closed. '+disposition+'. Your final payment was '+money(refund)+'.');
}

function service(s,f){
  f.cash-=rate(f);f.expenses+=rate(f);
  for(const id of f.spin?.workers??[]){
    const employee=s.crewDepartures.cases.find(r=>r.id===id)?.person;
    if(employee&&f.cash>=0)deposit(employee,employee.wage,s.day);
  }
  for(const b of Spin.boats(f))if(b.run&&s.day>=b.run.arrival)complete(s,f,b);
  if(f.spin)for(const b of f.spin.boats)Spin.landReturn(s,f,b);
  if(f.debt>0&&s.day>=f.firstDue){
    const bill=weeklyLoanBill(f.debt,R.apr,f.weekly);
    f.firstDue=s.day+7;
    f.debt+=bill.interest;
    if(f.cash>=bill.payment){
      f.debt-=bill.payment;f.cash-=bill.payment;f.financing+=bill.payment;f.missed=0;
    }else{
      f.missed++;
      report(s,f.name+' missed a Forge payment ('+f.missed+'/'+R.misses+').');
    }
  }
  const retirement=careerAge(s,account(s,f).person).retirement;
  const retire=retirement!=null&&s.day>=retirement;
  if(!Spin.atSea(f)&&(retire||f.missed>=R.misses||f.cash< -R.reserve/2)){
    close(s,f,retire);return;
  }
  if(f.spin)Spin.runShips(s,f,send,report,retire);
  else if(!f.run&&!f.offer&&s.day>=f.next){
    if(f.condition<60){
      const repair=(85-f.condition)*65;
      if(f.cash<repair)return;
      f.cash-=repair;f.expenses+=repair;f.condition=85;f.next=s.day+2;
    }else{
      f.offer=list(s,f);
      if(!f.offer)f.next=s.day+3;
    }
  }else if(f.offer&&s.day>=f.offer.expiryDay){
    if(!send(s,f,false)){
      report(s,f.name+' could not book the shipment. Check stock, fuel money and the buyer’s budget.');
      f.offer=null;f.next=s.day+3;
    }
  }
  // Only distribute realised operating surplus after actual loan service.
  // Neither new investment nor the working reserve can be paid as profit.
  if((f.spin||!f.run)&&(s.day-f.opened)%28===0){
    const surplus=Math.min(f.cash-R.reserve,f.revenue-f.expenses-f.financing-f.distributions-(f.spin?.capex??0));
    if(surplus>=500){
      const draw=pct(surplus,f.spin&&f.spin.boats.length<5?4:70),payment=pct(draw,f.share);
      f.distributions+=draw;f.cash-=draw;f.dividends+=payment;
      ownerDraw(s,f,draw-payment);
      if(payment){
        s.company.cash+=payment;s.trackFinance({income:payment});
        report(s,f.name+' paid you '+money(payment)+' in dividends.');
      }
    }
  }
}

export function day(s,successor){
  for(const f of operating(s))service(s,f);
  for(const a of applications(s)){
    if(a.due<=s.day&&!a.blocker&&a.saved>=a.capital&&!s.guard()&&!block(s,a.r,a.c))found(s,a,false,successor);
  }
  if(s.day%R.review===0)file(s);
}

export function newApplication(s){
  return staff(s).some(r=>r.crew.some(c=>c.forgeAccount?.filed===s.day));
}

export function notice(s){
  const a=applications(s).find(x=>x.c.forgeAccount.filed===s.day||x.due===s.day+1);
  return a?a.c.name+' is planning an independent company. Review Crew → The Forge.':null;
}

export function view(s){
  return {capital:capital(s),applications:applications(s),firms:s.forge.firms.map(f=>{
    const ships=Spin.boats(f).map(b=>{
      const q=b.offer;
      const bid=q&&tender(s,q.id);
      const blocked=!q?null:!bid?'Lane closed or cargo unavailable.':Funds.quote(s,q).blocked?'Buyer funds exhausted.':
        f.cash+q.fee<q.cost?'Carrier cannot fund departure.':null;
      const odds=q?chance(s,f,q,b):0;
      return {b,bid,blocked,odds};
    });
    const price=f.share||f.closed?0:Math.ceil(Math.max(8000,f.cash+Math.round((f.price+(f.spin?.capex??0)-(f.spin?.disposed??0))*f.condition/80)-f.debt)/3);
    return {f,price,...ships[0],ships,daily:rate(f),person:account(s,f)?.person};
  }),events:s.forge.events};
}

export function action(s,choice,key,successor){
  const fail=reason=>s.say(reason,false);
  if(choice==='back'||choice==='release'){
    const a=applications(s).find(row=>row.key===key);
    if(!a)return fail('That application is no longer open.');
    return found(s,a,choice==='back',successor);
  }
  const item=view(s).firms.find(({f})=>f.id===key.split('|')[0]&&!f.closed);
  if(!item)return fail('That operator is no longer available.');
  const {f,price}=item;
  if(choice==='invest'){
    if(!price||key!==f.id+'|'+price||s.company.cash<price)return fail('Check the current share price and available cash.');
    s.company.cash-=price;s.trackFinance({otherExpense:price});
    f.cash+=price;f.injection=price;f.invested=price;f.share=R.investorPercent;
    return s.say('Bought a '+f.share+'% interest in '+f.name+' for '+money(price)+'.');
  }
  const {b,blocked}=item.ships.find(({b})=>b.offer&&key===f.id+'|'+b.offer.id)??{};
  if(!b||blocked)return fail(blocked??'The tender has closed.');
  if(choice==='hire'&&send(s,f,true,b))return s.say('Subcontract booked. Payment depends on delivery.');
  if(choice==='pass'&&send(s,f,false,b))return s.say(f.name+' won the direct contract.');
  if(choice==='bid')return s.acceptContract(b.offer.id);
  return fail('The carrier or your company cannot cover the departure.');
}

const validPort=id=>typeof id==='string'&&Object.hasOwn(systemById,id);
const sum=(v,cap=1e10)=>Number.isSafeInteger(v)&&v>=0&&v<=cap;
function validJob(f,q,day,run){
  return q&&typeof q.id==='string'&&q.id.startsWith('FG-'+f.id+'-')&&q.origin===f.home&&
    validPort(q.destination)&&systemById[f.home].connectedSystems.includes(q.destination)&&
    (f.spin?Spin.jobTypes.includes(q.type):q.type==='Freight')&&typeof q.cargo==='string'&&sum(q.durationDays,60)&&q.durationDays>0&&
    sum(q.risk,100)&&(['Freight','Emergency Delivery'].includes(q.type)?
      R.cargo.includes(q.good)&&sum(q.cargoUnits,f.spin?140:60)&&q.cargoUnits>0:q.good===null&&q.cargoUnits===0)&&
    sum(q.payout,100000)&&q.payout>0&&
    q.fee===pct(q.payout,79)&&sum(q.cost,100000)&&!q.companyId&&
    (run?sum(q.arrival,day+60)&&q.arrival>day&&typeof q.hire==='boolean'&&sum(q.chance,100)&&q.boardHold===q.payout:
      sum(q.expiryDay,day+R.acceptingDays)&&q.expiryDay>day&&!q.boardHold);
}
function validFirm(s,f){
  if(!f||typeof f.name!=='string'||typeof f.ship!=='string'||typeof f.owner!=='string'||
    !R.shipClasses.includes(f.hull)||!validPort(f.home)||!sum(f.opened,s.day)||!f.opened||
    !sum(f.condition,100)||!sum(f.age,40)||!sum(Math.abs(f.cash))||!Number.isInteger(f.cash)||
    ![0,R.investorPercent,60].includes(f.share)||!['price','debt','weekly','firstDue','missed','invested','injection',
      'dividends','distributions','revenue','expenses','financing','won','lost','beaten','brokered','next'].every(k=>sum(f[k]))||
    !Number.isSafeInteger(f.brokerNet)||!f.weekly||!f.price)return false;
  if(f.alliedUntil!=null&&!sum(f.alliedUntil,s.day+90))return false;
  if(f.spin){
    const {workers,hulls,pay,opening,stats}=f.spin;
    if(!Array.isArray(hulls)||!Array.isArray(workers)||!hulls.every(h=>h?.ship)||!Spin.validShips(s,f,validJob,sum))return false;
    if(!sum(opening)||!sum(pay)||!pay||!Array.isArray(workers)||new Set(workers).size!==workers.length||
      !Array.isArray(hulls)||!hulls.length||hulls.length>24||!stats||!sum(stats.cargoCapacity,1e7)||
      !sum(stats.fuelCapacity,1e7)||!Number.isFinite(stats.dailyFuel)||stats.dailyFuel<=0||stats.fuelUse!==1||
      hulls.some(e=>!e?.ship||!/^FS-[1-9]\d*$/.test(e.id)||e.ship.travelPlan||e.ship.activeContract||e.crew?.length)||
      !f.closed&&workers.some(id=>!s.crewDepartures.cases.some(r=>r.id===id&&r.person&&r.outcome==='seconded')))return false;
  }
  const r=account(s,f);
  const down=pct(f.price,R.downPercent);
  if(typeof f.id!=='string'||!/^CD-[1-9]\d*$/.test(f.id)||f.weekly!==amortizedWeeklyPayment(f.price-down,R.apr)
    ||f.injection>f.invested||Boolean(f.invested)!==Boolean(f.share))return false;
  return f.closed?sum(f.recovered,f.debt)&&sum(f.closed,s.day)&&typeof f.reason==='string'&&!f.run&&!f.offer:
    r?.outcome==='owner'&&r.person?.forgeAccount?.used>0&&r.person.name===f.owner&&!(f.offer&&f.run)&&
    (!f.offer||validJob(f,f.offer,s.day,false))&&(!f.run||validJob(f,f.run,s.day,true));
}

export function load(s,raw){
  const book=newForge();
  const seen=new Set();
  for(const f of Array.isArray(raw?.firms)?raw.firms:[]){
    if(validFirm(s,f)&&!seen.has(f.id)){book.firms.push(f);seen.add(f.id);Spin.organize(s,f);}
  }
  for(const row of s.crewDepartures.cases){
    if(row.outcome==='seconded'&&!book.firms.some(f=>!f.closed&&f.spin?.workers.includes(row.id)))
      Object.assign(row,{outcome:'moved',nextSearch:s.day+21,willing:true});
    if(row.outcome==='owner'&&!book.firms.some(f=>!f.closed&&f.id===row.id))
      Object.assign(row,{outcome:'moved',nextSearch:s.day+21,willing:true});
  }
  for(const r of staff(s))for(const c of r.crew){
    const a=c.forgeAccount;
    if(a&&(!sum(a.filed,s.day)||!c.personnelId||a.days<R.minPayDays))delete a.filed;
  }
  if(Array.isArray(raw?.events))book.events=raw.events.filter(e=>sum(e?.day,s.day)&&typeof e.message==='string').slice(0,R.history);
  return book;
}

export function problems(s){
  const issues=[];
  if(capital(s)<0)issues.push('Forge startup loan fund overdrawn');
  const ids=new Set();
  for(const f of s.forge.firms){
    if(ids.has(f.id)||!validFirm(s,f))issues.push('Invalid Forge operator '+f.id);
    ids.add(f.id);
    if(!f.closed&&f.cash!==(f.spin?.opening??R.reserve)+f.revenue-f.expenses-f.financing-f.distributions+
      f.injection-(f.spin?.capex??0)+(f.spin?.sales??0))
      issues.push('Forge cash does not reconcile for '+f.name);
  }
  return issues;
}
