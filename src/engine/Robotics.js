import { formatTallies } from '../currency.js';
import { ANDROID_PETITION as PETITION, ROBOT_MODELS as MODELS, ROBOT_RULES as RULES, SPECIALISTS } from '../data/robotics.js';
import CrewMember from './CrewMember.js';
import {effective} from './Professions.js';

const atYard = (s) => !s.ship.travelPlan && s.currentSystem.yard;
const modelOf = (id) => Object.hasOwn(MODELS, id) ? MODELS[id] : null;
const find = (s, id) => s.robotics.units.find((unit) => unit.id === id);
const racks = (s) => (s.ship.maxCrew ?? 0) >= 8 ? 2 : 1;
export const emptyRobotics = () => ({ units: [], serial: 1, recruited: [], petition: null });

export function loadRobotics(raw, day) {
  const state = emptyRobotics();
  const seen = new Set();
  const units = Array.isArray(raw?.units) ? raw.units : [];
  for (const unit of units) {
    if (state.units.length >= RULES.inventoryLimit) break;
    if (!unit || typeof unit.id !== 'string' || !/^RU-[1-9]\d{0,6}$/.test(unit.id) || seen.has(unit.id) || !modelOf(unit.model)
      || !Number.isFinite(unit.condition)) continue;
    seen.add(unit.id);
    state.units.push({ id: unit.id, model: unit.model, condition: Math.max(0, Math.min(100, Math.round(unit.condition))), on: unit.on === true });
  }
  const next = { ...state, serial: Math.max(1, ...state.units.map(({ id }) => Number(id.slice(3)) + 1)) };
  if (Number.isSafeInteger(raw?.serial) && raw.serial <= 9999999) next.serial = Math.max(next.serial, raw.serial);
  next.recruited = Array.isArray(raw?.recruited)
    ? [...new Set(raw.recruited.filter((id) => SPECIALISTS.some((person) => person.id === id)))] : [];
  const petition = raw?.petition;
  if (petition && ['open', 'backed', 'guild'].includes(petition.result) && Number.isSafeInteger(petition.due) && petition.due >= 1 && petition.due <= day + PETITION.days) {
    next.petition = { result: petition.result, due: petition.due };
  }
  return next;
}

function onlineUnits(s) {
  return (s.robotics?.units ?? []).filter((unit) => unit.on && unit.condition >= RULES.minimumCondition).slice(0, racks(s));
}

export function robotAssist(s, skill) {
  if (!s.robotics.units.length) return 0;
  return Math.max(0, ...onlineUnits(s).filter((unit) => MODELS[unit.model].skill === skill)
    .map((unit) => Math.floor(MODELS[unit.model].assist * (0.55 + unit.condition * 0.0045))));
}

export function voyageCost(s, days) {
  return onlineUnits(s).reduce((sum, unit) => {
    const model = MODELS[unit.model];
    const usefulDays = Math.ceil((unit.condition - RULES.minimumCondition + 1) / model.wear);
    return sum + Math.min(days, usefulDays) * model.daily;
  }, 0);
}

function pay(s, amount, key = 'otherExpense') {
  s.company.cash -= amount;
  s.trackFinance({ [key]: amount });
}

function buyBlocker(s, model) {
  if (!model) return 'Unknown robot model.';
  if (!atYard(s)) return 'Dock at a shipyard to purchase a robot.';
  if (s.robotics.units.length >= RULES.inventoryLimit) return 'The equipment locker is full.';
  if (s.reputation < model.reputation) return `This model requires reputation ${model.reputation}.`;
  return s.company.cash < model.cost ? 'The company account cannot cover the purchase.' : null;
}

function buy(s, id) {
  const model = modelOf(id);
  const blocker = buyBlocker(s, model);
  if (blocker) return s.say(blocker, false);
  const serial = `RU-${s.robotics.serial++}`;
  pay(s, model.cost);
  const on = onlineUnits(s).length < racks(s);
  s.robotics.units.push({ id: serial, model: id, condition: 100, on });
  return s.say(`${model.name} (${serial}) added to the equipment locker${on ? ' and assigned to duty' : ''}.`);
}

function toggle(s, id) {
  const unit = find(s, id);
  if (!unit) return s.say('That robot is no longer aboard.', false);
  if (!unit.on && (unit.condition < RULES.minimumCondition || onlineUnits(s).length >= racks(s))) {
    return s.say(unit.condition < RULES.minimumCondition ? 'Service this unit before deploying it.' : 'Stand down another unit first.', false);
  }
  unit.on = !unit.on;
  return s.say(`${MODELS[unit.model].name} ${unit.on ? 'assigned to duty' : 'on standby'}.`);
}

