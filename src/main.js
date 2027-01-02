import {fitFrame,provision} from './engine/Provisioning.js';
import {studyCore,hearWitness} from './engine/Derelict.js';
import { deadlineAlert } from './engine/Solvency.js';
// Browser entry point: wires the page to a GameSession. All game rules live in
// src/engine; this file only handles screens, saving, and input.
import { formatTallies } from './currency.js';
import { commandContext, boardingPlan } from './engine/CombatCommand.js';
import GameSession from './engine/GameSession.js';
import RNG, { makeSeed } from './engine/RNG.js';
import { GAME_VERSION, SAVE_KEY, SAVE_VERSION, BOT_SEED } from './constants.js';
import UIController from './ui/UIController.js';
import NewGameUI from './ui/NewGameUI.js';
import AutoplayBot from './testing/AutoplayBot.js';
import { localSaves } from './ui/LocalSaves.js';
import { loadDockDrafts } from './engine/ShipBuilder.js';

const ui = new UIController();
const rootEl = document.getElementById('new-game-root');
const shellEl = document.getElementById('game-shell');
let session = null;
let latestBotReport = null;
let duplicateUiIds = [];
// A random id per open tab, written into each save, so two tabs playing the
// same company notice each other instead of silently overwriting saves.
const TAB_ID = Math.random().toString(36).slice(2);

// ------------------------------------------------------------ persistence

const saves = localSaves(() => window.localStorage, GameSession.fromSave,
  window.location.protocol==='file:' ? {storage:()=>window.sessionStorage,key:SAVE_KEY+'.tab.'+window.location.pathname} : null);
const saveWarning = 'Use Download to keep a portable copy of this career.';

function writeSave() {
  if (!session) return false;
  try {
    saves.write({ ...session.toSave(), tabId: TAB_ID });
    return true;
  } catch (error) {
    ui.setStatus(`Autosave failed. ${error?.name === 'QuotaExceededError' ? 'Browser storage is full.' : 'Browser storage could not be written.'} ${saveWarning}`);
    return false;
  }
}

function downloadJson(json, filename) {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function saveFileName(s) {
  const slug = (s.company?.name ?? 'company').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `tallyspace_${slug || 'company'}_day${s.day}.json`;
}

function pickSaveFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      // A real save is well under 1 MB; refuse anything huge before parsing it.
      if (file && file.size > 5 * 1024 * 1024) { window.alert('That file is too large to be a TallySpace save.'); resolve(null); return; }
      resolve(file ? await file.text() : null);
    });
    input.click();
  });
}

// ------------------------------------------------------------- actions

function render() {
  if (session) ui.render(session);
}

// Every player action goes through here: one status update, one autosave,
// one render.
let captainTimer;
function scheduleCaptain() {
  clearInterval(captainTimer);
  if (!session || document.hidden || session.status === 'won') return;
  const ctx = commandContext(session);
  if (ctx?.mode !== 'watch') return;
  const active = session, round = ctx.contact.round;
  if (ctx.kind === 'boarding' && boardingPlan(active, ctx.id).blocker) return;
  let seconds = ctx.kind === 'boarding' ? 8 : 4;
  const clock = () => {
    const el = document.querySelector('[data-command-clock]');
    if (el) el.textContent = String(seconds);
  };
  clock();
  captainTimer = setInterval(() => {
    const next = !document.hidden && session === active && commandContext(active);
    if (next?.mode !== 'watch' || next.contact !== ctx.contact || next.contact.round !== round) {
      clearInterval(captainTimer);
      return;
    }
    seconds--;
    clock();
    if (seconds <= 0) {
      clearInterval(captainTimer);
      commit(active.captainStep(ctx.id));
    }
  }, 1000);
}
document.addEventListener('visibilitychange', scheduleCaptain);

function commit(result) {
  const resolved = session.status !== 'won' && session.runInstant();
  if (resolved?.message || result?.message) ui.setStatus(resolved?.message || result.message);
  writeSave();
  render();
  if(result?.objection)ui.dispatch('hq-personnel','crew-requests');
  scheduleCaptain();
}

function reviewCutter(id) {
  session.lastEventResult = null;
  ui.showTab('headquarters');
  commit();
  const card = document.querySelector(`#hq-crew-emergencies [data-cutter-id="${Number(id)}"]`);
  for (let el = card?.closest('details'); el; el = el.parentElement.closest('details')) el.open = true;
  card?.scrollIntoView({ block: 'start' });
}

function manualCombat(action) {
  if (session.pendingCombat) session.pendingCombat.control = 'manual';
  commit(action());
}

