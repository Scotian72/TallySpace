import {lines} from '../data/fabrication.js';
import { OUTPOST_SITES } from '../data/frontierOutpost.js';
import RNG from './RNG.js';
import { scheduleRepairs } from './HullLifecycle.js';
import { FACTIONS } from '../data/factions.js';
import { challenge, battleResult, coverBids, readSupport, supportStrength } from './PowerIndustry.js';
import * as Planet from './PlanetWorks.js';
import * as Civic from './CivicLife.js';
import { serviceExperience } from './CrewCareer.js';
import { lifeFloor, plannedFloor, outputReserve, activeInputs, exportFloor } from './ResourcePlan.js';
import { COLONY_RULES } from '../data/frontierColony.js';
import { STATION_RULES as R } from '../data/frontierStation.js';
import { OUTPOST_RULES } from '../data/frontierOutpost.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { reserveBalance } from './CashPlan.js';
import * as Fleet from './Fleet.js';
import { escortReadiness } from './MiningPatrol.js';
import { combatRating } from './Work.js';
import * as Trade from './Trade.js';
import { commerceParts } from './FrontierCommerce.js';
import { inboundTender } from './FrontierTenders.js';
import { orbitalPermit } from './Campaign.js';

const amount = (value, cap = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) ? Math.max(0, Math.min(value, cap)) : 0;
const date = (value, cap) => amount(value, cap) === value && value > 0 ? value : null;
const construction = (stock) => Object.fromEntries(Object.entries(R.construction).map(([good, cap]) => [good, amount(stock?.[good], cap)]));
const initial = (day) => ({ staff: Civic.STAFF, morale: 75, planned: day, materials: construction(), started: null, opened: null, operatingDays: 0, integrity: 100, parts: 0, made: 0, manual: 0,
  running: true, nextBatch: null, exportEnabled: false, buyer: R.export.budget, sold: 0, income: 0, lastBooked: 0,
  nextWarning: null, threat: null, repelled: 0, breaches: 0, reports: [],
  workshop: false, guardExpense: 0, guardParts: 0, deterred: 0, passed: 0 });

