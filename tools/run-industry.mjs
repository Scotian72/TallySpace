// Each line is one independent fresh, unmodified career. Run multiple seeds
// in separate processes if desired. No clock skips, money grants or forced ore.
import assert from 'node:assert/strict';
import { newDerelictGame } from './helpers.mjs';
import Bot from '../src/testing/AutoplayBot.js';
import Game from '../src/engine/GameSession.js';
import { industryProblems } from '../src/engine/Industry.js';

import { SHIP_CLASSES } from '../src/data/shipyard.js';
// Try a hand-mined claim after earning the rig. Leave the bot in charge of
// earlier jobs, events and later business. No direct edits to the save.
function mineCarrow(bot, trace) {
  const regular = bot.takeActions.bind(bot);
  const s = bot.session;
  let attempted = 0, soldDay;
  bot.takeActions = function () {
    const ship = s.ship;
    const log = (...args) => { if (trace) console.error(s.day, ship.location, ...args); };
    if (bot.workPolicy === 'mining' && soldDay) return regular();
    if (soldDay && s.day < soldDay + 3) return;
    if (soldDay && s.day === soldDay + 3) {
      const result = s.orderShip(SHIP_CLASSES.mule.design,'Tailings');
      log('new build',result.message);
      return;
    }
    if (soldDay && s.shipOrder && !ship.travelPlan && !ship.activeContract
        && ship.location === s.shipOrder.yard && s.day >= s.shipOrder.readyDay) {
      const result = s.takeDeliveryToFleet(true);
      log('fleet delivery',result.message);
      if (result.ok) return;
    }
    if (ship.travelPlan || ship.activeContract || s.day < 170 || s.day > 900 ||
        s.company.cash < (s.hasModule('mining-rig') ? 4000 : 110000) ||
        attempted >= 140 || s.mining.claims.carrow?.sold) return regular();
    attempted++;
    function go(port) {
      if (ship.fuel < 48) s.refuel();
      const hop = bot.nextHopToward(port);
      if (!hop) { log('no hop',port); return regular(); }
      const result = s.travel(hop);
      log('towards',port,result.message);
      if (!result.ok) return regular();
    }
    if (!s.hasModule('mining-rig')) {
      if (!s.currentSystem.yard) return go('arclight-yard');
      if (/free utility/.test(s.getModuleBlocker('mining-rig'))) s.sellModule(ship.modules.at(-1));
      const result = s.buyModule('mining-rig');
      log('rig',result.message);
      if (!result.ok) return regular();
    }
    const site = s.getMiningView('reach').find(x => x.id === 'carrow');
    const act = action => {
      const result = s.miningAction(action,'carrow');
      log(action,result.message);
      return result.ok;
    };
    if (site.hand?.ready) return;
    if (site.buyerHere?.units) { if (act('sell')) soldDay = s.day; return; }
    if (site.hand?.cargo) return go(site.refinery);
    if (!site.atSite) return go(site.port);
    if (!site.scan && ship.compartments.sensors < 55 && s.repairShip('SENSORS').ok) return;
    if (!site.scan) return act('survey') || regular();
    if (!site.scanReady) return;
    if (!site.permit) return act('claim') || regular();
    if (site.stock && site.capacity) {
      if (act('load')) act('cover');
      return;
    }
    return act('cut') || regular();
  };
}

const worlds = [
  [100001, 'dockside-engineer', 'engineer'],
  [103531, 'ex-navy-officer', 'navigator'],
  [107061, 'corporate-defector', 'medic']
];
const [index = '0', ...policies] = process.argv.slice(2);
const [seed, archetypeId, specialty] = worlds[index];
for (const workPolicy of policies.length ? policies : ['mixed', 'recovery', 'public', 'survey', 'outlaw']) {
  const start = newDerelictGame({seed, tiered: true, pacing: 'long', archetypeId, difficulty: 'normal',
    commandStyle: 'Measured', friend: {name:'Ari North', specialty, pronouns:'she'}});
  const drill = workPolicy === 'driller' || workPolicy === 'prospector';
  const digging = workPolicy === 'mining' || drill;
  const policy = ['runner','raider'].includes(workPolicy) ? 'outlaw' : workPolicy === 'carrow' || digging ? 'mixed' : workPolicy;
  const bot = new Bot({snapshot:start.toSave(), seed:seed + 500000, style:'careful', workPolicy:policy});
  bot.selectiveRaids = workPolicy === 'runner';
  bot.leanStaff = bot.selectiveRaids || drill || workPolicy === 'raider';
  bot.compareTerms = workPolicy === 'raider';
  const s = bot.session;
  if (workPolicy === 'carrow' || digging) mineCarrow(bot,workPolicy === 'carrow');
  const accept = s.acceptContract.bind(s);
  const jobs = {};
  s.acceptContract = (...args) => {
    const result = accept(...args);
    const job = s.ship.activeContract;
    if (result.ok && job) {
      jobs[job.type] = (jobs[job.type] ?? 0) + 1;
      if (job.commission?.fullOnly) jobs.fullOnly = (jobs.fullOnly ?? 0) + 1;
    }
    return result;
  };
  function snapshot() {
    const sites = Object.values(s.mining.kilns);
    const total = key => sites.reduce((n, k) => n + k.line[key], 0);
    const companies = Object.values(s.firmBooks);
    const sum = k => companies.reduce((n,r)=>n+r[k],0);
    return {serviceVisits:sum('service'),localFits:sum('kits'),expansions:sum('bought'),cuts:sum('sold'),
      raidLosses:sum('raided'),recoverySales:sum('recovered'),oreBids:sum('ore'),
      mining:jobs.Mining??0,salvage:(jobs.Scrapping??0)+(jobs['Salvage Lead']??0),piracy:jobs.Piracy??0,smuggling:jobs.Smuggling??0,
      fullOnly:jobs.fullOnly??0,wages:s.dailyWages,day:s.day,cash:s.company.cash,debt:s.loan.balance,ships:1+s.fleet.length,people:s.company.crew.length,
      delivered:s.stats.missionsSucceeded,oreSold:sites.reduce((n,k)=>n+k.received,0),jobOre:total('contractOre'),
      independentOre:total('localOre'),kits:total('made'),service:total('service'),hulls:total('hull'),racks:total('stock')};
  }
  const checkpoints = [];
  const advance = s.advanceDay.bind(s);
  s.advanceDay = () => {
    const before = s.day, r = advance();
    if (digging && s.mining.claims.carrow?.sold) {
      bot.workPolicy = 'mining';
      bot.extractionOnly = drill;
      bot.compareTerms = workPolicy === 'prospector';
    }
    if (before !== s.day && (s.day - 1) % 365 === 0) checkpoints.push(snapshot());
    return r;
  };
  const report = bot.run(20*365);
  assert.deepEqual(report.invariantFailures.map(x => x.reasons), []);
  assert.deepEqual(industryProblems(s), []);
  const loaded=Game.fromSave(JSON.parse(JSON.stringify(s.toSave())));
  assert.deepEqual(loaded.firmBooks,s.firmBooks);
  assert.deepEqual(loaded.mining.kilns,s.mining.kilns);
  assert.equal(loaded.company.cash,s.company.cash);
  const end=snapshot();
  assert.equal(end.kits,end.service+end.hulls+end.racks);
  assert.ok(s.day===7301 || s.status==='lost',report.stopReason);
  console.log(JSON.stringify({seed,workPolicy,stop:report.stopReason,end,checkpoints}));
}
