import GameSession from '../engine/GameSession.js';
import { estimateOptionValue } from '../engine/EventDirector.js';
import { systemById } from '../data/systems.js';
import { MODULES } from '../data/rules.js';
import { SHIP_CLASSES } from '../data/shipyard.js';
import { designStats } from '../engine/ShipBuilder.js';

// Upgrade path in free play: the next frame size up.
const UPGRADE_CLASS = { light: 'concord', medium: 'mule', heavy: 'leviathan' };
const FRAME_OF_TEMPLATE = { 'old-cutter': 'light', 'old-corvette': 'medium', 'old-freighter': 'heavy' };
import { runInvariantChecks } from './InvariantChecker.js';
import { POSTS, POST_IDS } from '../data/officers.js';
import { createBotReport, finalizeBotReport } from './BotReport.js';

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
  constructor({ snapshot, seed, uniqueUiIds = [], style = 'careful' }) {
    this.session = GameSession.fromSave(snapshot);
    this.session.rng.setState({ seed, state: seed });
    this.seed = seed;
    this.style = style;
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
      if (s.pendingEvent) { this.resolveEvent(); continue; }
      // Fleet radio calls: the bot backs its captain.
      if (s.pendingFleetCall) { s.chooseFleetCallOption(s.pendingFleetCall.recommended); s.lastEventResult = null; continue; }
      this.takeActions();
      const prevDay = s.day;
      s.advanceDay();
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

  act(name, result) {
    this.lastAction = name;
    if (result && !result.ok) this.report.warnings.push(`Day ${this.session.day}: ${name} rejected — ${result.message}`);
    return result;
  }

  resolveEvent() {
    const s = this.session;
    const options = s.pendingEvent.options.map((_, i) => i);
    const pick = this.style === 'reckless'
      ? options.find((i) => !s.pendingEvent.options[i].disabledReason)
      : options.sort((a, b) => estimateOptionValue(s, b) - estimateOptionValue(s, a))[0];
    this.report.eventsResolved += 1;
    this.act('EVENT', s.chooseEventOption(pick));
  }

  // Several housekeeping actions can happen on the same day; launching ends the turn.
  takeActions() {
    const s = this.session;
    const { ship, company } = s;
    const careful = this.style === 'careful';
    if (ship.travelPlan) { this.lastAction = 'ADVANCE_DAY'; return; }
    if (s.portHoldUntil > s.day) { this.lastAction = 'WAIT'; return; }

    s.setShipMode(careful ? 'NORMAL' : 'HIGH');
    if (careful) this.manageLoan();

    if (ship.fuel < s.getFuelCapacity() * 0.75 && company.cash > 500) {
      if (this.act('REFUEL', s.refuel()).ok) this.report.refuelsPerformed += 1;
    }
    const repairBelow = careful ? 70 : 22;
    const worstSystem = Math.min(...['hull', 'engines', 'lifeSupport', 'reactor'].map((k) => ship.compartments[k] ?? 100));
    if ((ship.integrity < repairBelow || (careful && worstSystem < 55)) && company.cash > 2000) {
      const budget = careful ? Math.max(3000, company.cash - this.reserve()) : company.cash / 2;
      if (this.act('REPAIR', s.repairShip(careful ? 'CRITICAL' : 'HULL', budget)).ok) this.report.repairsPerformed += 1;
    }
    if (s.averageFatigue() >= (careful ? 55 : 85) && company.cash > s.getRestCost()) {
      if (this.act('REST', s.restCrew()).ok) this.report.restsPerformed += 1;
    }
    if (s.activeCrew().length < (ship.optimalCrew ?? ship.minCrew ?? 1) * (careful ? 0.7 : 0.5) && company.crew.length < ship.maxCrew
      && company.availableCrew.length && company.cash > 3000) {
      const best = company.availableCrew.map((c, i) => ({ i, v: c.attributes.command + c.attributes.navigation + c.attributes.engineering - c.wage / 4 + (c.characterId ? 40 : 0) }))
        .sort((a, b) => b.v - a.v)[0];
      if (this.act('HIRE', s.hireCrew(best.i)).ok) this.report.hires += 1;
    }
    if (careful) this.buyModules();
    if (careful) this.manageShipyard();
    if (careful) this.manageFleet();
    if (careful) this.manageGate();
    if (careful) this.manageOfficers();
    this.manageRaises(careful);
    if (careful) this.manageLaw();

    // A finished ship waiting at a yard: fly back for it before taking more work.
    const order = s.shipOrder;
    if (careful && order && s.day >= order.readyDay && !ship.activeContract && ship.location !== order.yard) {
      const hop = this.nextHopToward(order.yard);
      if (hop && !s.getLaunchBlocker(s.getVoyageFuel(s.getVoyageDays(s.laneDays(s.currentSystem, systemById[hop]))))) {
        this.act(`TRAVEL_${hop}`, s.travel(hop));
        return;
      }
    }

    const pick = this.pickBestMission();
    if (pick) {
      if (this.act(`ACCEPT_${pick.id}`, s.acceptContract(pick.id)).ok) {
        this.report.missionsAccepted += 1;
        this.report.kinds[pick.type] = (this.report.kinds[pick.type] ?? 0) + 1;
      }
      return;
    }
    // Nothing worth taking here: head somewhere with work (a yard if we're
    // saving for an upgrade), unless sitting tight is cheaper.
    const options = (s.currentSystem?.connectedSystems ?? []).filter((id) => s.laneOpen(s.ship.location, id)).map((id) => systemById[id]);
    const next = options.sort((a, b) => s.securityOf(b.id) - s.securityOf(a.id) + (b.yard ? 10 : 0) - (a.yard ? 10 : 0))[0];
    if (next && !ship.activeContract) {
      const days = s.voyageDaysFor(next.id, s.laneDays(s.currentSystem, next));
      const canLaunch = !s.getLaunchBlocker(s.getVoyageFuel(days));
      if (canLaunch && (s.contractBoard.contracts.length === 0 || this.idleDays > 2)) {
        this.idleDays = 0;
        this.act(`TRAVEL_${next.id}`, s.travel(next.id));
        return;
      }
    }
    this.idleDays = (this.idleDays ?? 0) + 1;
    this.lastAction = 'WAIT';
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
  manageRaises(careful) {
    const s = this.session;
    [...s.company.crew].forEach((c) => {
      if (!c.raiseAsk) return;
      const i = s.company.crew.indexOf(c);
      const agree = careful && s.company.cash > 25000 && (Boolean(c.post) || c === s.ship.captain || c.characterId || (c.raiseRefusals ?? 0) >= 2);
      this.act(agree ? 'RAISE_YES' : 'RAISE_NO', s.answerRaise(i, agree));
      this.report.raises = (this.report.raises ?? 0) + (agree ? 1 : 0);
      this.report.raisesRefused = (this.report.raisesRefused ?? 0) + (agree ? 0 : 1);
    });
  }

  // Fill empty officer posts with the best-suited hand, on every ship.
  manageOfficers() {
    const s = this.session;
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
    if (s.status !== 'freeplay' || s.ship.travelPlan) return;
    if (s.currentSystem.yard && !s.shipOrder && s.loan.balance <= 0 && s.fleet.length < 2) {
      const listing = s.getShipMarket().slice().sort((a, b) => b.condition - a.condition)[0];
      if (listing && s.company.cash >= listing.price + this.reserve() + 60000
        && this.act('FLEET_BUY', s.buyUsedForFleet(listing.id, false)).ok) this.report.fleetBought = (this.report.fleetBought ?? 0) + 1;
    }
    // Any fleet ship alongside without a captain gets one from the local recruits.
    s.fleet.forEach((e) => {
      if (e.ship.captain || !s.canMeetFleetShip(e) || s.recruitSystem !== s.ship.location) return;
      const best = s.company.availableCrew.map((c, i) => ({ i, v: c.attributes.command - c.wage / 10 })).sort((a, b) => b.v - a.v)[0];
      if (best && this.act('FLEET_HIRE', s.hireToFleet(e.id, best.i)).ok) this.report.hires += 1;
    });
  }

  // Cash the careful bot keeps on hand: two loan payments plus two weeks of wages.
  reserve() {
    const s = this.session;
    return s.loan.weeklyPayment * 2 + (s.dailyWages + s.fleetWages) * 14 + 4000;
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

  pickBestMission() {
    const s = this.session;
    const repairRate = s.getRepairQuote('HULL').costPerPoint;
    const scored = s.contractBoard.contracts
      .map((c) => ({ c, q: s.getContractQuote(c) }))
      .filter(({ q }) => !q.blocker && (this.style === 'reckless' || !q.illegal))
      .map(({ c, q }) => {
        if (this.style === 'reckless') return { contract: c, score: q.payout };
        const pFail = Math.max(0, 1 - q.chance / 100 - 0.2);
        const score = q.expected - q.wages - q.fuelCost - pFail * 10 * repairRate - (s.ship.integrity < 50 ? c.risk * 40 : 0);
        return { contract: c, score: score / q.days };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    return scored[0]?.contract ?? null;
  }
}
