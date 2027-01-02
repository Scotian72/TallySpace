// Optional companion to build-offline.mjs. Create only demonstration saves
// in the requested build folder. Never read or write browser storage.
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {newDerelictGame,newTerritoryGame} from './helpers.mjs';
import {captainArchetypes} from '../src/data/captainArchetypes.js';
import AutoplayBot from '../src/testing/AutoplayBot.js';
import {surveyBid,tick} from '../src/engine/ClusterCouncil.js';

const out=process.argv[2];
assert.ok(out&&existsSync(path.join(out,'Play TallySpace.html')),'Supply an existing offline build directory.');
const folder=path.join(out,'Practice saves');
mkdirSync(folder,{recursive:true});
function save(name,g){
  writeFileSync(path.join(folder,name+'.save'),JSON.stringify(g.toSave()));
  console.log(name,'day',g.day);
}
function fly(g,n){
  const stop=g.day+n;
  for(let i=0;g.day<stop&&!g.isOver&&i<n*8;i++){
    if(g.pendingEvent)g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
    else if(g.pendingCombat)g.combatRound('run');
    else if(g.pendingFleetCall)g.chooseFleetCallOption(g.pendingFleetCall.recommended);
    else g.advanceDay();
  }
  assert.equal(g.day,stop);
}
const seed=39200;
const bot=new AutoplayBot({snapshot:newDerelictGame({seed,tiered:true,pacing:'long'}).toSave(),seed:seed+500000,style:'careful',workPolicy:'mixed',exerciseAtlas:true});
const stop=new Error('First registration ready');
bot.session.rescueDerelict=()=>{throw stop};
assert.throws(()=>bot.run(70),e=>e===stop);
save('01 First registration',bot.session);
const sale=newDerelictGame({tiered:true,seed:1240});
assert.ok(sale.surveyBody('crew','hollow-drift','moon').ok);fly(sale,9);
save('02 A chart to sell',sale);
for(const [seed,sign,file] of [[1240,false,'03 Evacuation trace A'],[1249,false,'04 Evacuation trace B'],[1240,true,'06 File the report']]){
 const g=newTerritoryGame({territory:'cinder-veil',seed});
 if(sign){
   save('05 The rival bid',g);
   assert.ok(g.surveyCharter('player',surveyBid(g).key).ok);
 }
 for(const op of ['pack','reserve'])assert.ok(g.territoryAction(op).ok);
 assert.ok(g.travel('veil-pivot').ok);fly(g,g.ship.travelPlan.daysRemaining);
 assert.ok(g.surveyBody('crew','veil-pivot','moon').ok);
 if(sign){
   assert.ok(g.travel('slag-hook').ok);fly(g,22);
 }else fly(g,1);
 save(file,g);
}
const desk=newDerelictGame({tiered:true,seed:4});
for(let d=2;d<=54;d++){desk.day=d;tick(desk)}
assert.equal(desk.atlas.arrivals.ark.lost,6);
save('07 Convoy receipt',desk);
const pilot = new AutoplayBot({snapshot:newDerelictGame({seed:39402,tiered:true,pacing:'long',
  archetypeId:captainArchetypes[2].id,friend:{name:'Ari North',species:'human',specialty:'engineer',pronouns:'they'}}).toSave(),
  seed:539402,style:'careful',workPolicy:'mining',exerciseAtlas:true,exerciseAcademy:true,exerciseSpecialists:true});
const offer = new Error('First affordable specialist');
pilot.session.buySpecialist=()=>{throw offer};
assert.throws(()=>pilot.run(365),e=>e===offer);
save('08 A second command',pilot.session);
writeFileSync(path.join(out,'Practice guide.txt'),[
  'Back up your current career with Download first. Import replaces your browser save.',
  'Open Play TallySpace.html, choose Import and select one of the Practice saves.',
  '01   Derelict. Name your recovered cruiser and launch.',
  '02   Regions > Cluster atlas > Survey exchange. Compare public and exclusive offers.',
  '03 and 04   Same desk. Search the evacuation ship. The two seeds play out differently.',
  '05   Match the rival survey price or let the other firm try. Remember to pack stores and reserve fuel before leaving.',
  '06   Back at Slag Hook, deliver the report for the outstanding payment.',
  '07   Regions > Cluster atlas > Treaties. Open Last convoy and follow the raider to its profile.',
  '',
  '08   Shipyard > Used ships > Old Courage > Hire a specialist watch > Mining. Try a different watch on the same hull.',
  'These examples use Test Captain. The frontier scenarios start with a prepared ship and chart.',
  '07 advances only the public ledger. Use a new career for actual progression.'
].join('\r\n'));
