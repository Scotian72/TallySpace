import {flora as nativeFlora} from '../data/flora.js';
import {ACCORDS as accordLines} from '../data/accords.js';
import {COMPANY_BY_ID as accordFirms} from '../data/companies.js';
import {view as pactView} from '../engine/Diplomacy.js';
import {holdFree} from '../engine/Trade.js';
import {view as operationsView} from '../engine/FieldOps.js';
import { listings as mailListings } from '../engine/PostOffice.js';
import { familyCandidate } from '../engine/CrewLife.js';
import { view as forgeView } from '../engine/Forge.js';
import { queue as requests } from '../engine/CrewRequests.js';
import { negotiations, payReview, minimum } from '../engine/Employment.js';
import { MILL } from '../data/resourcePlan.js';
import GameSession from '../engine/GameSession.js';
import { safetyView } from '../engine/CrewSafety.js';
import { estimateOptionValue } from '../engine/EventDirector.js';
import { systemById } from '../data/systems.js';
import { UNCHARTED_BY_REGION } from '../data/uncharted.js';
import { MODULES } from '../data/rules.js';
import { RECOVERY_PORTS, SHADOW_PORTS } from '../data/debtRecovery.js';
import { SHIP_CLASSES } from '../data/shipyard.js';
import { designStats } from '../engine/ShipBuilder.js';

// Upgrade path in free play: the next frame size up.
const UPGRADE_CLASS = { light: 'concord', medium: 'mule', heavy: 'leviathan' };
const FRAME_OF_TEMPLATE = { 'old-cutter': 'light', 'old-corvette': 'medium', 'old-freighter': 'heavy', skiff: 'light', petrel: 'medium' };
import { runInvariantChecks } from './InvariantChecker.js';
import { POSTS, POST_IDS } from '../data/officers.js';
import { trainingView, availableCommandReview, commandReadiness } from '../engine/CrewCareer.js';
import { careQuote } from '../engine/PortCare.js';
import { createBotReport, finalizeBotReport } from './BotReport.js';
import * as Derelict from '../engine/Derelict.js';
import * as Course from '../engine/Course.js';
import * as Trade from '../engine/Trade.js';
import { TRADE_RULES } from '../data/trade.js';
import { raiderThreat } from '../data/waypointEvents.js';
import { CONTRACT_TYPES, DIFFICULTIES } from '../data/rules.js';
import { DERELICT_SYSTEMS, DERELICT_RULES, SYSTEM_ORDER } from '../data/derelict.js';
import { SERVICE_ROUTE, isCorridorTrial } from '../data/serviceRoutes.js';
import { operatingEligible } from '../engine/ServiceRoutes.js';
import { DAYS_PER_YEAR } from '../engine/Campaign.js';
import { CRISES } from '../data/factions.js';
import { CINDER_CHAIN } from '../data/supplyChain.js';
import { BORDER, EXCHANGE } from '../data/contact.js';

// Module wish list, in the order a careful captain would buy them.
const MODULE_PRIORITY = ['cargo-pods', 'armor-plating', 'engine-tune', 'crew-refit', 'sensor-suite', 'med-bay', 'turret-hardpoint', 'extended-tanks'];

// The bot plays a SANDBOX copy of a game: it is built from a save snapshot,
// reseeded so runs are reproducible, and never touches the player's session.
//
// style 'careful'  — a sensible player: keeps the ship repaired, rests the
//                     crew, makes extra loan payments, buys upgrades.
// style 'reckless' — takes the best-paying job every time in HIGH mode and
//                     only fixes things when the ship can't launch. Used to
//                     check that the game punishes bad play.
export default class AutoplayBot {
  constructor({ snapshot, seed, portWork = true, workPolicy = 'public', uniqueUiIds = [], style = 'careful', trade = true, copperheadSide = null, passOpportunities = false, cinder = null, contact = null, demand = null, mining = null, territory = null, exerciseOutpost = false, exerciseYard = false, exerciseStation = false, exerciseColony = false, exerciseColonyTrade = false, exerciseHangar = false, exerciseRobotics = false, exerciseCareer = false, exerciseAcademy=false, exerciseFamily=false, exerciseDeep=false, exerciseAtlas=false, exerciseSpecialists=false, exerciseBodies=false, exerciseRecon=false, exercisePursuit=false, exerciseSecurity=false, exerciseCabin=false, exerciseMail=false, exerciseForge=false, releaseOffers=false, exerciseFleetRadio = false, exerciseSpecialty = null, ignoreWreck = false }) {
    this.releaseOffers = releaseOffers;
    this.session = GameSession.fromSave(snapshot);
    this.session.rng.setState({ seed, state: seed });
    this.seed = seed;
    this.portWork = portWork;
    this.style = style;
    this.exerciseAcademy=exerciseAcademy;
    this.exerciseAtlas=exerciseAtlas;
    this.specialist = exerciseSpecialists && ['mining','survey','recovery','security'].includes(workPolicy) ? workPolicy : null;
    this.exerciseFamily=exerciseFamily;
    this.exerciseRecon=exerciseRecon||exercisePursuit;
    this.exercisePursuit=exercisePursuit;
    this.exerciseSecurity=exerciseSecurity;
    this.exerciseMail=exerciseMail;
    this.exerciseCabin=exerciseCabin;
    this.exerciseForge=exerciseForge;
    this.workPolicy = workPolicy;
    this.trade = trade;
    this.copperheadSide = copperheadSide;
    this.passOpportunities = passOpportunities;
    this.cinder = cinder;
    this.mining = mining;
    this.territory = territory;
    this.exerciseBodies=exerciseBodies;
    this.exerciseDeep=exerciseDeep;
    this.exerciseOutpost = exerciseOutpost;
    this.exerciseStation = exerciseStation;
    this.exerciseYard = exerciseYard;
    this.exerciseColony = exerciseColony;
    this.exerciseColonyTrade = exerciseColonyTrade;
    this.contact = contact;
    this.demand = demand;
    this.exerciseHangar = exerciseHangar;
    this.exerciseRobotics = exerciseRobotics;
    this.exerciseCareer = exerciseCareer;
    this.exerciseFleetRadio = exerciseFleetRadio;
    this.exerciseSpecialty = exerciseSpecialty;
    this.ignoreWreck = ignoreWreck;
    this.uniqueUiIds = uniqueUiIds;
    this.lastAction = 'IDLE';
    this.failureReason = '';
    this.activeMissionDays = 0;
    this.idleDays = 0;
    this.report = null;
  }

  getStatus() {
    return { isRunning: false, day: this.report?.daysCompleted ?? 0, lastAction: this.lastAction, failureReason: this.failureReason };
  }

  run(daysRequested = 30) {
    const s = this.session;
    this.report = createBotReport(this.seed, daysRequested, s);
    this.report.style = this.style;
    let guard = 0;
    while (this.report.daysCompleted < daysRequested && guard < daysRequested * 6) {
      guard += 1;
      if (s.status === 'lost') break;
      if (s.status === 'won') {
        const career = s.getCareer();
        this.report.payoffScore = career.score;
        this.report.payoffGrade = career.grade;
        s.continueFreePlay();
      }
      if (s.pendingReport) s.dismissReport();
      const campaignDispatch = this.copperheadSide && s.pendingEvent?.id === CRISES.copperhead.reachDispatch;
      if (s.pendingEvent && (s.hasBlockingEvent || !this.passOpportunities || campaignDispatch)) { this.resolveEvent(); continue; }
      if (s.pendingCombat) { this.fight(); continue; }
      // Fleet radio calls: the bot backs its captain.
      if (s.pendingFleetCall) {
        if (this.passOpportunities) s.delegateFleetCall();
        else s.chooseFleetCallOption(s.pendingFleetCall.recommended);
        s.lastEventResult = null;
        continue;
      }
      if(s.accords&&(s.accords.order||s.accords.defence?.due)&&!s.ship.travelPlan&&!s.guard()){
        const {order,defence}=s.accords;
        if(defence?.due&&s.company.cash>=6500&&this.act('PATROL_AID',s.accordAction('aid',defence.id)).ok)
          this.report.commercialDecisions++;
        if(order&&!order.carrier&&s.ship.location===accordFirms[order.id].home&&s.day>=order.delay&&
           (s.market.hold[accordLines[order.id].good]?.qty??0)>=accordLines[order.id].qty&&
           this.act('SUPPLY_DELIVERY',s.accordAction('deliver',order.id)).ok)this.report.commercialDecisions++;
      }
      if(s.rackets?.diplomacy&&!s.ship.travelPlan&&!s.currentSystem.wild&&!s.guard()){
        const d=s.rackets.diplomacy;
        for(const k of Object.keys(d.offers)){
          const offer=pactView(s,k)?.offer;
          if(offer?.risk>=30&&s.company.cash>=offer.reward+5000&&this.act('MATCH_BRIBE',s.diplomacyAction('match',k)).ok)
            this.report.networkDecisions++;
        }
        for(const [k,a] of Object.entries(d.pacts)){
          if(a.kind!=='alliance')continue;
          for(const call of pactView(s,k)?.calls??[])
            if(!call.paid&&s.company.cash>=6200&&this.act('ALLY_AID',s.diplomacyAction('aid',k,call.enemy)).ok)
              this.report.networkDecisions++;
        }
      }
      if(this.legacyPolicy && !s.guard() && !s.ship.travelPlan && !s.currentSystem.wild){
        if(s.board.petition&&!s.board.filing)this.act('BOARD_VOTE',s.boardAction(s.company.cash>=10000?'meet':'refuse'));
        const b=s.legacy;
        const selective=this.legacyPolicy==='selective';
        if(!selective && !b.decision && s.day>=b.due && s.company.cash>20000)this.act('FAMILY_TRAIN',s.familyAction('train'));
        if(b.decision==='trained' && s.day>=b.due)this.act('FAMILY_MERIT',s.familyAction('decline'));
        if(!selective && s.day>=366 && s.company.cash>30000 && !b.children.some(k=>k.parent===b.founder))
          this.act('FAMILY_PARENT',s.familyAction('parent'));
        if(s.company.cash>30000 && b.children.length){
          const pupil=b.children.find(k=>!k.id&&!k.grant&&s.day-k.born>=12*365);
          if(pupil&&!selective)this.act('FAMILY_GRANT',s.familyAction('grant',pupil.seed));
          const allow=!selective||s.company.cash>250000&&!s.crewDepartures.cases.some(r=>r.reason==='graduate'&&r.outcome==='returned');
          if(allow&&s.hasOpenBunk()&&b.children.some(k=>k.id)){
            const q=s.getCrewDepartures().find(r=>r.reason==='graduate'&&r.ready&&r.contact===s.ship.location);
            if(q)this.act('FAMILY_SIGN',s.rehireCrew(q.id,'flagship'));
          }
        }
      }
      const prevDay = s.day;
      if (s.comeback.ashore) this.rebuild();
      else if (!s.comeback.job) this.takeActions();
      if(this.exerciseRecon&&s.comms.enabled&&!s.guard()&&!s.ship.travelPlan&&!s.ship.activeContract&&!s.currentSystem.wild){
        const q=operationsView(s);
        if(!q.officer&&s.company.cash>30000&&s.hasOpenBunk()&&q.candidate)
          this.act('INTELLIGENCE_HIRE',s.dispatchAction('field-specialist',q.candidate.name));
        const row=q.rows.find(x=>!x.known&&x.local&&!s.fieldOps.known.includes(x.key));
        if(row&&s.company.cash>5000)this.act('CONVOY_SCAN',s.dispatchAction('field-scan',row.key));
        if(this.exercisePursuit&&!s.pendingEvent&&!s.comms.witness&&s.ship.integrity>=55&&s.company.cash>=3000&&s.getCargoCapacity()>0){
          const contact=operationsView(s).rows.find(x=>x.local&&x.known);
          if(contact&&holdFree(s)>0&&this.act('PURSUE_CONVOY',s.dispatchAction('field-pursue',contact.key)).ok)continue;
        }
        if(!s.fieldOps.station&&s.company.cash>30000){
          const scout=q.ships.find(x=>s.getFleetShip(x.id).orders.hold&&x.ports.includes('arclight-yard'));
          if(scout)this.act('RECON_WATCH',s.dispatchAction('field-send',scout.id+'|arclight-yard|watch'));
        }
      }
      if(this.exerciseSecurity&&s.comms.enabled&&!s.guard()){
        for(const threat of [...s.watch.threats]){
          if(s.company.cash>=3500)this.act('PROTECT_LOAD',s.dispatchAction('intel-guard',String(threat.serial)));
        }
        if(s.company.cash>16000&&s.watch.secureUntil<s.day)this.act('SECURE_DESK',s.dispatchAction('intel-seal'));
      }
      if(s.day===prevDay)s.advanceDay();
      if (s.day === prevDay) continue; // an event fired before the day could tick
      this.report.daysCompleted += 1;
      this.report.lowestCash = Math.min(this.report.lowestCash, s.company.cash);
      this.activeMissionDays = s.ship.activeContract ? this.activeMissionDays + 1 : 0;
      // The full export is only built when something has gone wrong.
      const failures = runInvariantChecks({
        day: s.day, prevDay, company: s.company, ship: s.ship, systemsById: systemById, contracts: s.contractBoard.contracts,
        uniqueUiIds: this.uniqueUiIds, activeMissionDays: this.activeMissionDays, session: s
      });
      if (failures.length) {
        this.report.invariantFailures.push({ day: s.day, reasons: failures, snapshot: s.exportReport() });
        this.failureReason = failures[0];
        break;
      }
    }
    if (s.status === 'won') s.continueFreePlay();
    this.report.stopReason = this.failureReason || (s.status === 'lost' ? `LOST_${s.endReason}`.toUpperCase() : 'COMPLETED');
    return finalizeBotReport(this.report, s);
  }

