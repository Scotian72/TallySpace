import {frameOf,communities} from '../data/communities.js';
import {homeKit} from '../data/provisions.js';
import { equipmentOf, personalBonus } from '../data/fieldEquipment.js';
import { newCareer } from '../data/crewCareer.js';
import { portraitIdentity } from './Appearance.js';

// Level cap and per-level bonuses. Levels add a little effectiveness and a
// skill point or two, but a level-10 veteran is still bounded by 100 skill.
export const MAX_LEVEL = 10;
export const XP_PER_LEVEL = 120;
export const xpToNextLevel = (level) => level * XP_PER_LEVEL + Math.max(0, level - 3) ** 2 * 35;
const LEVEL_EFFECT = 0.02;  // +2% effectiveness per level above 1
const RAISE_PER_LEVEL = 0.04; // +4% of the hiring wage per level (not compounding)
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
// Potential sets how far anyone's skills can grow (see data/growth.js).
const CEILING = (potential) => Math.round(55 + 0.45 * (potential ?? 50));

export function careerExperience(person) {
  let total = person.experience ?? 0;
  for (let level = 1; level < Math.min(MAX_LEVEL, person.level); level++) total += xpToNextLevel(level);
  return total;
}

import { profession } from './Professions.js';
import { species as peoplesByKey } from '../data/species.js';
export default class CrewMember {
  constructor({
    name,
    attributes,
    morale = 70,
    fatigue = 10,
    loyalty = 60,
    wage = 120,
    traits = [],
    archetype = 'Rookie Spacer',
    experience = 0,
    level = 1,
    personalHistory = '',
    rolePreference = 'generalist',
    riskTolerance = 50,
    discipline = 50,
    greed = 50,
    hiddenPotential = 50,
    species = 'human',
    speciesModifiers = peoplesByKey[species]?.modifiers ?? {}
  }) {
    this.name = name;
    this.attributes = attributes;
    this.morale = morale;
    this.fatigue = fatigue;
    this.loyalty = loyalty;
    this.wage = wage;
    this.baseWage = wage;
    this.traits = traits;
    this.archetype = archetype;
    this.experience = experience;
    this.level = level;
    this.dutyCredits = {};
    this.career = newCareer();
    this.personalHistory = personalHistory;
    this.rolePreference = rolePreference;
    this.riskTolerance = riskTolerance;
    this.discipline = discipline;
    this.greed = greed;
    this.hiddenPotential = hiddenPotential;
    this.species = species;
    this.speciesModifiers = speciesModifiers;
    this.appearance = portraitIdentity(this);
    this.profession = profession(this);
    this.resolve = Math.max(1, Math.min(100, Math.round((this.loyalty + this.discipline) / 2)));
    this.isCaptain = false;
    this.isFounder = false;
    this.injuredDays = 0;
  }

  get isFit() {
    return this.injuredDays <= 0;
  }

  setCaptainStatus(isCaptain) {
    this.isCaptain = isCaptain;
  }

