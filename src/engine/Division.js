import { wages as watchWages } from './ShipCompanies.js';
import { organize,atSea,boats,recruit } from './Breakaways.js';
import { FORGE } from '../data/forge.js';
import { operatorHullLimit } from '../data/fleetCommand.js';
import { SHIP_CLASSES } from '../data/shipyard.js';
import { cleanStoredFleetShip } from './SaveValidator.js';
import { amortizedWeeklyPayment } from './Loan.js';
import * as Fleet from './Fleet.js';
import { buildShip, tradeInValue } from './ShipBuilder.js';
import { releaseDivision } from './Forge.js';
import { clearSoldCraft } from './Hangar.js';
import { inDefault, impoundBlocker, clearRecoveryHull } from './DebtRecovery.js';
import { wingPostingBlocker } from './CarrierWing.js';
import { recordPosting } from './CrewCareer.js';
import { allegiance, credit, expense, operatorValue, pct, log } from './Equity.js';
import { formatTallies as money } from '../currency.js';

export function titleBlock(s,e,remote=false,partner=null) {
  const h=e.ship;
  if(h.travelPlan||h.activeContract||e.rescue||e.orders.sendTo||e.orders.dispatch)return 'Finish orders first.';
  if(!remote&&h.location!==s.ship.location)return 'Bring both ships to the same port.';
  if(h.hangar?.craft?.length||h.hangar?.orders?.length)return 'Clear deck craft and orders.';
  if(h.salvageDisabled||h.prizeTitle==='off-book'||h.yardWork||h.laidUp)return 'Needs a clear title and an operational hull.';
  if(e.crew.some(c=>c.isPartner&&c!==partner||c.isFounder||wingPostingBlocker(h,c.name)))return 'Recall aircrew and check the founding officers.';
  return impoundBlocker(s,e.id,h)??Fleet.yardDutyBlocker(s,e,true,true);
}

export function rollCall(s,selected,heads,hostile=false) {
  const rows=[{id:'flagship',crew:s.company.crew,ship:s.ship},...s.fleet];
  const choices=[];
  for(const row of rows){
    const goes=selected.includes(row);
    const blocked=!goes&&row.id!=='flagship'&&titleBlock(s,row);
    const team=row.crew.filter(c=>!c.isFounder&&!c.isPartner).map(c=>{
      const a=allegiance(s,c,row,heads);
      const locked=a.retained||a.signed||!c.isFit||c.robot||c.wageArrears||c.request||c.study||c.career?.course||
        c.outsideOffer||wingPostingBlocker(row.ship,c.name)||blocked||row.id==='flagship'&&c===row.ship.captain;
      const score=a.margin+(goes?-1:1)*a.attachment*.28-(hostile?9:0);
      return {c,row,a,locked,goes,score};
    });
    const chief=team.find(t=>t.c===row.ship.captain);
    const follows=chief&&!chief.locked&&chief.score<-9;
    for(const t of team){
      const cascade=row.ship.captain===heads[1]&&goes?-(t.a.command-50)*.65:chief&&chief!==t?(t.a.command-50)*(follows?-.65:.35):0;
      const n=t.score+cascade;
      const leaves=!t.locked&&n < -9;
      const quits=!t.locked&&!leaves&&hostile&&t.a.company<40&&t.a.partner<50&&t.a.management<50;
      choices.push({...t,cascade,choice:leaves&&selected.length?'follow':quits||leaves?'resign':t.goes?'transfer':'stay'});
    }
  }
  return choices;
}

export function divisionPayroll(s,ships,people){
  const hired=people.filter(t=>t.choice==='follow');
  const minimum=ships.reduce((n,e)=>n+e.ship.minCrew,0);
  const names=s.reservedCrewNames();
  let salaries=0;
  const appointments=ships.slice(1+hired.length);
  for(const e of appointments){
    const c=recruit(s,'CD-'+s.crewDepartures.next,e.id,s.ship.location,names);
    names.add(c.name);salaries+=c.wage;
  }
  const relief=Math.max(0,minimum-1-hired.length-appointments.length);
  const wages=ships.reduce((sum,e)=>sum+watchWages(e.ship),0)+hired.reduce((v,t)=>v+t.c.wage,0)+relief*FORGE.wage;
  return {relief,pay:wages+salaries+45*ships.length,appointments:appointments.length};
}