  rebuild() {
    const s = this.session;
    if (s.comeback.job || !s.founder.isFit) return;
    const v = s.brokerView();
    const reserve = 3500;
    if (s.comeback.savings) this.act('DEPOSIT',s.careerAction('deposit'));
    if (s.getWageArrears().total && s.company.cash > 0) this.act('CLAIMS',s.debtAction('wages'));
    const bank = s.getDebtRecovery();
    if (bank.active && s.company.cash >= bank.cure) this.act('CURE',s.debtAction('settle'));
    if (s.company.cash >= v.terms.price + reserve) this.act('REBUILD',s.careerAction('buy'));
    else if (!v.financeIssue && s.company.cash >= v.terms.down + reserve) this.act('REFINANCE',s.careerAction('finance'));
    else if (v.offers.length) this.act('RELIEF_CAPTAIN',s.careerAction('sign',v.offers[0].firm));
    else this.act('DOCK_SHIFT',s.careerAction('shift'));
  }

  act(name, result) {
    this.lastAction = name;
    if (result && !result.ok) this.report.warnings.push(`Day ${this.session.day}: ${name} rejected — ${result.message}`);
    return result;
  }

  resolveEvent() {
    const s = this.session;
    const options = s.pendingEvent.options.map((_, i) => i);
    const value = i => estimateOptionValue(s, i, this.workPolicy === 'outlaw');
    const pick = s.pendingEvent.id === CRISES.copperhead.reachDispatch && this.copperheadSide
      ? (this.copperheadSide === 'freeholds' ? 0 : 1)
      : this.style === 'reckless'
      ? options.find((i) => !s.pendingEvent.options[i].disabledReason)
      : options.sort((a, b) => value(b) - value(a))[0];
    this.report.eventsResolved += 1;
    this.act('EVENT', s.chooseEventOption(pick));
  }

  // One round of a fight. The careful bot weighs damage out against damage in,
  // takes a surrender when it's offered cheaply, and leaves when it's losing.
  // The reckless bot closes and shoots.
  fight() {
    const s = this.session;
    let v = s.getCombatView();
    if(v.raid){
      const q=v.boarding?s.convoyBoardingQuote():null;
      const board=q&&!q.blocker&&q.chance>=45;
      const tactic=q||s.ship.integrity<40?'run':v.tactics.find(t=>t.id==='drive'&&!t.disabled)?'drive':'hail';
      const result=board?this.act('BOARD_CONVOY',s.boardConvoy(q.recommended,'stun')):this.act('PURSUIT_'+tactic,s.combatRound(tactic));
      if(!q)this.report.fightRounds=(this.report.fightRounds??0)+1;
      if(result.over)s.lastEventResult=null;
      return;
    }
    if (v.round === 1 && v.battle) this.report.formationBattles += 1;
    if (['watch', 'instant'].includes(s.pendingCombat.control ?? s.commandOrders.combat)) {
      const r = this.act('CAPTAIN_ROUND', s.captainStep());
      this.report.fightRounds = (this.report.fightRounds ?? 0) + 1;
      if (r.over) {
        this.report.fights ??= {};
        this.report.fights[r.outcome] = (this.report.fights[r.outcome] ?? 0) + 1;
      }
      return;
    }
    if (v.round === 1 && (this.style === 'reckless' || v.tactics.find(({ id }) => id === 'hail').chance < 60)) {
      for (const craft of v.wing.filter((item) => item.status === 'ready' && !item.blocker)) {
        this.act('LAUNCH_SORTIE', s.launchCombatSortie(craft.id, 'screen', craft.carrier));
      }
      v = s.getCombatView();
    }
    const friend = v.battle?.ships.find((ship) => ship.id === v.battle.intendedId);
    if (friend && !v.battle.guard && this.style === 'careful') {
      const carrier = v.battle.ships.find((ship) => ship.id !== 'flagship' && !ship.disabled && ship.options.some(({ id, targets }) =>
        id === 'drone-screen' && targets.some((target) => target.id === friend.id && !target.issue)));
      if (carrier) {
        this.act('SCREEN_FREIGHT', s.setBattleOrder(carrier.id, 'drone-screen', friend.id));
        v = s.getCombatView();
      }
    }
    const t = Object.fromEntries(v.tactics.map((x) => [x.id, x]));
    const avg = (r) => (r ? (r[0] + r[1]) / 2 : 0);
    let pick;
    if (this.style === 'reckless') pick = t.close.disabled ? 'run' : 'close';
    else {
      const net = (x) => {
        const wingDamage = x.wingShots.reduce((sum, shot) => sum + (shot.hit / 100) * avg([shot.low, shot.high]), 0);
        return (x.hit ?? 0) / 100 * avg(x.damage) + wingDamage - (x.incoming / 100) * avg(x.incomingDamage) * 1.3;
      };
      const best = ['close', 'standoff', 'guns', 'evade', 'drone-strike', 'drone-screen', 'decoy'].filter((id) => t[id] && !t[id].disabled).sort((a, b) => net(t[b]) - net(t[a]))[0];
      const losing = !best || net(t[best]) < 0;
      if (t.hail.chance >= 60) pick = 'hail';
      else if (s.ship.integrity <= 45 || (losing && v.round >= 2)) pick = t.run.chance >= 35 ? 'run' : t.hail.chance >= 30 ? 'hail' : 'evade';
      else if (v.enemy === 'bounty' && v.enemyDrive >= 40 && !t.drive.disabled) pick = 'drive';
      else if (v.round === 1 && v.enemyGuns > v.me.guns && !t.guns.disabled) pick = 'guns';
      else pick = best ?? 'run';
    }
    this.report.fightRounds = (this.report.fightRounds ?? 0) + 1;
    const r = this.act(`FIGHT_${pick}`, s.combatRound(pick));
    if (r.ok && pick.startsWith('drone-')) this.report.droneSorties += 1;
    if (r.ok && pick === 'decoy') this.report.decoysUsed += 1;
    if (r.ok && v.battle?.guard) this.report.escortedRounds += 1;
    if (r.over) { this.report.fights = this.report.fights ?? {}; this.report.fights[r.outcome] = (this.report.fights[r.outcome] ?? 0) + 1; s.lastEventResult = null; }
  }

  // Read the forecast for each action point ahead and pick how to take it.
  // The careful bot goes around raiders it can't beat and runs dark past
  // patrols when its record or its cargo won't stand a look.
  planApproaches() {
    const s = this.session;
    if (this.style !== 'careful') return;
    const contraband = !!CONTRACT_TYPES[s.ship.activeContract?.type]?.illegal;
    (s.ship.travelPlan.points ?? []).forEach((pt, i) => {
      if (pt.done) return;
      const scout = Course.gullScoutQuote(s, i);
      if (scout && !scout.blocker && pt.readings.length < 2) this.act('GULL_SCOUT', s.scoutCourse(i));
      const pirates = Course.chanceOf(pt, 'pirates');
      const patrol = Course.chanceOf(pt, 'patrol');
      let want = 'steady';
      if (pirates >= 0.35 && s.getCombatRating() < raiderThreat(s) + 10) want = 'around';
      else if (patrol >= 0.4 && ((s.heat ?? 0) >= 15 || contraband)) want = 'dark';
      else if (pirates >= 0.35) want = 'dark';
      if (pt.approach !== want) {
        s.setApproach(i, want);
        this.report.approaches = this.report.approaches ?? {};
        this.report.approaches[want] = (this.report.approaches[want] ?? 0) + 1;
      }
    });
  }

  flyCarrierWing() {
    const s = this.session;
    const deck = s.getFlightDeckView()?.capital;
    if (!deck) return false;
    let flying = deck.airborne;
    for (const mission of ['rescue', 'screen', 'scout']) {
      if (this.report.carrierLaunches[mission]) continue;
      const current = s.getFlightDeckView().capital.craft;
      const target = Object.entries(current).flatMap(([id, craft]) => (craft.options ?? [])
        .filter((option) => option.mission === mission && !option.blocker).map((option) => ({ id, option })))
        .sort((a, b) => (a.option.deadline ?? Infinity) - (b.option.deadline ?? Infinity) || a.option.fuel - b.option.fuel)[0];
      if (target && this.act('LAUNCH_WING', s.fleetCommandAction('wing-launch', target.id, mission, target.option.id)).ok) {
        this.report.carrierLaunches[mission]++;
        flying++;
      }
    }
    return Boolean(flying);
  }

  giveRemoteOrders() {
    const s = this.session;
    for (const { id, radio } of s.getFleetCombatAlerts()) {
      const cargo = radio.ships.find(({ role, hull }) => role === 'cargo' && hull > 25);
      const escort = cargo && radio.ships.find((ship) => !ship.blocker && !ship.current && ship.role === 'escort'
        && ship.orders.some(({ value }) => value === 'screen|' + cargo.id));
      if (escort && this.act('RADIO_SCREEN', s.fleetCommandAction('radio-order', id, escort.id, 'screen', cargo.id)).ok) this.report.radioOrders++;
      const flint = radio.flights.find((craft) => craft.status === 'ready' && craft.airframe === 'flint' && !craft.radio && !craft.blocker);
      if (flint && this.act('RADIO_LAUNCH', s.fleetCommandAction('radio-flight', id, flint.hostId, flint.id, 'intercept')).ok) this.report.radioOrders++;
    }
  }

  takeSpecialistActions() {
    const s = this.session;
    const { ship, company } = s;
    if (ship.travelPlan) { this.planApproaches(); return; }
    if (s.portHoldUntil > s.day) return;
    const careful = this.style === 'careful';
    s.setShipMode(careful ? 'NORMAL' : 'HIGH');
    const cashReserve = s.loan.weeklyPayment + 4 * s.dailyWages;
    const careBudget = Math.floor(Math.max(0, company.cash - cashReserve));
    const equipment = { hunter: 'weaponsBay', salvager: 'cargoBay', surveyor: 'sensors' }[this.exerciseSpecialty];
    if (careful && careBudget > 1000 && Math.min(ship.integrity, ship.compartments[equipment], ship.compartments.engines) < 68) {
      this.act('REPAIR_SPECIALIST', s.repairShip('ALL', careBudget));
    } else if (!careful && ship.integrity < 22 && company.cash > 2000) {
      this.act('PATCH_HULL', s.repairShip('HULL', Math.floor(company.cash / 2)));
    }
    if (careful && s.averageFatigue() > 54 && company.cash > cashReserve + s.getRestCost()) s.restCrew();
    if (s.activeCrew().length < ship.minCrew && company.crew.length < ship.maxCrew && company.cash > cashReserve) {
      const skill = { hunter: 'tactical', salvager: 'engineering', surveyor: 'navigation' }[this.exerciseSpecialty];
      const ranks = company.availableCrew.map((crew, index) => ({ index, rating: crew.attributes[skill] }))
        .sort((a, b) => b.rating - a.rating);
      if (ranks[0]) this.act('HIRE_SPECIALIST', s.hireCrew(ranks[0].index));
    }
    const targetFuel = Math.min(s.getFuelCapacity(), s.getVoyageFuel(6));
    const affordableFuel = Math.floor(Math.max(0, company.cash - (careful ? Math.min(cashReserve, 2000) : 0)) / s.fuelPriceAt(ship.location));
    const topUp = Math.min(affordableFuel, targetFuel - ship.fuel);
    if (topUp > 0) s.refuel(topUp);
    if (careful) {
      this.manageCrewDebriefs();
      this.manageRaises(true);
    }
    const offers = s.getCommissionOffers().filter((job) => job.commission.kind === this.exerciseSpecialty)
      .map((job) => {
        const quote = s.getContractQuote(job);
        const margin = quote.margin;
        return { job, quote, margin: margin / Math.max(1, quote.days) };
      }).filter(({ quote, margin }) => !quote.blocker && (!careful || quote.chance >= 55 && margin > 0));
    const pick = offers.sort((a, b) => careful ? b.margin - a.margin : b.quote.payout - a.quote.payout)[0]?.job;
    if (pick && this.act('ACCEPT_SPECIALIST', s.acceptContract(pick.id)).ok) {
      this.report.missionsAccepted++;
      this.report.kinds[pick.type] = (this.report.kinds[pick.type] ?? 0) + 1;
      this.idleDays = 0;
    } else this.idleDays++;
  }