// Advances up to `count` days, stopping early whenever something needs the
// player: an event, a docking, a contract result, a warning, or game end.
function advance(count) {
  const start = session.day;
  const cash = session.company.cash;
  session.lastMessage = '';
  for (let i = 0; i < count; i += 1) {
    if (!session.canAdvance()) break;
    const copies=session.watch.stats.copies;
    const wasMoving = Boolean(session.ship.travelPlan);
    session.advanceDay();
    if (copies!==session.watch.stats.copies || session.comms.witness || session.pendingEvent || session.pendingFleetCall || session.pendingReport || !session.canAdvance()) break;
    session.lastMessage ||= deadlineAlert(session) || '';
    if (session.lastMessage) break;
    if (wasMoving && !session.ship.travelPlan) break;
    if (cash >= 0 && session.company.cash < 0) { session.lastMessage = 'Cash went negative: stopping so you can react.'; break; }
  }
  const days = session.day - start;
  let message = session.lastMessage;
  if (session.pendingCombat) message = `Fight: ${session.pendingCombat.name}. Your call, Captain.`;
  else if (session.opportunity) message = `${session.opportunity.title}. Review it or keep going.`;
  else if (session.pendingEvent) message = `${session.pendingEvent.title}: your call, Captain.`;
  else if (session.pendingFleetCall) message = `Radio call from the ${session.pendingFleetCall.ship}: ${session.pendingFleetCall.title}.`;
  else if (!message && !session.ship.travelPlan) {
    const location = session.currentSystem;
    message = location.wild ? `Holding at ${location.name}.` : `Docked at ${location.name}. ${session.contractBoard.contracts.length} contract(s) on the board.`;
  }
  commit({ message: `${days ? `Day ${session.day}. ` : ''}${message}`.trim() });
}

