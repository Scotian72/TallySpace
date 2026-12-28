import { engineering } from '../data/blueprints.js';
// Collects every bonus/penalty that applies to the ship right now: hull
// quirks, installed modules, the founder's background and command style, and
// the traits of fit crew aboard. See data/rules.js for the key list.
import { MODULES, QUIRK_EFFECTS, ARCHETYPE_PERKS, COMMAND_STYLES, TRAIT_EFFECTS } from '../data/rules.js';
import { COMPONENTS, FLEET_RULES } from '../data/shipyard.js';
import { officerEffects, postOf, rankOf } from './Officers.js';
import { perkEffects } from './Characters.js';
import { specialtyEffects, specialtyNames } from './Growth.js';
import { commandReadiness } from './CrewCareer.js';

const TRUSTED_CAPTAIN = { success: 3 };
const QUALIFIED_CAPTAIN = { success: 2 };
const qualifiedCaptain = (session) => session.ship.captain && commandReadiness(session.ship.captain).ready;
const trustedCaptain = (session) => session.isFleetView && (session.ship.captain?.captainRecord?.trust ?? 0) >= FLEET_RULES.trustedAt;

export function shortCrewEffects(ship, fit) {
  const target = ship.optimalCrew ?? ship.minCrew ?? 1;
  const shortage = Math.max(0, 1 - fit / target);
  return shortage ? { success: -Math.round(13 * shortage), fatigueMult: 1 + shortage * 0.25 } : {};
}

// A ship's design components (built ships only; starter hulls use quirks).
function componentRows(ship) {
  if (!ship.design) return [];
  return Object.keys(COMPONENTS).map((slot) => COMPONENTS[slot].options[ship.design[slot]]).filter(Boolean);
}

export function mergeEffects(target, effects = {}) {
  Object.entries(effects).forEach(([key, value]) => {
    if (key.endsWith('Mult')) target[key] = (target[key] ?? 1) * value;
    else target[key] = (target[key] ?? 0) + value;
  });
  return target;
}

export function modValue(mods, key) {
  return mods[key] ?? (key.endsWith('Mult') ? 1 : 0);
}

export function computeShipModifiers(session) {
  const mods = {};
  const { ship } = session;
  (ship.quirks ?? []).forEach((q) => mergeEffects(mods, QUIRK_EFFECTS[q]));
  componentRows(ship).forEach((o) => mergeEffects(mods, o.effects));
  if (ship.design?.pattern) mergeEffects(mods, engineering(ship.design)?.effects);
  (ship.modules ?? []).forEach((id) => mergeEffects(mods, MODULES[id]?.effects));
  // Your background and command style travel with you, not with fleet ships.
  if (!session.isFleetView) {
    mergeEffects(mods, ARCHETYPE_PERKS[session.setupChoices?.captainArchetypeId]?.effects);
    mergeEffects(mods, COMMAND_STYLES[session.setupChoices?.commandStyle]?.effects);
  }
  if (trustedCaptain(session)) mergeEffects(mods, TRUSTED_CAPTAIN);
  mergeEffects(mods, shortCrewEffects(ship, session.activeCrew().length));
  if (qualifiedCaptain(session)) mergeEffects(mods, QUALIFIED_CAPTAIN);
  perkEffects(session).forEach((p) => mergeEffects(mods, p.effects));
  session.activeCrew().forEach((c) => mergeEffects(mods, officerEffects(c)));
  session.activeCrew().forEach((c) => mergeEffects(mods, specialtyEffects(c)));
  session.activeCrew().forEach((c) => {
    c.traits.forEach((t) => {
      mergeEffects(mods, TRAIT_EFFECTS[t]?.ship);
      if (ship.captain === c) mergeEffects(mods, TRAIT_EFFECTS[t]?.captain);
    });
  });
  return mods;
}

export function personalEffects(crewMember) {
  const mods = {};
  crewMember.traits.forEach((t) => mergeEffects(mods, TRAIT_EFFECTS[t]?.self));
  return mods;
}