export function loadStation(raw, project, s, rivals) {
  const planned = date(raw?.planned, s.day);
  if (!project.opened || !planned || planned < project.opened) return null;
  const book = initial(planned);
  book.started = date(raw.started, s.day);
  if (book.started < planned) book.started = null;
  if (!book.started) book.materials = construction(raw.materials);
  book.opened = book.started ? date(raw.opened, s.day) : null;
  if (book.opened < book.started + R.days) book.opened = null;
  if (!book.opened) return book;
  if (raw.reliefWatch === true) book.reliefWatch = true;
  if (raw.yardReserve === true) book.yardReserve = true;
  book.staff = Number.isSafeInteger(raw.staff) && raw.staff >= 0 && raw.staff <= Civic.STAFF ? raw.staff : Civic.STAFF;
  book.morale = Number.isSafeInteger(raw.morale) && raw.morale >= 0 && raw.morale <= 100 ? raw.morale : 75;
  book.operatingDays = amount(raw.operatingDays, s.day - book.opened + 1);
  book.integrity = amount(raw.integrity, 100);
  book.parts = amount(raw.parts, R.factory.output);
  book.made = amount(raw.made);
  book.manual = amount(raw.manual, book.made);
  book.running = raw.running !== false;
  book.nextBatch = date(raw.nextBatch, s.day + R.factory.days) ?? s.day;
  book.exportEnabled = raw.exportEnabled === true;
  book.buyer = amount(raw.buyer, R.export.budget);
  book.sold = amount(raw.sold, book.made - book.manual);
  book.income = amount(raw.income, R.export.budget);
  book.lastBooked = date(raw.lastBooked, s.day) ?? 0;
  book.repelled = amount(raw.repelled, s.day);
  book.breaches = amount(raw.breaches, s.day);
  book.workshop = raw.workshop === true;
  if(raw.handled){
    book.handled=amount(raw.handled,s.day*10);
    book.handlingIncome=amount(raw.handlingIncome,book.handled*10000);
  }
  if(Object.hasOwn(lines,raw.product))book.product=raw.product;
  if(raw.pauseMachining===true)book.pauseMachining=true;
  if(raw.machining){
    const x=raw.machining,lots=amount(x.lots,Math.min(book.made,Math.floor(s.day/7)*5));
    book.machining={...(Object.hasOwn(lines,x.product)?{product:x.product}:{}),lots,gross:amount(x.gross,lots*4200),wages:lots*540,
      day:amount(x.day,s.day),last:amount(x.last,Math.min(lots,5)),
      customer:typeof x.customer==='string'?x.customer.slice(0,60):''};
  }
  if(raw.pauseCanning===true)book.pauseCanning=true;
  if(raw.canning){
    const x=raw.canning, lots=amount(x.lots,s.day*2);
    book.canning={lots, gross:amount(x.gross,lots*3000), wages:amount(x.wages,lots*240),
      tax:amount(x.tax,lots*72), day:amount(x.day,s.day), last:amount(x.last,10),
      customer:typeof x.customer==='string'?x.customer.slice(0,60):''};
  }
  if(raw.dockSales)book.dockSales=amount(raw.dockSales,Math.max(0,Math.min((book.handled??0)*2,
    book.made-book.parts-book.manual-book.sold)));
  if(raw.provisionLots){
    book.provisionLots=amount(raw.provisionLots,((book.visits??0)+(book.handled??0))*6);
    book.provisionIncome=amount(raw.provisionIncome,book.provisionLots*10000);
  }
  if(raw.visitors===true)book.visitors=true;
  if(raw.visits){book.visits=amount(raw.visits,s.day*4);book.visitIncome=amount(raw.visitIncome,book.visits*10000);}
  book.guardExpense = amount(raw.guardExpense);
  book.guardParts = amount(raw.guardParts);
  book.deterred = amount(raw.deterred,s.day);
  book.passed = amount(raw.passed,s.day);
  book.nextWarning = date(raw.nextWarning, s.day + R.review.repelled + R.review.delay) ?? s.day + R.firstWarning;
  const threat = raw.threat;
  if (rivals.includes(threat?.rival) && date(threat.due, s.day + R.warningDays) && Number.isInteger(threat.strength) && threat.strength >= 28 && threat.strength <= 100)
    book.threat = { rival: threat.rival, due: threat.due, strength: threat.strength };
  if (threat && Object.hasOwn(FACTIONS,threat.power) && threat.rival===FACTIONS[threat.power].name
    && date(threat.due,s.day+R.warningDays) && threat.due>=s.day && Number.isSafeInteger(threat.strength)
    && threat.strength>=28 && threat.strength<=100)
    book.threat = { power:threat.power,rival:threat.rival,due:threat.due,strength:threat.strength };
  if(book.threat){
    const support=readSupport(threat.support,book.threat,s.day);
    if(support)book.threat.support=support;
  }
  if (Array.isArray(raw.reports)) book.reports = raw.reports.filter((line) => typeof line === 'string').slice(0, 6).map((line) => line.slice(0, 220));
  return book;
}

export function stationTargets(project, pantry) {
  const station = project.station;
  if (station?.opened) return R.stores;
  if (station?.planned && !station.started) return Object.fromEntries(Object.keys(R.construction).map((good) =>
    [good, (pantry[good] ?? 0) + R.construction[good] - station.materials[good]]));
  return pantry;
}

export const stationUpkeep = (project) => project.station?.opened ? Civic.payroll(project).weekly : OUTPOST_RULES.upkeep;

export function setAsideMaterials(project) {
  const station = project.station;
  if (!station || station.started) return;
  for (const [good, needed] of Object.entries(R.construction)) {
    const units = Math.min(Math.max(0, project.stores[good] - R.constructionReserve[good]), needed - station.materials[good]);
    project.stores[good] -= units;
    station.materials[good] += units;
  }
}

