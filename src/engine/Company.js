// Captain's log entries kept in memory and in the save (same limit for both,
// so a reloaded game shows exactly the log it was saved with).
export const LOG_LIMIT = 400;

export default class Company {
  constructor({ name, startingCash = 100000 }) {
    this.name = name;
    this.cash = startingCash;
    this.fleet = [];
    this.crew = [];
    this.availableCrew = [];
    this.eventLog = [];
  }

  addShip(ship) {
    this.fleet.push(ship);
  }

  addCrewMember(crewMember) {
    this.crew.push(crewMember);
  }

  addRecruitmentCandidates(candidates) {
    this.availableCrew.push(...candidates);
  }

  removeRecruitmentCandidate(index) {
    if (index < 0 || index >= this.availableCrew.length) {
      return null;
    }

    const [candidate] = this.availableCrew.splice(index, 1);
    return candidate;
  }

  hireCandidate(index, signingBonus = null) {
    const candidate = this.availableCrew[index];
    const cost = signingBonus ?? candidate?.wage;
    if (!candidate || this.cash < cost) {
      return null;
    }

    this.cash -= cost;
    const hiredCrew = this.removeRecruitmentCandidate(index);
    this.addCrewMember(hiredCrew);
    return hiredCrew;
  }

  logEvent(message, day) {
    const entry = `Day ${day}: ${message}`;
    this.eventLog.unshift(entry);
    if (this.eventLog.length > LOG_LIMIT) this.eventLog.length = LOG_LIMIT;
    return entry;
  }
}