// A frame builder can fabricate replacement parts. Only one can lead the job.
function serviceQuote(s,unit) {
  let skill=0, builder=null;
  for(const c of s.activeCrew()){
    if(c.species!=='mubb')continue;
    const rating=effective(c,'fabrication');
    if(rating>skill){skill=rating;builder=c.name;}
  }
  const base=(100-unit.condition)*RULES.servicePerPoint;
  const service=Math.round(base*(1-skill/500));
  return {service,builder,saving:base-service};
}
const salePrice = (unit) => Math.floor(MODELS[unit.model].cost * (0.12 + unit.condition * 0.004));

function service(s, id) {
  const unit = find(s, id);
  if (!unit || !atYard(s)) return s.say('Service robots at a shipyard.', false);
  const {service:cost} = serviceQuote(s,unit);
  if (!cost || s.company.cash < cost) return s.say(cost ? 'The account cannot cover service.' : 'The unit is in full working order.', false);
  pay(s, cost, 'repair');
  s.recordTaskFleetCost('flagship', cost);
  unit.condition = 100;
  return s.say(`${MODELS[unit.model].name} serviced for ${formatTallies(cost)}.`);
}

function sell(s, id) {
  const unit = find(s, id);
  if (!unit || !atYard(s)) return s.say('Sell equipment at a shipyard.', false);
  const price = salePrice(unit);
  s.robotics.units = s.robotics.units.filter((other) => other !== unit);
  s.company.cash += price;
  s.trackFinance({ income: price });
  return s.say(`Sold ${MODELS[unit.model].name} (${id}) for ${formatTallies(price)}.`);
}

export function notePetition(s) {
  if (!s.ship.travelPlan && s.ship.location === PETITION.port && !s.robotics.petition) {
    s.robotics.petition = { result: 'open', due: s.day + PETITION.days };
    s.log('The yard workers at Arclight are taking pledges to discharge Nacre Sen’s service lien. See Crew.');
  }
}

function backPetition(s) {
  const petition = s.robotics.petition;
  if (s.ship.travelPlan || s.ship.location !== PETITION.port || petition?.result !== 'open' || s.day > petition.due) {
    return s.say('The Arclight petition is no longer accepting pledges.', false);
  }
  if (s.company.cash < PETITION.releaseCost) return s.say('The account cannot cover the release fee.', false);
  pay(s, PETITION.releaseCost, 'fees');
  petition.result = 'backed';
  return s.say('Nacre Sen’s lien was discharged. She is free to sign her own contract and is receiving offers at Arclight.');
}

function specialistPort(s, person) {
  if (person.id !== 'nacre') return person.port;
  const petition = s.robotics.petition;
  if (!petition || petition.result === 'open') return null;
  return petition.result === 'guild' || s.day > petition.due ? PETITION.nextPort : PETITION.port;
}

function createSpecialist(person) {
  const android = person.identity === 'Android';
  const crew = new CrewMember({
    name: person.name, archetype: person.role, rolePreference: person.role.toLowerCase(), attributes: { ...person.attributes },
    personalHistory: person.pitch, wage: person.wage, hiddenPotential: 67, discipline: 70,
    speciesModifiers: android ? { fatigueRate: -0.15, moraleStability: 0.3 } : { damageControl: 0.06 }
  });
  return Object.assign(crew, { specialistId: person.id, pronouns: person.pronouns });
}

function specialistBlocker(s, person, crew) {
  if (!person || s.robotics.recruited.includes(person.id)) return 'That specialist has already signed a contract with this company.';
  if (s.ship.travelPlan || s.ship.location !== specialistPort(s, person)) return 'Meet them at their port first.';
  if (s.company.crew.length >= s.ship.maxCrew) return 'Free a bunk before signing a contract.';
  return s.company.cash < s.crewDailyPay(crew) ? 'The company account cannot cover the signing bonus.' : null;
}

function hireSpecialist(s, id) {
  const person = SPECIALISTS.find((item) => item.id === id);
  const crew = person && createSpecialist(person);
  const blocker = specialistBlocker(s, person, crew);
  if (blocker) return s.say(blocker, false);
  const result = s.signCrew(crew);
  if (result.ok) s.robotics.recruited.push(id);
  return result;
}

function wearUnit(s, unit, points) {
  unit.condition = Math.max(0, unit.condition - points);
  if (unit.condition >= RULES.minimumCondition) return;
  unit.on = false;
  s.log(`${MODELS[unit.model].name} needs yard service and has stood down.`);
}