const handlers = {
  render: () => render(),
  // Saving a design must not resolve an event, roll the RNG or start work.
  'dock-drafts': drafts => {
    session.dockDrafts = loadDockDrafts(drafts);
    writeSave();
    render();
  },
  'recovery-office': () => {
    ui.recoveryOpen = !ui.recoveryOpen;
    render();
    document.getElementById('game-shell').scrollIntoView({block:'start'});
  },
  'career-action': arg => {
    const [action, id] = arg.split('|');
    commit(session.careerAction(action,action==='hire' ? decodeURIComponent(id) : id));
  },
  'advance-1': () => advance(1),
  'watch-order': arg => commit(session.setWatchOrder(...arg.split('|'))),
  'resume-watch': () => commit(session.resumeWatch()),
  'work-watch': role => commit(session.runSchedule(session.watchOrders.days, role)),
  'advance-schedule': () => commit(session.runSchedule(Number(document.getElementById('schedule-days').value))),
  'campaign-pace': () => commit(session.adoptLongCampaign()),
  'advance-10': () => {
    const outlook = session.getCashProjection(10);
    const shortfall = outlook.rows.find(({ loan, cash }) => loan > 0 && cash < 0);
    if (!shortfall && session.derelict && !session.ship.travelPlan && outlook.earliestGap
      && !window.confirm(`At current costs you run short of cash by day ${outlook.earliestGap}. Unpaid crew may leave. Advance anyway?`)) return;
    const deferral = session.getLoanDeferral();
    const option = deferral && !deferral.blocker ? ' A one-week deferral is available under Finances.' : '';
    if (shortfall && !window.confirm(`The cash outlook is short for the ${formatTallies(shortfall.loan)} loan payment on day ${shortfall.day}.${option} Advance anyway?`)) return;
    advance(10);
  },
  hire: (i) => commit(session.hireCrew(Number(i))),
  robotics: (arg) => commit(session.roboticsAction(...arg.split('|'))),
  'first-contact': (action) => commit(session.contactAction(action)),
  'intelligence-action': (action) => commit(session.intelligenceAction(action)),
  'demand-pass': (id) => commit(session.passDemandTender(id)),
  'arclight-trial': () => commit(session.requestArclightTrial()),
  'direct-negotiate': (arg) => {
    const [id, opened, ask] = arg.split('|');
    commit(session.negotiateDirect(id, Number(opened), ask));
  },
  'direct-pass': (arg) => {
    const [id, opened] = arg.split('|');
    commit(session.passDemandTender(id, Number(opened)));
  },
  'direct-depart': (arg) => {
    const [id, support] = arg.split('|');
    const result = session.acceptContract(id, support, true);
    if (result.ok) ui.showTab('bridge');
    commit(result);
  },
  'demand-assign': (arg) => commit(session.assignDemandRoute(...String(arg).split('|'))),
  'demand-bid': (arg) => commit(session.bidDemandRoute(...String(arg).split('|'))),
  'prize-action': (arg) => commit(session.recoverPrize(...String(arg).split('|'))),
  'tug-dispatch': (arg) => {
    const [tug, cover, job] = String(arg).split(';');
    commit(session.dispatchTug(job, tug, cover));
  },
  'tug-action': (arg) => commit(session.tugAction(...String(arg).split(';'))),
  'salvage-survey': (arg) => commit(session.startSalvageSearch(...String(arg).split('|'))),
  'salvage-survey-recall': (id) => commit(session.recallSalvageSearch(id)),
  'configure-salvage-desk': (form) => commit(session.configureSalvageDesk(form)),
  'pause-salvage-desk': () => commit(session.pauseSalvageDesk()),
  'crew-emergency': (arg) => commit(session.crewDisasterAction(...String(arg).split('|'))),
  'transport-prize': ({mode,port,crew}) => {
    const result=session.takeTransport(mode,port,crew);
    if(result.ok)session.lastEventResult=null;
    commit(result);
  },
  'aim-contact': key => commit(session.aimContact(key)),
  'board-convoy': ({ team, mode }) => commit(session.boardConvoy(team,mode)),
  'board-cutter': ({ id, team, mode }) => commit(session.crewDisasterAction('board-cutter', id, { team, mode })),
  'field-kit': (arg) => {
    const [action, id, roster, index] = arg.split('|');
    const opened = [...document.querySelectorAll('[data-field-open][open]')].map(el => el.id);
    const source = document.activeElement?.closest('[data-field-open]');
    const offset = source?.getBoundingClientRect().top;
    commit(session.fieldAction(action, id, roster, index == null ? 0 : Number(index)));
    for (const key of opened) {
      const panel = document.getElementById(key);
      if (panel) panel.open = true;
    }
    const active = source && document.getElementById(source.id);
    if (active) {
      const control = [...active.querySelectorAll('button:enabled')].find(b=>b.dataset.arg===arg);
      (control ?? active.querySelector('summary'))?.focus({preventScroll:true});
      window.scrollBy(0, active.getBoundingClientRect().top - offset);
    }
  },
  'boarding-gear': (item) => commit(session.buyBoardingGear(item)),
  'tow-support': (arg) => commit(session.towSupportAction(...String(arg).split('|'))),
  'salvage-sell': (id) => {
    const entry = session.getFleetShip(id);
    if (!entry?.ship.salvageAccount || entry.crew.length) return commit(session.say('Use HQ to review a crewed hull sale.', false));
    commit(session.sellFleetShip(id, { retain: [] }));
  },
  'demand-counter': (id) => commit(session.counterDemandBid(id)),
  'demand-take': (arg) => {
    const [id, support] = String(arg).split('|');
    const result = session.acceptContract(id, support);
    if (result.ok) ui.showTab('bridge');
    commit(result);
  },
  'robotics-sell': (id) => {
    const unit = session.getRoboticsView().units.find((item) => item.id === id);
    if (unit?.sale != null && window.confirm(`Sell ${unit.name} for ${formatTallies(unit.sale)}?`)) {
      commit(session.roboticsAction('sell', id));
    }
  },
  captain: (i) => commit(session.assignCaptain(Number(i))),
  'flagship-deputy': (i) => commit(session.nameFlagshipDeputy(Number(i))),
  'raise-yes': (i) => commit(session.answerRaise(Number(i), true)),
  'settle-patrol': () => commit(session.settleWithPatrol()),
  'derelict-parts': (k) => commit(session.buyDerelictParts(k)),
  'derelict-hire': (i) => commit(session.hireToParty(Number(i))),
  'derelict-send': (i) => commit(session.sendToParty(Number(i))),
  'derelict-bring': (i) => commit(session.bringAboard(Number(i))),
  'derelict-release': (i) => commit(session.releaseFromParty(Number(i))),
  'derelict-sell': (k) => commit(session.sellDerelictSalvage(k)),
  'survey-match': key => commit(session.surveyCharter('player',key)),
  'survey-pass': key => commit(session.surveyCharter('outside',key)),
  'charter-deliver': key => commit(session.surveyCharter('file',key)),
  'search-evacuation': key => commit(session.inspectEvacuation(key)),
  'treaty-patrol': id => commit(session.sponsorPatrol(id)),
  'treaty-supply': id => commit(session.supplyTreaty(id)),
  'sell-survey-open': key => commit(session.sellSurvey(key,'open')),
  'sell-survey-sealed': key => commit(session.sellSurvey(key,'sealed')),
  'derelict-rescue': () => commit(session.rescueDerelict(document.getElementById('first-registry')?.value)),
  'hear-witness':()=>commit(hearWitness(session)),
  'study-core': () => commit(studyCore(session)),
  'mubb-frame':arg=>{const [i,key]=arg.split('|');commit(fitFrame(session,Number(i),key));},
  'personal-kit': i=>commit(provision(session,Number(i),'kit')),
  'personal-food': i=>commit(provision(session,Number(i),'food')),
  'derelict-computer': () => commit(session.restoreDerelictComputer()),
  'derelict-strip': () => {
    if (window.confirm('Give up on her? You strip what\'s worth taking and sell it. There\'s no going back.')) commit(session.stripDerelict());
  },
  'raise-no': (i) => commit(session.answerRaise(Number(i), false)),
  'pay-scales': (rates) => commit(session.setCompanyPayScales(rates)),
  'crew-pay': (input) => {
    const [id, index, decision] = typeof input === 'string' ? input.split('|') : input.args;
    commit(session.crewPayDecision(id, index, decision, typeof input === 'string' ? null : input.amount));
  },
  'crew-care': (arg) => { const [roster, index] = String(arg).split('|'); commit(session.crewCare(roster, index)); },
  'fill-watch': id=>commit(session.fillWatch(id)),
  'academy-study': arg=>commit(session.academyAction(...arg.split('|'))),
  'crew-training': (arg) => { const [roster, index, action] = String(arg).split('|'); commit(session.crewTraining(roster, index, action)); },
  'crew-mentor': (arg) => { const [roster, teacher, student] = String(arg).split('|'); commit(session.setCrewMentor(roster, teacher, student)); },
  'set-post': (arg) => { const [i, post] = String(arg).split('|'); commit(session.setPost(Number(i), post || null)); },
  'fleet-post': (arg) => { const [id, i, post] = String(arg).split('|'); commit(session.setFleetPost(id, i, post || null)); },
  dismiss: (i) => {
    const c = session.company.crew[Number(i)];
    if (c && window.confirm(`Let ${c.name} go? Severance is ${formatTallies((session.crewDailyPay(c) * session.severanceDays(c)))} and the crew won't like it.`)) commit(session.dismissCrew(Number(i)));
  },
  rest: () => commit(session.restCrew()),
  refuel: () => commit(session.refuel()),
  'buy-fuel-units': (amount) => commit(session.refuel(Number(amount))),
  'buy-licence': () => commit(session.buyGateLicence()),
  repair: (scope) => commit(session.repairShip(scope)),
  'set-mode': (mode) => commit(session.setShipMode(mode)),
  travel: (id) => { ui.mapSelection = null; commit(session.travel(id)); },
  'set-course': (id) => {
    const topUp = document.getElementById('course-topup')?.checked !== false;
    ui.mapSelection = null;
    commit(session.setCourse(id, { topUp }));
  },
  'cancel-course': () => commit(session.cancelCourse()),
  'chain-pass': (id) => commit(session.passSupplyChain(id)),
  'ore-route-assign': (id) => commit(session.setCinderOreRoute(id, true)),
  'ore-route-release': (id) => commit(session.setCinderOreRoute(id, false)),
  'cabin-action': ({choice,key}) => commit(session.cabinAction(choice,key)),
  'dispatch-choice': ({choice,key}) => commit(session.dispatchAction(choice,key)),
  'fleet-command': (input) => {
    const [command, ...args] = typeof input === 'string' ? input.split('|') : [input.command, ...input.args];
    commit(session.fleetCommandAction(command, ...args));
  },
  'chain-assign': (arg) => {
    const [id, entryId] = arg.split('|');
    commit(session.assignSupplyChain(id, entryId));
  },
  'command-order': ({ key, value }) => commit(session.setCommandOrder(key, value)),
  'review-cutter': reviewCutter,
  'contact-control': arg => {
    const [mode, caseId] = arg.split('|');
    if (mode === 'step') return commit(session.captainStep());
    const result = session.takeCommand(mode, caseId || undefined);
    if (result.ok && caseId && mode === 'manual') return reviewCutter(caseId);
    commit(result);
  },
  'plot-order': args => commit(session.plotBattle(...args)),
  combat: (tactic) => manualCombat(() => session.combatRound(tactic)),
  'flight-restock': (id) => commit(session.restockFlightEquipment(id)),
  'combat-sortie': (arg) => manualCombat(() => session.launchCombatSortie(...arg.split('|'))),
  'combat-recall': (arg) => manualCombat(() => session.recallCombatSortie(...arg.split('|'))),
  'battle-order': ({ id, order, target }) => manualCombat(() => session.setBattleOrder(id, order, target)),
  'ship-watch': input => commit(session.watchAction(...input.split('|'))),
  'fleet-deck': (input) => {
    const [carrier, command, ...args] = typeof input === 'string' ? input.split('|') : [input.carrier, input.command, ...input.args];
    commit(session.fleetDeckAction(carrier, command, ...args));
  },
  'gull-scout': (index) => commit(session.scoutCourse(Number(index))),
  'sell-deck-craft': (input) => {
    const [id, carrier = 'flagship'] = input.split('|');
    const craft = session.getFlightDeckView(carrier)?.craft.find((item) => item.id === id);
    if (craft?.sale != null && window.confirm(`Sell ${craft.name} and free its rack for ${formatTallies(craft.sale)}?`)) {
      commit(carrier === 'flagship' ? session.fleetCommandAction('sell-craft', id) : session.fleetDeckAction(carrier, 'sell-craft', id));
    }
  },
  'deep-survey': (token) => commit(session.deepSurvey(...token.split('|'))),
  'body-flight': (token) => commit(session.surveyBody(...token.split('|'))),
  'survey-sweep': (id) => commit(session.sweepSurvey(id)),
  'survey-probe': (id) => commit(session.sweepSurvey(id, true)),
  'long-road': (arg) => { const [action, value] = String(arg).split('|'); commit(session.longRoadAction(action, value)); },
  'survey-file': (id) => commit(session.fileSurveyChart(id)),
  'territory-expedition': (action) => commit(session.territoryAction(action)),
  'frontier-outpost': (arg) => {
    const [action, value] = String(arg).split('|');
    commit(session.outpostAction(action, value));
  },
  'mill-freight': (arg) => {
    const [mill,from,to,units,mode]=String(arg).split('|');
    commit(session.frontierFreightAction('post',{mill,from,to,units,good:'metals',returnEnabled:mode==='return'}));
  },
  'frontier-freight-post': (payload) => commit(session.frontierFreightAction('post', payload)),
  'colony-supply-save': (payload) => commit(session.colonySupplyAction('save', payload)),
  'hq-colony-operations': (port) => {
    const result = session.outpostAction('select', port);
    if (result.ok) ui.showTab('bridge');
    commit(result);
  },
  'colony-supply-budget': (payload) => commit(session.colonySupplyAction('budget', payload)),
  'colony-supply': (arg) => {
    const [action, id] = String(arg).split('|');
    commit(session.colonySupplyAction(action, { id }));
  },
  'frontier-freight': (arg) => {
    const [action, id, carrier] = String(arg).split('|');
    commit(session.frontierFreightAction(action, { id, carrier, amount: id }));
  },
  'chart-pin': (id) => commit(session.toggleMapPin(id)),
  approach: (arg) => { const [i, a] = String(arg).split('|'); commit(session.setApproach(Number(i), a)); },
  accept: (arg) => {
    const [id, encodedLead] = String(arg).split('|');
    const jobLead = encodedLead ? decodeURIComponent(encodedLead) : null;
    const chainOffer = id.startsWith('CB-') ? session.getSupplyChainView().offer?.contract : null;
    const contract = chainOffer?.id === id ? chainOffer : session.findPostedContract(id);
    const chance = contract ? session.getSuccessChance(jobLead ? { ...contract, jobLead } : contract) : 100;
    if (chance < 50 && !window.confirm(`Only a ${chance}% chance of success. A failure ${id.startsWith('MP-')?'loses this batch with no payment':'pays just the deposit'} and can damage the ship. Accept anyway?`)) return;
    const r = session.acceptContract(id, null, false, jobLead);
    if (r.ok) ui.showTab('bridge');
    commit(r);
  },
  'buy-module': (id) => commit(session.buyModule(id)),
  'fleet-module': (arg) => {
    const [action, entryId, id] = String(arg).split('|');
    if (action === 'sell' && !window.confirm('Remove this fitting and sell it to the yard?')) return;
    commit(session.fleetModuleAction(action, entryId, id));
  },
  'processor': arg => commit(session.processingAction(...arg.split('|'))),
  'accord-duty': arg=>{
    const [op,id,key]=String(arg).split('|');
    if(['move','book','stay','withdraw','switch','release','relief','reliefWork','hireCover','cancelCover','overhaul'].includes(op))return commit(session.accordDuty(op,id,{key}));
    const field=name=>document.getElementById('duty-'+name);
    const values={
      limit:field('limit').valueAsNumber,repairs:field('repairs').valueAsNumber,
      floor:field('floor').valueAsNumber,threshold:Number(field('threshold').value),
      hireOnJob:field('hireOnJob').checked,hiring:field('hiring').valueAsNumber,pairMode:field('pairMode').value,
      moveAfter:Number(field('moveAfter').value),moveCap:field('moveCap').valueAsNumber,
      topUp:field('topUp')?.checked===true,depots:field('depots').checked,dayFloor:field('dayFloor').valueAsNumber,payback:Number(field('payback').value),
      flexReturn:field('search')?.value==='flex',secure:['secure','flex'].includes(field('search')?.value),search:field('search')?.value!=='no',extra:field('extra')?.checked===true,
      fallback:field('fallback').value,minimum:field('minimum').valueAsNumber,
      odds:field('odds').valueAsNumber,emptySafe:field('emptySafe').checked,civilian:field('civilian').checked
    };
    return commit(session.accordDuty(op,id,values));
  },
  'accord': arg=>commit(session.accordAction(...String(arg).split('|'))),
  'diplomacy': arg=>commit(session.diplomacyAction(...String(arg).split('|'))),
  'street-order': arg=>commit(session.streetAction(...String(arg).split('|'))),
  'ring-order': arg=>commit(session.ringAction(...String(arg).split('|'))),
  'broker-order': arg=>commit(session.brokerAction(...String(arg).split('|'))),
  'trade-buy': (arg) => {
    const [good, qty] = String(arg).split('|');
    commit(session.buyGoods(good, qty === 'max' ? 'max' : Number(qty)));
  },
  'trade-sell': (arg) => {
    const [good, qty] = String(arg).split('|');
    commit(session.sellGoods(good, qty === 'all' || qty === 'max' ? qty : Number(qty)));
  },
  'sell-module': (id) => {
    if (window.confirm('Remove this module and sell it at the yard’s trade-in price?')) commit(session.sellModule(id));
  },
  'buy-ship': (arg) => {
    const [id, how] = String(arg).split('|');
    const listing = session.getShipMarket().find((l) => l.id === id);
    if (listing && window.confirm(`Buy the ${listing.name} for ${formatTallies(listing.price)} and trade in the ${session.ship.name}? ${how === 'cash' ? 'You pay cash.' : 'The Forge finances the rest.'}`)) commit(session.buyUsedShip(id, how !== 'cash'));
  },
  'yard-refit': (arg) => commit(session.refitShip(...String(arg).split('|'))),
  'design-office': ({ port, input }) => commit(session.designOfficeAction(port, input)),
  'order-ship': ({ design, name }) => commit(session.orderShip(design, name)),
  'cancel-order': () => {
    if (window.confirm('Cancel the build? The yard keeps half the deposit.')) commit(session.cancelShipOrder());
  },
  'take-delivery': (arg) => {
    const how = String(arg).split('|')[1];
    if (window.confirm(`Take delivery and trade in the ${session.ship.name}? ${how === 'cash' ? 'You pay the balance in cash.' : 'The Forge finances the balance.'}`)) commit(session.takeDelivery(how !== 'cash'));
  },
  'staff-specialist': (arg) => commit(session.buySpecialist(String(arg))),
  'fleet-buy': (arg) => {
    const [id, how] = String(arg).split('|');
    const listing = session.getShipMarket().find((l) => l.id === id);
    if (listing && window.confirm(`Add the ${listing.name} to your fleet for ${formatTallies(listing.price)}? You keep the ${session.ship.name}. ${how === 'cash' ? 'You pay cash.' : 'The balance goes on your Forge loan.'}`)) commit(session.buyUsedForFleet(id, how !== 'cash'));
  },
  'fleet-delivery': (arg) => {
    const how = String(arg).split('|')[1];
    if (window.confirm(`Take delivery and add her to your fleet? You keep the ${session.ship.name}. ${how === 'cash' ? 'You pay the balance in cash.' : 'The balance goes on your Forge loan.'}`)) commit(session.takeDeliveryToFleet(how !== 'cash'));
  },
  'fleet-order': (arg) => {
    const [id, field, value] = String(arg).split('|');
    commit(session.setFleetOrder(id, field, field==='minimumNet' ? Number(value) : value));
  },
  'fleet-hold': (arg) => {
    const [id, value] = String(arg).split('|');
    commit(session.setFleetOrder(id, 'hold', value));
  },
  'fleet-captain': (arg) => { const [id, i] = String(arg).split('|'); commit(session.appointFleetCaptain(id, i)); },
  mining: (arg) => { const [action, id, value] = String(arg).split('|'); commit(session.miningAction(action, id, value)); },
  'route-captain': (arg) => { const [id, ...name] = String(arg).split('|'); commit(session.appointRouteCaptain(id, name.join('|'))); },
  'service-bid': (arg) => {
    const [id, terms] = String(arg).split('|');
    commit(session.bidForService(id, terms));
  },
  'service-reassign': (id) => commit(session.reassignService(id)),
  'service-cover': () => commit(session.reserveServiceCover()),
  'service-renewal': (days) => commit(session.setServiceRenewal(Number(days))),
  'copperhead-dispatch': () => {
    const result = session.readCopperheadDispatch();
    if (result.ok) ui.reviewedOpportunity = session.pendingEvent;
    commit(result);
  },
  'power-order': arg => commit(session.industrialAction(...String(arg).split('|'))),
  'copperhead-aid': () => commit(session.forwardCopperheadAid()),
  'withdraw-crisis': (id) => commit(session.withdrawCrisisSupport(id)),
  'service-withdraw': () => commit(session.withdrawService()),
  'fleet-transfer-in': (arg) => { const [id, i] = String(arg).split('|'); commit(session.transferToFleet(id, i)); },
  'fleet-transfer-out': (arg) => { const [id, i] = String(arg).split('|'); commit(session.transferToFlagship(id, i)); },
  'fleet-transfer-between': ({ from, to, index }) => commit(session.transferCrew(from, to, index)),
  'family-hire': offer => {
    const result=session.recruitFamily(offer);
    commit(result);
    return result;
  },
  forge: ({key,choice})=>{
    const result=session.forgeAction(choice,key);
    if(result.ok&&choice==='bid')ui.showTab('bridge');
    commit(result);
  },
  'crew-request': ({key,choice})=>commit(session.answerRequest(key,choice)),
  'leave-pickup': ({key,choice})=>commit(session.collectCrew(key,choice)),
  employment: ({action,offer}) => {
    const {id,index,wage,years,release}=offer;
    const result=action==='poach-staff'?session.poachStaff(offer):session.offerSalary(id,index,wage,years,release);
    commit(result);
    return result;
  },
  'crew-hiring-board': ({ id, target }) => commit(session.hireFromBoard(id, target)),
  'board': input => { const [op,...rest]=input.split('|'); commit(session.boardAction(op,rest.join('|'))); },
  'legacy': input => commit(session.familyAction(...input.split('|'))),
  'rehire-crew': ({ id, target }) => commit(session.rehireCrew(id, target)),
  'lease-company-office': (port) => commit(session.leaseCompanyOffice(port)),
  'close-company-office': () => commit(session.closeCompanyOffice()),
  'office-instructor': (name) => commit(session.setOfficeInstructor(name)),
  'hire-office-staff': (index) => commit(session.hireOfficeStaff(index)),
  'office-desk': (arg) => {
    const [operation, key, value = ''] = String(arg).split('|');
    if (operation) commit(session.officeDeskAction(operation, key, decodeURIComponent(value)));
  },
  'company-development': (arg) => { const [action, value] = String(arg).split('|'); commit(session.developmentAction(action, value)); },
  'move-office-into-station': () => commit(session.moveOfficeIntoStation()),
  'cash-reserve': (days) => commit(session.setCashReserveDays(days)),
  'office-transfer': ({ from, to, index }) => commit(session.transferCrew(from, to, index)),
  'fleet-hire': (arg) => { const [id, i] = String(arg).split('|'); commit(session.hireToFleet(id, i)); },
  'freight-circuit': (arg) => {
    const [id, target] = String(arg).split('|');
    commit(session.bookFreightCircuit(id, target));
  },
  'wreck-recover': (arg) => {
    const [id, kind] = String(arg).split('|');
    commit(session.recoverWreck(Number(id), kind));
  },
  'outlaw-post': (input) => commit(session.postOrder(input)),
  'pay-raid-warrant': (region) => commit(session.payRaidWarrant(region)),
  'pirate-watch': (arg) => {
    const [route, group, policy] = String(arg).split('|');
    commit(session.setPirateProtection(route, group, policy));
  },
  'pirate-patrol': ({ base, group, policy, lanes }) => commit(session.startProtectionPatrol(base, group, policy, lanes)),
  'hq-confirm-sale': ({ id, retain, dismantle }) => commit(session.sellFleetShip(id, { retain, dismantle })),
  'hull-service': (arg) => {
    const [id, action] = arg.split('|');
    commit(session.serviceHull(id, action));
  },
  'rename-crew': ({ roster, index, name }) => commit(session.renameCrew(roster, index, name)),
  'ship-record': ({ id, ...details }) => commit(session.editShipRecord(id, details)),
  'pay-loan': (amount) => commit(session.payLoanExtra(Number(amount))),
  'defer-loan-payment': () => commit(session.deferLoanPayment()),
  'pursuit-action': (action) => commit(session.respondToPursuit(action)),
  'debt-action': (arg) => {
    const [action, id, replacement] = String(arg).split('|');
    commit(session.debtAction(action, id, replacement));
  },
  'crew-review': ({ ship, name, job, response }) => commit(session.reviewCrewJob(ship, name, job, response)),
  'event-choice': (i) => commit(session.chooseEventOption(Number(i))),
  'pass-opportunity': () => commit(session.passOpportunity()),
  'abandon-contract': () => commit(session.abandonContract()),
  'fleet-call-choice': (i) => commit(session.chooseFleetCallOption(Number(i))),
  'delegate-fleet-call': () => commit(session.delegateFleetCall()),
  'dismiss-result': () => { session.lastEventResult = null; commit(); },
  'dismiss-report': () => commit(session.dismissReport()),
  'free-play': () => commit(session.continueFreePlay()),
  'close-modal': () => { ui.endModalClosed = true; render(); },
  save: () => { if (writeSave()) ui.setStatus(`Game saved (day ${session.day}). The game also autosaves after every action.`); },
  download: () => {
    downloadJson(JSON.stringify(session.toSave(), null, 2), saveFileName(session));
    ui.setStatus('Save file downloaded. Use Import to load it on any device.');
  },
  import: () => importSave(),
  'new-game': () => requestNewGame(),
  'export-report': () => {
    downloadJson(JSON.stringify(session.exportReport(), null, 2), 'tallyspace_report.json');
    ui.setStatus('Game report exported to tallyspace_report.json.');
  },
  bot: (days) => runBot(Number(days)),
  'bot-export': () => {
    if (!latestBotReport) return ui.setStatus('Run the bot first.');
    downloadJson(JSON.stringify(latestBotReport, null, 2), 'tallyspace_bot_report.json');
    return ui.setStatus('Bot report exported.');
  }
};