  updateDaily(rng, { fatigueRange = [2, 6], fatigueMultiplier = 1, isOperating = true, habitat=false, moralePenaltyMultiplier = 1, shipIntegrity = 100, fatigueMoraleMult = 1 } = {}) {
    const [fatigueMin, fatigueMax] = fatigueRange;
    const speciesFatigueRate = this.speciesModifiers.fatigueRate ?? 0;
    const adaptability = 1 - (this.speciesModifiers.adaptability ?? 0) * 0.4;
    const fatigueGain = Math.round(rng.int(fatigueMin, fatigueMax) * (equipmentOf(this, 'suit')?.fatigue ?? 1) * fatigueMultiplier * (1 + speciesFatigueRate) * adaptability);
    const baselineRecovery = Math.round(rng.int(2, 5) * (1 + (this.speciesModifiers.fatigueRecovery ?? 0)));
    const exhaustionRecovery = this.fatigue >= 85 ? rng.int(2, 4) : 0;
    const shutdownRecovery = isOperating ? 0 : rng.int(3, 6);
    const supplement=isOperating && this.specialStores>0 ? 1 : 0;
    if(supplement)this.specialStores--;
    const rest=habitat&&isOperating&&['reptilian','proti','tendu'].includes(this.species)?1:0;
    if(this.species==='mubb' && isOperating && this.frameCharge>0)
      this.frameCharge=Math.max(0,this.frameCharge-(habitat?1:2));
    const fatigueDelta = fatigueGain - rest - baselineRecovery - exhaustionRecovery - shutdownRecovery - supplement;

    this.fatigue = Math.max(0, Math.min(100, this.fatigue + fatigueDelta));

    // Morale drifts toward a resting point set by loyalty and how rested the
    // person is, plus a little day-to-day noise. It no longer climbs to 100
    // on its own: good runs, pay and shore leave are what push it up.
    const stability = this.speciesModifiers.moraleStability ?? 0;
    const target = this.moraleTarget();
    const drift = Math.round((target - this.morale) * 0.08);
    const noise = rng.int(-1, 1) * (stability >= 0.25 ? 0 : 1);
    this.morale = clamp(this.morale + drift + noise);

    if ((this.speciesModifiers.environmentSensitivity ?? 0) > 0 && shipIntegrity < 70) {
      const sensitivityPenalty = Math.ceil(((70 - shipIntegrity) / 25) * this.speciesModifiers.environmentSensitivity * 4);
      this.morale = Math.max(0, this.morale - sensitivityPenalty);
    }

    if (this.fatigue > 70) {
      const fatigueMoraleScale = 1 + (this.speciesModifiers.fatigueMoraleImpact ?? 0);
      const fatigueMoralePenalty = Math.ceil(rng.int(1, 3) * moralePenaltyMultiplier * fatigueMoraleScale * fatigueMoraleMult * (1 - this.resolve / 220));
      this.morale = Math.max(0, this.morale - fatigueMoralePenalty);
    }

    // Resolve follows loyalty and discipline as they change.
    this.resolve = Math.max(1, Math.min(100, Math.round((this.loyalty + this.discipline) / 2)));

    // Loyalty follows morale slowly: happy crews bond, unhappy ones drift away.
    // Day-to-day contentment only builds loyalty to 90; the last stretch has
    // to be earned through what you do for people (events, loyalty choices).
    if (!this.isFounder) {
      if (this.morale >= 78 && this.loyalty < 90 && rng.next() < 0.05) this.loyalty = clamp(this.loyalty + 1);
      else if (this.morale <= 35 && rng.next() < 0.15) this.loyalty = clamp(this.loyalty - 1);
      else if (this.loyalty > 95 && this.morale < 70) this.loyalty -= 1;
    }
  }

  recoverDay(rate) {
    if (this.injuredDays <= 0) return false;
    const recovery = this.offDutyReason ? 1 : Math.round(((this.recoveryProgress ?? 0) + Math.max(1, rate)) * 100) / 100;
    this.injuredDays = Math.max(0, this.injuredDays - Math.floor(recovery));
    if (!this.injuredDays || this.offDutyReason || recovery % 1 === 0) delete this.recoveryProgress;
    else this.recoveryProgress = Math.round((recovery % 1) * 100) / 100;
    if (this.injuredDays) return false;
    this.offDutyReason = null;
    return true;
  }

  // Where morale settles when nothing much is happening.
  moraleTarget() {
    const restBonus = this.fatigue <= 35 ? 6 : this.fatigue >= 70 ? -6 : 0;
    return clamp(Math.round(58 + (this.loyalty - 60) * 0.25 + restBonus), 25, 85);
  }

  rest(rng) {
    const fatigueRecovery = Math.round(rng.int(30, 50) * (1 + (this.speciesModifiers.fatigueRecovery ?? 0)));
    const moraleRecovery = Math.round(rng.int(10, 20) * (1 + (this.speciesModifiers.moraleRecovery ?? 0)));
    const oldFatigue = this.fatigue;
    const oldMorale = this.morale;
    this.fatigue = Math.max(0, this.fatigue - fatigueRecovery);
    this.morale = Math.min(100, this.morale + moraleRecovery);
    return { oldFatigue, oldMorale, newFatigue: this.fatigue, newMorale: this.morale };
  }

