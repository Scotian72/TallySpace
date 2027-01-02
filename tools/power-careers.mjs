// Read-only audit. Set CAREER_SEED_BASE for an independent cohort. No test resources or state edits.
// node tools/power-careers.mjs [concurrency] [elapsed days] [output dir] [optional id ...]
import { businessCycle } from '../src/engine/BusinessCycle.js';
import { prospectQuote } from '../src/engine/Mining.js';
import { serviceBill } from '../src/engine/Solvency.js';
import { towns } from '../src/engine/Territory.js';
import { ORIGINS } from '../src/data/founding.js';
import { INDUSTRIES } from '../src/data/powerIndustry.js';
import fs from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import assert from 'node:assert/strict';
import { newDerelictGame } from './helpers.mjs';
import Bot from '../src/testing/AutoplayBot.js';
import Game from '../src/engine/GameSession.js';
import { SHIP_CLASSES } from '../src/data/shipyard.js';
import { TASK_FLEET_RULES, operatorHullLimit } from '../src/data/fleetCommand.js';
import { hullClearance } from '../src/engine/Shipyard.js';
import { industryProblems } from '../src/engine/Industry.js';
import { businessProblems } from '../src/engine/CompanyEconomy.js';
import { powerProblems } from '../src/engine/PowerIndustry.js';

// Fixed across the three tuning passes and the final verification. Only
// these opt-in founders can seek a charter and buy past the old four-hull cap.
// Optional payroll-watch scenario. Default runs keep the original spending policy.
const payrollWatch=process.env.BOT_PAYROLL_WATCH==='1';
import {usedWatch} from '../src/engine/YardComparison.js';
const planning=process.env.BOT_CAPITAL==='1';
const builders=process.env.BOT_BUILDERS==='1';
const delegate=process.env.BOT_DELEGATE==='1';
const fallback=process.env.BOT_CIVILIAN==='1';
const paced=process.env.BOT_PACED==='1';
const profiles=['mixed','skiff','survey','recovery','outlaw','freight','security','miner','expansion','reckless'];
const days=Number(process.argv[3]||7300);
const root=process.argv[4]||'../QA-Factions/careers31';

const roles=['dockside-engineer','ex-navy-officer','corporate-defector'];
const friends=['engineer','navigator','medic','security','pilot','science','security','medic','engineer','science'];
const count=(a,k,n=1)=>{a[k]=(a[k]??0)+n;};
const save=(path,obj)=>fs.writeFileSync(path,JSON.stringify(obj));

function contractFilter(bot, types) {
  bot.pickBestMission=function(destination=null){
    const s=bot.session;
    const choices=[...s.contractBoard.contracts,...s.getCommissionOffers()]
      .filter(j=>types.includes(j.type)&&(!destination||destination===j.destination))
      .map(j=>({...j,jobLead:s.recommendLead(j).name}))
      .map(job=>({job,q:s.getContractQuote(job)})).filter(({q})=>!q.blocker&&!q.illegal)
      .map(({job,q})=>({job,net:q.margin/Math.max(1,q.days)}))
      .filter(x=>x.net>0).sort((a,b)=>b.net-a.net);
    return choices[0]?.job??null;
  };
}

function prudent(s,o,finance=false){
  const {stress}=usedWatch(s,o);
  return !stress.warning && (finance?stress.financed:stress.cash)>25000 &&
    s.fleet.every(e=>s.day-e.acquiredDay>=90);
}