  // Several housekeeping actions can happen on the same day; launching ends the turn.
  coverLaunchCosts() {
    const s = this.session;
    if (!this.portWork || this.style !== 'careful' || !s.dockedForWork() || s.flagshipHeld() ||
        s.ship.yardWork || Derelict.isAdrift(s) || !s.founder?.isFit || s.comeback.lease) return false;
    const short = s.activeCrew().length < s.ship.minCrew;
    if (!short && s.ship.integrity >= 20 && s.ship.fuel >= s.getVoyageFuel(2)) return false;
    const v = s.brokerView(), p = v.plan;
    if (!p || v.blocked) return false;
    if (s.comeback.savings) this.act('DEPOSIT',s.careerAction('deposit'));
    // If an inexpensive hire can get us moving now, avoid losing a week
    // to a posting or spending the signing money on optional repairs.
    const ready = s.ship.integrity >= 20 && s.ship.fuel >= s.getVoyageFuel(2);
    if (short && ready && p.complete && s.company.cash >= p.signing + s.getDockFee() + s.dailyWages) {
      for (const hire of p.hires) this.act('STAFF',s.careerAction('hire',hire.person.name));
      return false;
    }
    if (p.left < 1500) {
      const work = v.offers.find(j=>j.wage > v.terms.room+v.overhead);
      if (work) return this.act('PORT_COMMAND',s.careerAction('sign',work.firm)).ok;
      if (v.terms.shift > v.terms.room+v.overhead) return this.act('DOCK_SHIFT',s.careerAction('shift')).ok;
      return false;
    }
    if (p.claims) this.act('CLAIMS',s.debtAction('wages'));
    if (s.getDebtRecovery().active) this.act('CURE',s.debtAction('settle'));
    if (p.points) this.act('PATCH',s.careerAction('patch'));
    if (p.fuel.units) this.act('STOCK',s.careerAction('stock'));
    for (const hire of p.hires) this.act('STAFF',s.careerAction('hire',hire.person.name));
    return !!s.ship.yardWork;
  }

  takeActions() {
    const s = this.session;
    if(this.exerciseCabin&&(this.exerciseCabin!=='weekly'||s.day%7===1)&&!s.guard()){
      const person=s.company.crew.find(c=>!c.isFounder&&!c.career?.course&&c.personnelId&&s.day-(s.cabin.visits[c.personnelId]?.day??-14)>=14);
      if(person&&s.cabin.lastTalk!==s.day&&!s.comeback.ashore)this.act('CABIN_TALK',s.cabinAction('listen','crew-'+person.personnelId));
      if(s.cabin.letters.some(m=>!m.read))this.act('CABIN_MAIL',s.cabinAction('read-all'));
    }
    if(this.exerciseDeep){
      for(const r of Object.values(s.exploration.reports)){
        if(r.status==='held')this.act('SELL_FIND',s.deepSurvey('sell',r.port,r.body));
      }
      for(const entry of s.fleet){
        if(s.getSurveyAssignment(entry.id))continue;
        const port=entry.ship.location;
        const target=['moon','belt','planet'].find(b=>!s.exploration.reports[port+'|'+b]&&
          !s.exploration.runs.some(r=>r.port===port&&r.body===b));
        if(target)this.act('DEEP_SURVEY',s.deepSurvey('start',port,target,entry.id));
      }
    }
    if(this.exerciseBodies&&!s.ship.travelPlan&&!s.ship.activeContract&&s.ship.fuel>=12){
      const port=s.ship.location;
      const body=['belt','moon','planet'].find(b=>!s.bodySurveys[port+'|'+b]);
      if(body&&this.act('LOCAL_SURVEY',s.surveyBody('crew',port,body)).ok)return;
      const ore=s.bodySurveys[port+'|belt'];
      if(!body&&ore&&!ore.taken&&this.act('LOCAL_SAMPLE',s.surveyBody('collect',port,'belt')).ok)return;
    }
    // Compare two weeks of payroll before taking another posting, even
    // when only the auxiliary is under a recovery order.
    if (this.style === 'careful' && s.debtRecovery.opened && s.comeback.jobs >= 3 && s.fleet.length) {
      const view = s.getDebtRecovery();
      if (s.company.cash + s.comeback.savings < view.cure + s.getWageArrears().total + 7 * (s.dailyWages + s.fleetWages)) {
        if (s.comeback.savings) this.act('DEPOSIT', s.careerAction('deposit'));
        const options = s.fleet.filter(e => view.holds.some(h => h.id === e.id))
          .map(e => ({ e, q: s.getFleetSaleQuote(e) }))
          .filter(({ q }) => !q.blocker && !q.unpaidSeverance && q.payrollSaving > 0 && q.cash + 14 * q.payrollSaving > 0)
          .sort((a,b) => b.q.payrollSaving - a.q.payrollSaving);
        if (options.length && this.act('SELL_COLLATERAL', s.sellFleetShip(options[0].e.id)).ok) return;
      }
    }
    if (this.coverLaunchCosts()) return;
    if (s.comeback.lease && this.style==='careful' && !s.ship.travelPlan && !s.ship.activeContract &&
        !s.ship.yardWork && !s.currentSystem.wild) {
      const v = s.brokerView();
      if (v.funds >= v.terms.price-v.terms.bond+this.reserve()) this.act('BUYOUT',s.careerAction('buyout'));
      else if (v.due) {
        if (v.funds >= v.terms.rent + s.loan.weeklyPayment) this.act('RENEW',s.careerAction('renew'));
        else if (this.act('RETURN_RENTAL',s.careerAction('return')).ok) return;
      }
    }
    if (this.exerciseSpecialty) { this.takeSpecialistActions(); return; }
    if (this.exerciseFleetRadio) this.giveRemoteOrders();
    const { ship, company } = s;
    if (ship.design?.frame === 'carrier') {
      const watch = s.watchView('flagship');
      if (watch.docked && company.cash > 50000) {
        for (const job of watch.jobs) if (job.number) this.act('STAFF_WATCH', s.watchAction('flagship', job.job));
        if (!watch.h.auto) {
          this.act('LOAD_MESS', s.watchAction('flagship', 'load'));
          this.act('AUTO_MESS', s.watchAction('flagship', 'auto'));
        }
        if (watch.canPromote) this.act('PROMOTE_HAND', s.watchAction('flagship', 'promote'));
      }
      if (this.flyCarrierWing()) return;
    }
    if (this.territory && !s.uncharted.regions[this.territory].returned) {
      if (ship.travelPlan) this.planApproaches();
      else this.manageTerritory();
      return;
    }
    if (this.exerciseOutpost && this.territory) this.manageOutpost();
    const careful = this.style === 'careful';
    const lastStrike = s.loan.balance > 0 && s.loan.strikes >= DIFFICULTIES[s.difficulty].strikeLimit - 1;
    if (this.mining && !ship.travelPlan && this.manageMining()) return;
    if (careful && s.fleet.some((entry) => entry.rescue)) {
      for (const call of s.getFleetReliefView()) {
        if (call.canBook && !call.helper) this.act('BOOK_FUEL_RELIEF', s.fleetCommandAction('relief-tender', call.id));
      }
    }
    if (careful) {
      const quote = s.getLoanDeferral();
      if (quote && !quote.blocker && quote.nextDue === s.day + 1 && lastStrike
        && s.getCashProjection(1).closingCash < 0) this.act('DEFER_LOAN', s.deferLoanPayment());
      this.manageCrewDebriefs();
      if (company.cash > this.reserve()) {
        for (const call of s.getPublicDistressView()) {
          if (call.request?.days <= 3) this.act('APPROVE_PUBLIC_RESCUE', s.fleetCommandAction('public-distress', call.id, 'approve', call.request.id));
        }
      }
      const calls = s.getFleetCombatAlerts();
      for (const alert of calls) {
        const helper = alert.responders.find((unit) => unit.eta <= alert.deadline && unit.days <= 2);
        if (helper) this.act('DISPATCH_COMBAT_RELIEF', s.fleetCommandAction('combat-relief', alert.id, 'assist', helper.id));
      }
      const call = s.getFleetCombatAlerts().find((item) => item.called && !item.reply && !item.assistance && !item.blocker && item.days !== null
        && item.days <= 1 && s.day + item.days <= item.deadline && ship.integrity >= 70 && s.getCombatRating() >= 35);
      if (call && this.act('RESPOND_TO_FLEET', s.fleetCommandAction('combat-relief', call.id, 'respond')).ok && ship.travelPlan) return;
    }
    if (careful && s.debtRecovery.opened && this.handleDebtRecovery()) return;
    const pursuit = s.getRecoveryPursuit().offer;
    if (pursuit) {
      if (careful && s.company.cash >= pursuit.payment + s.dailyWages) {
        this.act('RECALL_RECOVERY_CUTTER', s.respondToPursuit('negotiate'));
      } else if (!pursuit.clamped && !s.getImpoundBlocker('flagship', ship)) {
        this.act('BREAK_CONTACT', s.respondToPursuit('evade'));
      }
    }
    if (ship.travelPlan) {
      if (this.exerciseCareer && ship.fuel >= s.getDailyFuelBurn() * (ship.travelPlan.daysRemaining + 1)) {
        const site = s.getSurveyOptions().find((option) => !option.blocker);
        if (site) this.act('SWEEP_SURVEY_SITE', s.sweepSurvey(site.id));
      }
      this.planApproaches();
      this.lastAction = 'ADVANCE_DAY';
      return;
    }
    if (s.portHoldUntil > s.day) { this.lastAction = 'WAIT'; return; }
    if (this.copperheadSide && s.getCopperheadAccess().hasDispatch
      && this.act('COPPERHEAD_DISPATCH', s.readCopperheadDispatch()).ok) return;

    s.setShipMode(careful ? 'NORMAL' : 'HIGH');
    if (careful && !s.debtRecovery.opened) {
      const owed = s.getWageArrears().total;
      if (owed && company.cash >= owed + 5 * (s.dailyWages + s.fleetWages) + 2000) this.act('PAY_BACK_WAGES', s.debtAction('wages'));
      this.manageLoan();
    }

    const recovering = (ship.templateId === 'skiff' && s.comeback.serial > 0) ||
      (careful && ship.templateId === 'petrel' && company.cash < this.reserve() * 2);
    if (ship.fuel < s.getFuelCapacity() * 0.75 && company.cash > 500) {
      const lean = recovering || (careful && lastStrike && company.cash < this.reserve());
      const voyageStock = Math.min(s.getFuelCapacity(), s.getVoyageFuel(8));
      const units = Math.max(0, Math.min(voyageStock - Math.floor(ship.fuel), Math.floor(company.cash / s.fuelPriceAt(ship.location))));
      if ((!lean || units > 0) && this.act('REFUEL', s.refuel(lean ? units : null)).ok) this.report.refuelsPerformed += 1;
    }
    // While the derelict is adrift every Galactic Tally goes to her: patch only what's needed.
    const saving = !this.ignoreWreck && Derelict.isAdrift(s);
    if (this.workPolicy === 'survey' && !saving && ship.compartments.sensors < 56 && company.cash > s.getRepairQuote('SENSORS').fullCost + 4000) {
      if (this.act('CALIBRATE', s.repairShip('SENSORS')).ok) return;
    }
    if (careful && !saving && ship.templateId === 'skiff' && !ship.yardWork &&
        this.workPolicy === 'mixed' && ship.compartments.weaponsBay < 55) {
      const cost = s.getRepairQuote('WEAPONS').costPerPoint * (55 - ship.compartments.weaponsBay);
      if (company.cash >= cost + 1200 && this.act('RESTORE_ESCORT_FIT', s.repairShip('WEAPONS', cost)).ok) return;
    }
    if (careful && s.derelict?.status === 'rescued' && !ship.yardWork && ['mixed','public'].includes(this.workPolicy) &&
        ship.compartments.weaponsBay < 55 && company.cash > s.getRepairQuote('WEAPONS').fullCost + 4500 &&
        this.act('SERVICE_WEAPONS', s.repairShip('WEAPONS')).ok) return;
    if (careful && !saving && !ship.yardWork && ['recovery','mining','outlaw'].includes(this.workPolicy)) {
      const scope = this.workPolicy === 'outlaw' ? 'WEAPONS' : 'INDUSTRIAL';
      const quote = s.getRepairQuote(scope);
      if (quote.keys.some(k => ship.compartments[k] < 63) && company.cash > quote.fullCost + 4500 &&
          this.act('SERVICE_' + scope,s.repairShip(scope)).ok) return;
    }
    const repairBelow = careful ? (saving || recovering ? 50 : 70) : 22;
    const worstSystem = Math.min(...['hull', 'engines', 'lifeSupport', 'reactor'].map((k) => ship.compartments[k] ?? 100));
    if ((ship.integrity < repairBelow || (careful && worstSystem < (saving || recovering ? 40 : 55))) && company.cash > 2000) {
      const budget = careful ? Math.max(3000, company.cash - this.reserve()) : company.cash / 2;
      if (this.act('REPAIR', s.repairShip(careful ? 'CRITICAL' : 'HULL', budget)).ok) this.report.repairsPerformed += 1;
    }
    if (s.averageFatigue() >= (careful ? 55 : 85) && company.cash > s.getRestCost()) {
      if (this.act('REST', s.restCrew()).ok) this.report.restsPerformed += 1;
    }
    const staffingTarget = recovering ? ship.minCrew : (ship.optimalCrew ?? ship.minCrew ?? 1) * (careful ? 0.7 : 0.5);
    if (!saving && (!this.leanStaff || company.crew.length < Math.max(ship.minCrew+2,Math.ceil(staffingTarget))) && s.activeCrew().length < staffingTarget && company.crew.length < ship.maxCrew
      && company.cash > (recovering ? 500 : 3000)) {
      const applicant = this.exerciseCareer && !saving ? s.getHiringBoard().applicants.find(({ port, signing }) =>
        port === ship.location && company.cash >= this.reserve() + signing) : null;
      const best = company.availableCrew.map((c, i) => ({ i, v: c.attributes.command + c.attributes.navigation + c.attributes.engineering - c.wage / (saving ? 1.2 : 4) + (c.characterId ? 40 : 0) }))
        .sort((a, b) => b.v - a.v)[0];
      if (applicant && this.act('HIRE_EXCHANGE', s.hireFromBoard(applicant.id, 'flagship')).ok) this.report.hires += 1;
      else if (best && this.act('HIRE', s.hireCrew(best.i)).ok) this.report.hires += 1;
    }
    if(this.exerciseAtlas && !this.triedCustoms && s.ship.location==='hollow-drift' && s.company.cash>1000){
      this.triedCustoms=true;
      if(this.act('RESERVE_LOAD',s.buyGoods('food',8)).ok)this.act('RESERVE_DELIVERY',s.supplyTreaty('ark-brador'));
    }
    if (!this.ignoreWreck && this.manageDerelict()) return;
    if (ship.yardWork) return;
    if (this.demand && this.handleDemand()) return;
    if (this.contact && this.handleContact()) return;
    if (this.exerciseHangar && this.manageHangar()) return;
    if (this.exerciseRobotics) this.manageRobotics();
    if (careful && s.getFlightDeckView()?.refit) this.maintainFlightDeck();
    if (careful && !Derelict.isAdrift(s)) this.buyModules();
    const equipment = s.getFlightEquipment();
    if (equipment && !equipment.blocker && company.cash > this.reserve() + equipment.cost
      && ((equipment.max.missiles && !equipment.missiles) || (equipment.max.drones && !equipment.drones) || !equipment.decoys)) {
      if (this.act('RESTOCK_FLIGHT', s.restockFlightEquipment('flagship')).ok) this.report.flightRestocks += 1;
    }
    if (careful) this.manageShipyard();
    if (careful) this.manageFleet();
    if (careful && !this.specialist) this.manageService();
    if (careful) this.manageGate();
    if (careful) this.manageOfficers();
    if (this.exerciseCareer && this.manageCareer()) return;
    this.manageRaises(careful);
    if (careful) this.manageLaw();
    if (careful && s.shipRecovery.some((item) => !item.outcome) && this.recoverStolenShip()) return;

    // A finished ship waiting at a yard: fly back for it before taking more work.
    const order = s.shipOrder;
    if (careful && order && s.day >= order.readyDay && !ship.activeContract && ship.location !== order.yard) {
      const hop = this.nextHopToward(order.yard);
      if (hop && !s.getLaunchBlocker(s.getVoyageFuel(s.getVoyageDays(s.laneDays(s.currentSystem, systemById[hop]))))) {
        this.act(`TRAVEL_${hop}`, s.travel(hop));
        return;
      }
    }

    const trading = careful && !Derelict.isAdrift(s) && this.trade;
    this.sellGoods();
    if (this.cinder && this.manageCinder()) return;
    if (!this.specialist && careful && operatingEligible(s) && !s.serviceBook.active && !s.serviceBook.termsProven) {
      const request = s.getArclightTrialRequest();
      if (request && !request.blocker && !s.getServiceView().trial.qualified) this.act('REQUEST_ARCLIGHT_TRIAL', s.requestArclightTrial());
    }
    const reliefHop = this.copperheadSide === 'freeholds' ? this.copperheadReliefHop() : null;
    const targetHop = reliefHop ?? (careful && !recovering && !s.debtRecovery.opened && !this.specialist ? this.serviceYardHop() : null);
    const targetJob = targetHop ? this.pickBestMission(targetHop) : null;
    if (targetHop && !targetJob && this.act(reliefHop ? 'TRAVEL_FOR_RELIEF' : 'TRAVEL_FOR_ROUTE_SHIP', s.travel(targetHop)).ok) return;
    const pick = targetJob ?? this.pickBestMission();
    if (pick) {
      if(this.exerciseMail&&s.comms.enabled&&mailListings(s).some(q=>!q.blocked&&q.destination===pick.destination))
        this.act('LOAD_MAIL',s.dispatchAction('book',pick.destination));
      // Accepting launches the ship, so load the trade goods first.
      if (trading && pick.origin === ship.location) this.buyGoodsFor(pick.destination, pick);
      const lead = this.exerciseCareer ? this.chooseJobLead(pick) : pick.jobLead ?? null;
      let launch=s.acceptContract(pick.id,null,false,lead);
      if(launch.objection){
        const item=requests(s).find(({q,r})=>q.kind==='danger'&&r.id==='flagship');
        if(item&&this.replyToRequest(item,careful))launch=s.acceptContract(pick.id,null,false,lead);
      }
      if (this.act(`ACCEPT_${pick.id}`, launch).ok) {
        if (lead) this.report.delegatedJobLeads++;
        if (pick.briefId) this.report.localCommissions++;
        if (pick.shadowBroker) this.report.shadowJobs = (this.report.shadowJobs ?? 0) + 1;
        this.report.missionsAccepted += 1;
        this.report.kinds[pick.type] = (this.report.kinds[pick.type] ?? 0) + 1;
      }
      return;
    }
    if ((s.debtRecovery.opened || this.workPolicy === 'outlaw') && !SHADOW_PORTS[ship.location]) {
      const hop = Object.keys(SHADOW_PORTS).map((port) => this.nextHopToward(port))
        .find((nextPort) => nextPort && !RECOVERY_PORTS[nextPort]);
      if (hop && this.act('FIND_SHADOW_PORT', s.travel(hop)).ok) return;
    }
    // Nothing worth taking here: head somewhere with work (a yard if we're
    // saving for an upgrade), unless sitting tight is cheaper.
    const options = (s.currentSystem?.connectedSystems ?? []).filter((id) => s.laneOpen(s.ship.location, id)).map((id) => systemById[id]);
    const orePort = this.extractionOnly && options.find(port => CONTRACT_TYPES.Mining.offered(port));
    const next = orePort || options.sort((a, b) => s.securityOf(b.id) - s.securityOf(a.id) + (b.yard ? 10 : 0) - (a.yard ? 10 : 0))[0];
    if (next && !ship.activeContract) {
      const days = s.voyageDaysFor(next.id, s.laneDays(s.currentSystem, next));
      const canLaunch = !s.getLaunchBlocker(s.getVoyageFuel(days));
      if (canLaunch && (s.contractBoard.contracts.length === 0 || this.idleDays > 2)) {
        this.idleDays = 0;
        if (trading) this.buyGoodsFor(next.id);
        this.act(`TRAVEL_${next.id}`, s.travel(next.id));
        return;
      }
    }
    this.idleDays = (this.idleDays ?? 0) + 1;
    this.lastAction = 'WAIT';
  }