function upgradeBlocker(s, project) {
  if (!project.station || project.station.started) return 'Open a station project first.';
  const permit = orbitalPermit(s);
  if (permit) return permit;
  if (Object.entries(R.construction).some(([good, count]) => project.station.materials[good] < count)) return 'Unload the station construction materials first.';
  if (s.company.cash - R.assembly < reserveBalance(s)) return 'Assembly would draw on the company operating reserve.';
  return null;
}

function accessible(s, project) { return !s.ship.travelPlan && s.ship.location === project.port; }

export function stationAction(s, project, action, note, pay) {
  const station = project.station;
  if (action === 'station-plan' && project.opened && !station) {
    project.station = initial(s.day);
    setAsideMaterials(project);
    note('Station project opened. Fleet suppliers can load the additional construction materials.');
    return s.say('Station project opened. Check the expanded manifest on the Bridge.');
  }
  if (action === 'station-build') {
    const blocker = upgradeBlocker(s, project);
    if (blocker) return s.say(blocker, false);
    pay(R.assembly);
    station.started = s.day;
    station.materials = construction();
    note(`Orbital station and machine shop assembly started. Opening due on day ${s.day + R.days}.`);
    return s.say('Station construction authorized. The depot will keep supplying the site during assembly.');
  }
  if (!station?.opened) return s.say('Open the station first.', false);
  if(action.startsWith('station-product-')){
    const key=action.slice('station-product-'.length);
    if(!project.colony?.opened || !station.workshop || (key!=='default'&&!Object.hasOwn(lines,key)))
      return s.say('Open a colony workshop and choose a valid line.',false);
    if(key==='default')delete station.product;
    else station.product=key;
    delete station.pauseMachining;
    return s.say('Next production review · '+(lines[key]?.name??'Standard workshop'));
  }
  if(action==='station-machining'){
    if(!project.colony?.opened||(!station.product&&OUTPOST_SITES[project.port].water))return s.say('Requires a dry-world colony.',false);
    if(station.pauseMachining)delete station.pauseMachining;
    else station.pauseMachining=true;
    return s.say(station.pauseMachining?'Workshop orders paused.':'Weekly workshop orders enabled.');
  }
  if(action==='station-rations'){
    if(!project.colony?.opened)return s.say('Land the founding party first.',false);
    if(station.pauseCanning)delete station.pauseCanning;
    else station.pauseCanning=true;
    return s.say(station.pauseCanning?'Ration packing paused. Other commerce continues.':
      'Ration packing authorized for the next weekly market with surplus and paying customers.');
  }
  if(action==='station-visitors'){
    if(station.visitors)delete station.visitors;
    else station.visitors=true;
    return s.say(station.visitors?'Service visiting carriers using workshop parts.':'Visiting carrier orders suspended.');
  }
  if (action === 'station-workshop') {
    station.workshop = !station.workshop;
    return s.say(station.workshop
      ? 'Station crews can repair guard ships under each captain’s orders. Up to '+formatTallies(R.workshop.cap)+' per job.'
      : 'New guard repairs stopped. Paid work will finish.');
  }
  if (action === 'station-relief' && station.opened) return s.designOfficeAction(project.port,{kind:'relief'});
  if (action === 'station-staff') {
    const { signing, vacancies } = Civic.payroll(project);
    if (!vacancies || !project.online || s.company.cash < signing || station.morale <= 30)
      return s.say('Need vacancies, working life support, morale over 30 and signing pay.', false);
    pay(signing);
    station.staff = Civic.STAFF;
    note(vacancies + ' volunteers signed station contracts.');
    return s.say('Orbital watch fully staffed.');
  }
  if (action === 'station-factory') {
    station.running = !station.running;
    return s.say(station.running ? 'Machine shop scheduled to run.' : 'Machine shop paused. Shipments and station services continue.');
  }
  if (action === 'station-export') {
    station.exportEnabled = !station.exportEnabled;
    return s.say(station.exportEnabled ? 'Suppliers will book surplus sales on their return legs.' : 'New fleet sales paused. Booked shipments will still deliver.');
  }
  if (action === 'station-collect') {
    if (!accessible(s, project)) return s.say('Hold at the station to collect stock.', false);
    const units = Math.min(Trade.holdFree(s), Math.max(0, station.parts - outputReserve(project,'parts')));
    if (!units) return s.say('No surplus parts fit aboard.', false);
    const reference = Trade.usualPrice(project.port, 'metals') * R.factory.metals + Trade.usualPrice(project.port, 'water') * R.factory.water;
    Trade.recoverCargo(s, 'parts', units, Math.round(units * reference / R.factory.parts));
    station.parts -= units;
    station.manual += units;
    note(`${s.ship.name} loaded ${units} manufactured parts. Sell them at a market or use them aboard.`);
    return s.say(`Loaded ${units} surplus parts into the hold.`);
  }
  if (action === 'station-repair') {
    const blocker = repairBlocker(s, project);
    if (blocker) return s.say(blocker, false);
    const depotParts = Math.min(project.stores.parts, R.repair.parts);
    project.stores.parts -= depotParts;
    station.parts -= R.repair.parts - depotParts;
    pay(R.repair.cash, 'repairs');
    const points = Math.min(100 - station.integrity, R.repair.points);
    station.integrity += points;
    note(`Station crews restored ${points} integrity at ${systemById[project.port].short}.`);
    return s.say(`Station repairs complete. Integrity ${station.integrity}%.`);
  }
  return s.say('Choose a station order.', false);
}