function expand(bot,milestones,issues) {
  const s=bot.session;
  const base=bot.manageFleet.bind(bot);
  let check=0;
  bot.manageShipyard=()=>{};
  bot.manageFleet=function(){
    if(!paced)base();
    if(s.derelict.status!=='rescued'||s.ship.travelPlan||s.ship.activeContract||s.loan.balance>0)return;
    if(s.day>=check && s.currentSystem.yard && s.company.cash>200000 && s.fleet.length<(paced?2:4) &&
        (!paced||s.fleet.every(e=>s.day-e.acquiredDay>=180 && e.totals.income-e.totals.costs>=50000)) &&
        s.fleet.every(e=>e.ship.captain && e.crew.length>=e.ship.minCrew)) {
      check=s.day+21;
      const needsCharter=s.fleet.length+1>=operatorHullLimit(s.fleetCommand.chartered);
      const buffer=100000+(needsCharter?TASK_FLEET_RULES.charterPrice:0);
      const offers=s.getShipMarket().filter(o=>(!paced||['pathfinder','kestrel'].includes(o.classId))&&o.condition>=72&&o.price+buffer<s.company.cash &&
        !hullClearance(s,SHIP_CLASSES[o.classId].design)).sort((a,b)=>a.price-b.price);
      if(bot.purchaseCheck){
        const ready=offers.filter(o=>bot.purchaseCheck(o));
        ready.sort((a,b)=>usedWatch(s,a).pay-usedWatch(s,b).pay);
        offers.splice(0,offers.length,...ready);
      }
      if(needsCharter && offers.length && !s.getFleetCommandView().charterBlocker &&
         s.fleetCommandAction('charter').ok)milestones.charter=s.day;
      for(const o of offers){
        if(s.quoteFleetShip(o).outrightBlocker)continue;
        const r=s.buyUsedForFleet(o.id,false);
        if(r.ok){milestones['bought'+(1+s.fleet.length)]=s.day;break;}
        count(issues,'buy '+r.message);
      }
    }
    for(const e of s.fleet){
      if(!s.canMeetFleetShip(e)||s.recruitSystem!==s.ship.location)continue;
      if((!e.ship.captain||e.crew.length<e.ship.minCrew)&&s.company.cash>20000){
        const best=s.company.availableCrew.map((p,i)=>({i,score:p.attributes.command+p.attributes.engineering-p.wage/8})).sort((a,b)=>b.score-a.score)[0];
        if(best){const r=s.hireToFleet(e.id,best.i);if(!r.ok)count(issues,'hire '+r.message);}
      }
      if(e.ship.captain&&!milestones['ordered'+e.id]){
        for(const [k,v] of [['authority','sector'],['spendLimit',5000],['calls','captain'],...(delegate?[['minimumNet',100],['debrief',paced?'listen':'relief']]:[]),...(fallback?[['search','civilian']]:[]),['hold',false]]){
          const r=s.setFleetOrder(e.id,k,v);if(!r.ok)count(issues,'orders '+r.message);
        }
        milestones['ordered'+e.id]=s.day;
      }
    }
  };
}

