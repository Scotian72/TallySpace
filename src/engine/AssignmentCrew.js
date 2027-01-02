import { jobBlocker } from './Characters.js';
import { safetyBlocker } from './CrewSafety.js';

export function assignmentCrew(view, contract) {
  const crew = view.company.crew;
  const { actor, skill } = view.getContractSkill(contract);
  const fit = view.activeCrew();
  const required = Math.max(view.ship.minCrew ?? 1, Math.min(contract.requiredCrewMinimum ?? 1, view.ship.maxCrew ?? Infinity));
  const concerns = crew.flatMap((person) => {
    const refusal = jobBlocker([person], contract.type) ?? safetyBlocker([person], view.ship, contract, view.day);
    return refusal ? [refusal] : [];
  });
  const alternates = fit.filter((person) => person !== actor).map((person) => ({
    name: person.name, skill: person.effectiveSkill(skill)
  })).sort((a, b) => b.skill - a.skill).slice(0, 3)
    .map((person) => ({ ...person, chance: view.getSuccessChance({ ...contract, jobLead: person.name }) }));
  return { lead: actor?.name ?? null, isLeadFit: actor?.isFit ?? false, skill, required, fit: fit.length, concerns, alternates,
    strained: crew.filter((person) => person.fatigue >= 70)
      .map((person) => ({ name: person.name, fatigue: Math.round(person.fatigue) })),
    injured: crew.filter((person) => !person.isFit).map(({ name, injuredDays }) => ({ name, injuredDays })) };
}
