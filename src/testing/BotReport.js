export function createBotReport(seed, daysRequested, session) {
  return {
    seed, daysRequested, daysCompleted: 0, stopReason: 'NOT_STARTED',
    startDay: session?.day ?? 1, startCash: session?.company?.cash ?? 0, startMissions: session?.ship?.totalMissionsCompleted ?? 0,
    finalCash: 0, finalFuel: 0, finalIntegrity: 0, finalLocation: '', finalCrew: 0, lowestCash: session?.company?.cash ?? 0,
    missionsAccepted: 0, missionsSucceeded: 0, missionsPartial: 0, missionsFailed: 0, totalMissionsCompleted: 0,
    careerXP: 0, repairsPerformed: 0, restsPerformed: 0, refuelsPerformed: 0, crewQuit: 0,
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
  report.crewQuit = company.eventLog.filter((e) => e.includes('quit due to')).length;
  report.last50EventLogEntries = company.eventLog.slice(0, 50);
  report.warnings = report.warnings.slice(-50);
  return report;
}