function play(id){
  const i=Math.floor(id/10),profile=profiles[id%10],seed=Number(process.env.CAREER_SEED_BASE??3731001)+id*1223,archetypeId=roles[i%roles.length],specialty=friends[i];
  const variant=['standard','no-trade','pass','seven','suite','no-port-work','fortnight','premium','no-yard','no-fleet'][i];
  const origins=Object.keys(ORIGINS);
  const origin=process.env.FAMILY_ORIGIN==='cycle'?origins[id%origins.length]:process.env.FAMILY_ORIGIN;
  const pronouns=process.env.FAMILY_ORIGIN==='cycle'&&['uncle','brother'].includes(origin)?'he':'she';
  const start=newDerelictGame({seed,tiered:true,pacing:'long',difficulty:'normal',archetypeId,commandStyle:'Measured',
    friend:{name:'Ari North',specialty,pronouns,origin}});
  assert.equal(start.day,1);assert.equal(start.campaignPace,'long');const bot = new Bot({snapshot:start.toSave(),seed:seed+500000,style:profile==='reckless'?'reckless':'careful',
    ignoreWreck:profile==='skiff' && process.env.PAIR_RECOVERY!=='1',trade:variant!=='no-trade',portWork:variant!=='no-port-work',passOpportunities:variant==='pass',
    workPolicy:profile==='miner'?'recovery':['public','outlaw','survey','recovery'].includes(profile)?profile:'mixed'});
  const s=bot.session, milestones={},issues={},path=root+'/'+id;
  const economy={petitions:0,service:0,bids:0,reviews:0,hired:0,coverFees:0,allyDays:0,downturns:0,months:0,lossesInSlump:0,transfersInSlump:0,overstretched:0};
  let previousLosses=0,previousMoves=0;
  // The older family exercise also hires relatives and grants leave. Keep
  // those choices out of a controlled comparison of one graduate hire.
  bot.exerciseCabin=process.env.BOT_CABIN==='weekly'?'weekly':process.env.BOT_CABIN==='1';
  bot.exerciseAcademy=process.env.BOT_ACADEMY==='1';
  bot.exerciseFamily=['support','roster'].includes(process.env.FAMILY_POLICY);
  bot.legacyPolicy=['support','selective','roster'].includes(process.env.FAMILY_POLICY)?process.env.FAMILY_POLICY:null;
  const meta={cabin:bot.exerciseCabin,academy:bot.exerciseAcademy,familyPolicy:bot.legacyPolicy,founding:s.legacy.origin,economy,id,profile,variant,origin:s.ship.location,startingLoan:s.loan.balance,seed,archetypeId,specialty,initial:s.company.cash,days};
  if(planning&&['expansion','freight'].includes(profile)){
    meta.capitalReview=true;
    if(process.env.BOT_RESERVE_SKIFF==='1')meta.reserveSkiff=bot.reserveSkiff=true;
    bot.purchaseCheck=(o,finance=false)=>prudent(s,o,finance);
  }
  if(profile==='miner')miner(bot,milestones,i);
  if(profile==='expansion')expand(bot,milestones,issues);
  if(profile==='freight')contractFilter(bot,['Freight','Passenger','Emergency Delivery','Courier']);
  if(profile==='security')contractFilter(bot,['Bounty Hunt','Escort','Patrol','Pirate Hunt']);
  if(variant==='seven'||variant==='fortnight')assert.ok(s.setCashReserveDays(variant==='seven'?7:14).ok);
  if(variant==='suite'){
    const sell=s.sellDerelictSalvage.bind(s);
    s.sellDerelictSalvage=(k)=>k==='surveySuite'?{ok:false,message:'Declined by strategy'}:sell(k);
  }
  if(variant==='premium')bot.compareTerms=true;
  if(variant==='no-yard')bot.manageShipyard=()=>{};
  if(variant==='no-fleet' && profile!=='expansion')bot.manageFleet=()=>{};
  if(['mixed','freight','survey'].includes(profile)){
    const regular=bot.takeActions.bind(bot);
    const front=s.uncharted.regions['cinder-veil'];
    const trace=x=>{if(process.env.TRACE)console.log(s.day,s.ship.location,x)};
    const op=(k,arg)=>{const r=s.outpostAction(k,arg);if(!r.ok)count(issues,r.message);return r};
    let nextHull=0;
    const buildFleet = builders && variant!=='no-fleet' && profile!=='survey';
    bot.exerciseStation=true;bot.exerciseColony=true;bot.exerciseColonyTrade=delegate;
    bot.takeActions=function(){
      if(payrollWatch && s.companyHq.active && !s.guard()){
        if(!s.cashReserveDays && s.setCashReserveDays(14).ok)milestones.reserve=s.day;
        if(s.company.cash>0 && s.getWageArrears().total && s.debtAction('wages').ok)count(economy,'wagePayments');
      }
      if(!s.ship.travelPlan&&!s.comeback.ashore&&!s.guard()){
        if(s.company.cash>500000 && !s.companyHq.active && !s.loan.balance) s.leaseCompanyOffice(s.ship.location);
        if(s.companyHq.active && !s.powers.concession && !s.powers.offer && s.company.cash>350000 &&
            Object.values(s.powers.accounts).some(a=>towns(a).some(c=>c.review))){
          for(const row of s.getIndustrialView().reviews){
            const q=row.options[i%3];
            if(q && !q.blocker && s.industrialAction('bid',row.id,row.town.port,q.receipt).ok){economy.bids++;break;}
          }
        }
        const d=s.powers.concession;
        if(d && !d.preferred && !s.powers.haul){
          const row=s.getIndustrialView().supply.ships.find(x=>!x.blocker);
          if(row){
            if(!d.paidOnly)s.industrialAction('batch-supply',d.id,d.town.port,String(d.town.transferred));
            const result=s.industrialAction('supply-town',d.id,d.town.port,d.town.transferred+'.'+row.id);
            if(result.ok)milestones.haul??=s.day;
          }
        }
        if(!s.powers.pact){
          for(const id of ['consortium','union','freeholds','breakwater','tessaran','orthean','keel-syndic']){
            if(s.factions.standing[id]>=65 && s.industrialAction('ally',id).ok)break;
          }
        }
        const p=s.outposts.project;
        if(s.powers.pact && !s.powers.pact.port && p?.station?.opened && s.company.cash>=200000){
          s.industrialAction('repeat',s.powers.pact.id,p.port);
        }
      }
      if(s.day<1826 || s.comeback.ashore || (!front.returned && s.ship.activeContract))return regular();
      if(front.charted)milestones.charted??=s.day;
      if(front.returned)milestones.returned??=s.day;

      if(front.returned || (s.day>=2126&&!s.currentSystem.wild)){
        if(!front.returned)return regular();
        if(profile==='survey')return regular();
        const site=front.base??'veil-basin';
        if(!s.outposts.project && front.surveyed[site] && !s.outposts.races[site]?.claimed)op('file',site);
        const v=s.getOutpostView().active;
        if(v){
          milestones.claim??=s.day;
          if(v.station?.opened && !v.station.workshop)op('station-workshop');
          const st=v.station;
          if(st?.opened && !st.visitors)op('station-visitors');
          if(st?.opened && !st.reliefWatch && st.morale<70 && s.company.cash>65000)s.designOfficeAction(v.port,{kind:'relief'});
          if(st?.opened && st.staff<42 && st.morale>30 && v.online && s.company.cash>50000)op('station-staff');
          if(st?.threat&&!st.threat.support && st.strength<st.threat.strength && s.company.cash>100000){
            const q=st.cover.find(x=>!x.blocker&&x.rating+st.strength>=st.threat.strength);
            if(q && s.industrialAction('cover',q.id,v.port,q.receipt).ok){
              economy.hired++;economy.coverFees+=q.fee;
            }
          }
          if(v.opened)milestones.base??=v.opened;
          if(v.station?.opened)milestones.station??=v.station.opened;
          if(v.colony?.opened)milestones.colony??=v.colony.opened;
          if(delegate && v.colony?.opened){
            bot.manageOutpost();
            if(v.council?.staff.governor && !v.council.continuity.limit){
              op('council','continuity:5000');
              op('council','supplies:50000');
              op('colony-arrivals','paced');
              milestones.governor??=s.day;
            }
            // A released supplier can work ordinary contracts at the hub.
            for(const e of s.fleet)if(e.orders.hold && e.ship.captain && !s.getOutpostAssignment(e.id)
                && !e.ship.travelPlan && s.day%14===0)s.setFleetOrder(e.id,'hold',false);
          }else{
            if(!v.supplierCount || (buildFleet && v.colony?.construction && v.supplierCount<Math.min(3,Math.floor(s.fleet.length/3)))){
              const e=v.ships.find(h=>!h.blocker);
              if(e)op('assign',e.id);
            }
            const t=v.tenders;
            if(s.company.cash>120000 && t.cash<12000)op('tender-fund',Math.max(...t.funds));
            for(const x of t.active.filter(x=>x.phase==='open')){
              if(!x.bids.length)continue;
              const current=s.getOutpostView().active.tenders.active.find(t=>t.id===x.id);
              const b=current?.bids.find(y=>!y.blocker);
              if(b)op('tender-award',x.id+':'+b.id);
            }
            if((!v.supplierCount || !v.station?.opened || s.day%7===0) && t.active.length<3&&s.company.cash>120000)for(const x of t.posting.sort((a,b)=>Math.max(0,...b.lots)-Math.max(0,...a.lots))){
              if(x.lots.length&&!t.active.some(o=>o.good===x.good) && op('tender-post',x.good+':'+Math.max(...x.lots)).ok)break;
            }
            if(!v.started && !v.buildBlocker)op('start');
            if(v.station?.canPlan)op('station-plan');
            else if(v.station && !v.station.started && !v.station.buildBlocker)op('station-build');
            if(v.station?.started && !v.station.watch.length){
              const e=v.ships.find(h=>!h.guardBlocker);
              if(e)op('guard',e.id);
            }
            if(v.station?.opened && v.station.integrity<75&&!v.station.repairBlocker)op('station-repair');
            if(v.colony?.canPlan)op('colony-plan');
            else if(v.colony&&!v.colony.started&&!v.colony.readyToBuild)op('colony-build');
            else if(v.colony && !v.colony.opened&&!v.colony.landingBlocker)op('colony-land');
            if(v.station?.opened && !v.supplierCount && v.station.watch.length) {
              const e=v.ships.find(h=>!h.blocker); if(e)op('assign',e.id);
            }
          }
        }
        if(buildFleet && s.company.cash>1500000 && s.day>=nextHull && s.currentSystem.yard &&
            !s.ship.travelPlan && !s.ship.activeContract && s.fleet.length<11 && s.fleet.every(e=>e.ship.captain && e.crew.length>=e.ship.minCrew)){
          const offers=s.getShipMarket().filter(o=>['kestrel','pathfinder'].includes(o.classId)&&o.condition>=75).sort((a,b)=>a.price-b.price);
          if(bot.purchaseCheck)nextHull=s.day+14;
          const ready=bot.purchaseCheck?offers.filter(o=>bot.purchaseCheck(o)):offers;
          if((ready.length||!bot.purchaseCheck)&&s.fleet.length+1>=operatorHullLimit(s.fleetCommand.chartered) && !s.getFleetCommandView().charterBlocker)
            s.fleetCommandAction('charter');
          for(const o of ready)if(s.buyUsedForFleet(o.id,false).ok){nextHull=s.day+180;break;}
        }else if(!builders && s.company.cash>1000000&&s.fleet.length<3&&s.currentSystem.yard&&!s.ship.travelPlan&&!s.ship.activeContract){
          for(const o of s.getShipMarket().filter(x=>x.condition>=80 && x.price<450000).sort((a,b)=>a.price-b.price)){
            if(s.buyUsedForFleet(o.id,false).ok)break;
          }
        }
        for(const e of s.fleet)if(!s.ship.travelPlan&&s.canMeetFleetShip(e)&&e.crew.length<e.ship.minCrew&&s.company.availableCrew.length)s.hireToFleet(e.id,0);
        if(buildFleet) for(const e of s.fleet){
          if(!e.ship.captain || e.crew.length<e.ship.minCrew || s.getOutpostAssignment(e.id) || milestones['auto'+e.id])continue;
          for(const [k,v] of Object.entries({calls:'captain',spendLimit:10000,search:'civilian',debrief:'listen',minimumNet:100,hold:false}))s.setFleetOrder(e.id,k,v);
          milestones['auto'+e.id]=s.day;
        }
        return regular();
      }
      function fix(){const f=s.getSurveyOptions().find(x=>['stood-chain','hook-dark'].includes(x.id)&&!x.blocker);if(f)trace(s.sweepSurvey(f.id));}
      if(s.ship.travelPlan){fix();bot.planApproaches();return;}
      if(s.ship.yardWork)return;
      if(s.currentSystem.wild||s.ship.location==='slag-hook'&&s.surveyCharts.records['veil-drift']?.filed){
        bot.territory='cinder-veil';bot.manageTerritory();bot.territory=null;trace(s.lastMessage);return;
      }
      if(s.ship.fuel<s.getFuelCapacity())s.refuel();
      if(s.ship.integrity<70||s.ship.compartments.sensors<60){if(s.repairShip('ALL').ok)return;}
      if(s.ship.location==='slag-hook' && s.surveyCharts.records['veil-drift']?.fixes.length>=2){trace(s.fileSurveyChart('veil-drift'));return}
      // Optional paired experiment. Route a solo surveyor through the
      // licensing desk instead of waiting for a proven service route.
      if(process.env.SURVEY_GATE==='1' && profile==='survey' && !s.hasGateLicence()){
        if(s.company.cash<150000)return regular();
        if(!s.getLicenceBlocker() && s.buyGateLicence().ok)return;
        const gate=bot.nextHopToward('kejik-gate');
        if(!gate || !s.travel(gate).ok)return regular();
        return;
      }
      const to=s.ship.location==='slag-hook'?'tern-kilns':'slag-hook';
      const hop=bot.nextHopToward(to);
      if(!hop){trace('no hop to '+to);return}
      const r=s.travel(hop);trace([hop,r.message]);if(r.ok)fix();
    };
  }
  const ports=new Set(),checkpoints=[];let maxShips=1,low=s.company.cash;let minimum=7, first=null;
  const advance=s.advanceDay.bind(s);
  s.advanceDay=()=>{
    const prev=s.day;
    const prior=s.wageNotice;
    if((prev+1)%28===0)economy.service+=serviceBill(s,prev+1);
    const r=advance();
    if(s.wageNotice && !prior){economy.petitions++;milestones.petition??=s.day;}
    if(prev===s.day)return r;
    ports.add(s.ship.location); maxShips=Math.max(maxShips,s.fleet.length+Number(!s.comeback.ashore)); low=Math.min(low,s.company.cash);
    if(s.comeback.ashore)milestones.ashore??=s.day;
    if(builders){
      for(const n of [3,5,8,10,12])if(maxShips>=n)milestones['hulls'+n]??=s.day;
      const c=s.outposts.project?.colony;
      if(c?.started)milestones.groundwork??=c.started;
      if(c?.built)milestones.habitat??=c.built;
    }
    if(maxShips>=2)milestones.two??=s.day;
    if(s.loan.balance>0)milestones.financed??=s.day;
    if((meta.startingLoan>0||milestones.financed)&&s.loan.balance===0)milestones.paid??=s.day;
    if([31,91,181,366,731,1826,3651,5476,7301,7666].includes(s.day)) {checkpoints.push({day:s.day,cash:s.company.cash,loan:s.loan.balance,ports:ports.size,maxShips,low,ships:s.fleet.length+Number(!s.comeback.ashore),hq:!!s.companyHq.active,unread:s.cabin.letters.filter(m=>!m.read).length,talks:s.cabin.conversations});save(path+'.snap',checkpoints)}
    if(s.powers.pact)milestones.pact??=s.day;
    if(s.outposts.project?.station?.opened && s.powers.pact)economy.allyDays++;
    if(s.companyHq.active)milestones.hq??=s.day;
    if(s.fleet.length>=2)milestones.ship3??=s.day;
    if(s.derelict.status==='rescued')milestones.rescued??=s.day;
    if(s.day%28===1){
      const powers=Object.values(s.powers.accounts);
      const cycle=businessCycle(s);
      economy.reviews+=powers.flatMap(towns).filter(c=>c.review).length;
      const lost=powers.reduce((n,a)=>n+a.failures,0),transfers=powers.reduce((n,a)=>n+a.takeovers,0);
      if(cycle.phase==='downturn'){
        if(cycle.start===s.day)economy.downturns++;
        economy.months++;
        economy.lossesInSlump+=lost-previousLosses;
        economy.transfersInSlump+=transfers-previousMoves;
      }
      previousLosses=lost;
      previousMoves=transfers;
      if(powers.some(a=>a.strain>=3))economy.overstretched++;
      if(powers.some(a=>towns(a).filter(c=>c.people).length>=2))milestones.multi??=s.day;
      if(powers.some(a=>towns(a).filter(c=>c.people).length===3))milestones.triple??=s.day;
      if(transfers)milestones.transfer??=s.day;
      for(const [id,a] of Object.entries(s.powers.accounts)){
        if(a.cash!==INDUSTRIES[id].cash+a.sales-a.spending)
          milestones.treasuryError??=id+' on day '+s.day;
      }
      minimum=Math.min(minimum,powers.filter(a=>a.ships).length);
      first??=Object.keys(s.powers.accounts).find(k=>s.powers.accounts[k].settlement)??null;
      if(powers.some(a=>a.settlement?.people))milestones.rival??=s.day;
    }
    if(s.day===366 || s.day%1460===1)save(path+'.progress',{id,profile,day:s.day});
    return r;
  };
  const t=Date.now(),report=bot.run(days);
  const end={elapsed:s.day-1,cash:s.company.cash,arrears:s.getWageArrears().total,defaults:s.debtRecovery.cases,
    ships:s.fleet.length+Number(!s.comeback.ashore),station:s.outposts.project?.station?.opened, colony:s.outposts.project?.colony?.opened};
  const flags=[...powerProblems(s),...industryProblems(s),...businessProblems(s),...report.invariantFailures.flatMap(f=>f.reasons)];
  if(milestones.treasuryError)flags.push('Treasury imbalance for '+milestones.treasuryError);
  if(end.elapsed!==days && s.status!=='lost')flags.push('premature stop');
  try{
    const loaded=Game.fromSave(JSON.parse(JSON.stringify(s.toSave())));
    assert.equal(loaded.company.cash,end.cash);
    assert.equal(loaded.fleet.length,s.fleet.length);
    assert.deepEqual(loaded.legacy,s.legacy);
    assert.deepEqual(loaded.cabin.letters,s.cabin.letters);
    assert.equal(loaded.cabin.conversations,s.cabin.conversations);
    assert.deepEqual(loaded.outposts.scouts,s.outposts.scouts);
    assert.deepEqual(loaded.outposts.races,s.outposts.races);
    assert.deepEqual(loaded.powers,s.powers);
    assert.equal(loaded.derelict.returnPort,s.derelict.returnPort);
    const powers=Object.values(s.powers.accounts);
    assert.equal(powers.reduce((n,a)=>n+a.lost-a.takeovers,0),s.powers.awards);
    assert.equal(powers.reduce((n,a)=>n+a.openings-a.failures,0)-s.powers.awards, powers.flatMap(towns).filter(c=>c.people).length);
    for(const [k,a] of Object.entries(loaded.powers.accounts))
      assert.equal(a.cash,INDUSTRIES[k].cash+a.sales-a.spending,k+' treasury');
  }catch(err){flags.push(err.message.slice(0,450))}
  save(path+'-end.save',s.toSave());
  const c=s.mining.claims.ember;
  if(c){
    const rows=[c.manual,c.fleet,c.companyEscort];
    const gross=rows.reduce((n,r)=>n+r.receipts,0);
    const cost=rows.reduce((n,r)=>n+Object.values(r).reduce((k,x)=>k+x,0)-r.receipts,0);
    economy.mine={gross,cost,setup:c.setup,net:gross-cost-c.setup,tons:c.sold,extra:c.extra,cores:c.prospects,
      standby:c.orders.standby,side:c.orders.income-c.orders.costs,jobs:c.orders.jobs};
  }
  economy.visits=Object.values(s.outposts.projects).reduce((n,p)=>n+(p.station?.visits??0),0);
  economy.visitIncome=Object.values(s.outposts.projects).reduce((n,p)=>n+(p.station?.visitIncome??0),0);
  economy.awards=s.powers.awards;
  economy.retained=Number(!!s.powers.concession);
  const settlements=Object.values(s.outposts.projects).map(p=>({
    port:p.port,opened:p.colony?.opened,population:p.colony?.population,health:p.colony?.health,
    approval:p.colony?.approval,handled:p.station?.handled,handlingIncome:p.station?.handlingIncome,
    accounts:p.accounts?.totals,arrears:p.arrears}));
  const result={builders,delegate,fallback,paced,settlements,...meta,checkpoints,ports:[...ports],maxShips,low,loan:s.loan.balance,status:s.status,report,scouts:s.outposts.scouts,end,milestones,issues,reason:s.endReason,first,minimum,flags,ms:Date.now()-t,accounts:s.powers.accounts};
  save(path+'.json',result);
  return [id,profile,s.day,s.company.cash,report.stopReason,flags.length,result.ms];
}

