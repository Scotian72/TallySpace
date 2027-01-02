import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';

const clinics = new Set(['arclight-yard', 'hollow-drift', 'penny-ferry', 'little-haven', 'reed-chambers']);

export function careQuote(s, ship, person) {
  if (!person?.injuredDays || !(systemById[ship.location]?.service === 'clinic' || clinics.has(ship.location))) return null;
  const days = Math.min(person.injuredDays, 3);
  const fee = 180 + days * 145;
  const blocker = ship.travelPlan ? 'Dock first.' : person.lastClinicDay === s.day ? 'Already treated today.'
    : s.company.cash < fee ? 'The company cannot cover treatment.' : null;
  return { days, fee, blocker };
}

export function buyPortCare(s, roster, index) {
  const entry = roster === 'flagship' ? null : s.getFleetShip(roster);
  if (roster !== 'flagship' && !entry) return s.say('That ship is no longer in the fleet.', false);
  const person = (entry?.crew ?? s.company.crew)[Number(index)];
  const quote = careQuote(s, entry?.ship ?? s.ship, person);
  if (!quote || quote.blocker) return s.say(quote?.blocker ?? 'Choose an injured crew member at an aid station.', false);
  s.company.cash -= quote.fee;
  s.trackFinance({ otherExpense: quote.fee });
  if (entry) {
    entry.totals.costs += quote.fee;
    s.recordTaskFleetCost(entry.id, quote.fee);
  }
  person.lastClinicDay = s.day;
  person.injuredDays -= quote.days;
  if (!person.injuredDays) {
    person.offDutyReason = null;
    delete person.recoveryProgress;
  }
  person.loyalty = Math.max(person.loyalty, Math.min(88, person.loyalty + 2));
  if (person.captainRecord) person.captainRecord.trust = Math.min(100, person.captainRecord.trust + 1);
  return s.say(person.name + ' received treatment for ' + formatTallies(quote.fee) + '. Recovery shortened by ' + quote.days + (quote.days === 1 ? ' day.' : ' days.'));
}