  handleDebtRecovery() {
    const s = this.session;
    const view = s.getDebtRecovery();
    const shipHeld = view.holds.find((item) => item.id === 'flagship');
    if (shipHeld && s.comeback.savings) this.act('DEPOSIT',s.careerAction('deposit'));
    const cash = s.company.cash;
    if (shipHeld) {
      // Leave enough for the first hire, fuel and one payment. A bare
      // reinstatement strands a shorthanded skiff all over again.
      const fuel = s.fuelPurchase(Math.min(s.getFuelCapacity(),s.getVoyageFuel(8))).cost;
      const unfilled = Math.max(0,s.ship.minCrew-s.activeCrew().length);
      const reserve = 3500 + fuel + unfilled*500 + s.loan.weeklyPayment + 3*s.dailyWages;
      const claims = s.getWageArrears().total;
      if (cash < view.cure + reserve + claims) {
        const v = s.brokerView();
        const best = v.offers.find(job=>job.wage > v.terms.room + v.overhead);
        if (best && this.act('HELD_COMMAND',s.careerAction('sign',best.firm)).ok) return true;
        if (!v.offers.length && s.founder.isFit && !v.blocked && v.terms.shift > v.terms.room + v.overhead &&
            this.act('DOCK_SHIFT',s.careerAction('shift')).ok) return true;
      } else if (claims) this.act('CLAIMS',s.debtAction('wages'));
    }
    if (s.company.cash >= view.cure + (shipHeld ? 0 : 3 * s.dailyWages)) {
      this.act('REINSTATE_LOAN', s.debtAction('settle'));
      return false;
    }
    if (shipHeld) {
      const sale = s.fleet.find((entry) => {
        const quote = s.getFleetSaleQuote(entry);
        return !quote.blocker && quote.cash > 0;
      });
      if (sale && this.act('SELL_COLLATERAL', s.sellFleetShip(sale.id)).ok) return true;
      if (shipHeld.bribe && cash >= shipHeld.bribe) this.act('PAY_DOCK_CONTACT', s.debtAction('bribe', 'flagship'));
    }
    const owed = s.getWageArrears().total;
    if (owed && s.company.cash >= owed + 5 * s.dailyWages + 2000) this.act('PAY_BACK_WAGES', s.debtAction('wages'));
    return false;
  }

  copperheadReliefHop() {
    const s = this.session;
    const access = s.getCopperheadAccess();
    if (!access.aidOffered || Derelict.isAdrift(s) || s.company.cash < this.reserve() + access.aidCost) return null;
    if (!access.aidBlocker) {
      this.act('COPPERHEAD_RELIEF', s.forwardCopperheadAid());
      return null;
    }
    return this.nextHopToward(CRISES.copperhead.relay.station);
  }

  manageHangar() {
    if(this.reserveSkiff)return false;
    const s = this.session;
    const bay = s.getHangarView();
    if (!bay || this.report.hangarCycles || s.ship.location === DERELICT_RULES.station || bay.blocker) return false;
    if (bay.state === 'berthed') return this.act('UNBERTH_SKIFF', s.fleetCommandAction('unberth-skiff')).ok;
    if (bay.state === 'deployed' && this.act('BERTH_SKIFF', s.fleetCommandAction('berth-skiff')).ok) {
      this.report.hangarCycles = 1;
      return true;
    }
    return false;
  }

