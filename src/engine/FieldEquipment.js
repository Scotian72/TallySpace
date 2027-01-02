import { DISCIPLINES, EQUIPMENT, CACHE_ODDS } from '../data/fieldEquipment.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';
import { hashString } from './Appearance.js';
import RNG from './RNG.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { buyerView } from './SalvageCompany.js';
import { isAirborne } from './CarrierWing.js';

const list = Object.keys(EQUIPMENT);
const ordinary = list.filter(k => EQUIPMENT[k].price);
const rare = list.filter(k => !EQUIPMENT[k].price);
const known = id => typeof id === 'string' && Object.hasOwn(EQUIPMENT, id);
const clean = store => Object.fromEntries(list.filter(k => Number.isSafeInteger(store?.[k]) && store[k] > 0)
  .map(k => [k, Math.min(store[k], 1000000)]));
const add = (store, id) => { store[id] = (store[id] ?? 0) + 1; };
const take = (store, id) => { if (!--store[id]) delete store[id]; };

export function loadStores(raw, day) {
  const depots = {};
  for (const port of Object.keys(raw?.depots ?? {})) {
    if (!Object.hasOwn(systemById, port)) continue;
    const stock = clean(raw.depots[port]);
    if (Object.keys(stock).length) depots[port] = stock;
  }
  const history = (Array.isArray(raw?.history) ? raw.history : []).slice(0, 12)
    .filter(row => known(row?.id) && Number.isSafeInteger(row.day) && row.day >= 1 && row.day <= day && typeof row.source === 'string')
    .map(row => ({ day: row.day, id: row.id, source: row.source.slice(0, 90) }));
  return { locker: clean(raw?.locker), depots, history };
}

export function restoreEquipment(person, day) {
  const slots = {};
  for (const slot of ['kit', 'suit']) {
    const id = person.equipment?.[slot];
    if (known(id) && EQUIPMENT[id].slot === slot) slots[slot] = id;
  }
  if (Object.keys(slots).length) person.equipment = slots;
  else delete person.equipment;
  if (!person.isFounder || typeof person.disciplineFocus !== 'string' || !Object.hasOwn(DISCIPLINES, person.disciplineFocus)) {
    delete person.disciplineFocus;
  }
  if (!person.isFounder || !Number.isSafeInteger(person.focusDay) || person.focusDay < 1 || person.focusDay > day) delete person.focusDay;
}

// Both cuts sample the same sealed compartment. Other RNG calls cannot
// reroll a wreck, and the preview cannot advance the campaign generator.
export function cacheItem(wreck, method) {
  const odds = CACHE_ODDS[method];
  const rng = new RNG(hashString(['stores', wreck.seed, wreck.id, wreck.from, wreck.to].join('|')));
  const roll = rng.int(1, 100);
  return roll <= odds.rare ? rng.pick(rare) : roll <= odds.rare + odds.standard ? rng.pick(ordinary) : null;
}

// Called only inside successful recovery settlement, after consuming the site.
export function recoverEquipment(s, wreck, method, depot = null) {
  const id = cacheItem(wreck, method);
  if (!id) return '';
  const book = s.fieldStores;
  add(depot ? (book.depots[depot] ??= {}) : book.locker, id);
  book.history.unshift({ day: s.day, id, source: wreck.name });
  book.history.length = Math.min(12, book.history.length);
  const place = depot ? 'stored at ' + systemById[depot].short : 'added to the company locker';
  const message = EQUIPMENT[id].name + ' ' + place + '. Yard value ' + formatTallies(EQUIPMENT[id].sale) + '.';
  s.log(message);
  return ' ' + message;
}

export function equipmentBlocker(s, entry = null) {
  if (s.ship.travelPlan || entry && !s.canMeetFleetShip(entry)) return 'Dock together to exchange equipment.';
  return s.getImpoundBlocker('flagship', s.ship) ?? (entry ? s.getImpoundBlocker(entry.id, entry.ship) : null);
}

