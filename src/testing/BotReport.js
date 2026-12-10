export function createBotReport(seed, daysRequested, session) {
  return {
    seed, daysRequested, daysCompleted: 0, stopReason: 'NOT_STARTED',
    startDay: session?.day ?? 1, startCash: session?.company?.cash ?? 0, startMissions: session?.ship?.totalMissionsCompleted ?? 0,
    finalCash: 0, finalFuel: 0, finalIntegrity: 0, finalLocation: '', finalCrew: 0, lowestCash: session?.company?.cash ?? 0,
    missionsAccepted: 0, missionsSucceeded: 0, missionsPartial: 0, missionsFailed: 0, totalMissionsCompleted: 0,
    careerXP: 0, repairsPerformed: 0, restsPerformed: 0, refuelsPerformed: 0, crewQuit: 0, hires: 0, modulesBought: 0, eventsResolved: 0,
    status: 'playing', endReason: null, paidOffDay: null, loanBalance: 0, reputation: 0, score: 0, grade: '',
    warnings: [], invariantFailures: [], last50EventLogEntries: []
  };
}

export function finalizeBotReport(report, session) {
  const { company, ship } = session;
  report.finalCash = company.cash;
  report.finalFuel = ship.fuel;
  report.finalIntegrity = ship.integrity;
  report.finalLocation = ship.location;
  report.finalCrew = company.crew.length;
  report.totalMissionsCompleted = ship.totalMissionsCompleted;
  const newHistory = ship.historyLog.slice(0, ship.totalMissionsCompleted - report.startMissions);
  report.missionsSucceeded = newHistory.filter((e) => e.endsWith('SUCCESS.')).length;
  report.missionsPartial = newHistory.filter((e) => e.endsWith('PARTIAL.')).length;
  report.missionsFailed = newHistory.filter((e) => e.endsWith('FAILURE.')).length;
  report.careerXP = company.crew.reduce((sum, crew) => sum + (crew.experience ?? 0), 0);
  report.crewQuit = session.stats.crewQuit;
  report.status = session.status;
  report.endReason = session.endReason;
  report.paidOffDay = session.loan.paidOffDay;
  report.loanBalance = Math.round(session.loan.balance);
  report.reputation = session.reputation;
  const career = session.getCareer();
  report.score = career.score;
  report.grade = career.grade;
  report.last50EventLogEntries = company.eventLog.slice(0, 50);
  report.warnings = report.warnings.slice(-50);
  return report;
}
