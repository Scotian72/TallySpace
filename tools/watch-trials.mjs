// Paired two-year station defence trial. The daily restock and initial
// capital isolate threat frequency and guard service from resupply failures.
import assert from 'node:assert/strict';
import {newTerritoryGame} from './helpers.mjs';
import {OUTPOST_RULES} from '../src/data/frontierOutpost.js';
import {STATION_RULES} from '../src/data/frontierStation.js';

function play(g, days) {
  const target = g.day + days;
  let guard = 0;
  while (g.day < target && g.status !== 'lost' && guard++ < days * 5) {
    if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex((o) => !o.disabledReason));
    else if (g.pendingCombat) g.combatRound('run');
    else if (g.pendingFleetCall) g.chooseFleetCallOption(g.pendingFleetCall.recommended);
    else if (g.status === 'won') g.continueFreePlay();
    else g.advanceDay();
  }
}

function stationForColony() {
  const game = newTerritoryGame({ territory: 'cinder-veil', seed: 2197, suppliers: 1 });
  const port = 'veil-sluice';
  const region = game.uncharted.regions['cinder-veil'];
  region.charted = game.day;
  region.surveyed[port] = { day: game.day, observer: game.ship.captain.name };
  assert.ok(game.outpostAction('file', port).ok);
  const project = game.outposts.project;
  project.started = game.day - OUTPOST_RULES.buildDays;
  project.opened = game.day;
  project.online = true;
  Object.assign(project.stores, OUTPOST_RULES.pantry);
  assert.ok(game.outpostAction('station-plan').ok);
  Object.assign(project.station.materials, STATION_RULES.construction);
  assert.ok(game.outpostAction('station-build').ok);
  play(game, STATION_RULES.days);
  assert.ok(project.station.opened);
  project.station.nextWarning = game.day + 90;
  assert.ok(game.outpostAction('station-factory').ok);
  assert.ok(game.outpostAction('colony-plan').ok);
  Object.assign(project.stores, game.getOutpostView().active.target);
  return game;
}


const n=Number(process.argv[2]??5);
const days=Number(process.argv[3]??730);
assert.ok(Number.isSafeInteger(days)&&days>=1&&days<=7300);
assert.ok(Number.isSafeInteger(n)&&n>=1&&n<=100);
for(const policy of ['open','guard','workshop']){
  const result={policy,runs:n,days,held:0,breached:0,deterred:0,quiet:0,cost:0,parts:0,stationRepairs:0};
  for(let i=0;i<n;i++){
    const g=stationForColony(),p=g.outposts.project,st=p.station;
    g.company.cash=4000000*Math.ceil(days/730);
    st.nextWarning=g.day+8;
    g.rng.setState({seed:6197+i*43,state:6197+i*43});
    const target=g.getOutpostView().active.target;
    if(policy!=='open'){
      const ship=g.getOutpostView().active.ships.find(x=>!x.guardBlocker);
      assert.ok(g.outpostAction('guard',ship.id).ok);
    }
    if(policy==='workshop')assert.ok(g.outpostAction('station-workshop').ok);
    for(let d=0;d<days;d++){
      Object.assign(p.stores,target);
      if(st.integrity<75&&g.outpostAction('station-repair').ok)result.stationRepairs++;
      play(g,1);
      assert.ok(!g.isOver, [policy,i,d,g.endReason,g.company.cash].join(' '));
    }
    result.held+=st.repelled;
    result.breached+=st.breaches;
    result.deterred+=st.deterred??0;
    result.quiet+=st.passed??0;
    result.cost+=st.guardExpense??0;
    result.parts+=st.guardParts??0;
  }
  console.log(JSON.stringify(result));
}
