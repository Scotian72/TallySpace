import GameSession from '../engine/GameSession.js';
import { systemById } from '../data/systems.js';
import { runInvariantChecks } from './InvariantChecker.js';
import { createBotReport, finalizeBotReport } from './BotReport.js';

// The bot plays a SANDBOX copy of a game: it is built from a save snapshot,
// reseeded so runs are reproducible, and never touches the player's session.
export default class AutoplayBot {
  constructor({ snapshot, seed, uniqueUiIds = [] }) {
    this.session = GameSession.fromSave(snapshot);
    this.session.rng.setState({ seed, state: seed });
    this.seed = seed;
    this.uniqueUiIds = uniqueUiIds;
    this.lastAction = 'IDLE';
    this.failureReason = '';
    this.activeMissionDays = 0;
    this.report = null;
  }

  getStatus() {
    return { isRunning: false, day: this.report?.daysCompleted ?? 0, lastAction: this.lastAction, failureReason: this.failureReason };
  }

  run(daysRequested = 30) {
    const s = this.session;
    this.report = createBotReport(this.seed, daysRequested, s);
    for (let i = 0; i < daysRequested; i += 1) {
      this.takeAction();
      const prevDay = s.day;
      s.advanceDay();
      this.report.daysCompleted += 1;
      this.report.lowestCash = Math.min(this.report.lowestCash, s.company.cash);
      // Count consecutive days on the current contract; reset once it resolves.
      this.activeMissionDays = s.ship.activeContract ? this.activeMissionDays + 1 : 0;
      const failures = runInvariantChecks({
        day: s.day, prevDay, company: s.company, ship: s.ship, systemsById: systemById, contracts: s.contractBoard.contracts,
        uniqueUiIds: this.uniqueUiIds, activeMissionDays: this.activeMissionDays, exportState: s.exportReport()
      });
      if (failures.length) {
        this.report.invariantFailures.push({ day: s.day, reasons: failures, snapshot: s.exportReport() });
        this.failureReason = failures[0];
        break;
      }
    }
    this.report.stopReason = this.failureReason || 'COMPLETED';
    return finalizeBotReport(this.report, s);
  }

  act(name, result) {
    this.lastAction = name;
    if (result && !result.ok) this.report.warnings.push(`Day ${this.session.day}: ${name} rejected — ${result.message}`);
    return result;
  }

  takeAction() {
    const s = this.session;
    const { ship, company } = s;
    if (ship.travelPlan || ship.activeContract) { this.lastAction = 'ADVANCE_DAY'; return; }
    if (!ship.captain && company.crew.length) {
      const best = company.crew.reduce((a, c) => (c.attributes.command > a.attributes.command ? c : a));
      this.act('ASSIGN_CAPTAIN', s.assignCaptain(company.crew.indexOf(best)));
      return;
    }
    // Top up whenever the tank can't cover a typical contract (~35 fuel).
    if (ship.fuel < Math.min(ship.fuelCapacity, 40) && company.cash > 500) {
      if (this.act('REFUEL', s.refuel()).ok) this.report.refuelsPerformed += 1;
      return;
    }
    // Keep the hull healthy, but never spend more than a third of cash on it.
    if (ship.integrity < 60 && company.cash > 3000) {
      if (this.act('REPAIR', s.repairShip('CRITICAL', company.cash / 3)).ok) this.report.repairsPerformed += 1;
      return;
    }
    const avgFatigue = company.crew.length ? company.crew.reduce((sum, c) => sum + c.fatigue, 0) / company.crew.length : 0;
    if (avgFatigue >= 65 && company.cash > 0) {
      if (this.act('REST', s.restCrew()).ok) this.report.restsPerformed += 1;
      return;
    }
    if (company.crew.length < (ship.minCrew ?? 1) && company.availableCrew.length && company.cash > 1000) {
      this.act('HIRE', s.hireCrew(0));
      return;
    }
    const pick = this.pickBestMission();
    if (pick) {
      if (this.act(`ACCEPT_${pick.id}`, s.acceptContract(pick.id)).ok) this.report.missionsAccepted += 1;
      return;
    }
    // No workable contract here: fly to the safest neighbour to find new work.
    // If the ship can't launch either (no fuel, hull too weak), wait.
    const next = (s.currentSystem?.connectedSystems ?? []).map((id) => systemById[id]).sort((a, b) => b.security - a.security)[0];
    if (next && !s.getLaunchBlocker(s.getJumpFuelCost())) { this.act(`TRAVEL_${next.id}`, s.travel(next.id)); return; }
    this.lastAction = 'WAIT';
  }

  pickBestMission() {
    const s = this.session;
    // Expected profit, the way a careful player reasons about the board:
    // chance of success/partial vs. wages for the trip, fuel, and the repair
    // bill from a likely failure (worse when the hull is already weak).
    const command = s.ship.captain?.attributes.command ?? 50;
    const fuelPrice = s.currentSystem.fuelPrice;
    const repairRate = s.getRepairQuote('HULL').costPerPoint;
    const scored = s.contractBoard.contracts
      .filter((c) => !s.getContractBlocker(c))
      .map((c) => {
        const pSuccess = Math.min(1, Math.max(20, 90 - c.risk + Math.round(command / 5)) / 100);
        const pPartial = Math.min(0.2, 1 - pSuccess);
        const pFail = 1 - pSuccess - pPartial;
        const expectedIncome = c.payout * (pSuccess + 0.55 * pPartial);
        const cost = s.dailyWages * c.durationDays + s.getJumpFuelCost() * fuelPrice + pFail * 9 * repairRate;
        const hullPenalty = s.ship.integrity < 50 ? c.risk * 40 : 0;
        return { contract: c, score: expectedIncome - cost - hullPenalty };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    return scored[0]?.contract ?? null;
  }
}