export function recordSplit(s,q,person,record){
  const {ships,people}=q;
  const movers=people.filter(t=>t.choice==='transfer');
  const workers=[];
  for(const t of people){
    if(t.choice==='stay')continue;
    const {row,c}=t;
    row.crew.splice(row.crew.indexOf(c),1);
    const command=row.ship.captain===c;
    Fleet.releaseShipAssignments(row.ship,row.crew,c);
    if(t.choice==='transfer'){
      c.setCaptainStatus(false);c.post=null;
      s.company.crew.push(c);
      recordPosting(s,c,s.ship,'Stayed with the company during the division');
    }else{
      s.recordCrewDeparture(c,row.ship,t.choice==='follow'?'division':'morale');
      const r=s.crewDepartures.cases.find(x=>x.person===c);
      if(t.choice==='follow'){
        Object.assign(r,{outcome:'seconded',willing:false,settled:s.day,nextSearch:null});
        workers.push(r.id);
      }
    }
    if(command)row.ship.captain=null;
    if(row.successor===c.name)row.successor=null;
    if(c.personnelId===s.flagshipDeputy)s.flagshipDeputy=null;
    row.ship.crewCount=row.crew.length;
  }
  s.ship.crewCount=s.company.crew.length;
  for(const row of s.fleet)if(!ships.includes(row)&&!row.ship.captain&&people.some(t=>t.row===row&&t.choice!=='stay')){
    Fleet.promoteCaptain(s,row);
    if(!row.ship.captain||row.crew.length<row.ship.minCrew)row.orders.hold=true;
  }
  if(ships.length){
    const hulls=Fleet.serializeFleet({fleet:ships});
    const value=ships.reduce((n,e)=>n+tradeInValue(e.ship,s.day),0);
    const sum=key=>ships.reduce((n,e)=>n+(e.ship[key]??0),0);
    const pay=q.pay;
    const stats={cargoCapacity:sum('cargoCapacity'),fuelCapacity:sum('fuelCapacity'),dailyFuel:Math.max(1,sum('dailyFuelConsumption')),fuelUse:1};
    for(const e of ships){
      clearSoldCraft(s,e);clearRecoveryHull(s,e.id);
      s.fleetFollowUps=s.fleetFollowUps.filter(r=>r.entryId!==e.id);
    }
    s.fleet=s.fleet.filter(e=>!ships.includes(e));
    const name=q.mode==='walk'?s.company.name:person.name.split(' ').at(-1)+' Independent · '+record.id;
    if(q.mode==='walk')s.company.name=s.founder.name.split(' ').at(-1)+' Free Charter';
    const condition=Math.round(sum('integrity')/ships.length);
    const f={id:record.id,name,owner:person.name,home:s.ship.location,opened:s.day,hull:'mule',age:0,condition,
      ship:ships[0].ship.name,price:value,cash:q.cash,debt:0,
      weekly:amortizedWeeklyPayment(value-pct(value,FORGE.downPercent),FORGE.apr),firstDue:s.day+14,missed:0,
      injection:0,invested:0,share:0,dividends:0,distributions:0,revenue:0,expenses:0,financing:0,won:0,lost:0,
      beaten:0,brokered:0,brokerNet:0,next:s.day+2,offer:null,run:null,closed:null,
      spin:{hulls,workers,pay,stats,opening:q.cash}};
    credit(person,value+q.cash);
    person.forgeAccount.saved-=value+q.cash;
    person.forgeAccount.used+=value+q.cash;
    Object.assign(record,{outcome:'owner',settled:s.day,willing:false,nextSearch:null});
    s.forge.firms.unshift(f);
    organize(s,f);
    recordPosting(s,person,s.ship,'Opened '+name+' with '+ships.length+' ships');
    log(s,name+' takes '+ships.map(e=>e.ship.name).join(', ')+' and '+money(q.cash)+' in operating cash. Payroll and overhead '+money(f.spin.pay)+'/day.');
  }
  s.reconcileCharacters();
  if(movers.length)log(s,movers.length+' stayed with you and moved to the flagship.');
}

