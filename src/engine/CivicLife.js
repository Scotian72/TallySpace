import { STATION_RULES } from '../data/frontierStation.js';

export const STAFF = 48;
export const policies = {
  arrivals: { invite: 'Invitations only', open: 'Open settlement', closed: 'Close immigration' },
  tax: { exempt: 'No tax', local: '10% payroll tax', high: '30% payroll tax' },
  charter: { standard: 'Standard hours', rest: 'Guaranteed leave', overtime: 'Extended shifts' }
};
export const civicDefaults = () => ({ arrivals: 'invite', tax: 'exempt', charter: 'standard',
  approval: 75, immigrants: 0, departed: 0 });

export function restoreCivic(c, raw) {
  for (const [field, table] of Object.entries(policies)) {
    if (typeof raw[field] === 'string' && Object.hasOwn(table, raw[field])) c[field] = raw[field];
  }
  for (const key of ['approval', 'immigrants', 'departed']) {
    if (Number.isSafeInteger(raw[key]) && raw[key] >= 0 && raw[key] <= (key === 'approval' ? 100 : 999999)) c[key] = raw[key];
  }
}

export function legislate(s, colony, field, value, note) {
  if (!colony.opened || !Object.hasOwn(policies, field) || typeof value !== 'string' || !Object.hasOwn(policies[field], value))
    return s.say('Choose a valid policy for a settled colony.', false);
  colony[field] = value;
  const text = 'New colony rule · ' + policies[field][value] + '. Existing passage bookings stand.';
  note(text);
  return s.say(text);
}

// Payroll is part of the existing orbital operating contract. Only residents
// employed on station can be taxed. Withholding reduces the actual weekly bill.
export function payroll(project) {
  const c = project.colony?.opened ? project.colony : null;
  const staff = project.station?.staff ?? STAFF;
  const rate = c?.tax === 'high' ? 30 : c?.tax === 'local' ? 10 : 0;
  const pay = (c?.charter === 'rest' ? 17 : c?.charter === 'overtime' ? 12 : 14) + (project.station?.reliefWatch ? 7 : 0);
  const gross = staff * pay;
  const withheld = Math.floor(Math.min(c?.population ?? 0, staff) * pay * rate / 100);
  const weekly = STATION_RULES.upkeep - STAFF * 14 + gross - withheld;
  return { staff, vacancies: STAFF - staff, gross, withheld, weekly, signing: (STAFF - staff) * 28 };
}

const clamp = n => Math.min(100, Math.max(0, n));
export function stationWatch(s, project, note) {
  const st = project.station;
  if (!st?.opened || st.opened === s.day) return;
  const c = project.colony;
  const strain = (c?.charter === 'overtime' ? 3 : 0) + (c?.tax === 'high' ? 2 : 0);
  st.morale = clamp((st.morale ?? 75) + (project.online ? (c?.charter === 'rest' || st.reliefWatch ? 3 : 1) : st.reliefWatch ? -3 : -5) - strain);
  if ((s.day - st.opened) % 7 || st.morale > 30 || !st.staff) return;
  const left = Math.min(6, st.staff);
  st.staff -= left;
  note(left + ' orbital workers resigned. Review station supplies and colony policy.');
}

export function populationDay(s, project, c, capacity, note, outages = 0) {
  const trouble = outages > 0 || !project.online || c.shortages.length || c.health < 60 || c.habitat < 65;
  const morale = (c.charter === 'rest' ? 4 : c.charter === 'overtime' ? -3 : 2)
    - (c.tax === 'high' ? 5 : c.tax === 'local' ? 1 : 0) - (trouble ? 7 : 0);
  c.approval = clamp(c.approval + morale);
  if ((s.day - c.opened) % 7) return;
  if (c.approval <= 30 && c.population > 1) {
    const leaving = Math.min(c.population - 1, Math.ceil(c.population / 8));
    c.population -= leaving;
    c.departed += leaving;
    note(leaving + ' residents left. Check supplies, shifts and taxes.');
    return;
  }
  const places = Math.min(3, capacity - c.population - (c.landing?.people ?? 0));
  if (c.arrivals !== 'open' || c.approval < 65 || trouble || places <= 0 || project.incidents?.local?.kind === 'habitat') return;
  const daily = Math.ceil((c.population + places) / 9);
  if (c.stock.food < 3 * daily || c.stock.water < 3 * daily || c.stock.medicine < 1) return;
  c.population += places;
  c.immigrants += places;
  note(places + ' settlers paid their own passage. Population ' + c.population + '.');
}
