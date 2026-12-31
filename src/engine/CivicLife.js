import { STATION_RULES } from '../data/frontierStation.js';

export const STAFF = 48;
export const policies = {
  arrivals: { invite: 'Invitations only', open: 'Open settlement', paced:'Paced arrivals', closed: 'Close immigration' },
  tax: { exempt: 'No tax', local: '10% payroll tax', high: '30% payroll tax' },
  charter: { standard: 'Standard hours', rest: 'Guaranteed leave', overtime: 'Extended shifts' }
};
export const civicDefaults = () => ({ arrivals: 'invite', tax: 'exempt', charter: 'standard',
  approval: 75, immigrants: 0, departed: 0, reviews:[], disruptions:newDisruptions() });

const causes=['orbit','utilities','supplies','health','habitat','policy'];
const newDisruptions=()=>Object.fromEntries(causes.map(key=>[key,0]));
function readDays(raw){
  return Object.fromEntries(causes.map(k=>[k,Number.isSafeInteger(raw?.[k])?Math.max(0,Math.min(7,raw[k])):0]));
}
export function restoreCivic(c, raw, day) {
  c.disruptions=readDays(raw.disruptions);
  c.reviews=(Array.isArray(raw.reviews)?raw.reviews:[]).filter(r=>Number.isSafeInteger(r?.day)&&r.day>0&&r.day<=day&&
    ['population','approval','left','joined'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0&&r[k]<100000))
    .slice(0,4).map(({day,population,approval,left,joined,causes})=>({day,population,approval,left,joined,causes:readDays(causes)}));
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
  const issues=c.disruptions={...(c.disruptions??newDisruptions())};
  const factors={orbit:!project.online,utilities:outages>0,supplies:c.shortages.length,health:c.health<60,
    habitat:c.habitat<65,policy:c.tax==='high'||c.charter==='overtime'};
  for(const key of causes)if(factors[key])issues[key]=Math.min(7,issues[key]+1);
  c.approval = clamp(c.approval + morale);
  if ((s.day - c.opened) % 7) return;
  const review={day:s.day,population:c.population,approval:c.approval,left:0,joined:0,causes:issues};
  c.reviews=[review,...(c.reviews??[])].slice(0,4);
  c.disruptions=newDisruptions();
  if (c.approval <= 30 && c.population > 1) {
    const leaving = Math.min(c.population - 1, Math.ceil(c.population / 8));
    c.population -= leaving;
    c.departed += leaving;
    review.left=leaving;review.population=c.population;
    note(leaving + ' residents left. Check supplies, shifts and taxes.');
    return;
  }
  const paced=c.arrivals==='paced';
  if(paced&&(Object.values(issues).some(Boolean)||c.approval<75))return;
  const places = Math.min(paced?1:3, capacity - c.population - (c.landing?.people ?? 0));
  if ((!paced&&c.arrivals !== 'open') || c.approval < 65 || trouble || places <= 0 || project.incidents?.local?.kind === 'habitat') return;
  const daily = Math.ceil((c.population + places) / 9);
  const days=paced?7:3;
  if (c.stock.food < days*daily || c.stock.water < days*daily || c.stock.medicine < (paced?Math.ceil((c.population+places)/18)*3:1)) return;
  c.population += places;
  c.immigrants += places;
  review.joined=places;review.population=c.population;
  note(places + ' settlers paid their own passage. Population ' + c.population + '.');
}

// Daily approval can change before the weekly migration check. Give the
// owner a date and an action without promising a departure or an arrival.
export function weeklyReview(r){
  const details=Object.entries(r.causes).filter(([,n])=>n).map(([k,n])=>k+' '+n+'d');
  return 'Day '+r.day+' · '+r.population+(r.population===1?' resident · ':' residents · ')+r.approval+'% approval · '+r.joined+' arrived, '+r.left+' left. '+
    (details.length?'Pressures this week · '+details.join(', '):'No service or policy pressures recorded.');
}
export function populationReview(day,c,online){
  if(!c?.opened)return null;
  const next=day+7-((day-c.opened)%7);
  const leaving=Math.max(0,Math.min(c.population-1,Math.ceil(c.population/8)));
  const spare=Math.max(0,c.capacity-c.population-(c.landing?.people??0));
  const meals=3*Math.ceil((c.population+Math.min(3,spare))/9);
  const warnings=[];
  if(c.population<=1)warnings.push('Only one resident remains. Check local services before inviting another group.');
  if(c.approval<=30&&leaving)warnings.push('At this approval, '+leaving+' could leave at the next review.');
  if(!online)warnings.push('Restore orbital service. Residents depend on the station.');
  if(c.shortages.length||c.health<60||c.habitat<65)warnings.push('Restore supplies, health and habitat before expanding.');
  if(c.tax==='high'||c.charter==='overtime')warnings.push('Review taxes and shifts to improve approval.');
  if(!spare)warnings.push('Housing has no unreserved places.');
  else if(c.arrivals==='paced')warnings.push('Paced arrivals need a clear review week, 75% approval and seven days of reserves.');
  else if(c.arrivals!=='open')warnings.push(c.arrivals==='closed'?'Immigration is closed.':'Invitation only. Book a landing or allow independent arrivals.');
  else if(c.approval<65)warnings.push('Independent arrivals need 65% approval.');
  else if(c.stock.food<meals||c.stock.water<meals||c.stock.medicine<1)
    warnings.push('For arrivals keep '+meals+' food, '+meals+' water and 1 medicine available.');
  return {next,warnings,atRisk:c.approval<=30||c.population<=1};
}