function repairBlocker(s, project) {
  if (project.station.integrity >= 100) return 'The station is undamaged.';
  if (project.stores.parts + project.station.parts < R.repair.parts) return 'Deliver parts for the repair crews.';
  if (s.company.cash - R.repair.cash < reserveBalance(s)) return 'Repairs would draw on the operating reserve.';
  return null;
}

export function factoryBlocker(project) {
  const station = project.station;
  if (!station?.opened) return 'The machine shop is under construction.';
  if (station.integrity < R.minimumIntegrity) return 'Repair station damage to restart the machine shop.';
  if (station.staff < 36) return 'Machine shop needs at least 36 station workers.';
  if (!station.running) return 'Production paused by the owner.';
  if (!project.online) return 'Waiting for the station to have supplies and paid upkeep.';
  if (station.yardReserve && project.stores.metals < 24 + R.factory.metals) return 'Holding 24 metals for the company yard.';
  if (project.stores.metals < R.factory.metals + plannedFloor(project,'metals') || project.stores.water < R.factory.water + Math.max(R.factory.waterFloor,lifeFloor(project,'water')))
    return 'Waiting for metal or water above the station reserve.';
  if (station.parts + R.factory.parts > R.factory.output) return 'Finished-goods storage is full. Collect or sell surplus.';
  return null;
}

function threatReport(station, s, text, note) {
  station.reports.unshift(`Day ${s.day} · ${text}`);
  station.reports.length = Math.min(station.reports.length, 6);
  note(text);
}

export const scrambleStock=p=>Math.max(0,p.stores.fuel-(p.shuttleFloor??0));
function readiness(s, project, entry, order) {
  if (order?.stop) return 'Recalled to staging.';
  if (order?.phase !== 'watch' || entry.ship.location !== project.port || entry.ship.travelPlan) return 'En route to the station.';
  const blocker = escortReadiness(s, entry);
  if (blocker) return blocker;
  const burn = s.fleetView(entry).getDailyFuelBurn() * 2;
  const short = scrambleDrums(entry, order, burn) - scrambleStock(project);
  if(short>0 && project.shuttleFloor)return 'Hold for '+short+' more drums or lower the shuttle reserve.';
  if (short > 0) return 'Deliver '+short+' more fuel drum'+(short===1?'':'s')+' for a sortie and safe return.';
  if (['food', 'water'].some((good) => project.stores[good] < order.rate) && order.fed !== s.day - 1)
    return 'Guard crew needs station rations.';
  return null;
}

