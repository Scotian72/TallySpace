import * as Blockade from './Blockade.js';
import { serviceExperience } from './CrewCareer.js';
import { FRONTIER_COMMERCE } from '../data/frontierCommerce.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { buyerAvailable, deliveryValue, loadShipment, quoteShipment, readShipment, reserveShipment, settleShipment, shipmentText } from './FrontierCommerce.js';
import { securityOf } from './Reach.js';

const commissionRate = 0.20;
export const returnGrace = 5;
const loaded = 'Loaded';
const total = (manifest) => manifest.reduce((sum, { units }) => sum + units, 0);
const safeDay = (value, max) => Number.isSafeInteger(value) && value > 0 && value <= max ? value : 0;

export function quoteReturn(project, capacity, days, hired) {
  if (!project?.commerce?.enabled) return { blocker: 'The receiving colony has no active supply agreement.' };
  if (!buyerAvailable(project)) return { blocker: 'The cooperative has no uncommitted cash.' };
  const manifest = quoteShipment(project, Math.min(FRONTIER_COMMERCE.freightLimit, capacity));
  if (!manifest.length) return { blocker: 'No funded surplus available above colony reserves.' };
  const sale = deliveryValue(manifest);
  const fee = hired ? Math.floor(sale * commissionRate) : 0;
  if (hired && sale < Math.max(FRONTIER_COMMERCE.minimumPickup, days * 295) / (1 - commissionRate))
    return { blocker: 'The return load is too small for an outside carrier.' };
  return { manifest, sale, fee };
}

export function bookReturn(s, project, tender, capacity, days) {
  if (!tender.returnEnabled || !tender.delivered) return false;
  if (Blockade.closed(s,project)) { tender.returnNote = Blockade.hold; return false; }
  const depot = tender.path.at(-1);
  if (!depot || depot === project?.port || systemById[depot].wild) {
    tender.returnNote = 'No open return course to the cooperative.';
    return false;
  }
  const { manifest, sale, blocker } = quoteReturn(project, capacity, days, tender.firm);
  if (!manifest) { tender.returnNote = blocker; return false; }
  reserveShipment(project, manifest);
  (project.freightReturns ??= {})[tender.id] = manifest;
  tender.returnLoad = { depot, manifest, received: [], due: s.day + days + returnGrace, result: loaded, sale: 0, fee: 0 };
  s.log(`Freight ${tender.id} loaded ${shipmentText(manifest)} for the cooperative at ${systemById[depot].short}. Up to ${formatTallies(sale)} on arrival.`);
  return true;
}

export function returnPending(tender) {
  return tender.returnLoad?.result === loaded;
}

export function failReturn(s, project, tender, result) {
  if (!returnPending(tender)) return;
  if (project?.freightReturns) delete project.freightReturns[tender.id];
  tender.returnLoad.result = result;
  s.log(`Freight ${tender.id} return sale failed. ${result}.`);
}

export function expireReturn(s, project, tender) {
  if (returnPending(tender) && s.day > tender.returnLoad.due) failReturn(s, project, tender, 'Missed buyer deadline');
}

export function settleReturn(s, project, tender, protection, entry = null) {
  expireReturn(s, project, tender);
  if (!returnPending(tender)) return 0;
  const receipt = tender.returnLoad;
  const danger = Math.max(0, (60 - Math.min(...tender.path.slice(tender.drop).map((port) => securityOf(s, port)))) / 100)
    * (1 - protection);
  const sent = total(receipt.manifest);
  let loss = danger > 0 && s.rng.next() < danger ? s.rng.int(1, sent) : 0;
  const received = [];
  for (const line of receipt.manifest) {
    const gone = Math.min(loss, line.units);
    loss -= gone;
    if (line.units > gone) received.push({ good: line.good, units: line.units - gone });
  }
  delete project.freightReturns[tender.id];
  const sale = settleShipment(s, project, entry, received, receipt.depot);
  if (entry) serviceExperience(s, s.fleetView(entry), 'returns', !received.length ? 'FAILURE' : total(received) < sent ? 'PARTIAL' : 'SUCCESS');
  const fee = tender.firm ? Math.floor(sale * commissionRate) : 0;
  const result = !received.length ? 'Cargo lost on return' : total(received) < sent ? 'Partial sale after raid' : 'Sold';
  Object.assign(receipt, { received, sale, fee, result });
  tender.earned += sale;
  s.log(`Freight ${tender.id} return · ${result} · ${formatTallies(sale)} paid${fee ? ` · ${formatTallies(fee)} carrier commission` : ''}.`);
  return fee;
}

export function restoreReturn(raw, s) {
  if (!raw || !Object.hasOwn(systemById, raw.depot) || systemById[raw.depot].wild) return null;
  const manifest = readShipment(raw.manifest, FRONTIER_COMMERCE.freightLimit);
  const result = [loaded, 'Sold', 'Partial sale after raid', 'Cargo lost on return', 'Missed buyer deadline', 'Carrier unavailable'].includes(raw.result)
    ? raw.result : null;
  const due = safeDay(raw.due, s.day + 365);
  if (!manifest || !result || !due) return null;
  const received = (readShipment(raw.received, total(manifest)) ?? []).filter((line) =>
    manifest.some(({ good, units }) => line.good === good && line.units <= units));
  const sale = result === 'Sold' || result === 'Partial sale after raid' ? deliveryValue(received) : 0;
  const fee = Number.isSafeInteger(raw.fee) && raw.fee >= 0 && raw.fee <= Math.floor(sale * commissionRate) ? raw.fee : 0;
  return { depot: raw.depot, manifest, received, due, result, sale, fee };
}

export function restoreReturnReservation(s, project, tender) {
  if (!returnPending(tender)) return;
  const receipt = tender.returnLoad;
  const shipment = project && tender.phase === 'return' && receipt.depot === tender.path.at(-1)
    && loadShipment(receipt.manifest, project, FRONTIER_COMMERCE.freightLimit);
  if (shipment) (project.freightReturns ??= {})[tender.id] = shipment;
  else failReturn(s, project, tender, 'Carrier unavailable');
}