  maintainFlightDeck() {
    const s = this.session;
    for (const craft of s.getFlightDeckView().craft.filter((item) => item.state === 'berthed')) {
      if (craft.service?.damage >= 90 && s.company.cash >= this.reserve() + craft.service.cost) {
        this.act('SERVICE_CRAFT', s.fleetCommandAction('service-craft', craft.id));
      } else if (craft.fuel < craft.fuelCapacity * 0.4 && craft.transfer > 0) {
        this.act('TRANSFER_CRAFT_FUEL', s.fleetCommandAction('fuel-craft', craft.id));
      }
    }
  }

  manageRobotics() {
    const s = this.session;
    const view = s.getRoboticsView();
    const reserve = this.reserve() + 12000;
    for (const unit of view.units) {
      if (unit.condition < 65 && unit.service > 0 && s.company.cash >= reserve + unit.service) {
        if (this.act('SERVICE_ROBOT', s.roboticsAction('service', unit.id)).ok && !unit.on
          && s.getRoboticsView().units.find((item) => item.id === unit.id).canToggle) this.act('ASSIGN_ROBOT', s.roboticsAction('toggle', unit.id));
      }
    }
    const model = view.offers.filter((item) => !item.blocker && s.company.cash >= reserve + item.cost
      && !view.units.some((unit) => unit.skill === item.skill)).sort((a, b) => b.assist - a.assist)[0];
    if (model && view.units.length < view.racks) this.act('BUY_ROBOT', s.roboticsAction('buy', model.id));
    if (view.petition?.affordable && s.company.cash >= reserve + view.petition.cost) this.act('PAY_SERVICE_LIEN', s.roboticsAction('back-petition'));
    const specialist = view.specialists.find((person) => !person.blocker && s.company.cash >= reserve + person.wage * 30);
    if (specialist) this.act('SIGN_SPECIALIST', s.roboticsAction('hire', specialist.id));
  }

  handleDemand() {
    const s = this.session;
    const route = s.getDemandView().find(({ id }) => id === 'vesta');
    const bidding = this.demand === 'bid';
    const discount = route?.competition.bids.find(({ terms }) => terms === 'discount');
    if (bidding && route && !route.competition.blocker && !discount?.fundingBlocker && !this.report.demandBid) {
      const result = this.act('BID_SUPPLY_ROUTE', s.bidDemandRoute(route.id, 'discount'));
      if (result.ok) this.report.demandBid = s.demand[route.id].competition.lastBid?.won ? 'won' : 'lost';
    }
    const dedicated = bidding && s.demand.vesta.competition.owner === 'company';
    if (dedicated && route && s.ship.location === route.to) {
      if (s.laneOpen(route.to, route.from)) this.act('RETURN_TO_SUPPLY_PICKUP', s.travel(route.from));
      return true;
    }
    if (route?.tender?.phase !== 'open' || (!bidding && (route.receipt || this.report.demandAction))) return dedicated;
    let result;
    if (this.demand === 'pass') {
      if (!route.passBlocker) result = this.act('PASS_SUPPLY_TENDER', s.passDemandTender(route.id));
    } else {
      const escort = this.demand === 'escort';
      const offer = escort ? route.escort : route.haul;
      const support = escort ? null : this.demand === 'own' ? route.escorts[0]?.id : route.protectedOnly ? 'hired' : null;
      if (offer && route.atPickup && (escort ? !route.escortBlocker : !route.routeBlocker && !route.haulBlocker)
        && (this.demand !== 'own' || support)) {
        result = this.act('ACCEPT_SUPPLY_TENDER', s.acceptContract(offer.id, support));
      }
    }
    if (result?.ok) this.report.demandAction = this.demand;
    return Boolean(result?.ok) || dedicated;
  }

  handleContact() {
    const s = this.session;
    const trade = ['trade', 'pass'].includes(this.contact);
    const info = trade ? EXCHANGE : BORDER;
    const view = s.getContactView();
    const opportunity = trade ? view.exchange : view.border;
    if (!opportunity && s.ship.location === info.staging) return this.act('CONFIRM_CONTACT', s.contactAction('listen')).ok;
    if (opportunity?.status !== 'open') return false;
    if (this.contact === 'pass') return this.act('PASS_EXCHANGE_TENDER', s.contactAction('pass-tender')).ok;
    if (this.contact === 'wait') return false;
    if (this.contact === 'courier') {
      return opportunity.courierBlocker ? false : this.act('BOOK_BORDER_TENDER', s.contactAction('courier')).ok;
    }
    const to = trade ? info.port : info.outpost;
    if (s.ship.location === to) {
      const blocker = trade ? opportunity.deliveryBlocker : opportunity.reliefBlocker;
      const action = trade ? 'first-tender' : 'relief';
      return blocker ? false : this.act('DELIVER_CONTACT_TENDER', s.contactAction(action)).ok;
    }
    const good = trade ? info.good : info.reliefGood;
    const need = (trade ? info.units : info.reliefUnits) - (s.market.hold[good]?.qty ?? 0);
    if (s.ship.location !== info.staging || !s.laneOpen(info.staging, to) || need > Trade.maxBuy(s, good)) return false;
    if (need > 0 && !this.act('BUY_CONTACT_CARGO', s.buyGoods(good, need)).ok) return false;
    return this.act('SAIL_CONTACT_TENDER', s.travel(to)).ok;
  }

  recoverStolenShip() {
    const s = this.session;
    if (s.company.cash <= this.reserve() + 8000) return false;
    let item = s.getShipRecoveryView().find((record) => record.actions);
    if (!item) return false;
    if (!item.filed && !item.actions.file && this.act('FILE_SHIP_CLAIM', s.fleetCommandAction('ship-recovery', item.id, 'file')).ok) {
      item = s.getShipRecoveryView().find(({ id }) => id === item.id);
    }
    if (!item.located && !item.actions.search && this.act('FOLLOW_SHIP_LEAD', s.fleetCommandAction('ship-recovery', item.id, 'search')).ok) {
      item = s.getShipRecoveryView().find(({ id }) => id === item.id);
    }
    if (item.located) {
      const method = !item.actions.seizure ? 'seizure' : !item.actions.settlement ? 'settlement' : null;
      if (method) this.act('RECOVER_SHIP', s.fleetCommandAction('ship-recovery', item.id, method));
      return false;
    }
    const hop = this.nextHopToward(item.clue);
    return Boolean(hop && this.act('FOLLOW_SHIP_TRAIL', s.travel(hop)).ok);
  }

  manageTerritory() {
    const s = this.session;
    const { active: view } = s.getTerritoryView();
    if (!view || view.tow) return;
    const { staging, entry, sites } = UNCHARTED_BY_REGION[this.territory];
    const target = view.base || Object.keys(sites).find(p=>!s.outposts.races[p]?.claimed);
    const action = (id) => this.act('EXPEDITION_' + id.toUpperCase(), s.territoryAction(id));
    if (view.atHome) {
      if (!view.pack.blocker) action('pack');
      if (!view.fuelOrder.blocker) action('reserve');
      if (s.ship.fuel < s.getFuelCapacity()) this.act('EXPEDITION_REFUEL', s.refuel());
      this.act('EXPEDITION_JUMP', s.travel(entry));
      return;
    }
    if (view.cache && s.getFuelCapacity() - s.ship.fuel >= 12) action('cache');
    if (view.reserve && (s.ship.fuel < view.home.fuel + 12)) action('transfer');
    if (view.patch && s.ship.integrity < 65) action('patch');
    if (view.treat) action('treat');
    if (view.port === target && !view.base) {
      if (!view.study.blocker) action('survey');
      if (view.surveyed[target]) action('mark');
    }
    const returnHome = !target || view.surveyed[target] || s.ship.integrity < 38 || view.daysOfStores <= (view.home?.days ?? 0) + 3;
    // A second-choice site can be several hops past the entry beacon.
    const destination = this.nextHopToward(returnHome ? staging : target) ?? this.nextHopToward(staging);
    if (!destination) {
      if (!view.towBlocker) action('tow');
      return;
    }
    if (!this.act('EXPEDITION_TRAVEL', s.travel(destination)).ok && !view.towBlocker) action('tow');
  }

  manageDesignOffice() {
    const s = this.session;
    const hull = 'Estuary', reactor = 'Tern Two';
    const order = { kind:'ship', hull, reactor, name:'Tide Ledger' };
    const v = s.designOfficeView(s.outposts.selected, order);
    const act = input => this.act('YARD_' + input.kind.toUpperCase(), s.designOfficeAction(v.port, input));
    if (!v.port) return;
    if (v.site?.built && !s.powers.pact && s.factions.standing.consortium>=65 && s.powers.accounts.consortium.ships)
      this.act('ALLIANCE',s.industrialAction('ally','consortium'));
    if (s.powers.pact?.id==='consortium' && !s.powers.pact.port && s.company.cash>120000)
      this.act('ORE_ORDER',s.industrialAction('repeat','consortium',v.port));
    if (v.site?.launched) {
      if (v.reserve) act({kind:'reserve'});
      if (v.site.sold || s.company.cash < 120000) return;
      if (v.expansion?.index === 1 && !v.expansion.blocker && s.company.cash > v.expansion.total+250000)
        act({kind:'expand',index:1});
      const slip = s.designOfficeView(v.port,{...order,line:1});
      if (slip.index !== 1 || !slip.line.built) return;
      if (slip.ready) {
        const bid = slip.bids.find(b=>!b.losses && b.total>slip.line.work.total);
        if (bid) act({kind:'sell',line:1,registry:slip.line.work.registry,buyer:bid.id,down:bid.down,total:bid.total});
      } else if (!slip.line.work && slip.ship && !slip.ship.blocker && s.company.cash>slip.ship.total+120000 &&
        slip.bids.some(b=>b.total>slip.ship.total)) act({...order,line:1});
      return;
    }
    if (v.reserve === false) act({kind:'reserve'});
    if (v.station && !v.station.reliefWatch) act({kind:'relief'});
    if (v.station?.staff < 48 && v.station.morale > 30 && s.outposts.project.online && s.company.cash > 1500)
      this.act('RESTORE_WATCH',s.outpostAction('station-staff'));
    if (!v.site) {
      const orbital = v.choices.find(c => c.type === 'orbital');
      if (!orbital.blocker) act({ kind:'construct', type:'orbital' });
      return;
    }
    if (v.ready && !v.blocked) { act({ kind:'launch' }); return; }
    if (v.site.work) return;
    const key = ['loft','power'].find(k => !v.tech.includes(k));
    if (key) {
      if (!v.options.find(o => o.key === key)?.blocker) act({ kind:'study', key });
    } else if (!v.drawings.some(p => p.name === hull)) {
      act({ kind:'save', plan:{ kind:'hull', name:hull, frame:'medium', allocation:{ cargo:3, tanks:2, grid:1, mounts:0 } } });
    } else if (!v.drawings.some(p => p.name === reactor)) {
      act({ kind:'save', plan:{ kind:'turbine', name:reactor, rating:2 } });
    } else if (v.ship && !v.ship.blocker) act(order);
  }