export function dealTerms(s,f,mode){
  const control=mode==='control', alliance=mode==='alliance';
  const asset=Math.max(4000,operatorValue(f));
  const share=control?60-f.share:100-f.share;
  const price=alliance?2000:Math.ceil(asset*share/100*(control?1.05:f.share===60?1:1.12));
  const count=f.spin?.hulls.length??1;
  const title=!alliance&&!control&&f.spin?.hulls.some(h=>!cleanStoredFleetShip(h));
  const problem=s.board.veto>s.day&&!alliance?'Expansion blocked by an ownership vote.':f.closed?'Firm closed.':atSea(f)?'Wait for shipments to settle.':
    !alliance&&!control&&f.spin&&boats(f).some(b=>b.next>s.day&&b.last&&b.reason.startsWith('Returning'))?'Wait for the ships to return to the yard.':
    boats(f).some(b=>b.offer&&s.ship.activeContract?.id===b.offer.id)?'Resolve the existing freight obligation.':
    alliance&&f.alliedUntil>=s.day?'Alliance active.':control&&f.share>=60?'Already a subsidiary.':
    inDefault(s)||s.getWageArrears().total?'Resolve default and crew claims first.':
    !alliance&&!control&&(s.ship.location!==f.home||s.ship.travelPlan)?'Dock at their home port.':
    !alliance&&!control&&s.fleet.length+1+count>operatorHullLimit(s.fleetCommand.chartered)?'Insufficient hull licences.':
    !alliance&&!control&&(title||f.debt>f.cash+Math.max(0,s.company.cash-price))?'Check ship titles and loan payoff.':
    s.company.cash<price?'Insufficient cash.':null;
  return {price,problem,key:[f.id,mode,price,f.share,f.cash,f.debt,s.day].join('|')};
}

export function corporateDeal(s,key){
  const [id,mode]=key.split('|');
  const f=s.forge.firms.find(x=>x.id===id);
  if(!f||!['alliance','control','merge'].includes(mode))return s.say('No current proposal.',false);
  const q=dealTerms(s,f,mode);
  const r=s.crewDepartures.cases.find(x=>x.id===id);
  if(q.key!==key||q.problem||!r?.person)return s.say(q.problem??'Review the current valuation.',false);
  if(mode==='alliance'){
    expense(s,q.price);credit(r.person,q.price);f.alliedUntil=s.day+90;
    return s.say(f.name+' grants a 90-day freight alliance. Shared pilots add five points to delivery odds.');
  }
  if(mode==='control'){
    expense(s,q.price);credit(r.person,q.price);f.invested+=q.price;f.share=60;
    return s.say(f.name+' is now a subsidiary. You receive 60% of its distributions.');
  }
  // Pay the other shareholders once. Retire their loan out of the combined treasury.
  const ships=f.spin?Fleet.deserializeFleet(f.spin.hulls.map(cleanStoredFleetShip),x=>x,s.day).map(e=>e.ship):
    [buildShip({design:SHIP_CLASSES[f.hull].design,name:f.ship,location:f.home,condition:Math.max(30,f.condition),
      classId:f.hull,value:f.price,ageYears:f.age,day:s.day,registry:'FG-'+f.id})];
  expense(s,q.price+f.debt);credit(r.person,q.price);
  if(f.cash>0){s.company.cash+=f.cash;s.trackFinance({income:f.cash});}else expense(s,-f.cash);
  f.recovered=f.debt;f.cash=0;f.closed=s.day;f.reason='Merged';for(const b of boats(f))b.offer=null;
  releaseDivision(s,f);
  Object.assign(r,{outcome:'moved',settled:s.day,nextSearch:s.day+21,willing:true,sighting:{port:f.home,day:s.day}});
  for(const ship of ships){
    ship.integrity=Math.max(1,f.spin?ship.integrity:Math.min(ship.integrity,f.condition));
    ship.compartments.hull=ship.integrity;
    const e=Fleet.addUnberthedShip(s,ship);
    e.reports=[];
    Fleet.report(s,e,'Transferred from '+f.name+'. Hire a watch to resume operations.',false);
  }
  log(s,'Merged '+f.name+' · '+ships.length+' hulls acquired. Owners and officers can choose another posting.');
  return {ok:true,message:s.lastMessage=s.board.events[0].text};
}