function onAction(action, arg) {
  if (!session && action !== 'import') return;
  return handlers[action]?.(arg);
}

async function importSave() {
  const text = await pickSaveFile();
  if (!text) return;
  try {
    const loaded = GameSession.fromSave(JSON.parse(text));
    if (session && session.status !== 'lost' && !window.confirm(`Replace your current game (day ${session.day}) with the imported save (day ${loaded.day})? Download your current game first if you want to keep it.`)) return;
    startSession(loaded, `Imported save: day ${loaded.day}.${repairNote(loaded)}`);
  } catch (error) {
    ui.setStatus(`Import failed: ${error.message}`);
    window.alert(`Could not import that file:\n${error.message}`);
  }
}

function repairNote(loaded) {
  return loaded.saveRepairs?.length ? ` Repaired: ${loaded.saveRepairs.join(', ')}.` : '';
}

function requestNewGame() {
  const over = session?.status === 'lost';
  if (!over && !window.confirm('Start a new game? Your current company will be deleted. (Use Download first if you want to keep it.)')) return;
  resetGame();
}

function resetGame() {
  let notice = '';
  try { saves.clear(); } catch { notice = 'Browser storage could not be cleared. An earlier career may still appear on reload.'; }
  session = null;
  showNewGame(notice);
}

// The bot plays a copy of the current game; your game is untouched.
function runBot(days) {
  const bot = new AutoplayBot({ snapshot: session.toSave(), seed: BOT_SEED, uniqueUiIds: duplicateUiIds });
  latestBotReport = bot.run(days);
  ui.setBotReport(latestBotReport);
  ui.setStatus(`Bot simulated ${latestBotReport.daysCompleted}/${days} days on a copy of your game: ${latestBotReport.stopReason}.`);
}