function scrambleDrums(entry, order, burn) {
  const needed = burn + order.homeFuel - entry.ship.fuel - order.reserve;
  return Math.max(0, Math.ceil(needed / OUTPOST_RULES.fuelPerDrum));
}

export function constructionWatch(s, project) {
  const threat = project.station?.threat;
  return !threat || supportStrength(s, threat) > 0 || guards(s, project).some(g => !g.blocker);
}

function guards(s, project) {
  let drums = scrambleStock(project);
  return s.fleet.flatMap((entry) => {
    const order = project.orders[entry.id];
    if (order?.duty !== 'guard') return [];
    const view = s.fleetView(entry);
    const rating = combatRating(view);
    const burn = view.getDailyFuelBurn() * 2;
    const required = scrambleDrums(entry, order, burn);
    const blocker = readiness(s, project, entry, order) ?? (required > drums ? 'Other guards need this fuel. Deliver '+(required-drums)+' more drums.' : null);
    if (!blocker) drums -= required;
    return [{ entry, order, rating, burn, drums: required, blocker }];
  });
}

function watchStrength(project, rating) {
  return rating + (rating > 0 && project.online && project.station.integrity >= 70 ? R.trackingBonus : 0);
}

function settleChallenge(s, project, station, note) {
  const threat = station.threat;
  const responders = [];
  for (const { entry, order, rating, burn, drums, blocker } of guards(s, project)) {
    if (blocker) continue;
    project.stores.fuel -= drums;
    order.reserve += drums * OUTPOST_RULES.fuelPerDrum;
    const main = Math.min(burn, entry.ship.fuel);
    entry.ship.fuel -= main;
    order.reserve -= burn - main;
    responders.push({ entry, rating });
  }
  const hired=supportStrength(s,threat);
  const strength = hired+watchStrength(project, responders.reduce((sum, unit) => sum + unit.rating, 0));
  const held = strength >= threat.strength;
  const names=responders.map(({entry})=>entry.ship.name);
  if(hired)names.push(FACTIONS[threat.support.id].label+' relief');
  const ships=names.join(', ');
  for (const { entry } of responders) {
    serviceExperience(s, s.fleetView(entry), 'guard', held ? 'SUCCESS' : 'FAILURE');
    const damage = entry.ship.applyDamage(held ? s.rng.int(2, 6) : s.rng.int(6, 12));
    Fleet.report(s, entry, `${held ? 'Held the outpost perimeter' : 'Fell back to the station'} against ${threat.rival}. Hull lost ${damage} points.`, false);
  }
  if (held) {
    battleResult(s,threat,true,0);
    station.repelled++;
    threatReport(station, s, `${ships} turned back ${threat.rival}. Watch ${strength} against ${threat.strength}. The station and cargo held.`, note);
  } else {
    station.breaches++;
    const damage = strength ? 18 : 30;
    const lost = Math.min(station.parts, strength ? 6 : 14);
    const supplies = Math.min(project.stores.parts, strength ? 2 : 5);
    station.integrity = Math.max(0, station.integrity - damage);
    station.parts -= lost;
    project.stores.parts -= supplies;
    battleResult(s,threat,false,lost+supplies);
    threatReport(station, s, `${threat.rival} breached the station${ships ? ` despite ${ships}` : ' with no guard ready'}. Integrity fell ${damage} points and ${lost + supplies} parts were lost.` + Planet.delay(project.colony,s.day), note);
  }
  station.threat = null;
  // A failed attack takes longer to replace than a profitable one.
  station.nextWarning = s.day + (held ? R.review.repelled : R.nextWarning)
    + scoutRoll(s,project,R.review.delay);
}

function scoutRoll(s,project,max) {
  let seed=s.rng.seed ^ Math.imul(s.day,0x9e3779b1);
  for(const letter of project.port)seed=Math.imul(seed ^ letter.charCodeAt(0),16777619);
  return new RNG(seed>>>0).int(0,max);
}