// Human-readable list of where the ship's bonuses come from (Ship tab).
export function describeModifierSources(session) {
  const rows = [];
  const { ship } = session;
  (ship.quirks ?? []).forEach((q) => QUIRK_EFFECTS[q] && rows.push({ source: `Hull quirk: ${q}`, effects: QUIRK_EFFECTS[q] }));
  componentRows(ship).forEach((o) => Object.keys(o.effects).length && rows.push({ source: `Design: ${o.name}`, effects: o.effects }));
  const custom = engineering(ship.design);
  if (custom) rows.push({ source: 'Company drawings', effects: custom.effects });
  (ship.modules ?? []).forEach((id) => MODULES[id] && rows.push({ source: `Module: ${MODULES[id].name}`, effects: MODULES[id].effects }));
  const perk = session.isFleetView ? null : ARCHETYPE_PERKS[session.setupChoices?.captainArchetypeId];
  if (perk) rows.push({ source: 'Founder background', effects: perk.effects, summary: perk.summary });
  const style = session.isFleetView ? null : COMMAND_STYLES[session.setupChoices?.commandStyle];
  if (style) rows.push({ source: `Command style: ${session.setupChoices.commandStyle}`, effects: style.effects, summary: style.summary });
  if (trustedCaptain(session)) rows.push({ source: `Trusted captain: ${ship.captain.name}`, effects: TRUSTED_CAPTAIN, summary: '+3% job odds' });
  const staffing = shortCrewEffects(ship, session.activeCrew().length);
  if (staffing.fatigueMult) rows.push({ source: 'Short crew', effects: staffing });
  if (qualifiedCaptain(session)) rows.push({ source: 'Qualified captain: ' + ship.captain.name, effects: QUALIFIED_CAPTAIN });
  perkEffects(session).forEach((p) => rows.push({ source: p.name, effects: p.effects, summary: p.summary }));
  session.activeCrew().forEach((c) => {
    const fx = officerEffects(c);
    if (Object.keys(fx).length) rows.push({ source: `${rankOf(c).name} ${postOf(c).name}: ${c.name}`, effects: fx });
  });
  session.activeCrew().forEach((c) => {
    const fx = specialtyEffects(c);
    if (Object.keys(fx).length) rows.push({ source: `${c.name}: ${specialtyNames(c).map((x) => x.name).join(', ')}`, effects: fx });
  });
  session.activeCrew().forEach((c) => c.traits.forEach((t) => {
    const fx = TRAIT_EFFECTS[t];
    if (fx?.ship) rows.push({ source: `${c.name}: ${t}`, effects: fx.ship });
    if (fx?.captain && ship.captain === c) rows.push({ source: `${c.name} (captain): ${t}`, effects: fx.captain });
  }));
  return rows;
}

const LABELS = {
  speedMult: 'voyage speed', fuelUseMult: 'fuel use', damageMult: 'hull damage', wearMult: 'daily wear', fatigueMult: 'crew fatigue',
  payoutMult: 'contract pay', repairCostMult: 'repair cost', incidentMult: 'travel incidents', healMult: 'healing speed', xpMult: 'XP',
  restMult: 'rest recovery', injuryMult: 'injury chance', success: 'success on all contracts', eventCheck: 'event checks', cargo: 'cargo',
  fuelCap: 'fuel capacity', fatigueMoraleMult: 'morale loss from fatigue', quitMult: 'chance of quitting'
};

export function formatEffect(key, value) {
  if (key.endsWith('Mult')) {
    const pct = Math.round((value - 1) * 100);
    return `${pct >= 0 ? '+' : ''}${pct}% ${LABELS[key] ?? key}`;
  }
  if (key.startsWith('success_')) return `${value >= 0 ? '+' : ''}${value}% ${key.slice(8)} success`;
  const unit = key === 'success' || key === 'eventCheck' ? '%' : '';
  return `${value >= 0 ? '+' : ''}${value}${unit} ${LABELS[key] ?? key}`;
}
