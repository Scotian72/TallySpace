// Compare today's posted work using a new crew and an empty hold. The quote
// never generates an offer, buys fittings, reserves cargo or moves a real ship.
import { CONTRACT_TYPES } from '../data/rules.js';
import { FRAMES, SHIP_CLASSES } from '../data/shipyard.js';
import { laneDays, systemById } from '../data/systems.js';
import { companyCanPost } from './CompanyMarket.js';
import { plotCourse } from './Course.js';
import CrewMember from './CrewMember.js';
import { HIRED_ESCORT_BONUS, yardTenders } from './Demand.js';
import { fleetLaneOpen, fleetView, quoteFleetShip } from './Fleet.js';
import { miningDronesReady, storePrices } from './FlightEquipment.js';
import { gateBlocker } from './Regions.js';
import { travelDelay } from './Reach.js';
import { buildShip, designPrice, normalizeDesign } from './ShipBuilder.js';
import { designYardBlocker, getShipMarket } from './Shipyard.js';
import { reservedFor } from './Trade.js';

function localOffers(s, port) {
  const board = s.contractBoard.contracts
    .filter((contract) => contract.origin === port && contract.expiryDay >= s.day && companyCanPost(s, contract.companyId, contract.type))
    .map((contract) => ({ contract, source: 'Public contract board', hire: 0 }));
  return [...board, ...yardTenders(s, port)];
}

function quoteCrew(s, ship, contract, wage) {
  const count = Math.max(ship.minCrew, Math.min(contract.requiredCrewMinimum ?? 1, ship.maxCrew));
  const crew = Array.from({ length: count }, (_, index) => new CrewMember({
    name: index === 0 ? 'Captain' : `Crew ${index + 1}`, wage, fatigue: 0,
    attributes: { command: index === 0 ? 60 : 55, navigation: 55, engineering: 55, tactical: 55, medicine: 55 }
  }));
  ship.captain = crew[0];
  ship.crewCount = crew.length;
  const view = fleetView(s, { id: 'yard-preview', ship, crew });
  view.market = { ...s.market, hold: {} };
  return view;
}

function returnCourse(view, origin, destination) {
  const { ship } = view;
  const canUseLane = (from, to) => fleetLaneOpen(view, ship, from, to)
    && view.getVoyageFuel(view.getVoyageDays(laneDays(systemById[from], systemById[to]))
      + travelDelay(view, from, to)) <= view.getFuelCapacity();
  ship.location = destination;
  const course = plotCourse(view, origin, canUseLane);
  ship.location = origin;
  return course;
}

function evaluate(s, candidate, offer, wage) {
  const { contract, hire } = offer;
  const { origin, destination } = contract;
  const model = buildShip({ ...candidate, location: origin, day: s.day });
  const view = quoteCrew(s, model, contract, wage);
  const finance = quoteFleetShip(s, { price: candidate.value });
  const row = { name: candidate.name, price: candidate.value, crew: model.crewCount, dailyPay: view.dailyWages,
    finance: { down: finance.downPayment, weekly: finance.weeklyPayment,
      addedWeekly: Math.max(0, finance.weeklyPayment - finance.currentWeekly), blocker: finance.financeBlocker } };
  const load = reservedFor(view, contract);
  const block = (blocker) => ({ ...row, blocker });
  const blocker = candidate.blocker ?? offer.blocker
    ?? (CONTRACT_TYPES[contract.type]?.illegal ? 'Company captains do not take shadow jobs.' : null)
    ?? (load > view.getCargoCapacity() ? `Needs ${load} cargo spaces. This fit has ${view.getCargoCapacity()}.` : null)
    ?? view.getContractFitBlocker(contract)
    ?? gateBlocker(view, origin, destination);
  if (blocker) return block(blocker);
  if (!fleetLaneOpen(view, model, origin, destination)) return block('No open serviced lane to the destination.');

  const paidJob = hire ? { ...contract, successAdj: (contract.successAdj ?? 0) + HIRED_ESCORT_BONUS } : contract;
  const out = view.getContractEconomics(paidJob);
  if (out.provisions?.blocker) return block(out.provisions.blocker);
  if (out.fuel > view.getFuelCapacity()) return block(`Needs ${out.fuel} fuel outbound. The tank holds ${view.getFuelCapacity()}.`);

  const back = returnCourse(view, origin, destination);
  if (!back.ok) return block('No open, fuel-feasible return route.');
  const days = out.days + back.days + 1;
  const costs = {
    outboundFuel: out.fuelCost,
    returnFuel: back.legs.reduce((sum, leg, index) => sum + leg.fuel * s.fuelPriceAt(index === 0 && out.provisions ? origin : leg.from), 0),
    payroll: view.dailyWages * days,
    tolls: out.toll + back.toll,
    berths: s.getFleetDockFee(origin) + back.legs.reduce((sum, leg) => sum + s.getFleetDockFee(leg.from), 0),
    escort: hire,
    supplies: out.provisionCost + (miningDronesReady(model, contract) ? storePrices.drones : 0)
  };
  const expenses = Object.values(costs).reduce((sum, amount) => sum + amount, 0);
  const returnExpenses = costs.returnFuel + back.toll + view.dailyWages * (back.days + 1) + costs.berths - s.getFleetDockFee(origin);
  const operatingNet = out.expected - expenses;
  return { ...row, blocker: null, out, back, days, costs, expenses, returnExpenses, operatingNet, successNet: out.payout - expenses,
    financedNet: operatingNet - Math.round(row.finance.addedWeekly * days / 7) };
}

export function yardComparison(s, { design, alternate, selection, contractId } = {}) {
  const port = s.ship.location;
  if (s.ship.travelPlan || !s.hasShipyard(port)) return null;
  const offers = localOffers(s, port);
  const offer = offers.find(({ contract }) => contract.id === contractId) ?? offers[0];
  const market = getShipMarket(s).filter(({ classId }) => Object.hasOwn(SHIP_CLASSES, classId));
  const presets = Object.entries(SHIP_CLASSES).filter(([, spec]) => !designYardBlocker(spec.design, port));
  const used = market.find(({ id }) => id === selection);
  const preset = presets.find(([id]) => id === selection) ?? presets.find(([id]) => id === 'kestrel');
  const compareTo = used?.id ?? (selection === 'pinned' && alternate ? 'pinned' : preset?.[0]);
  const wages = s.company.availableCrew.filter(({ isFit }) => isFit).map(({ wage }) => wage).sort((a, b) => a - b);
  const wage = wages[Math.floor(wages.length / 2)] ?? 180;
  const quoteNew = (fit, name) => ({ design: fit, name, value: designPrice(fit), blocker: designYardBlocker(fit, port) });
  const draft = normalizeDesign(design);
  const other = compareTo === 'pinned' ? quoteNew(alternate.design, alternate.name)
    : used ? { ...used, design: SHIP_CLASSES[used.classId].design, value: used.price }
    : preset ? quoteNew(preset[1].design, preset[1].name) : null;
  return { offers, offer, wage, compareTo, presets, market,
    quotes: offer ? [quoteNew(draft, 'Current design · ' + FRAMES[draft.frame].name), other].filter(Boolean)
      .map((candidate) => evaluate(s, candidate, offer, wage)) : [] };
}