// Local opportunists need salvage worth taking. Hostile governments can
// still mount a funded attack for strategic reasons.
function scoutsWithdraw(s,project,strength) {
  const st=project.station;
  if(st.repelled+st.breaches===0)return false;
  if(st.integrity<R.review.minimumHull || st.parts+project.stores.parts<R.review.minimumLoot){
    st.passed++;
    return true;
  }
  const ready=guards(s,project).reduce((n,g)=>n+(g.blocker?0:g.rating),0);
  const defence=watchStrength(project,ready);
  if(defence>=strength && (defence>=strength+12 || scoutRoll(s,project,3)!==0)){
    st.deterred++;
    return true;
  }
  return false;
}

export function advanceStation(s, project, rivals, note) {
  const station = project.station;
  if (!station?.started) return;
  if (!station.opened) {
    if (s.day < station.started + R.days) return;
    station.opened = s.day;
    station.nextBatch = s.day + R.factory.days;
    station.nextWarning = s.day + R.firstWarning;
    note('The orbital station and machine shop opened. Send factory inputs and post an armed watch.');
  }
  Civic.stationWatch(s, project, note);
  if (station.threat && s.day >= station.threat.due) settleChallenge(s, project, station, note);
  if (!station.threat && s.day >= station.nextWarning) {
    const index = (station.repelled + station.breaches + station.passed + station.deterred) % rivals.length;
    const strength = Math.max(28, Math.min(78, 56 - Math.round(systemById[project.port].security / 2) + 5 * index));
    const raid=challenge(s,project);
    if (!raid && scoutsWithdraw(s,project,strength)) {
      station.nextWarning=s.day+R.review.delay;
    } else {
      station.threat = { ...(raid ?? {rival:rivals[index],strength}), due:s.day+R.warningDays };
      if(raid)s.lastMessage=raid.rival+' will reach '+systemById[project.port].short+' on day '+station.threat.due+'. Post guards or negotiate.';
      threatReport(station, s, `${station.threat.rival} challenged the station approach. Estimated arrival day ${station.threat.due} with strength ${station.threat.strength}.${raid?' Negotiate in Regions → Factions or post a guard.':''}`, note);
    }
  }
  if (station.parts) {
    const stored = project.stores.parts + Object.values(project.orders).reduce((sum, order) => sum + order.manifest.parts, inboundTender(project, 'parts'));
    const feed = Math.min(Math.max(0, Math.min(R.stores.parts+(project.colony?COLONY_RULES.orbitBuffer.parts:0),Math.max(plannedFloor(project,'parts'),R.factory.partsFloor + activeInputs(project).parts)) - stored), station.parts);
    project.stores.parts += feed;
    station.parts -= feed;
  }
  if (s.day < station.nextBatch || factoryBlocker(project)) return;
  project.stores.metals -= R.factory.metals;
  project.stores.water -= R.factory.water;
  station.parts += R.factory.parts;
  station.made += R.factory.parts;
  station.nextBatch = s.day + R.factory.days;
}

function guardRepair(s,project,entry,order) {
  const st=project.station, ship=entry.ship, limits=R.workshop;
  if (!st?.opened || !st.workshop || order.stop || order.phase!=='watch' ||
      ship.location!==project.port || ship.travelPlan || ship.yardWork || !ship.captain) return null;
  const plan=Fleet.repairPlan(s,entry,s.fleetView(entry),true);
  if(!plan)return null;
  const floor=Math.max(limits.reserve,exportFloor(project,'parts'));
  const available=Math.max(0,project.stores.parts-floor);
  const spare=available+Math.max(0,st.parts-outputReserve(project,'parts'));
  const points=Math.min(plan.points,limits.batch,spare*limits.pointsPerPart,Math.floor(limits.cap/plan.rate));
  const blocker=!project.online?'Workshop offline. Restore outpost supplies and upkeep.'
    :st.integrity<R.minimumIntegrity?'Repair the station to '+R.minimumIntegrity+'% integrity to reopen the workshop.'
    :!st.staff?'Workshop unstaffed. Restore morale above 30 and hire station workers.'
    :st.threat && st.threat.due<=s.day+1?'Waiting until after the intercept.'
    :!spare?'Needs spare parts above reserves.'
    :!points?'Check ship spending limit and cash reserve.':null;
  return {points,available,keys:plan.keys,cost:plan.rate*points,parts:Math.ceil(points/limits.pointsPerPart),blocker};
}