export function storeQuote(s, id) {
  const item = EQUIPMENT[id], port = s.ship.location;
  const issue = equipmentBlocker(s);
  return {
    buy: issue ?? (!s.hasShipyard() && port !== 'hollow-drift' ? 'Visit a shipyard.' : null) ?? (!item.price ? 'Recovered from wrecks only.' : s.company.cash < item.price ? 'Insufficient cash.' : null),
    sell: issue ?? (!s.hasShipyard() ? 'Visit a shipyard.' : null) ?? (!s.fieldStores.locker[id] ? 'Return the item to the locker first.'
      : buyerView(s, port).cash < item.sale ? 'The yard cannot fund this purchase.' : null)
  };
}

export function fieldAction(s, action, id, roster = 'flagship', index = 0) {
  const fail = message => s.say(message, false);
  const ship = s.ship, port = ship.location;
  const entry = roster === 'flagship' ? null : s.getFleetShip(roster);
  if (roster !== 'flagship' && !entry) return fail('Choose an active ship.');
  const blocked = equipmentBlocker(s, entry);
  if (blocked) return fail(blocked);
  const book = s.fieldStores, locker = book.locker;
  if (action === 'collect') {
    const stock = book.depots[port];
    if (!stock) return fail('No equipment is waiting here.');
    for (const key of Object.keys(stock)) locker[key] = (locker[key] ?? 0) + stock[key];
    delete book.depots[port];
    return s.say('The recovered equipment is now in your locker.');
  }
  if (action === 'focus') {
    const founder = s.founder;
    if (!founder || !founder.isFit || isAirborne(ship, founder.name)) return fail('Return to active duty first.');
    if (typeof id !== 'string' || (id !== 'auto' && !Object.hasOwn(DISCIPLINES, id))) return fail('Choose a discipline.');
    if ((founder.disciplineFocus ?? 'auto') === id) return fail('Already training that way.');
    if (founder.focusDay && s.day < founder.focusDay + 14) return fail('Finish the current two-week training block.');
    if (id === 'auto') delete founder.disciplineFocus;
    else founder.disciplineFocus = id;
    founder.focusDay = s.day;
    return s.say(id === 'auto' ? 'Your next level will follow your duties.' : 'Your next level will train ' + DISCIPLINES[id] + '.');
  }
  if (!known(id)) return fail('Unknown equipment.');
  const item = EQUIPMENT[id];
  if (action === 'buy' || action === 'sell') {
    const issue = storeQuote(s, id)[action];
    if (issue) return fail(issue);
    if (action === 'buy') {
      s.company.cash -= item.price;
      bookFlagshipFinance(s, { otherExpense: item.price });
      add(locker, id);
      return s.say(item.name + ' stocked for ' + formatTallies(item.price) + '.');
    }
    const buyer = buyerView(s, port);
    buyer.cash -= item.sale;
    s.salvageCompany.buyers[port] = buyer;
    take(locker, id);
    s.company.cash += item.sale;
    bookFlagshipFinance(s, { tradeSell: item.sale });
    return s.say(item.name + ' sold for ' + formatTallies(item.sale) + '.');
  }
  const person = (entry?.crew ?? s.company.crew)[index];
  if (!Number.isSafeInteger(index) || !person || isAirborne(entry?.ship ?? ship, person.name)) return fail('Select a crew member aboard.');
  const slot = item.slot, previous = person.equipment?.[slot];
  if (action === 'return' && previous === id) {
    add(locker, id);
    delete person.equipment[slot];
    if (!Object.keys(person.equipment).length) delete person.equipment;
    return s.say(person.name + ' returned the ' + item.name + '.');
  }
  if (action !== 'issue' || !locker[id] || previous === id) return fail('Choose a different item currently in the locker.');
  take(locker, id);
  if (previous) add(locker, previous);
  person.equipment ??= {};
  person.equipment[slot] = id;
  return s.say(person.name + ' equipped the ' + item.name + (previous ? ' and returned the ' + EQUIPMENT[previous].name : '') + '.');
}