  manageOutpost() {
    const s = this.session;
    const { sites, active } = s.getOutpostView();
    if (!active) {
      const site = sites.find(({ pinned, blocker }) => pinned && !blocker);
      if (site) this.act('OUTPOST_FILE', s.outpostAction('file', site.port));
      return;
    }
    if (!active.started && !active.buildBlocker) this.act('OUTPOST_BUILD', s.outpostAction('start'));
    const ready = active.ships.find(({ blocker }) => !blocker);
    const contracting=this.exerciseColonyTrade && active.colony?.opened && active.council?.staff.governor && active.council.supplies.limit;
    const suppliers = contracting ? (active.stores.fuel + active.inbound.fuel < 15 ? 1 : 0)
      : this.exerciseColony && active.station?.opened ? 3 : this.exerciseStation ? 2 : 1;
    if(contracting && !suppliers){
      for(const e of active.ships)if(e.order?.duty==='supply'&&!e.order.stop&&!e.order.tender)
        this.act('RELEASE_SUPPLIER',s.outpostAction('recall',e.id));
    }
    if (ready && active.supplierCount < suppliers) this.act('OUTPOST_ASSIGN', s.outpostAction('assign', ready.id));
    if (!this.exerciseStation || !active.station) return;
    const station = active.station;
    if (station.canPlan) { this.act('STATION_PLAN', s.outpostAction('station-plan')); return; }
    if (!station.started && !station.buildBlocker) this.act('STATION_BUILD', s.outpostAction('station-build'));
    if (station.started && !station.watch.length) {
      const guard = active.ships.filter(({ guardBlocker }) => !guardBlocker)
        .sort((a, b) => s.fleetView(s.getFleetShip(b.id)).getCombatRating() - s.fleetView(s.getFleetShip(a.id)).getCombatRating())[0];
      if (guard) this.act('STATION_GUARD', s.outpostAction('guard', guard.id));
    }
    if (station.opened && !station.exportEnabled) this.act('STATION_EXPORT', s.outpostAction('station-export'));
    if (station.opened && station.integrity < 75 && !station.repairBlocker) this.act('STATION_REPAIR', s.outpostAction('station-repair'));
    if (this.exerciseYard && station.opened) this.manageDesignOffice();
    if (!this.exerciseColony || !active.colony) return;
    const colony = active.colony;
    if (colony.canPlan) this.act('COLONY_PLAN', s.outpostAction('colony-plan'));
    else if (!colony.started && !colony.readyToBuild) this.act('COLONY_ASSEMBLE', s.outpostAction('colony-build',colony.programme?.quote.deposit));
    else if (!colony.opened && !colony.landingBlocker) this.act('COLONY_LAND', s.outpostAction('colony-land'));
    else if (colony.opened && !colony.exportEnabled) this.act('COLONY_EXPORT', s.outpostAction('colony-export'));
    if(colony.ecology&&colony.population&&s.company.cash>6000){
      const plots=Object.entries(colony.ecology.plants);
      const patch=plots.find(([,p])=>p.risk)||plots.find(([,p])=>p.stage===2&&!p.identified);
      if(patch){
        const [id,p]=patch;
        const order=!p.identified?'identify':colony.stock.parts>2?'contain':'clear';
        this.act('FIELD_CREW',s.outpostAction('colony-flora',id+':'+order+':'+p.kind));
      }
      const ripe=plots.find(([,p])=>p.identified&&p.stage===2&&!p.risk&&colony.stock[nativeFlora[p.kind].good]<colony.bills.surface[nativeFlora[p.kind].good]);
      if(ripe)this.act('HARVEST',s.outpostAction('colony-flora',ripe[0]+':harvest:'+ripe[1].kind));
    }
    if (this.exerciseColonyTrade && colony.opened) {
      if (active.blockade?.closed) {
        if (!active.protectStores) this.act('PROTECT_STORES',s.outpostAction('protect-stores'));
        const plant=active.industry.find(item=>item.id==='fuelPlant');
        if (plant && !plant.machine && !plant.blocker) this.act('BUILD_FUEL',s.outpostAction('industry','fuelPlant'));
        return;
      }
      if (!active.commerce.opened) this.act('COLONY_TRADE', s.outpostAction('trade-agreement'));
      if (!active.protectStores) this.act('PROTECT_STORES',s.outpostAction('protect-stores'));
      const electrolysis=active.industry.find(i=>i.id==='fuelPlant');
      if(electrolysis && !electrolysis.machine && colony.profile.melt && active.council?.staff.governor){
        if(!electrolysis.blocker&&s.company.cash>=electrolysis.cost+18000)
          this.act('BUILD_FUEL',s.outpostAction('industry','fuelPlant'));
        else if(!electrolysis.requested)this.act('FUEL_MATERIALS',s.outpostAction('industry-request','fuelPlant'));
      }
      if(colony.quarry)this.act('CONSERVE_PARTS',s.outpostAction('colony-quarry'));
      const chief=active.council?.slate.find(x=>x.key==='governor')?.applicants?.[0];
      if(!active.council?.staff.governor && chief && s.company.cash>5000)
        this.act('GOVERNOR',s.outpostAction('council','hire:governor:0'));
      if(active.council?.staff.governor && !active.council.supplies.limit){
        for(const rule of ['supplies:30000','floor:10000','repairs:1800'])
          this.act('MANDATE',s.outpostAction('council',rule));
      }
      if (active.incidents?.active.some(item=>item.slot==='local' && !item.reason))
        this.act('LOCAL_REPAIR',s.outpostAction('resolve-incident','local'));
      const order = colony.profile.melt ? [['A1','water'],['B1','farm'],['B2','farm'],['A2','water']]
        : [['B1','farm'],['A1','recycler'],['B2','farm'],['A2','recycler']];
      // Reserve the next project's materials instead of stripping the depot to
      // fill the surface warehouse. Wait for a working water supply first.
      for (const [id,type] of order) {
        const plot=colony.zoning.plots.find(item=>item.id===id);
        if(!plot || plot.type!=='empty')continue;
        const model=plot.options.find(model=>model.type===type);
        if(!model)continue;
        if(!model.blocker)this.act('COLONY_DISTRICT',s.outpostAction('colony-district',id+':'+type));
        else if(colony.kit!==type)this.act('COLONY_KIT',s.outpostAction('colony-kit',type));
        break;
      }
    }
  }

  manageMining() {
    const s = this.session;
    const site = s.getMiningView('cinder-belt').find(({ id }) => id === 'ember');
    if (!site) return false;
    const order = (kind, value) => this.act('MINE_' + kind.toUpperCase(), s.miningAction(kind, 'ember', value));
    if (!site.scan && site.atSite) {
      order('survey');
      return true;
    }
    if (!site.scanReady) return true;
    if (!site.permit && site.atSite) {
      order('claim');
      return true;
    }
    if (this.mining !== 'solo') {
      const a = site.assignment;
      if (this.mining==='mill' && site.remaining>=MILL.ore && !s.mining.claims.ember.works && !s.mining.claims.ember.nextMill)
        order('next-mill',1);
      if (a && !['flex','mill'].includes(this.mining) && !a.eta && !a.escort && !site.outlets.find(x => x.port === a.destination)?.units) {
        const alternative = site.outlets.find(x => x.units > 0);
        if (alternative) order('buyer', alternative.port);
      }
      if (!site.assignment) {
        const candidate = site.candidates.find(({ blocker }) => !blocker);
        if (candidate) {
          order('assign', candidate.id);
          if (['flex','mill'].includes(this.mining)) order('policy','flex');
          if (this.mining === 'escort') order('fleet-cover');
          if (this.mining === 'own') {
            const escort = s.getMiningView('cinder-belt').find(({ id }) => id === 'ember').escorts.find(({ blocker }) => !blocker);
            if (escort) order('assign-escort', escort.id);
          }
        }
      }
      return false;
    }
    if (site.hand?.ready) return true;
    if (site.buyerHere?.units) {
      order('sell');
      return true;
    }
    const port = site.hand?.cargo ? site.refinery : site.port;
    if (s.ship.location !== port) {
      if (s.ship.fuel < 28 && s.company.cash > 1000) this.act('MINE_FUEL', s.refuel());
      const hop = this.nextHopToward(port);
      if (hop) {
        const days = s.voyageDaysFor(hop, s.laneDays(s.currentSystem, systemById[hop]));
        if (!s.getLaunchBlocker(s.getVoyageFuel(days), hop, days)) this.act('MINE_TRANSIT', s.travel(hop));
      }
      return true;
    }
    if (site.atSite && site.stock && site.capacity) {
      order('load');
      order('cover');
    } else if (site.atSite && site.remaining > 0 && !site.rig && s.company.cash >= 525) order('cut');
    return true;
  }

  manageCinder() {
    const s = this.session;
    const { offer, current, oreRoute } = s.getSupplyChainView();
    if (this.cinder === 'route') {
      const candidate = oreRoute.candidates.find((entry) => !entry.blocker);
      if (!oreRoute.assigned && candidate) this.act('ASSIGN_ORE_ROUTE', s.setCinderOreRoute(candidate.id, true));
      if (offer && current.leg === 'plates') this.act('PASS_CINDER_PLATES', s.passSupplyChain(offer.contract.id));
      return false;
    }
    if (offer && this.cinder === 'pass') {
      this.act('PASS_CINDER', s.passSupplyChain(offer.contract.id));
      return false;
    }
    if (offer && s.ship.location === offer.contract.origin && !offer.quote.blocker && offer.quote.chance >= 55) {
      if (this.act('ACCEPT_CINDER', s.acceptContract(offer.contract.id)).ok) {
        this.report.missionsAccepted += 1;
        this.report.kinds.Freight = (this.report.kinds.Freight ?? 0) + 1;
        return true;
      }
    }
    if (s.region !== CINDER_CHAIN.region || this.cinder !== 'haul') return false;
    const target = offer?.contract.origin;
    const hop = target ? this.nextHopToward(target) : null;
    if (hop && s.day + s.plotCourse(target).days <= offer.contract.expiryDay && this.act('CINDER_PICKUP', s.travel(hop)).ok) return true;
    // Wait at the refinery for the batch we brought in to come off the rolls.
    return current?.phase === 'processing' && s.ship.location === CINDER_CHAIN.legs.ore.to && s.company.cash > this.reserve();
  }

  // The derelict start: sell what she can spare, buy parts, keep a work party
  // aboard, fly back to her when there's something to do, and take her home.
  // Returns true when it used the turn.
  manageDerelict() {
    const s = this.session;
    const d = s.derelict;
    if (!Derelict.isAdrift(s)) return false;
    const careful = this.style === 'careful';
    const at = s.ship.location === DERELICT_RULES.station && !s.ship.travelPlan;
    const left = s.derelictDaysLeft;
    // A careful owner keeps about a week of wages back; a reckless one spends to the bone.
    const reserve = () => (careful ? (s.dailyWages + Derelict.partyWages(s)) * 6 + 1500 : 1500);
    if (at && !s.ship.yardWork && !Derelict.rescueBlocker(s)) {
      if (this.act('RESCUE', s.rescueDerelict()).ok) { this.report.derelict = `rescued@${s.day}`; return true; }
    }
    const needParts = SYSTEM_ORDER.filter((k) => DERELICT_SYSTEMS[k].required && !d.systems[k].parts);
    const partsCost = needParts.reduce((a, k) => a + Derelict.partsPrice(s, k), 0);
    if (at) {
      if (d.salvage.labStores === 'aboard') this.act('SELL_LAB', s.sellDerelictSalvage('labStores'));
      // A careful owner keeps the survey suite unless the parts can't be paid for in time.
      if (d.salvage.surveySuite === 'aboard' && (!careful || s.company.cash < partsCost + reserve())) this.act('SELL_SUITE', s.sellDerelictSalvage('surveySuite'));
    }
    if (!s.ship.travelPlan) {
      for (const k of needParts) {
        if (Derelict.partsBlocker(s, k) || s.company.cash - Derelict.partsPrice(s, k) < reserve()) break;
        this.act(`PARTS_${k}`, s.buyDerelictParts(k));
      }
    }
    if (at) {
      // Enough hands to finish in time, and enough people to fly her.
      const workLeft = Object.entries(DERELICT_SYSTEMS).filter(([, sys]) => sys.required).reduce((a, [k, sys]) => a + sys.work - d.systems[k].work, 0);
      const perDay = workLeft / (DERELICT_RULES.workPerHand * Math.max(3, left - 8));
      const forWork = Derelict.currentJob(s) ? Math.ceil(perDay) : 0;
      // Hands to fly her only once the last parts are aboard.
      const forCrew = !needParts.some((k) => !d.systems[k].parts) && Derelict.requiredLeft(s).length <= 1 ? DERELICT_RULES.crewToFly - s.company.crew.length : 0;
      const target = Math.min(DERELICT_RULES.partyMax, Math.max(forWork, forCrew));
      // Nothing to work on and nothing coming soon: pay the party off.
      if (!Derelict.currentJob(s) && Derelict.requiredLeft(s).length && d.crew.length && s.company.cash < partsCost) {
        for (let i = d.crew.length - 1; i >= 0; i--) {
          if (!d.crew[i].isPartner) this.act('RELEASE_PARTY', s.releaseFromParty(i));
        }
      }
      const lastStep = !Derelict.requiredLeft(s).length;
      while (d.crew.length < target && s.company.availableCrew.length && s.company.cash > (lastStep ? 500 : reserve() + 2000)) {
        const best = s.company.availableCrew.map((c, i) => ({ i, c, v: c.attributes.engineering - c.wage / 5 })).filter(({ c }) => !c.characterId).sort((a, b) => b.v - a.v)[0];
        if (!best || !this.act('HIRE_PARTY', s.hireToParty(best.i)).ok) break;
      }
      // Everything works and only hands are missing: wait here for more recruits.
      // Broke, though, and nobody will sign: go and earn first.
      if (lastStep && s.company.cash > 1500) { this.lastAction = 'WAIT_DERELICT'; return true; }
      // When the last system is close, stay and help rather than fly off.
      if (!Derelict.requiredLeft(s).some((k) => !d.systems[k].parts) && Derelict.requiredLeft(s).length && Derelict.workforce(s) > 0) {
        const remaining = Derelict.requiredLeft(s).reduce((a, k) => a + DERELICT_SYSTEMS[k].work - d.systems[k].work, 0);
        const days = Math.ceil(remaining / Derelict.workforce(s));
        if (days <= 4 || left <= 6 || s.company.cash > (s.dailyWages + Derelict.partyWages(s)) * days + 2200) {
          this.lastAction = 'WAIT_DERELICT'; return true;
        }
      }
      return false;
    }
    // Away: go back to her when there's something only the Drift can do.
    if (s.ship.activeContract || s.ship.travelPlan) return false;
    const ready = !Derelict.requiredLeft(s).length && (Derelict.totalCrew(s) >= DERELICT_RULES.crewToFly || s.company.cash > 4000 || left <= 8);
    const partsAffordable = needParts.length && s.company.cash - Derelict.partsPrice(s, needParts[0]) >= reserve() && !s.currentSystem.yard;
    const idleParty = d.crew.length && !Derelict.currentJob(s);
    const nearlyDone = !needParts.length && Derelict.requiredLeft(s).length && left <= 10;
    if (ready || partsAffordable || nearlyDone || (idleParty && needParts.length && s.company.cash >= Derelict.partsPrice(s, needParts[0]))) {
      const hop = this.nextHopToward(DERELICT_RULES.station);
      if (hop && !s.getLaunchBlocker(s.getVoyageFuel(s.getVoyageDays(s.laneDays(s.currentSystem, systemById[hop]))))) {
        this.act(`TRAVEL_${hop}`, s.travel(hop));
        return true;
      }
    }
    return false;
  }