if(isMainThread){
  assert.ok(Number.isInteger(days) && days>0);
  const concurrency=Number(process.argv[2]??5);
  assert.ok(Number.isInteger(concurrency) && concurrency>0);
  fs.mkdirSync(root,{recursive:true});
  const ids=(process.argv.length>5?process.argv.slice(5).map(Number):Array.from({length:100},(_,i)=>i)).filter(id=>!fs.existsSync(root+'/'+id+'.json'));
  assert.ok(ids.every(id=>Number.isInteger(id) && id>=0 && id<100));
  assert.equal(ids.length,new Set(ids).size);
  // Start likely long-running careers first to keep workers busy at the tail.
  if(builders)ids.sort((a,b)=>[0,9,4,5,6,1,3,2,7,8][a%10]-[0,9,4,5,6,1,3,2,7,8][b%10]);
  function next(){
    const id=ids.shift();if(id==null)return;
    const worker=new Worker(new URL(import.meta.url),{workerData:id,argv:process.argv.slice(2)});
    worker.on('message',msg=>{
      console.log(new Date().toISOString(),...msg);
      if(msg[5])process.exitCode=1;
    });
    worker.on('error',err=>{console.error('Run',id,err);fs.writeFileSync(root+'/'+id+'.error',err.stack);process.exitCode=1;});
    worker.on('exit',next);
  }
  for(let j=0;j<concurrency;j++)next();
}else parentPort.postMessage(play(workerData));

