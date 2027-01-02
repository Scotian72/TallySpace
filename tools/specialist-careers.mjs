// Paired fresh Derelict careers. Append --security to run the protection cohort only. Example: node tools/specialist-careers.mjs 0 1 5 730 39400
import {newDerelictGame} from './helpers.mjs';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import {captainArchetypes} from '../src/data/captainArchetypes.js';

const [shard=0,shards=1,sets=1,days=365,start=39400] = process.argv.slice(2).map(Number);
const security=process.argv.includes('--security');
const policies=security?['security']:['survey','mining','recovery'];
for(let j=0;j<sets;j++) for(const [k,workPolicy] of policies.entries()){
  if((policies.length*j+k)%shards!==shard)continue;
  const i=security ? 4 : k+1,seed=start+j*5+i;
  const snapshot=newDerelictGame({seed,tiered:true,pacing:'long',archetypeId:captainArchetypes[(5*j+i)%captainArchetypes.length].id,
    friend:{name:'Ari North',species:'human',specialty:i%2?'navigator':'engineer',pronouns:'they'}}).toSave();
  for(const exerciseSpecialists of [false,true]){
    const bot=new AutoplayBot({snapshot:structuredClone(snapshot),seed:seed+500000,style:'careful',workPolicy,
      exerciseAtlas:true,exerciseAcademy:true,exerciseSpecialists:true});
    // Keep the same flagship policy and disable only the purchase decision
    // in the control. Neither side chases the freight trial.
    if (!exerciseSpecialists) bot.manageFleet=()=>{};
    const s=bot.session, buy=s.buySpecialist.bind(s), activity={};
    let order=null, hull=null, last=null;
    s.buySpecialist=token=>{
      const q=s.specialistPlans().find(p=>p.token===token);
      const result=buy(token);
      if(result.ok){
        order={day:s.day,port:s.ship.location,hull:q.hull,capital:q.price+q.fitting,signing:q.signing,qualified:s.getServiceView().trial.packetQualified};
        hull=s.fleet.at(-1);
      }
      return result;
    };
    const advance=s.advanceDay.bind(s);
    s.advanceDay=()=>{
      advance();
      if(!hull||s.day===last)return;
      last=s.day;
      const ship=hull.ship,key=ship.activeContract?.type??(ship.travelPlan?'empty':'berthed');
      activity[key]=(activity[key]??0)+1;
    };
    const result=bot.run(days);
    const ledger=hull?.totals;
    console.log(JSON.stringify({seed,workPolicy,exerciseSpecialists,days:result.daysCompleted,cash:s.company.cash,
      debt:s.loan.balance,fleet:s.fleet.length,order,retained:hull&&s.fleet.includes(hull),activity,jobs:hull?.jobs,ledger,
      pendingAdvance:hull?.ship.activeContract?.advance??0,
      afterCapital:hull?ledger.income-ledger.costs-order.capital:null,
      last:hull?.reports.slice(0,4),port:hull?.ship.location}));
  }
}
