// Usage: node tools/run-colony-stress.mjs SAVE.json [days=28] [output-prefix]
import { readFileSync, writeFileSync } from 'node:fs';
import GameSession from '../src/engine/GameSession.js';
import RNG from '../src/engine/RNG.js';
import { systemById } from '../src/data/systems.js';
import { forceCondition } from '../src/engine/Reach.js';
import { shipRoute } from '../src/engine/FrontierOutpost.js';
import { commerceView } from '../src/engine/FrontierCommerce.js';

const [file, length = '28', prefix] = process.argv.slice(2);
const days = Number(length);
if (!file || !Number.isSafeInteger(days) || days < 14 || days > 56) throw new Error('Use a two-colony save and 14–56 days.');
const raw = JSON.parse(readFileSync(file, 'utf8'));
const load = () => GameSession.fromSave(raw);
const starting = load();
const sites = Object.values(starting.outposts.projects).filter((site) => site.colony?.opened && site.commerce?.enabled)
  .map(({ port }) => port);
if (sites.length !== 2 || !starting.getColonySupplyView().officer) {
  throw new Error('The save needs two staffed colonies, active supply agreements and an HQ logistics officer.');
}
const depots = [...new Set(sites.map((port) => shipRoute(port)[0]))];

function advance(game) {
  const before = game.day;
  for (let step = 0; step < 40 && game.day === before; step++) {
    if (game.status === 'lost') return false;
    if (game.status === 'won') game.continueFreePlay();
    else if (game.pendingReport) game.dismissReport();
    else if (game.pendingFleetCall) game.chooseFleetCallOption(game.pendingFleetCall.recommended);
    else if (game.pendingCombat) game.combatRound('run');
    else if (game.pendingEvent) game.chooseEventOption(game.pendingEvent.options.findIndex((option) => !option.disabledReason));
    else game.advanceDay();
  }
  if (before === game.day) throw new Error('A decision blocked the test on day ' + before);
  return true;
}

const totals = (game, port) => game.outposts.projects[port].accounts.totals;
const costKeys = ['station', 'colony', 'repairs', 'supplies', 'freight', 'watch'];
const sumCosts = (row) => costKeys.reduce((sum, key) => sum + row[key], 0);
const buyer = (game, port) => commerceView(game.outposts.projects[port], shipRoute(port)[0]);

function run(game, name, setup, detail = () => ({})) {
  const start = game.day;
  const baseline = Object.fromEntries(sites.map((port) => [port, { ...totals(game, port) }]));
  const cash = game.company.cash;
  const liquid = [];
  const metrics = Object.fromEntries(sites.map((port) => [port, { minHealth: game.outposts.projects[port].colony.health,
    openDays: 0, shortages: 0, warnings: 0, firstOverdue: null, firstHealthBelow85: null, firstZeroHealth: null }]));
  const orders = new Map();
  while (game.day < start + days && advance(game)) {
    if (game.day === start + Math.floor(days / 2)) game = GameSession.fromSave(game.toSave());
    const view = game.getColonySupplyView();
    liquid.push(game.company.cash);
    for (const order of game.frontierFreight.history) if (order.closed > start) orders.set(order.id, order);
    for (const site of view.sites) {
      const metric = metrics[site.id];
      if (!metric) continue;
      metric.minHealth = Math.min(metric.minHealth, site.health);
      if (site.online) metric.openDays++;
      if (site.shortages.length) metric.shortages++;
      if (Object.keys(site.projected.projected.shortages).length || site.projected.projected.fuel) metric.warnings++;
      if (site.arrears) metric.firstOverdue ??= game.day;
      if (site.health < 85) metric.firstHealthBelow85 ??= game.day;
      if (site.health === 0) metric.firstZeroHealth ??= game.day;
    }
  }
  const view = game.getColonySupplyView();
  const results = view.sites.filter(({ id }) => sites.includes(id)).map((site) => {
    const row = totals(game, site.id);
    const previous = baseline[site.id];
    const sales = row.sales - previous.sales;
    const costs = sumCosts(row) - sumCosts(previous);
    const completed = [...orders.values()].filter((order) => order.to === site.id);
    return { site: site.name, ...metrics[site.id], finalHealth: site.health, overdue: site.arrears, sales, costs,
      margin: sales - costs, finalBuyerCash: site.buyer.cash, finalBuyerFree: site.buyer.availableCash,
      remainingFood: site.forecast.surface.food, remainingWater: site.forecast.surface.water,
      paidReturns: completed.filter((order) => order.returnLoad?.sale > 0).length,
      lostReturns: completed.filter((order) => order.returnLoad?.result === 'Cargo lost on return').map((t) => t.id),
      uncoveredReturns: completed.filter((order) => /uncommitted cash/.test(order.returnNote ?? '')).length };
  });
  const report = { case: name, setup, detail: detail(orders), start, finalDay: game.day, status: game.status,
    openingCompanyCash: cash, closingCompanyCash: game.company.cash, minCompanyCash: Math.min(cash, ...liquid),
    routineCash: view.cash, emergencyCash: view.emergencyCash, held: view.held, reconciliation: view.cashReport, sites: results };
  if (prefix) writeFileSync(prefix + '-' + name + '.json', JSON.stringify(game.toSave()));
  console.log(JSON.stringify(report));
}