function patchSystems(s) {
  const compartments = s.ship.compartments;
  const model = onlineUnits(s).map((unit) => MODELS[unit.model]).filter((item) => item.patch && s.day % item.patch.interval === 0)
    .sort((a, b) => b.patch.points - a.patch.points)[0];
  if (!model || (compartments.engineeringBay ?? 100) < RULES.minimumCondition) return;
  const target = RULES.fieldRepairSystems.filter((id) => compartments[id] > 0 && compartments[id] < RULES.fieldRepairLimit)
    .sort((a, b) => compartments[a] - compartments[b])[0];
  if (!target) return;
  const points = Math.min(model.patch.points, RULES.fieldRepairLimit - compartments[target]);
  s.ship.repairCompartments(points, [target]);
  s.stats.robotRepairPoints = (s.stats.robotRepairPoints ?? 0) + points;
}

export function shieldCrewMember(s, crew) {
  const ward = onlineUnits(s).filter((unit) => MODELS[unit.model].coverWear).sort((a, b) => MODELS[a.model].coverWear - MODELS[b.model].coverWear || b.condition - a.condition)[0];
  if (!ward) return null;
  const model = MODELS[ward.model];
  wearUnit(s, ward, model.coverWear);
  s.stats.robotCrewProtected = (s.stats.robotCrewProtected ?? 0) + 1;
  return `${model.name} shielded ${crew.name} and took damage.`;
}

export function roboticsDay(s) {
  notePetition(s);
  const petition = s.robotics.petition;
  if (petition?.result === 'open' && s.day > petition.due) {
    petition.result = 'guild';
    s.log('The Arclight workers’ fund discharged Nacre Sen’s lien. She moved to New Canaan to look for a paid berth.');
  }
  for (const unit of onlineUnits(s)) {
    const model = MODELS[unit.model];
    const cost = s.ship.travelPlan ? model.daily : Math.ceil(model.daily / 2);
    if (s.company.cash < cost) {
      unit.on = false;
      s.log(`${model.name} stood down after its supplies ran short.`);
      continue;
    }
    pay(s, cost);
    s.recordTaskFleetCost('flagship', cost);
    s.stats.robotDutyDays = (s.stats.robotDutyDays ?? 0) + 1;
    if (s.ship.travelPlan) wearUnit(s, unit, model.wear);
  }
  if (s.ship.travelPlan) patchSystems(s);
}

const ACTIONS = { buy, toggle, service, sell, 'back-petition': backPetition, hire: hireSpecialist };
export function roboticsAction(s, action, id) {
  const guard = s.guard();
  if (guard) return guard;
  return Object.hasOwn(ACTIONS, action) ? ACTIONS[action](s, id) : s.say('Unknown robotics action.', false);
}

export function roboticsView(s) {
  const online = onlineUnits(s);
  const petition = s.robotics.petition;
  return {
    racks: racks(s), installed: online.length, canShop: atYard(s),
    daily: online.reduce((sum, unit) => sum + (s.ship.travelPlan ? MODELS[unit.model].daily : Math.ceil(MODELS[unit.model].daily / 2)), 0),
    units: s.robotics.units.map((unit) => ({ ...unit, ...MODELS[unit.model],
      online: online.includes(unit), ...(atYard(s) ? serviceQuote(s,unit) : {service:null}), sale: atYard(s) ? salePrice(unit) : null,
      canToggle: unit.on || (unit.condition >= RULES.minimumCondition && online.length < racks(s)) })),
    offers: atYard(s) ? Object.entries(MODELS).map(([id, model]) => ({ id, ...model, blocker: buyBlocker(s, model) })) : [],
    specialists: SPECIALISTS.filter((person) => !s.ship.travelPlan && s.ship.location === specialistPort(s, person)
      && !s.robotics.recruited.includes(person.id)).map((person) => {
      const crew = createSpecialist(person);
      return { ...person, wage: s.crewDailyPay(crew), blocker: specialistBlocker(s, person, crew) };
    }),
    petition: !s.ship.travelPlan && s.ship.location === PETITION.port && petition?.result === 'open' && s.day <= petition.due
      ? { ...petition, cost: PETITION.releaseCost, affordable: s.company.cash >= PETITION.releaseCost } : null
  };
}

export const roboticsValue = (s) => (s.robotics?.units ?? []).reduce((sum, unit) => sum + salePrice(unit), 0);

export function roboticsProblems(s) {
  const { units, recruited } = s.robotics;
  const signed = [...s.company.crew, ...s.fleet.flatMap((entry) => entry.crew)].filter((crew) => crew.specialistId);
  const ids = signed.map(({ specialistId }) => specialistId);
  if (units.length > RULES.inventoryLimit || new Set(units.map(({ id }) => id)).size !== units.length
    || units.some((unit) => !modelOf(unit.model) || !Number.isInteger(unit.condition) || unit.condition < 0 || unit.condition > 100)
    || new Set(ids).size !== ids.length || ids.some((id) => !recruited.includes(id))) return ['Invalid robot inventory or specialist contract'];
  return [];
}
