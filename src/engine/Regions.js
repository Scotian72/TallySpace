// Regions and jump gates: which region a station is in, whether a lane is a
// gate jump, the company's transit licence, and the toll on each jump.
// One licence covers every ship the company owns, fleet ships included.
import {relief} from './Treaties.js';
import { formatTallies } from '../currency.js';
import { REGIONS, GATES, GATE_RULES as G } from '../data/regions.js';
import { systemById } from '../data/systems.js';
import { DIFFICULTIES } from '../data/rules.js';
import { destinationAccess } from './Contacts.js';
import { isSurveyCharted } from '../data/surveyRoutes.js';

export const regionOf = (id) => systemById[id]?.region ?? 'reach';
export const regionInfo = (id) => REGIONS[regionOf(id)];

export function gateBetween(a, b) {
  return GATES.find((g) => (g.a === a && g.b === b) || (g.a === b && g.b === a)) ?? null;
}
export const isGateLane = (a, b) => Boolean(gateBetween(a, b));
export const isGateStation = (id) => GATES.some((g) => g.a === id || g.b === id);
export const hasLicence = (s) => Boolean(s.gateLicence);
export const gateOnChart = (s, gate) => !gate?.survey || isSurveyCharted(s, gate.id);

// The region the ship is in: where it's docked, or where it's headed.
export function shipRegion(s, ship = s.ship) {
  return regionOf(ship.travelPlan?.to ?? ship.location);
}

// Why a crossing can't be used. Gate licences and local clearances are separate.
export function gateBlocker(s, a, b, pilot=false) {
  const gate = gateBetween(a, b);
  if (!(pilot && gate?.wild) && !gateOnChart(s, gate)) return 'This crossing needs a filed survey chart.';
  if (gate && !gate.wild && !hasLicence(s)) return `Jumping to ${systemById[b]?.short ?? b} needs a ${gate.authority} transit licence. Buy one at your gate terminal.`;
  return destinationAccess(s, a, b);
}

// Toll for one ship through the gate: bigger hulls pay more.
export function gateToll(ship) {
  return Math.round(G.tollBase * (ship?.contractScale ?? 1));
}
export const tollFor = (s, from, to, ship = s.ship) => {
  const gate = gateBetween(from, to);
  return gate && !gate.wild ? Math.round(gateToll(ship)*(100-relief(s,from,to))/100) : 0;
};

// Cash check for a jump: the toll may not take you past the overdraft limit.
export function tollBlocker(s, from, to, ship = s.ship) {
  const toll = tollFor(s, from, to, ship);
  if (!toll) return null;
  const limit = DIFFICULTIES[s.difficulty]?.creditLimit ?? 0;
  return s.company.cash - toll < -limit ? `The gate toll is ${formatTallies(toll)} and the company account can't cover it.` : null;
}

export function licenceBlocker(s) {
  if (hasLicence(s)) return 'You already hold a transit licence.';
  if (s.ship.travelPlan) return 'The Gate Authority office is on the station: dock first.';
  if (!GATES.some((gate) => (gate.a === s.ship.location || gate.b === s.ship.location) && gateOnChart(s, gate))) return 'Transit licences are sold at jump gate terminals such as Kejik Gate and Lantern Gate.';
  if (s.reputation < G.licenceMinRep) return `The Authority licenses established carriers only: reputation ${G.licenceMinRep} needed (you have ${s.reputation}).`;
  if (s.company.cash < G.licencePrice) return `The licence costs ${formatTallies(G.licencePrice)}.`;
  return null;
}

export function buyLicence(s) {
  const blocker = licenceBlocker(s);
  if (blocker) return { ok: false, message: blocker };
  s.company.cash -= G.licencePrice;
  s.trackFinance({ otherExpense: G.licencePrice });
  s.gateLicence = { day: s.day };
  const gate = GATES[0];
  s.log(`Bought a ${gate.authority} transit licence for ${formatTallies(G.licencePrice)}. The gate network is open to the whole company.`);
  return { ok: true, message: `Licensed. Every ship in your company can now use the gate network (toll ${formatTallies(gateToll(s.ship))} a jump for this hull).` };
}

export { REGIONS, GATES, G as GATE_RULES };
