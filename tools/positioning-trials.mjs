// node tools/positioning-trials.mjs
// Prepared captains on matched hulls. Fixtures skip the opening and the
// six qualifying deliveries. All flight, funding and settlement is live.
import assert from 'node:assert/strict';
import { newDemandGame, newFleetCommandGame } from './helpers.mjs';
import Game from '../src/engine/GameSession.js';

function day(g) {
  const start = g.day;
  for (let tries = 0; g.day === start && tries < 30; tries++) {
    if (g.pendingEvent) g.chooseEventOption(g.pendingEvent.options.findIndex(o => !o.disabledReason));
    else if (g.pendingFleetCall) g.chooseFleetCallOption(g.pendingFleetCall.recommended);
    else g.advanceDay();
  }
  assert.equal(g.day, start + 1);
}

function dispatch(seed, mode) {
  let g = newFleetCommandGame({ seed, shipCount: 2 });
  g.setupChoices.tiered = true;
  let e = g.fleet[0];
  assert.ok(g.setFleetOrder(e.id, 'risk', 'steady').ok);
  assert.ok(g.setFleetOrder(e.id, 'backload', mode).ok);
  assert.ok(g.setFleetOrder(e.id, 'sendTo', 'arclight-yard').ok);
  const fuel = e.ship.fuel;
  const price = g.fuelPriceAt(e.ship.location);
  day(g);
  const departure = g.day;
  const { activeContract, travelPlan } = e.ship;
  const launchCost = e.totals.costs;
  assert.ok(!activeContract || activeContract.cargoUnits <= g.fleetView(e).getCargoCapacity());
  g = Game.fromSave(JSON.parse(JSON.stringify(g.toSave())));
  e = g.fleet[0];
  while (e.ship.travelPlan && g.day - departure < 15) day(g);
  assert.equal(e.ship.location, 'arclight-yard');
  assert.equal(e.orders.hold, true);
  const income = e.totals.backloadIncome ?? 0;
  assert.equal(e.totals.income, income);
  const net = income - e.totals.costs;
  return { planned: travelPlan.totalDays, launchCost, days: g.day - departure,
    loads: Number(!!activeContract), ...e.jobs, income, net,
    operating: net + Math.round((e.ship.fuel - fuel) * price) };
}

function route(seed, mode) {
  const g = newDemandGame({ ownEscort: true, seed });
  g.setupChoices.tiered = true;
  const state = g.demand.vesta;
  const book = state.competition;
  book.bidDay = g.day;
  book.record = Array(6).fill(true);
  book.firms.primary.record = Array(8).fill(true);
  assert.ok(g.bidDemandRoute('vesta', 'discount').ok);
  const e = g.fleet[0];
  assert.ok(g.assignDemandRoute('vesta', e.id).ok);
  assert.ok(g.setFleetOrder(e.id, 'backload', mode).ok);
  const start = g.day;
  const loads = new Set();
  while (g.day < start + 30 && state.assignment) {
    day(g);
    const c = e.ship.activeContract;
    if (c?.backload) loads.add(c.id);
  }
  const ledger = state.assignment ?? state.lastAssignment;
  const net = ledger.income - Object.values(ledger.costs).reduce((a,b) => a+b, 0);
  return { days: g.day-start, loads: loads.size, income: e.totals.backloadIncome ?? 0, net,
    operating: net + Math.round((e.ship.fuel - ledger.openingFuel) * ledger.fuelPrice),
    units: ledger.units, onTime: ledger.onTime, late: ledger.late, partial: ledger.partial,
    lost: ledger.lost, missed: ledger.missed, stillAssigned: Number(!!state.assignment) };
}

function compare(fn, count) {
  const totals = { off: {}, focus: {} };
  let better = 0, worse = 0, changedArrival = 0;
  for (let seed = 1; seed <= count; seed++) {
    const pair = {};
    for (const mode of ['off','focus']) {
      const row = pair[mode] = fn(seed, mode);
      for (const [k,v] of Object.entries(row)) {
        assert.ok(Number.isFinite(v), k);
        totals[mode][k] = (totals[mode][k] ?? 0) + v;
      }
    }
    if (fn === dispatch) {
      assert.equal(pair.off.planned, pair.focus.planned);
      assert.equal(pair.off.launchCost, pair.focus.launchCost);
      if (pair.off.days !== pair.focus.days) changedArrival++;
    }
    if (pair.focus.net > pair.off.net) better++;
    if (pair.focus.net < pair.off.net) worse++;
  }
  console.log(fn.name, count, { ...totals, better, worse, ...(fn === dispatch ? { changedArrival } : {}) });
}
compare(dispatch, 100);
compare(route, 150);