  // The law: a careful owner settles with the Patrol as soon as the record
  // is anything but clean and the station can take the payment.
  manageLaw() {
    const s = this.session;
    if ((s.heat ?? 0) < 5 || s.getSettleBlocker()) return;
    if (s.company.cash - s.getSettleCost() < this.reserve()) return;
    this.act('SETTLE', s.settleWithPatrol());
  }

  // Raises: a careful owner pays officers and anyone worth keeping when the
  // money is there; a reckless one says no.
  manageCrewDebriefs() {
    const s = this.session;
    const ships = [{ id: 'flagship', crew: s.company.crew }, ...s.fleet];
    for (const ship of ships) {
      const entry = ship.id === 'flagship' ? null : ship;
      for (const person of ship.crew) {
        const view = safetyView(s, person, entry);
        if (!view?.jobs.length) continue;
        for (const job of view.jobs) {
          const response = s.company.cash - view.cost >= this.reserve() ? 'backed' : 'heard';
          this.act('CREW_DEBRIEF', s.reviewCrewJob(ship.id, person.name, job.id, response));
        }
      }
    }
  }

  replyToRequest({key,q,r,c,blocker,bonus,firm},careful){
      const s=this.session;
      const danger=q.kind==='danger';
      const spare=r.crew.filter(c=>c.isFit).length>r.ship.minCrew;
      // Compare the generous leave policy with a return plan. A spare hand
      // today does not guarantee a berth when the leave is over.
      const planned=this.legacyPolicy==='roster'&&q.kind==='leave';
      const covered=planned&&!blocker&&spare&&!s.shoreLeave.some(l=>l.from===r.id)&&
        s.company.cash>=this.reserve()+21*s.crewDailyPay(c,r);
      const action=planned?(covered?'first-berth':!q.delayed?'later':'decline'):
        danger?(careful||firm?s.company.cash>bonus*10?'bonus':'standDown':'insist'):
        !blocker&&(q.kind==='promotion'||spare&&this.exerciseFamily)?'grant':
        !q.delayed?'later':'decline';
      if(action==='decline'&&q.due-s.day>2)return false;
      if(!this.act('CREW_REQUEST',s.answerRequest(key,action)).ok)return false;
      this.report.responses[action==='first-berth'?'grant':action]++;
      return action!=='standDown';
  }

  manageRaises(careful) {
    const s = this.session;
    for(const item of requests(s))this.replyToRequest(item,careful);
    if(this.exerciseForge){
      const desk=forgeView(s);
      const a=desk.applications.find(x=>!x.blocker&&s.company.cash>this.reserve()+x.stake+10000);
      if(a)this.act('FORGE_BACK',s.forgeAction('back',a.key));
      for(const {f,ships} of desk.firms)for(const {b,blocked,odds} of ships){
        if(!b.offer||blocked||s.company.cash<this.reserve()+b.offer.fee||odds<82)continue;
        this.act('FORGE_HIRE',s.forgeAction('hire',f.id+'|'+b.offer.id));
      }
    }
    if(this.exerciseFamily&&!this.report.familyHires&&!s.ship.travelPlan&&s.hasOpenBunk()){
      const index=s.company.crew.findIndex(c=>c.isPartner);
      const relative=index<0?null:familyCandidate(s,s.company.crew[index],s.ship);
      if(relative?.targets.some(h=>h.id==='flagship') && s.company.cash>relative.fee+7*relative.pay){
        const result=s.recruitFamily({id:'flagship',index,target:'flagship',seed:relative.seed});
        if(this.act('FAMILY_HIRE',result).ok)this.report.familyHires++;
      }
    }
    for(const {c,id,index,entry} of negotiations(s)){
      if(!c.outsideOffer||c.outsideOffer.accepted||c.outsideOffer.due<=s.day)continue;
      const terms=payReview(s,c,entry);
      const wage=minimum(terms,3);
      if(terms.blocker)continue;
      const keep=careful && !this.releaseOffers && s.company.cash>this.reserve()+30*wage && (c.post||c.isCaptain||c.level>=3);
      const result=s.offerSalary(id,index,wage,3,!keep);
      this.act(keep?'RETAIN':'LET_GO',result);
      if(result.ok){
        const key=keep?'retained':'releasedToRivals';
        this.report[key]=(this.report[key]??0)+1;
      }
    }
    [...s.company.crew].forEach((c) => {
      if (!c.raiseAsk||c.outsideOffer?.accepted) return;
      const i = s.company.crew.indexOf(c);
      const agree = careful && s.company.cash > 25000 && (Boolean(c.post) || c === s.ship.captain || c.characterId || (c.raiseRefusals ?? 0) >= 2);
      this.act(agree ? 'RAISE_YES' : 'RAISE_NO', s.answerRaise(i, agree));
      this.report.raises = (this.report.raises ?? 0) + (agree ? 1 : 0);
      this.report.raisesRefused = (this.report.raisesRefused ?? 0) + (agree ? 0 : 1);
    });
    if (!s.fleetCommand.chartered) return;
    for (const entry of s.fleet) {
      for (const [index, crew] of entry.crew.entries()) {
        if (!crew.raiseAsk) continue;
        const accept = careful && s.company.cash > this.reserve() && (crew.post || crew.characterId || (crew.raiseRefusals ?? 0) >= 2);
        const decision = accept ? 'accept' : 'refuse';
        if (this.act('FLEET_PAY', s.crewPayDecision(entry.id, index, decision)).ok) {
          const key = accept ? 'raises' : 'raisesRefused';
          this.report[key] = (this.report[key] ?? 0) + 1;
        }
      }
    }
  }

  manageCareer() {
    const s = this.session;
    if (s.company.cash < this.reserve() + 2000) return false;
    for (const corridor of s.getSurveyRegionView(s.region)) {
      if (!corridor.blocker) this.act('FILE_SURVEY_CHART', s.fileSurveyChart(corridor.id));
    }
    for (const entry of s.fleet) {
      if (availableCommandReview(s, entry)) this.act('COACH_CAPTAIN', s.fleetCommandAction('captain-review', entry.id, 'coached'));
    }
    for (const [index, person] of s.company.crew.entries()) {
      const treatment = careQuote(s, s.ship, person);
      if (treatment && !treatment.blocker) this.act('TREAT_CREW', s.crewCare('flagship', index));
    }
    if (s.company.crew.some((person) => person.career?.course)) {
      this.lastAction = 'WAIT_FOR_TRAINING';
      return true;
    }
    const candidate = s.company.crew.findIndex((person) => {
      if (person.isFounder || person.career?.courses || !person.isFit) return false;
      const school = trainingView(s, s.ship, person);
      return school && !school.blocker;
    });
    return candidate >= 0 && this.act('ENROLL_CREW', s.crewTraining('flagship', candidate, 'enroll')).ok;
  }

  chooseJobLead(contract) {
    const s = this.session;
    const normal = s.getContractQuote(contract);
    const options = s.activeCrew().filter((person) => person.name !== normal.actor
      && s.getSuccessChance({ ...contract, jobLead: person.name }) >= Math.max(67, normal.chance - 5));
    options.sort((a, b) => a.career.commandJobs - b.career.commandJobs || b.effectiveSkill(normal.skill) - a.effectiveSkill(normal.skill));
    return options[0]?.name ?? null;
  }

  // Fill empty officer posts with the best-suited hand, on every ship.
  manageOfficers() {
    const s = this.session;
    if(this.exerciseAcademy){
      for(const {id,crew,ship} of [{id:'flagship',crew:s.company.crew,ship:s.ship},...s.fleet]){
        if(ship.captain && crew.some(c=>c!==ship.captain && !c.post && c.isFit))
          this.act('WATCH_PLAN',s.fillWatch(id));
      }
      if(s.company.cash>this.reserve()+2500 && !s.company.crew.some(c=>c.study)){
        const i=s.company.crew.findIndex(c=>!c.isFounder && c.isFit && c.fatigue<40 && !c.career?.course &&
          !c.education?.length && c.profession);
        if(i>=0)this.act('ONLINE_COURSE',s.academyAction('flagship',i,s.company.crew[i].profession.talent,'online','normal'));
      }
      return;
    }
    const fill = (crew, ship, set) => POST_IDS.forEach((postId) => {
      if (crew.some((c) => c.post === postId)) return;
      const skill = POSTS[postId].skill;
      const best = crew.map((c, i) => ({ c, i })).filter(({ c }) => !c.post && c !== ship.captain && c.isFit && (c.attributes[skill] ?? 0) >= 50)
        .sort((a, b) => b.c.attributes[skill] - a.c.attributes[skill])[0];
      if (best) set(best.i, postId);
    });
    fill(s.company.crew, s.ship, (i, p) => this.act('SET_POST', s.setPost(i, p)));
    (s.fleet ?? []).forEach((e) => fill(e.crew, e.ship, (i, p) => this.act('FLEET_POST', s.setFleetPost(e.id, i, p))));
  }

  // In free play with money in the bank, a careful captain licenses the gate
  // when passing through and lets the work take the ship into the Shoals.
  manageGate() {
    const s = this.session;
    if (s.status !== 'freeplay' || s.hasGateLicence() || s.company.cash < 150000) return;
    if (!s.serviceBook.firstProvenDay && !s.serviceBook.active) return;
    if (!s.getLicenceBlocker()) this.act('BUY_GATE_LICENCE', s.buyGateLicence());
  }

  // Once the first ship is paid off, a careful captain orders the next size
  // up, flies the old ship while it's built, then takes delivery on finance.
  manageShipyard() {
    const s = this.session;
    if (s.status !== 'freeplay' || !s.currentSystem.yard) return;
    if (s.shipOrder) {
      const q = s.getDeliveryQuote();
      if (!q.financeBlocker && this.act('TAKE_DELIVERY', s.takeDelivery(true)).ok) this.report.shipsBought = (this.report.shipsBought ?? 0) + 1;
      return;
    }
    if (!s.serviceBook.firstProvenDay) return;
    if (s.loan.balance > 0) return;
    const frame = s.ship.design?.frame ?? FRAME_OF_TEMPLATE[s.ship.templateId];
    const classId = UPGRADE_CLASS[frame];
    if (!classId) return;
    const stats = designStats(SHIP_CLASSES[classId].design);
    if (s.company.crew.length > stats.maxCrew) return;
    if (s.company.cash < stats.price * 0.35 + this.reserve()) return;
    this.act(`ORDER_${classId}`, s.orderShip(SHIP_CLASSES[classId].design, `${s.company.name.split(' ')[0]} ${classId}`));
  }

