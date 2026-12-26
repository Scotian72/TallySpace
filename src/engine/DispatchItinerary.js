import { systemById } from '../data/systems.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { destinationAccess } from './Contacts.js';
import { hasLicence } from './Regions.js';

export const ITINERARY_LIMIT = 6;

const knownPort = (id) => typeof id === 'string' && Object.hasOwn(systemById, id);

export function itineraryInput(ports, modes, mode) {
  if (!Array.isArray(ports) || ports.length < 2 || ports.length > ITINERARY_LIMIT) return `Choose two to ${ITINERARY_LIMIT} stops for an itinerary.`;
  if (!ports.every(knownPort) || !Object.hasOwn(modes, mode)) return 'Choose charted ports and a valid final arrival order.';
  if (ports.some((port, i) => port === ports[i - 1])) return 'Choose a different port for the next stop.';
  return null;
}

export function itineraryAccess(s, ships, ports) {
  for (const ship of ships) {
    let from = ship.travelPlan?.to ?? ship.location;
    for (const port of ports) {
      if (systemById[from].region !== systemById[port].region) {
        if (smallCraftOf(ship)) return `${ship.name} needs a carrier for the crossing to ${systemById[port].short}.`;
        if (!hasLicence(s)) return `A company transit licence is required to reach ${systemById[port].short}.`;
      }
      const blocker = destinationAccess(s, from, port);
      if (blocker) return blocker;
      from = port;
    }
  }
  return null;
}

export function itineraryOrder(ports, mode) {
  return { port: ports[0], mode: 'hold', arrived: false, itinerary: { ports: [...ports], next: 0, mode } };
}

function normalizeItinerary(order, saved, modes) {
  if (!order || !saved || itineraryInput(saved.ports, modes, saved.mode)) return order;
  const { ports, next, mode } = saved;
  if (!Number.isInteger(next) || next < 0 || next > ports.length) return order;
  const complete = next === ports.length;
  if (order.port !== ports[Math.min(next, ports.length - 1)] || order.arrived !== complete
    || order.mode !== (next < ports.length - 1 ? 'hold' : mode)) return order;
  order.itinerary = { ports: [...ports], next, mode };
  return order;
}

export function normalizeDispatch(saved, modes) {
  if (!saved || !knownPort(saved.port) || !Object.hasOwn(modes, saved.mode)) return null;
  const build = (raw) => normalizeItinerary({ port: raw.port, mode: raw.mode, arrived: raw.arrived === true }, raw.itinerary, modes);
  const order = build(saved);
  const paused = saved.resume;
  if (order.mode === 'hold' && !order.itinerary && paused && knownPort(paused.port) && Object.hasOwn(modes, paused.mode)) {
    const resume = build(paused);
    if (pendingStops(resume).length) order.resume = resume;
  }
  return order;
}

export function pendingStops(order) {
  const trip = order?.itinerary;
  return trip ? trip.ports.slice(trip.next) : [];
}

// Only called after docking at the stop, and after any outstanding job is settled.
export function checkIn(s, name, order, port) {
  const trip = order?.itinerary;
  if (!trip || trip.ports[trip.next] !== port) return false;
  trip.next += 1;
  const label = systemById[port].short;
  if (trip.next === trip.ports.length) {
    order.arrived = true;
    s.log(`${name}: checked in at ${label}. Itinerary complete.`);
    return false;
  }
  order.port = trip.ports[trip.next];
  order.arrived = false;
  order.mode = trip.next === trip.ports.length - 1 ? trip.mode : 'hold';
  s.log(`${name}: checked in at ${label} (${trip.next}/${trip.ports.length}). Next stop ${systemById[order.port].short}.`);
  return true;
}
