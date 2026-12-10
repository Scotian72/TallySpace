const VALID_MISSION_PHASES = new Set(['IDLE', 'SELECTED', 'ACCEPTED', 'EN_ROUTE', 'WORKING', 'COMPLETED', 'FAILED']);
const isFiniteNumber = (v) => Number.isFinite(v);

export function runInvariantChecks(ctx) {
  const { day, prevDay, company, ship, systemsById, contracts, uniqueUiIds = [], activeMissionDays = 0, exportState = null, session = null } = ctx;
  const failures = [];
  if (typeof prevDay === 'number' && day !== prevDay + 1) failures.push(`Day increment invalid: expected ${prevDay + 1}, got ${day}`);
  if (!isFiniteNumber(company?.cash)) failures.push('Cash must be a finite number');
  if (!isFiniteNumber(ship?.fuel) || ship.fuel < 0) failures.push('Fuel must be a non-negative number');
  if (!isFiniteNumber(ship?.integrity)) failures.push('Integrity must be a finite number');
  ['engines', 'lifeSupport', 'sensors', 'hull'].forEach((k) => { if (!isFiniteNumber(ship?.compartments?.[k])) failures.push(`Compartment ${k} must be numeric`); });
  if ((company?.crew?.length ?? 0) > (ship?.maxCrew ?? Number.MAX_SAFE_INTEGER)) failures.push('Crew exceeds max crew');
  const phase = ship?.activeContract ? (ship?.travelPlan ? 'EN_ROUTE' : 'ACCEPTED') : 'IDLE';
  if (!VALID_MISSION_PHASES.has(phase)) failures.push(`Invalid mission phase: ${phase}`);
  if (ship?.activeContract && !ship?.travelPlan) failures.push('Active contract has no voyage (contract can never resolve)');
  if (ship?.compartments?.hull !== ship?.integrity) failures.push(`Hull compartment (${ship?.compartments?.hull}) out of sync with integrity (${ship?.integrity})`);
  if (ship?.activeContract && activeMissionDays > 45) failures.push('Active mission appears stuck too long');
  // The history log is capped, so count against the session's mission stats.
  if (session) {
    const st = session.stats;
    const onThisShip = st.missionsSucceeded + st.missionsPartial + st.missionsFailed - (st.missionsOnEarlierShips ?? 0);
    if ((ship?.totalMissionsCompleted ?? 0) !== onThisShip) failures.push('totalMissionsCompleted mismatch with mission stats');
  } else if ((ship?.historyLog?.length ?? 0) > 100) failures.push('Ship history log is not capped');
  if (ship?.travelPlan && (!ship.travelPlan.to || !ship.travelPlan.from)) failures.push('travelState missing required route fields');
  if (!systemsById?.[ship?.location]) failures.push(`Invalid ship location: ${ship?.location}`);
  (contracts ?? []).forEach((contract) => { if (!systemsById?.[contract.origin] || !systemsById?.[contract.destination]) failures.push(`Contract ${contract.id} has invalid origin/destination`); });
  if (uniqueUiIds.length) failures.push(`Duplicate UI IDs detected: ${uniqueUiIds.join(', ')}`);
  if (session) {
    if (!isFiniteNumber(session.loan?.balance) || session.loan.balance < 0) failures.push('Loan balance must be a non-negative number');
    if (session.reputation < 0 || session.reputation > 100) failures.push(`Reputation out of range: ${session.reputation}`);
    (company?.crew ?? []).forEach((c) => {
      if (c.morale < 0 || c.morale > 100 || c.fatigue < 0 || c.fatigue > 100) failures.push(`${c.name} has morale/fatigue out of range`);
      if (c.injuredDays < 0) failures.push(`${c.name} has negative injury days`);
    });
    if (company?.crew?.filter((c) => c.isFounder).length !== 1) failures.push('Exactly one founder must be aboard');
    if (!ship?.captain || !company.crew.includes(ship.captain)) failures.push('Captain must be a current crew member');
    if (Object.values(ship?.compartments ?? {}).some((v) => v < 0 || v > 100)) failures.push('Compartment out of 0-100 range');
    if ((ship?.modules?.length ?? 0) > (ship?.utilitySlots ?? 0)) failures.push('More modules than utility slots');
    if (ship?.fuel > session.getFuelCapacity()) failures.push('Fuel above capacity');
    if (!isFiniteNumber(session.company.cash)) failures.push('Cash is NaN or infinite');
    if (session.ship.travelPlan && session.ship.travelPlan.daysRemaining < 1) failures.push('Voyage has no days remaining but has not docked');
    if ((ship?.historyLog?.length ?? 0) > 100) failures.push('Ship history log is not capped');
    if ((company?.eventLog?.length ?? 0) > 400) failures.push('Captain\'s log is not capped');
    (company?.crew ?? []).forEach((c) => { if (c.level > 10) failures.push(`${c.name} is above the level cap`); });
    const names = (company?.crew ?? []).map((c) => c.name);
    if (new Set(names).size !== names.length) failures.push('Two crew members share a name');
  }
  if (exportState) ['version', 'day', 'company', 'ships', 'crew', 'eventLog'].forEach((field) => { if (!(field in exportState)) failures.push(`Missing required export field: ${field}`); });
  return failures;
}