  // Only someone at rock-bottom morale walks. Loyalty, pay and personality
  // (the quitMult trait effect, e.g. Loyal or Greedy) change the odds.
  shouldQuit(rng, quitMult = 1) {
    if (this.isFounder || this.isPartner || this.morale >= 10) return false;
    const loyaltyShield = Math.max(0, this.loyalty - 40) * 0.005;
    const greedPressure = Math.max(0, this.greed - 50) * 0.003;
    const quitChance = Math.max(0.05, (0.45 - loyaltyShield + greedPressure) * quitMult);
    return rng.next() < quitChance;
  }

  // Each level raises the person's main skill (less once it's already high)
  // and asks for a raise of 4% of their hiring wage. The founder draws no wage.
  // `focus` names the skill that grows instead: an officer grows in their
  // post's skill, an apprentice in their mentor's.
  gainExperience(amount, rng, focus = null) {
    const levelUps = [];
    if (this.level >= MAX_LEVEL) return levelUps;
    this.experience += Math.max(0, Math.round(amount));
    while (this.level < MAX_LEVEL && this.experience >= xpToNextLevel(this.level)) {
      this.experience -= xpToNextLevel(this.level);
      this.level += 1;
      const stat = focus ?? (['navigation', 'engineering', 'tactical'].includes(this.rolePreference) ? this.rolePreference : 'command');
      const marks = Object.hasOwn(this.profession?.marks ?? {},stat) ? this.profession.marks : this.attributes;
      const current = marks[stat] ?? 50;
      const raw = rng.int(1, 3) + Math.round(this.hiddenPotential / 50);
      const cap = CEILING(this.hiddenPotential);
      const gain = current >= cap ? 0 : Math.min(cap - current, current >= 85 ? 1 : current >= 75 ? Math.max(1, raw - 1) : raw);
      marks[stat] = Math.min(100, current + gain);
      if (!this.isFounder) this.wage = Math.max(this.employment?.rate??0,Math.round((this.baseWage ?? this.wage) * (1 + RAISE_PER_LEVEL * (this.level - 1))));
      levelUps.push({ level: this.level, stat, gain: marks[stat] - current });
    }
    if (this.level >= MAX_LEVEL) this.experience = 0;
    return levelUps;
  }

  // Skill as it counts on the job: the attribute times effectiveness, capped at 100.
  effectiveSkill(skill) {
    return this.projectedSkill(skill, this);
  }

  projectedSkill(skill, loadout) {
    const value = (this.profession?.marks[skill] ?? this.attributes[skill] ?? 0) + (this.isFit ? personalBonus(loadout, skill) : 0);
    return Math.max(0, Math.min(100, Math.round(value * this.getEffectivenessMultiplier(skill))));
  }

  getEffectivenessMultiplier(role = 'operations') {
    if (this.injuredDays > 0) return 0.4;
    // Ease into a 40% loss across the last thirty points. Veterans retain their relative advantage.
    const strain = clamp((this.fatigue - 70) / 30, 0, 1);
    let modifier = 1 + (Math.min(this.level, MAX_LEVEL) - 1) * LEVEL_EFFECT;
    modifier+=communities[this.species]?.bonus?.[role]??0;
    const frame=frameOf(this);
    if(frame?.skill===role)modifier+=frame.gain;
    if (this.outfit && homeKit(this)?.role===role) modifier+=0.06;
    if (role === 'navigation') modifier += this.speciesModifiers.navigationBonus ?? 0;
    if (role === 'engineering') modifier += this.speciesModifiers.damageControl ?? 0;
    if (this.speciesModifiers.performanceConsistency) {
      modifier += this.speciesModifiers.performanceConsistency * (0.2 + 0.3 * strain);
    }
    if (this.speciesModifiers.flexibleRoles && role !== this.rolePreference) modifier += this.speciesModifiers.flexibleRoles * 0.2;
    return Math.max(0.5, modifier * (1 - 0.4 * strain));
  }
}