function miner(bot,milestones,i) {
  const s=bot.session,site='ember';
  const regular = bot.takeActions.bind(bot);

  const trace = (...args)=> { if (process.env.TRACE_MINE) console.error(s.day,...args); };
  bot.manageFleet = bot.manageService = bot.manageShipyard = ()=>{};
  const claim = ()=>s.mining.claims[site];
  let attempts=0;
  bot.takeActions = function () {
    const {ship,company} = s;
    if(milestones.assigned && i>=2 && company.cash>50000 && prospectQuote(s,site) && !s.guard())s.miningAction('prospect',site);
    if (milestones.assigned || s.day<120 || s.day>1500 || ship.travelPlan || ship.activeContract ||
        ship.yardWork || s.loan.balance>0 || (!s.fleet.length && company.cash<95000) || attempts>=180) return regular();
    attempts++;
    function go(to) {
      if (ship.fuel<60) s.refuel();
      const hop=bot.nextHopToward(to);
      if (!hop || !s.travel(hop).ok) return regular();
    }
    if (!claim()?.permit) {
      if (!s.hasGateLicence()) {
        if (company.cash<250000) return regular();
        if (ship.location!=='kejik-gate') return go('kejik-gate');
        const licence=s.buyGateLicence();
        trace(licence.message);
        if (!licence.ok) return regular();
      }
      const port='ember-wells';
      if (ship.location!==port) return go(port);
      if (!claim() && ship.compartments.sensors<55 && s.repairShip('SENSORS').ok) return;
      if (claim()?.scan>s.day) return;
      if (ship.fuel<10) s.refuel();
      const result=s.miningAction(claim()?'claim':'survey',site);
      trace(result.message);
      if (!result.ok) return regular();
      if (claim()?.permit) milestones.claim=s.day;
      return;
    }
    if (!s.fleet.length) {
      const yard='bellows-station';
      if (ship.location!==yard) return go(yard);
      for (const l of s.getShipMarket().filter(l=>l.price+55000<company.cash && l.condition>=65 &&
        ['light','medium','heavy'].includes(SHIP_CLASSES[l.classId].design.frame)).sort((a,b)=>a.price-b.price)) {
        const result=s.buyUsedForFleet(l.id,false);
        trace(l.classId,result.message);
        if (result.ok) { Object.assign(milestones,{bought:s.day,hull:l.classId,price:l.price}); break; }
      }
      if (!s.fleet.length) return regular();
    }
    const e=s.fleet[0];
    if (!e.ship.modules.includes('mining-rig')) {
      const result=s.fleetModuleAction('install',e.id,'mining-rig');
      trace(result.message);
      if (!result.ok) return regular();
    }
    if (!e.ship.captain) {
      const pool=company.availableCrew.map((c,i)=>({i,c})).sort((a,b)=>b.c.attributes.command-a.c.attributes.command);
      for (const {i} of pool) if (s.hireToFleet(e.id,i).ok) break;
      if (!e.ship.captain) { trace('No recruit'); return; }
    }
    const order=s.miningAction('assign',site,e.id);
    trace(order.message);
    if (!order.ok) return;
    milestones.assigned=s.day;
    const must=r=>assert.ok(r.ok,r.message);
    must(s.setFleetOrder(e.id,'authority','sector'));
    must(s.setFleetOrder(e.id,'spendLimit',5000));
    must(s.setFleetOrder(e.id,'calls','captain'));
    if(delegate)must(s.setFleetOrder(e.id,'debrief','relief'));
    must(s.setCashReserveDays(7));
    must(s.miningAction('fleet-cover',site));
    must(s.miningAction('buyer',site,'furnace-nine'));
    must(s.miningAction('policy',site,'flex'));
  };
}