function serviceGuard(s,project,entry,order){
  const plan=guardRepair(s,project,entry,order);
  if(!plan || plan.blocker)return;
  const st=project.station;
  const fromStock=Math.min(plan.parts,plan.available);
  project.stores.parts-=fromStock;
  st.parts-=plan.parts-fromStock;
  st.guardExpense+=plan.cost;
  st.guardParts+=plan.parts;
  Fleet.operatingSpend(s,entry,plan.cost,'repair');
  s.recordCaptainRepair(plan.cost);
  scheduleRepairs(entry.ship,s.day,plan.points,plan.keys);
  Fleet.report(s,entry,'Station workshop · '+plan.points+' points for '+formatTallies(plan.cost)+' and '+plan.parts+' parts. Back on day '+entry.ship.yardWork.readyDay+'.',false);
}

export function guardFood(s, project, entry, order) {
  if (order.phase !== 'watch' || entry.ship.travelPlan) return;
  const rate = order.rate;
  if (order.stop) return;
  const shortage = project.stores.food < rate || project.stores.water < rate;
  for (const good of ['food', 'water']) project.stores[good] = Math.max(0, project.stores[good] - rate);
  if (shortage) {
    for (const person of entry.crew) {
      person.morale = Math.max(0, person.morale - 2);
      person.fatigue = Math.min(100, person.fatigue + 3);
    }
    if ((s.day - (order.fed ?? 0)) % 4 === 0) Fleet.report(s, entry, 'Station watch is short on rations. The ship is keeping its return stores sealed.', false);
  } else {
    order.fed = s.day;
    serviceGuard(s,project,entry,order);
  }
}

export function stationView(s, project) {
  if (!project.opened) return null;
  const station = project.station;
  if (!station) return { canPlan: true };
  const watch = guards(s, project).map(({ entry, order, rating, blocker, drums }) => ({ id: entry.id, name: entry.ship.name, rating, blocker, drums,
    repair:guardRepair(s,project,entry,order) }));
  return { ...station, payroll: Civic.payroll(project), assembly: R.assembly, days: R.days, manifest: R.construction, buildBlocker: upgradeBlocker(s, project),
    factory: R.factory, factoryBlocker: factoryBlocker(project), repair: R.repair, repairBlocker: station.opened ? repairBlocker(s, project) : null,
    canCollect: accessible(s, project) && Trade.holdFree(s) > 0 && station.parts > outputReserve(project,'parts'),
    cover:coverBids(s,project), hired:supportStrength(s,station.threat),
    workshopLimits:R.workshop, watch, strength: supportStrength(s,station.threat)+watchStrength(project, watch.reduce((total, guard) => total + (guard.blocker ? 0 : guard.rating), 0)) };
}

export function stationProblems(project) {
  const station = project.station;
  if (!station?.opened) return [];
  const sales = Object.values(project.orders).flatMap(({ sale }) => sale && sale.good !== 'ore' ? [sale] : []);
  const escrow = sales.reduce((sum, sale) => sum + sale.value, 0);
  const shipping = sales.reduce((sum, sale) => sum + sale.units, 0);
  return station.parts < 0 || station.parts > R.factory.output || station.integrity < 0 || station.integrity > 100
    || station.parts + station.manual + station.sold + (station.dockSales??0) + (station.machining?.lots??0) + shipping + commerceParts(project) > station.made
    || station.buyer < 0 || station.buyer + station.income + escrow !== R.export.budget
    ? ['Invalid machine shop output, station integrity or export escrow'] : [];
}