// ---------------------------------------------------------------- screens

function startSession(newSession, message) {
  session = newSession;
  ui.endModalClosed = false;
  ui.mapSelection = null;
  ui.mapRegion = null;
  ui.mapDispatch = '';
  ui.mapArrivalOrder = 'hold';
  ui.mapOverview = false;
  rootEl.hidden = true;
  shellEl.hidden = false;
  ui.setTitle(session.company.name);
  ui.showTab('bridge');
  commit({ message });
  window.scrollTo(0, 0);
}

function showNewGame(notice = '') {
  rootEl.hidden = false;
  shellEl.hidden = true;
  document.getElementById('modal-root').hidden = true;
  document.title = 'TallySpace';
  const rng = new RNG(makeSeed());
  new NewGameUI({
    rootEl,
    notice,
    onImport: importSave,
    onStart: (setup) => {
      const created = GameSession.newGame({ rng, setup });
      startSession(created, `${created.derelictDaysLeft} days until her orbit decays. Buy parts and hire a work party at Hollow Drift. Open the Derelict tab to check what she needs.`);
    }
  }).mount();
  window.scrollTo(0, 0);
}

function showContinue({ save, session: loaded, recovered, tabRestored }) {
  const info = GameSession.describeSave(save);
  rootEl.hidden = false;
  shellEl.hidden = true;
  ui.renderContinueScreen(rootEl, info, {
    notice: tabRestored ? 'Recovered the latest offline save from this tab. Continue and use Download to keep a portable backup.' : recovered ? 'The latest autosave could not be loaded. Continue from this earlier save.' : '',
    onContinue: () => {
      const greeting = recovered ? 'Earlier save restored.'
        : save.saveVersion !== SAVE_VERSION ? `Save upgraded to ${GAME_VERSION}.` : 'Welcome back.';
      startSession(loaded, `${greeting} Resumed day ${loaded.day}.${repairNote(loaded)}`);
    },
    onNewGame: () => {
      if (!window.confirm('Delete this saved company and start over?')) return;
      resetGame();
    },
    onDownload: () => downloadJson(JSON.stringify(save, null, 2), `tallyspace_save_day${save.day}.json`)
  });
}

