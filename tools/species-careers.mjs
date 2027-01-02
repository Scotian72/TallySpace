// Match the opening, trained attributes and bot decisions. Change only the
// founder's species. Each worker writes one JSON object per career to stdout.
import {newDerelictGame} from './helpers.mjs';
import {communities} from '../src/data/communities.js';
import {captainArchetypes} from '../src/data/captainArchetypes.js';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import {careerExperience} from '../src/engine/CrewMember.js';
import {portraitIdentity} from '../src/engine/Appearance.js';
import assert from 'node:assert/strict';

const [shard=0,count=1,pairs=20,days=365,start=39200]=process.argv.slice(2).map(Number);
assert.ok([shard,count,pairs,days,start].every(Number.isSafeInteger)&&shard>=0&&count>shard&&pairs>0&&days>0);
for(let n=shard;n<pairs;n+=count){
  const seed=start+n, workPolicy=['mixed','survey','mining','recovery','outlaw'][n%5];
  const style=Math.floor(n/5)%4===3?'reckless':'careful';
  const base=newDerelictGame({seed,tiered:true,pacing:'long',archetypeId:captainArchetypes[n%6].id,
    friend:{name:'Ari North',species:'human',specialty:n%2?'navigator':'engineer',pronouns:'they'}});
  for(const species of Object.keys(communities)){
    const snapshot=structuredClone(base.toSave()),actor=snapshot.company.crew.find(c=>c.isFounder);
    actor.species=species;
    actor.appearance=portraitIdentity({name:actor.name,species});
    snapshot.setupChoices.captainSpecies=species;
    const bot=new AutoplayBot({snapshot,seed:seed+500000,style,workPolicy,exerciseAcademy:true,exerciseAtlas:process.argv.includes('--atlas')});
    const s=bot.session, founder=s.company.crew.find(c=>c.isFounder);
    assert.equal(founder.species,species);
    assert.deepEqual(founder.profession.marks,actor.profession.marks);
    const report=bot.run(days);
    assert.deepEqual(report.invariantFailures,[]);
    const a=s.stats.lifetime;
    const gross=a.income+a.tradeSell;
    const costs=a.tradeBuy+a.wages+a.repair+a.fuel+a.fees+a.otherExpense;
    assert.ok(Number.isFinite(gross-costs));
    console.log(JSON.stringify({seed,workPolicy,style,species,days:report.daysCompleted,status:s.status,
      ended:s.isOver,complete:report.daysCompleted>=days&&!s.isOver,reason:s.endReason||report.failureReason||'',
      rescued:s.derelict.status==='rescued',lost:s.stats.flagshipsLost??0,cash:s.company.cash,
      debt:s.loan.balance,arrears:s.getWageArrears().total,defaulted:s.getDebtRecovery().active,
      ...(process.argv.includes('--atlas')?{publicGT:report.publicDeliveryGT,rightsGT:report.surveyRightsGT,
        shorts:Object.values(s.atlas.offices).reduce((n,a)=>n+a.rationed,0)}:{}),
      gross,costs,margin:gross-costs,loanPaid:a.loan,success:report.missionsSucceeded,failed:report.missionsFailed,
      xp:careerExperience(founder),level:founder.level,ships:s.comeback.ashore?s.fleet.length:s.fleet.length+1}));
  }
}