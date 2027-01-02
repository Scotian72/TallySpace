import { UNCHARTED } from '../data/uncharted.js';
import { systemById } from '../data/systems.js';
import { COMPANY_BY_ID } from '../data/companies.js';
import { PASSAGE } from '../data/frontierTenders.js';
import { ESSENTIALS } from '../data/resourcePlan.js';
import { reserveBalance } from './CashPlan.js';
import { formatTallies } from '../currency.js';

const staging = Object.fromEntries(UNCHARTED.flatMap(spec =>
  Object.keys(spec.sites).map(port => [port, systemById[spec.staging].region])));
export const hold = 'Blockade in force. Arrange safe passage on the local freight board.';
function warrant(s, p) {
  return s.raidResponse?.find(w => w.score >= PASSAGE.score && w.patrol <= s.day && w.until >= s.day &&
    (w.region === staging[p.port] || w.region === systemById[p.port].region));
}
export const closed = (s,p) => Boolean(p?.colony?.opened && (p.drillUntil >= s.day || warrant(s,p)));
export const permitted = (s,p) => p.passage?.until >= s.day ? p.passage : null;
const validTerm = (raw, day, limit) => Number.isSafeInteger(raw) && raw >= day && raw < day + limit;
export function restore(p, saved, day) {
  if (!p.colony?.opened) return;
  if (validTerm(saved.drillUntil,day,PASSAGE.drill + 1)) p.drillUntil = saved.drillUntil;
  const bid = saved.counter;
  if (Object.hasOwn(COMPANY_BY_ID,bid?.firm) && validTerm(bid.until,day,PASSAGE.negotiationDays))
    p.counter = {firm:bid.firm,until:bid.until,accepted:bid.accepted === true};
  const deal = saved.passage;
  if (!deal || !Object.hasOwn(COMPANY_BY_ID,deal.firm) || !Object.hasOwn(PASSAGE.terms,deal.term)) return;
  if (validTerm(deal.until,day,PASSAGE.terms[deal.term].days))
    p.passage = { firm: deal.firm, term: deal.term, until: deal.until };
}

export function offers(s,p,companies) {
  if (!closed(s,p) || permitted(s,p)) return [];
  const risk = (warrant(s,p)?.score ?? 0) * 125;
  const counter = p.counter?.until >= s.day ? p.counter : null;
  const chance = Math.max(10,Math.min(95,25 + s.reputation - risk / 25));
  return companies.map(({id,name}) => {
    const reply = counter?.firm === id ? counter : null;
    const terms = Object.entries(PASSAGE.terms).map(([term,rule]) => {
      const base = Math.ceil(rule.fee * (1.25 - s.reputation / 200)) + risk;
      const price = reply?.accepted ? Math.ceil(base * (1 - PASSAGE.discount/100)) : base;
      const blocker = reply && !reply.accepted ? 'Walked away through day ' + reply.until
        : s.reputation < rule.rep ? 'Needs reputation ' + rule.rep
        : s.company.cash - price < reserveBalance(s) ? 'Would spend the company cash reserve.' : null;
      return { ...rule, price, term, blocker };
    });
    return { id, name, chance, canAsk:!counter, reply, discount:PASSAGE.discount, terms };
  });
}
export function order(s,p,action,value,companies,note,pay) {
  if (!p.colony?.opened) return s.say('Land the first settlers before setting port policy.',false);
  let line;
  if (action === 'blockade-drill') {
    if (p.drillUntil >= s.day) {
      delete p.drillUntil;
      line = 'Blockade exercise stopped.' + (closed(s,p) ? ' The naval cordon remains.' : '');
    } else {
      p.drillUntil = s.day + PASSAGE.drill;
      line = 'Blockade exercise through day ' + p.drillUntil + '. New commercial sailings suspended.';
    }
  } else {
    const [id,term] = String(value).split(':');
    const offer = offers(s,p,companies).find(x => x.id === id);
    if (action === 'passage-counter') {
      if (!offer?.canAsk) return s.say('No fresh counteroffer is available.',false);
      const accepted = s.rng.int(1,100) <= offer.chance;
      p.counter = {firm:id, until:s.day + PASSAGE.negotiationDays - 1, accepted};
      line = offer.name + (accepted ? ' offered a lower permit price' : ' walked away') + ' through day ' + p.counter.until + '.';
      note(line);
      return s.say(line);
    }
    const deal = offer?.terms.find(x => x.term === term);
    if (!deal || deal.blocker) return s.say(deal?.blocker ?? 'Those passage terms are unavailable.',false);
    pay(deal.price,'freight');
    p.passage = { firm:id, term, until:s.day + deal.days - 1 };
    line = offer.name + ' secured safe passage through day ' + p.passage.until + ' for ' + formatTallies(deal.price) +
      '. Post and fund local tenders separately.';
  }
  note(line);
  return s.say(line);
}
export function view(s,p,companies) {
  if (!p.colony?.opened) return null;
  const patrol = warrant(s,p), deal = permitted(s,p);
  return { closed:closed(s,p), drill:p.drillUntil >= s.day ? p.drillUntil : null, floors:ESSENTIALS,
    patrol:patrol && { name:patrol.name, until:patrol.until },
    deal:deal && { ...deal, name:COMPANY_BY_ID[deal.firm].name, ...PASSAGE.terms[deal.term] },
    offers:offers(s,p,companies) };
}
export function breakPassage(s,region) {
  for (const p of Object.values(s.outposts?.projects ?? {})) {
    if (region !== staging[p.port] && region !== systemById[p.port]?.region) continue;
    if (permitted(s,p)) s.log(COMPANY_BY_ID[p.passage.firm].name + ' withdrew safe passage at ' + systemById[p.port].short + ' after the reported raid.');
    delete p.passage;
    if (p.counter?.accepted) delete p.counter;
  }
}

export function problems(p,day) {
  const clean = { colony:p.colony };
  restore(clean,p,day);
  const malformed = ['passage','drillUntil','counter'].some(key => p[key] && !clean[key]);
  return malformed || (p.protectStores && !p.colony?.opened) ? ['Invalid blockade, negotiation or reserve order'] : [];
}

export function advance(s,p,note) {
  if (!p.colony?.opened) return;
  if (p.counter?.until < s.day) delete p.counter;
  if (p.drillUntil < s.day) { delete p.drillUntil; note('The year-long blockade exercise ended.'); }
  if (p.passage?.until < s.day) { delete p.passage; note('The safe passage agreement expired.'); }
  const patrol = warrant(s,p);
  if (patrol?.patrol === s.day) note('Patrols closed commercial approaches over the warrant on ' + patrol.name + '. Negotiate safe passage for essentials.');
}
