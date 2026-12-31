// Staged late-game trials. See docs/SETTLEMENT-v3.8.2.md for assumptions.
// node tools/settlement-trials.mjs [hulls] [seed] [cash] [days] [optional-save-path]
import { DAYS_PER_YEAR, SETTLEMENT_YEAR, STATION_WATCH_DAYS } from '../src/engine/Campaign.js';
import { minimumDays } from '../src/engine/SettlementWorks.js';
import { POLICY } from '../src/data/powerIndustry.js';
import { newTerritoryGame } from './helpers.mjs';
import { OUTPOST_RULES } from '../src/data/frontierOutpost.js';
import { STATION_RULES } from '../src/data/frontierStation.js';
import { systemById } from '../src/data/systems.js';
import { runInvariantChecks } from '../src/testing/InvariantChecker.js';
import { historyView } from '../src/engine/OperatingAccounts.js';
import { writeFileSync } from 'node:fs';

const [size=10,seed=2197,capital=5000000,horizon=2300] = process.argv.slice(2,6).map(Number);
const must = r => { if(!r.ok) throw Error(r.message); };
const supply = Number(process.env.SUPPLY ?? 3);
if(!Number.isInteger(size) || size<2 || size>25 || ![1,2,3].includes(supply) || size<=supply)
  throw Error('Choose 1–3 suppliers and a company with at least one additional ship, up to 25.');
const hulls = Array.from({length:size-1},(_,i)=>i===supply?'warden':i<supply?(process.env.HULL??'kestrel'):'kestrel');
const g = newTerritoryGame({ territory:'cinder-veil', seed, suppliers:size-1, supplierHulls:hulls, capital });
function tick() {
  const before=g.day;
  for(let i=0;i<40 && g.day===before && g.status!=='lost';i++){
    if(g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex(o=>!o.disabledReason));
    else if(g.pendingCombat) g.combatRound('run');
    else if(g.pendingFleetCall) g.chooseFleetCallOption(g.pendingFleetCall.recommended);
    else if(g.status==='won') g.continueFreePlay();
    else g.advanceDay();
  }
  if(g.day===before && g.status!=='lost')throw Error(g.lastMessage);
}
const port='veil-sluice',region=g.uncharted.regions['cinder-veil'];
region.charted=g.day;
region.surveyed[port]={day:g.day,observer:g.ship.captain.name};
must(g.outpostAction('file',port));
const p=g.outposts.project;
p.started=g.day-OUTPOST_RULES.buildDays;
p.opened=g.day;
p.online=true;
Object.assign(p.stores,OUTPOST_RULES.pantry);
must(g.outpostAction('station-plan'));
Object.assign(p.station.materials,STATION_RULES.construction);
must(g.outpostAction('station-build'));
for(let i=0;i<STATION_RULES.days;i++)tick();
must(g.outpostAction('station-factory'));
const licence = SETTLEMENT_YEAR * DAYS_PER_YEAR + 1;
const start = licence - 90;
g.day=start;
g.powers.round=Math.floor((g.day-1)/POLICY.period);
p.station.operatingDays=STATION_WATCH_DAYS;
p.station.nextWarning=g.day+90;
g.campaignPace='long';
g.company.cash=capital;
must(g.outpostAction('colony-plan'));
must(g.outpostAction('station-relief'));
Object.assign(p.stores,g.getOutpostView().active.target);
const ports=['arclight-yard','ember-wells','tern-kilns','slag-hook'];
for(const [i,e] of g.fleet.entries()){
  e.ship.location=i<=supply?g.ship.location:ports[i%ports.length];
  must(g.setFleetOrder(e.id,'spendLimit',20000));
  if(i<=supply)must(g.outpostAction(i===supply?'guard':'assign',e.id));
  else for(const [key,value] of Object.entries({hold:false,search:'civilian',minimumNet:100,debrief:'listen'}))must(g.setFleetOrder(e.id,key,value));
}
const c=p.colony;
const result={size,seed,capital,supply,managed:!process.env.UNMANAGED};
let offline=0,stall=0,prev=0;
for(let i=1;i<=horizon && g.status!=='lost';i++){
  tick();
  if(!p.online)offline++;
  if(p.station.staff<36 && p.online && p.station.morale>30)g.outpostAction('station-staff');
  if(c.opened===g.day && !process.env.UNMANAGED){
    must(g.outpostAction('colony-charter','rest'));
    must(g.outpostAction('colony-local-first'));
    must(g.outpostAction('colony-quarry'));
  }
  if(p.station.integrity<76)g.outpostAction('station-repair');
  if(!c.started && g.day>=licence && (g.day-licence)%7===0){
    const v=g.getOutpostView().active.colony;
    const q=v.programme.quote;
    if(!result.initial)result.initial=[q.earners.length,q.deposit,q.runway,g.company.cash,v.readyToBuild];
    if(!v.readyToBuild && process.argv[6] && !result.signed)writeFileSync(process.argv[6]+'.offer.json',JSON.stringify(g.toSave()));
    if(g.outpostAction('colony-build',q.deposit).ok)result.signed=[i,q.deposit];
  }
  if(c.started && c.construction){
    if(c.started<g.day && c.construction.days===prev)stall++;
    prev=c.construction.days;
    if(process.argv[6] && prev===75)writeFileSync(process.argv[6],JSON.stringify(g.toSave()));
  }
  if(c.built && !c.landing && !c.opened)g.outpostAction('colony-land');
  if(c.opened && i>=c.opened-start+180){ result.days=i; break; }
  if(process.env.TRACE && (i%90===0 || i===horizon)){
    const v=g.getOutpostView().active.colony;
    console.log(i,g.company.cash,prev,v.programme?.hold??v.readyToBuild,
      g.fleet.map(e=>historyView(e.ship,g.day)?.net),p.stores,c.stock,c.materials,g.market.stations[g.ship.location].food.stock,Object.values(p.orders).map(o=>o.phase));
  }
  result.days=i;
}
const checks=runInvariantChecks({day:g.day,company:g.company,ship:g.ship,systemsById:systemById,
  contracts:g.contractBoard.contracts,session:g,phase:'IDLE'});
if(checks.length)process.exitCode=1;
const v=g.getOutpostView().active.colony;
console.log(JSON.stringify({...result,offline,stall,progress:c.built?minimumDays:prev,
  landing:c.opened?c.opened-start:null,cash:g.company.cash,status:g.status,delivered:c.delivered,
  staff:p.station.staff,health:c.health,people:c.population,shortages:c.shortageDays,issue:c.built?null:c.started?v.programme.hold:v.readyToBuild,
  checks}));