  // First lane on the shortest-hop route to `targetId` (breadth-first over the lane map).
  nextHopToward(targetId) {
    const start = this.session.ship.location;
    const prev = { [start]: null };
    const queue = [start];
    while (queue.length) {
      const id = queue.shift();
      if (id === targetId) break;
      for (const next of systemById[id]?.connectedSystems ?? []) {
        if (next in prev || !this.session.laneOpen(id, next)) continue;
        prev[next] = id;
        queue.push(next);
      }
    }
    if (!(targetId in prev) || targetId === start) return null;
    let hop = targetId;
    while (prev[hop] !== start) hop = prev[hop];
    return hop;
  }

  // Once the loan is clear and there's money to spare, a careful owner buys a
  // used ship for the fleet with cash and hires a captain for it.
  manageFleet() {
    const s = this.session;
    if (!operatingEligible(s) || s.ship.travelPlan) return;
    if (this.specialist) {
      if (s.fleet.length || !s.currentSystem.yard || s.shipOrder) return;
      const plan = s.specialistPlans(this.specialist)
        .filter(p=>!p.blocker && p.condition>=65 && p.closing>=5000 && p.remaining>=this.reserve())
        .sort((a,b)=>b.closing-a.closing)[0];
      if (plan && this.act('BUY_SPECIALIST',s.buySpecialist(plan.token)).ok) this.report.fleetBought++;
      return;
    }
    const skiff = s.getHangarView();
    const qualified = s.getServiceView().trial.packetQualified;
    if (!this.reserveSkiff && !s.fleet.length && qualified && skiff?.state === 'berthed' && !skiff.blocker && s.activeCrew().length > s.ship.minCrew
      && s.company.cash >= this.reserve() + 3000) this.act('UNBERTH_ROUTE_SKIFF', s.fleetCommandAction('unberth-skiff'));
    if (!s.fleet.length && !s.serviceBook.firstProvenDay && s.currentSystem.yard && s.region === 'reach'
      && qualified && s.reputation >= SERVICE_ROUTE.minimumReputation) {
      const listing = s.getShipMarket().filter((ship) => ship.condition >= 65).sort((a, b) => a.price - b.price)[0];
      if (listing) {
        const quote = s.quoteFleetShip({ price: listing.price });
        const reserve = this.reserve() + 4000 + 2 * Math.max(0, quote.weeklyPayment - quote.currentWeekly);
        if (!quote.financeBlocker && s.company.cash >= quote.downPayment + reserve
          && (!this.purchaseCheck||this.purchaseCheck(listing,true))
          && this.act('FLEET_ROUTE_BUY', s.buyUsedForFleet(listing.id, true)).ok) {
          this.report.fleetBought += 1;
        }
      }
    } else if (s.serviceBook.firstProvenDay && s.currentSystem.yard && !s.shipOrder && s.loan.balance <= 0 && s.fleet.length < 2) {
      const listing = s.getShipMarket().slice().sort((a, b) => b.condition - a.condition)[0];
      if (listing && s.company.cash >= listing.price + this.reserve() + 60000
        && (!this.purchaseCheck||this.purchaseCheck(listing))
        && this.act('FLEET_BUY', s.buyUsedForFleet(listing.id, false)).ok) this.report.fleetBought = (this.report.fleetBought ?? 0) + 1;
    }
    for (const entry of s.getRouteSetup()) {
      const captain = entry.candidates.find((person) => !person.blocker);
      if (captain) this.act('PROMOTE_ROUTE_CAPTAIN', s.appointRouteCaptain(entry.id, captain.name));
    }
    // Captains unavailable internally are hired from the local recruits.
    s.fleet.forEach((e) => {
      if (e.ship.captain || !s.canMeetFleetShip(e) || s.recruitSystem !== s.ship.location) return;
      const veteran = s.getCrewDepartures().find(({ ready, person, terms, targets }) => ready && !terms.safeDays
        && commandReadiness(person).ready && s.company.cash >= this.reserve() + terms.signing
        && targets.some(({ id, free }) => id === e.id && free > 0));
      if (veteran && this.act('FLEET_REHIRE_VETERAN', s.rehireCrew(veteran.id, e.id)).ok) {
        this.report.hires += 1;
        return;
      }
      const best = s.company.availableCrew.map((c, i) => ({ i, v: c.attributes.command - c.wage / 10 })).sort((a, b) => b.v - a.v)[0];
      if (best && this.act('FLEET_HIRE', s.hireToFleet(e.id, best.i)).ok) this.report.hires += 1;
    });
  }

  manageService() {
    const s = this.session;
    if (!operatingEligible(s) || !s.fleet.length || s.company.cash < this.reserve() + 3000) return;
    const view = s.getServiceView();
    if (view.active) {
      const entry = s.getFleetShip(view.active.entryId);
      if (s.campaignPace === 'long' && !view.renewal && view.termsProven > 0 && view.active.slot === 0) {
        this.act('RENEW_ARCLIGHT', s.setServiceRenewal(DAYS_PER_YEAR));
      }
      if (!view.standbyBlocker && view.nextDeparture <= s.day + 1
        && (entry.holdUntil > view.nextDeparture + SERVICE_ROUTE.departureGrace
          || entry.ship.travelPlan?.daysRemaining > view.nextDeparture + SERVICE_ROUTE.departureGrace - s.day)) {
        this.act('STANDBY_MARROW', s.reserveServiceCover());
      }
      return;
    }
    if (view.blocker) return;
    for (const entry of view.candidates) {
      if (entry.blocker) continue;
      const term = entry.terms.find((q) => q.key === 'standard' && !q.blocker && q.score > q.target)
        ?? entry.terms.find((q) => q.key === 'discount' && !q.blocker && q.score > q.target)
        ?? entry.terms.find((q) => q.key === 'packet' && !q.blocker && q.score > q.target);
      if (!term) continue;
      s.setFleetOrder(entry.id, 'repairBelow', 70);
      this.act('BID_SUPPLY_RUN', s.bidForService(entry.id, term.key));
      return;
    }
  }

  serviceYardHop() {
    const s = this.session;
    if (!operatingEligible(s) || s.serviceBook.firstProvenDay || s.region !== 'reach' || s.serviceBook.active
      || SERVICE_ROUTE.ports.includes(s.ship.location) || s.company.cash < Math.max(3000, s.dailyWages * 5)) return null;
    return this.nextHopToward(SERVICE_ROUTE.ports[0]) ?? this.nextHopToward(SERVICE_ROUTE.ports[1]);
  }

  // Cash the careful bot keeps on hand: two loan payments plus two weeks of wages.
  // Trade on the side: sell anything that shows a profit (or has sat too
  // long), and fill spare hold with whatever the next stop should want.
  sellGoods() {
    const s = this.session;
    const bid = this.trade && s.market.hold.parts?.qty >= 12 && s.industrialFreight();
    if (bid && !bid.blocker && bid.price >= Math.max(bid.spot ?? 0, bid.basis))
      this.act('DELIVER_PARTS', s.industrialAction('parts',bid.id));
    const view = s.getMarketView();
    const atTarget = this.tradeDest === s.ship.location;
    view.goods.filter((g) => g.maxSell > 0).forEach((g) => {
      const q = Trade.quote(s, s.ship.location, g.id, g.maxSell, 'sell');
      const stale = s.day - (s.market.hold[g.id]?.since ?? s.day) > 20;
      const floor = atTarget ? 0.9 : 1.05;
      if (q.avg >= g.avgCost * floor || stale || s.company.cash < this.reserve() / 2) this.act(`SELL_${g.id}`, s.sellGoods(g.id, 'max'));
    });
    if (!Trade.holdUsed(s)) this.tradeDest = null;
  }

  // Buy for a known market at the destination, sized so the price walk
  // there still leaves a margin.
  buyGoodsFor(dest, contract = null) {
    const s = this.session;
    if (!dest || s.ship.travelPlan || Trade.holdUsed(s)) return;
    const run = Trade.bestRun(s, s.ship.location, dest);
    if (!run || run.margin / run.buy < 0.15) return;
    const budget = Math.min(s.company.cash * 0.5, s.company.cash - this.reserve() - 5000);
    if (budget < run.buy * 10) return;
    const room = s.getCargoCapacity() - Trade.holdUsed(s) - Trade.reservedFor(s, contract);
    const keep = Math.floor(Trade.normalStock(dest, run.good) * 2 * (1 - (run.buy * 1.1) / run.sell) / TRADE_RULES.stockImpact);
    const qty = Math.min(Trade.maxBuy(s, run.good), room, keep, Math.floor(budget / (run.buy * 1.1)));
    if (qty >= 10) {
      const r = this.act(`BUY_${run.good}`, s.buyGoods(run.good, qty));
      if (r.ok) { this.report.trades = (this.report.trades ?? 0) + 1; this.tradeDest = dest; }
    }
  }

  reserve() {
    const s = this.session;
    return s.loan.weeklyPayment * 2 + (s.dailyWages + s.fleetWages + s.officeDailyCosts) * 14 + 4000;
  }

  manageLoan() {
    const s = this.session;
    if (s.loan.balance <= 0) return;
    const spare = s.company.cash - this.reserve() - 25000;
    if (spare > 5000) this.act('PAY_LOAN', s.payLoanExtra(spare));
  }

  buyModules() {
    const s = this.session;
    if (!s.currentSystem.yard) return;
    for (const id of MODULE_PRIORITY) {
      if (s.hasModule(id) || s.getModuleBlocker(id)) continue;
      if (s.company.cash - MODULES[id].price < this.reserve() + 10000) return;
      if (this.act(`BUY_${id}`, s.buyModule(id)).ok) this.report.modulesBought += 1;
    }
  }

  pickBestMission(destination = null) {
    const s = this.session;
    const repairRate = s.getRepairQuote('HULL').costPerPoint;
    const policy = this.workPolicy;
    const board = policy === 'public' ? [...s.contractBoard.contracts] : [...s.contractBoard.contracts, ...s.getCommissionOffers()];
    if(this.competeForge){
      const bids=forgeView(s).firms.flatMap(x=>x.ships).filter(x=>x.bid&&!x.blocked&&x.bid.origin===s.ship.location)
        .map(x=>x.bid).filter(c=>(!destination||c.destination===destination)&&!s.getContractBlocker(c));
      if(bids.length)return bids.sort((a,b)=>b.payout-a.payout)[0];
    }
    if (this.compareTerms) board.push(...s.getCommissionOffers(true).filter(c=>c.commission.fullOnly));
    const scored = board
      .filter(c => !this.excludeContracts?.includes(c.type))
      .filter(c => !this.extractionOnly || c.type === 'Mining')
      .filter(c => policy === 'public' || policy === 'mixed' || (policy === 'survey' ? ['Scouting','Survey','Prospecting']
        : policy === 'security' ? ['Escort','Bounty Hunt']
        : policy === 'recovery' || policy === 'mining' ? ['Salvage Lead','Scrapping','Mining'] : ['Smuggling','Piracy']).includes(c.type))
      .filter((c) => !destination || c.destination === destination)
      .map((offer) => {
        const lead = this.style === 'careful' && s.setupChoices.tiered && !this.exerciseCareer
          ? s.recommendLead(offer).name : null;
        const c = lead ? { ...offer, jobLead: lead } : offer;
        return { c, q: s.getContractQuote(c) };
      })
      .filter(({c,q}) => !this.selectiveRaids || c.type !== 'Piracy' || (q.chance >= 70 && s.heat < 10))
      .filter(({ c, q }) => !q.blocker && (this.style === 'reckless' || !q.illegal || policy === 'outlaw' || Boolean(s.debtRecovery.opened && c.shadowBroker)))
      .map(({ c, q }) => {
        if (this.style === 'reckless') return { contract: c, score: q.payout };
        const pFail = q.outcomes.failureChance / 100;
        const score = q.margin - pFail * 10 * repairRate - (s.ship.integrity < 50 ? c.risk * 40 : 0);
        const homeward = !Derelict.isAdrift(s) ? 1 : c.destination === DERELICT_RULES.station ? 1.8 : systemById[DERELICT_RULES.station].connectedSystems.includes(c.destination) ? 1 : 0.6;
        const trial = operatingEligible(s) && !s.serviceBook.termsProven && !s.serviceBook.active && isCorridorTrial(c);
        return { contract: c, score: (score / q.days) * (policy === 'mining' && c.type === 'Mining' ? 4 : policy === 'outlaw' && c.type === 'Piracy' && !this.selectiveRaids && s.heat < 25 ? 2 : 1) * (score > 0 ? homeward * (trial ? 1.35 : 1) : 1) };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    return scored[0]?.contract ?? null;
  }
}