function findRaid() {
  const eligible = starting.frontierFreight.active.filter((order) => order.firm && order.returnLoad?.result === 'Loaded'
    && sites.includes(order.to));
  if (!eligible.length) throw new Error('Use a checkpoint with at least one colony return cargo aboard an outside carrier.');
  const ids = new Set(eligible.map(({ id }) => id));
  for (let seed = 1; seed <= 650; seed++) {
    const setup = load();
    setup.rng = new RNG(seed);
    const exposed = [...new Set([...sites, ...eligible.map(({ returnLoad }) => returnLoad.depot)])];
    for (const port of exposed) {
      const surge = forceCondition(setup, 'pirate-surge', port);
      if (surge) surge.until = setup.day + 14;
    }
    const scenario = setup.toSave();
    let game = GameSession.fromSave(scenario);
    const earliest = game.day;
    while (game.day < earliest + 14 && advance(game)) {
      if (game.day === earliest + Math.floor(days / 2)) game = GameSession.fromSave(game.toSave());
      const lost = game.frontierFreight.history.find((order) => ids.has(order.id) && order.returnLoad?.result === 'Cargo lost on return');
      if (lost) return { seed, lost, scenario, exposed };
      if (!game.frontierFreight.active.some(({ id }) => ids.has(id))) break;
    }
  }
  throw new Error('No seeded total loss was found for the return loads in this checkpoint.');
}

run(load(), 'control', 'Existing supplies and budgets. No owner top-ups during measurement.');
const downturn = load();
downturn.company.cash = Math.min(downturn.company.cash, 72000);
if (!downturn.colonySupplyAction('budget', { floor: 18000, ceiling: 8500 }).ok) throw new Error('Could not set the downturn budget.');
for (const port of depots) {
  const shortage = forceCondition(downturn, 'fuel-shortage', port);
  if (shortage) shortage.until = downturn.day + 14;
}
run(downturn, 'downturn', { cashCap: 72000, floor: 18000, sevenDayCeiling: 8500, depotFuelShockDays: 14, depots });

const { seed, lost, scenario, exposed } = findRaid();
run(GameSession.fromSave(scenario), 'lost-return', { seed, exposed, target: lost.id }, (orders) => {
  const actual = orders.get(lost.id);
  if (actual?.returnLoad?.result !== 'Cargo lost on return' || actual.returnLoad.sale !== 0 || !actual.delivered)
    throw new Error('The seeded lost return did not reproduce.');
  return { order: actual.id, colony: systemById[actual.to].name, inboundDelivered: actual.delivered,
    inboundCost: actual.spentAtLanding, returnGross: actual.returnLoad.sale, returnFee: actual.returnLoad.fee, manifest: actual.returnLoad.manifest };
});

const exhausted = load();
const funded = {};
for (const port of sites) {
  const available = buyer(exhausted, port);
  exhausted.outposts.projects[port].commerce.cash = available.locked;
  funded[systemById[port].short] = { earlierCash: available.cash, remainingCash: available.locked };
}
run(exhausted, 'buyer-exhausted', { funded, policy: 'Buyer budgets retain every existing commitment and stop funding new returns.' });
