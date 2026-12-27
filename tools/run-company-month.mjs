// Prepared companies for matched policy comparisons. No grants after setup.
import assert from 'node:assert/strict';
import { newFleetCommandGame } from './helpers.mjs';
import Game from '../src/engine/GameSession.js';
import { businessProblems } from '../src/engine/CompanyEconomy.js';

function tick(s) {
  const day = s.day;
  for (let i=0; i<40 && day === s.day && s.status !== 'lost'; i++) {
    if (s.status === 'won') s.continueFreePlay();
    else if (s.pendingReport) s.dismissReport();
    else if (s.pendingEvent) s.chooseEventOption(s.pendingEvent.options.findIndex(o=>!o.disabledReason));
    else if (s.pendingCombat) s.combatRound('run');
    else if (s.pendingFleetCall) s.chooseFleetCallOption(s.pendingFleetCall.recommended);
    else s.advanceDay();
  }
  assert.ok(day < s.day || s.status === 'lost');
}
function run(seed, policy) {
  const piracy = policy === 'pause' || policy === 'ignore';
  const hulls = piracy ? ['warden','warden','mule'] : ['pathfinder','shoalTractor','warden'];
  let s = newFleetCommandGame({seed,shipCount:4,hulls});
  const must = res => assert.ok(res.ok,res.message);
  if (piracy) {
    s.ship.location = 'hollow-drift';
    s.loan.balance = 0;
    const order = (...a) => must(s.fleetCommandAction(...a));
    order('create','Harbour Fleet');
    const team = s.fleetCommand.groups[0];
    s.fleet.forEach((e,i) => {
      e.ship.location = s.ship.location;
      order('assign',e.id,team.id);
      order('order',team.id,'role',i===2 ? 'cargo' : 'strike',e.id);
    });
    order('order',team.id,'duty','raid');
  } else {
    s.day = 30;
    s.loan.nextDueDay = 32;
    for (const e of s.fleet) e.ship.fuel = s.fleetView(e).getFuelCapacity();
    must(s.payLoanExtra(Math.ceil(s.loan.balance)));
    must(s.continueFreePlay());
    must(s.leaseCompanyOffice('new-canaan'));
    if (!s.company.availableCrew.length) s.generateRecruitmentPool();
    const staff = s.company.availableCrew[0];
    staff.attributes.command = 90;
    must(s.hireOfficeStaff(0));
    must(s.officeDeskAction('post','dispatch',staff.name));
    const [scout,tug,escort] = s.fleet;
    must(s.configureSalvageDesk({scout:scout.id,tug:tug.id,escort:escort.id,region:'reach',
      cover:'flex',budget:54000,minMargin:200,sideWork:policy==='side'}));
  }
  const opening = s.company.cash, start = s.day;
  if (piracy) must(s.postOrder('build'));
  const target = piracy ? 90 : 30;
  for (let i=0; i<target && s.status!=='lost'; i++) {
    if (piracy && !s.outlawPost.closed) {
      const {p,choices} = s.getOutlawPost();
      if (p.sweep && p.group && policy === 'pause') s.postOrder('pause');
      if (!p.sweep && !p.group && choices[0] && !choices[0].issue) s.postOrder(choices[0].id);
    }
    tick(s);
    if (i===14) s = Game.fromSave(JSON.parse(JSON.stringify(s.toSave())));
  }
  assert.deepEqual(businessProblems(s),[]);
  const {p,running} = s.getOutlawPost();
  const a = s.salvageDesk.current;
  const metrics = piracy ? {runs:p.runs,closed:p.closed,gross:p.income,postNet:p.income-p.spent-running} :
    {sales:a.sales,scouts:a.scouts,sideNet:a.sidePaid-a.sideCosts};
  return {seed,policy,days:s.day-start,change:s.company.cash-opening,...metrics};
}
for (let seed=1851;seed<=1862;seed++) {
  for (const policy of ['pause','ignore','side','idle']) console.log(JSON.stringify(run(seed,policy)));
}