function showLoadError() {
  rootEl.hidden = false;
  shellEl.hidden = true;
  ui.renderLoadError(rootEl, 'No readable local save was found. You can import a downloaded copy.', {
    onNewGame: resetGame,
    onImport: importSave
  });
}

function validateUniqueIds() {
  const counts = {};
  document.querySelectorAll('[id]').forEach((el) => { counts[el.id] = (counts[el.id] ?? 0) + 1; });
  duplicateUiIds = Object.entries(counts).filter(([, n]) => n > 1).map(([id]) => id);
  if (duplicateUiIds.length) console.warn('Duplicate IDs detected:', duplicateUiIds);
}

function bootstrap() {
  ui.setBuild(GAME_VERSION);
  ui.bind(onAction);
  validateUniqueIds();
  // Another tab saved over this game: stop autosaving here so the two don't
  // keep overwriting each other.
  window.addEventListener('storage', (e) => {
    if (e.key === SAVE_KEY || e.key === null) saves.forgetTab();
    if (e.key !== SAVE_KEY || !session || !e.newValue) return;
    try {
      if (JSON.parse(e.newValue).tabId === TAB_ID) return;
    } catch { return; }
    session = null;
    rootEl.hidden = false;
    shellEl.hidden = true;
    document.getElementById('modal-root').hidden = true;
    ui.renderNotice(rootEl, 'Opened in another tab', 'This company is being played in another tab or window, which just saved. This tab has stopped autosaving so the two games don\'t overwrite each other.', 'Reload to continue from the latest save', () => window.location.reload());
  });

  const local = saves.read();
  if (local.save) showContinue(local);
  else if (local.corrupt) showLoadError();
  else showNewGame(local.unavailable ? `Browser storage is unavailable. ${saveWarning}` : '');
}

bootstrap();
