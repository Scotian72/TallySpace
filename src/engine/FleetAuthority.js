import { live, link } from './Dispatches.js';
import { CAPTAIN_SPENDING_LIMITS, COMMAND_MANDATES, COMMAND_RISK_LIMITS } from '../data/fleetCommand.js';
import { systemById } from '../data/systems.js';
import { isGateLane } from './Regions.js';
import { identifyCrew } from './CrewRelations.js';

export const commanderShip = (s, group) => group.commander === 'flagship' ? s.ship : s.getFleetShip(group.commander)?.ship;

const defaults = { mode: 'ask', departureCap: 10000, risk: 60 };

function signalRegion(ship) {
  const plan = ship.travelPlan;
  if (plan && isGateLane(plan.from, plan.to)) return null;
  const system = systemById[plan?.to ?? ship.location];
  return system?.wild ? null : system?.region;
}

export function radioBlocker(s, ship) {
  if (!ship) return 'No ship available for this transmission.';
  if ((s.ship.compartments.bridge ?? 0) < 25 || (ship.compartments.bridge ?? 0) < 25) return 'Bridge damage has cut the live radio link.';
  if(s.comms?.enabled)return s.readingDispatch||live(s,ship)?null:'Out of live contact. '+link(s,ship)+'.';
  const from = signalRegion(s.ship);
  return from && from === signalRegion(ship) ? null : 'Out of live contact. Immediate orders need a shared charted sector outside gate transit.';
}

export function loadMandate(raw) {
  if (!raw || !Number.isSafeInteger(raw.person) || raw.person < 1 || !Object.hasOwn(COMMAND_MANDATES, raw.mode)) return null;
  return { person: raw.person, mode: raw.mode,
    departureCap: CAPTAIN_SPENDING_LIMITS.includes(raw.departureCap) ? raw.departureCap : defaults.departureCap,
    risk: COMMAND_RISK_LIMITS.includes(raw.risk) ? raw.risk : defaults.risk };
}

export function activeMandate(s, group) {
  if (!group.mandate) return null;
  const person = commanderShip(s, group)?.captain;
  if (person?.personnelId === group.mandate.person) return group.mandate;
  return { ...defaults };
}

export function mandateView(s, group) {
  const ship = commanderShip(s, group);
  const person = ship?.captain;
  const current = activeMandate(s, group);
  return { ...(current ?? defaults), legacy: !current, changedCommand: Boolean(current && !current.person),
    captain: person?.name ?? null, ship: ship?.name ?? null,
    connection:s.comms?.enabled&&ship?link(s,ship):null,
    blocker: !person?.isFit ? 'Appoint a fit fleet commander.' : s.comms?.enabled?null:radioBlocker(s, ship) };
}

export function setMandate(s, group, field, value) {
  const ship = commanderShip(s, group);
  const person = ship?.captain;
  if (!person?.isFit) return s.say('Appoint a fit fleet commander first.', false);
  const radio = radioBlocker(s, ship);
  if (radio) return s.say(radio, false);
  const limits = activeMandate(s, group) ?? defaults;
  const next = { ...limits };
  if (field === 'authority' && Object.hasOwn(COMMAND_MANDATES, value)) next.mode = value;
  else if (field === 'departure-cap' && CAPTAIN_SPENDING_LIMITS.includes(Number(value))) next.departureCap = Number(value);
  else if (field === 'risk-ceiling' && COMMAND_RISK_LIMITS.includes(Number(value))) next.risk = Number(value);
  else return s.say('Choose a valid command permission or limit.', false);
  group.mandate = { ...next, person: identifyCrew(s, person) };
  s.log(`${person.name} acknowledged the updated mandate for ${group.name}.`);
  return s.say(`${group.name} · ${COMMAND_MANDATES[next.mode].label}. ${person.name} acknowledged the order.`);
}
