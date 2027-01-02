import { COMPANY_WORK } from '../data/companyWork.js';

// A long career can hold several distinctions. No extra money, market share
// or mandatory specialisation is attached to them.
export const distinctions = {
  freight: ['Lifeline', 'Deliver freight or emergency cargo.', 'The dispatchers still remember who came through when the shelves were empty.'],
  security: ['Safe passage', 'Complete escorts, hunts or public rescues.', 'A civilian crew picked up your call sign and knew they could get home.'],
  salvage: ['Second life', 'Clear wrecks, finish tows or deliver salvage contracts.', 'Somewhere a ship is flying with a part your people cut out of a dead hull.'],
  survey: ['Pathfinder', 'Complete exploration jobs or file new crossings.', 'A new navigator learned the way out from your charts.'],
  mining: ['Deep seam', 'Finish mining jobs or sell 48 units of claim ore per point.', 'The night shift at the refinery worked through because your ore arrived.'],
  passenger: ['Homebound', 'Complete passenger runs.', 'A family on opposite sides of the Reach can sit at one table again.'],
  shadow: ['No flag', 'Finish illicit jobs or collect 3,000 GT of protection payments per point.', 'In the back rooms of the free ports, people know whose lanes these are.'],
  frontier: ['Landfall', 'Deliver 24 units per point on time through frontier freight, including hired carriers.', 'Children growing up below the station have never known an empty sky.']
};
const tiers = [
  { count:3, days:1, title:'First calls' },
  { count:12, days:90, title:'Established' },
  { count:36, days:365, title:'Legacy' }
];
const units = { mining:48, shadow:3000, frontier:24 };
const byContract = Object.fromEntries(Object.entries(COMPANY_WORK).flatMap(([id,c])=>c.types.map(t=>[t,id])));
const whole = n => Number.isSafeInteger(n) && n > 0 ? n : 0;

export function loadRecord(raw, day) {
  const book = {};
  for (const id of Object.keys(distinctions)) {
    const r = raw?.[id];
    if (!whole(r?.first) || r.first > day) continue;
    const count = Math.min(whole(r.count),1000000000);
    let last = r.first;
    const dates = [];
    for (const t of tiers) {
      const date = whole(r.dates?.[dates.length]);
      if (count < t.count || date < last || date > day || date-r.first+1 < t.days) break;
      dates.push(date);
      last = date;
    }
    book[id] = { first:r.first, count, balance:whole(r.balance) % (units[id] ?? 1), dates };
  }
  return book;
}
export function creditWork(s, id, quantity = null) {
  if (!Object.hasOwn(distinctions,id) || (quantity !== null && (!units[id] || !whole(quantity)))) return;
  const book = s.stats.distinctions ??= {};
  const r = book[id] ??= { first:s.day, count:0, balance:0, dates:[] };
  if (quantity === null) r.count++;
  else {
    r.balance += quantity;
    r.count += Math.floor(r.balance / units[id]);
    r.balance %= units[id];
  }
  for (const tier of tiers.slice(r.dates.length)) {
    if (r.count < tier.count || s.day-r.first+1 < tier.days) break;
    r.dates.push(s.day);
    s.log(distinctions[id][0] + ' · ' + tier.title + ' on day ' + s.day + '. ' + distinctions[id][2]);
  }
}
export function creditContract(s,type) { creditWork(s,byContract[type]); }

export function companyRecord(s) {
  return Object.entries(distinctions).map(([id,[name,how,story]])=>{
    const r = s.stats.distinctions?.[id];
    const dates = r?.dates ?? [];
    const next = tiers[dates.length];
    const count = r?.count ?? 0;
    const level = dates.length;
    const day = next && r ? r.first + next.days - 1 : null;
    return { id, name, how, story, level, count, first:r?.first, dates:[...dates],
      title:tiers[level-1]?.title, next, day, balance:r?.balance ?? 0, units:units[id] };
  });
}
