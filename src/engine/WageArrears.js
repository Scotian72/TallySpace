import { deposit } from '../data/forge.js';
import { formatTallies } from '../currency.js';

const validDay = (day, through) => Number.isSafeInteger(day) && day >= 1 && day <= through;
const validOwed = (amount) => Number.isSafeInteger(amount) && amount > 0;
const activeCrew = (s) => [
  ...s.company.crew, ...s.fleet.flatMap(({ crew }) => crew),
  ...(s.shoreLeave??[]).map(l=>l.person), ...(s.companyHq.active?.crew ?? []), ...(s.derelict?.crew ?? [])
];

export function loadWageArrears(raw, day) {
  if (!validOwed(raw?.owed) || !validDay(raw.since, day)) return null;
  return { owed: raw.owed, since: raw.since, notice: validDay(raw.notice, day + 1) && raw.notice >= raw.since ? raw.notice : null };
}

export function loadWageClaims(raw, day) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((claim) => typeof claim?.name === 'string' && validOwed(claim.owed) && validDay(claim.since, day))
    .map(({ name, owed, since }) => ({ name: name.slice(0, 80), owed, since }));
}

export function recordWageClaim(s, person) {
  if (!person.wageArrears) return;
  const { owed, since } = person.wageArrears;
  s.wageClaims.push({ name: person.name, owed, since });
  delete person.wageArrears;
}

export function addWageDebt(person, day, amount) {
  if (!validOwed(amount)) return;
  const debt = person.wageArrears ??= { owed: 0, since: day, notice: null };
  debt.owed += amount;
}

// Current wages are paid proportionally across the roster. Cash in overdraft
// cannot pay a wage a second time. The unpaid portion becomes a personal claim.
export function payCurrentWages(s, lines) {
  const due = lines.reduce((sum, { wage }) => sum + wage, 0);
  const paid = Math.min(due, Math.max(0, Math.floor(s.company.cash)));
  let distributed = 0;
  let totalWages = 0;
  for (const { person, wage } of lines) {
    totalWages += wage;
    const through = due ? Math.floor(totalWages * paid / due) : 0;
    deposit(person,through-distributed,s.day);
    const missing = wage - (through - distributed);
    distributed = through;
    addWageDebt(person, s.day, missing);
  }
  s.company.cash -= paid;
  if (paid) s.trackFinance({ wages: paid });
  if (due > paid) s.log(formatTallies(due - paid) + ' in wages went unpaid.');
  return paid;
}

const patienceDays = loyalty => 3 + Math.floor(loyalty / 12) + (loyalty >= 78 ? 7 : 0);

// Forecast the same erosion as the daily tick, before any future events,
// morale changes or repayments. A notice can still be cleared before docking.
export function wageRisks(s){
  return activeCrew(s).flatMap(person=>{
    const d=person.wageArrears;
    if(!d||person.isFounder||person.isPartner)return [];
    let loyalty=person.loyalty;
    let day=s.day+1;
    while(!d.notice && day-d.since+1<patienceDays(loyalty)){
      const age=day-d.since+1;
      if(age>=3 && age%2===0 && loyalty<78)loyalty=Math.max(0,loyalty-2);
      day++;
    }
    return [{name:person.name,owed:d.owed,notice:!!d.notice,exit:d.notice??day+1}];
  }).sort((a,b)=>a.exit-b.exit);
}

export function updateWagePressure(s, person, { remote = false } = {}) {
  const debt = person.wageArrears;
  if (!debt || person.isFounder || person.isPartner) return;
  const days = s.day - debt.since + 1;
  const trusting = person.loyalty >= 78;
  const patience = patienceDays(person.loyalty);
  if (days >= 3) {
    person.morale = Math.max(0, person.morale - (trusting ? 1 : 3));
    if (!trusting && days % 2 === 0) person.loyalty = Math.max(0, person.loyalty - 2);
    const captain = remote && person.isCaptain ? person.captainRecord : null;
    if (captain && !trusting) captain.trust = Math.max(0, captain.trust - 3);
  }
  if (days >= patience && !debt.notice) {
    debt.notice = s.day + 1;
    s.log(person.name + ' gave notice over ' + formatTallies(debt.owed) + ' in unpaid wages. They plan to leave at a port.');
  }
}

export function wageArrearsView(s) {
  const current = activeCrew(s).filter((person) => person.wageArrears)
    .map(({ name, wageArrears }) => ({ name, ...wageArrears, former: false }));
  const claims = [...current, ...s.wageClaims.map((claim) => ({ ...claim, former: true }))]
    .sort((a, b) => a.since - b.since || a.name.localeCompare(b.name));
  return { claims, total: claims.reduce((sum, claim) => sum + claim.owed, 0) };
}

export function payBackWages(s, limit) {
  let remaining = Math.max(0, Math.min(Math.floor(s.company.cash), limit));
  const debts = [
    ...activeCrew(s).filter((p) => p.wageArrears).map((person) => ({ person, debt: person.wageArrears })),
    ...s.wageClaims.map((debt) => ({ debt }))
  ].sort((a, b) => a.debt.since - b.debt.since);
  let paid = 0;
  for (const { person, debt } of debts) {
    if (!remaining) break;
    const amount = Math.min(remaining, debt.owed);
    const payee=person??s.crewDepartures?.cases.find(r=>r.name===debt.name&&r.person)?.person??activeCrew(s).find(c=>c.name===debt.name);
    deposit(payee,amount,s.day);
    debt.owed -= amount;
    remaining -= amount;
    paid += amount;
    if (!debt.owed && person) {
      delete person.wageArrears;
      person.morale = Math.min(100, person.morale + 4);
      person.loyalty = Math.max(person.loyalty, Math.min(88, person.loyalty + 2));
    }
  }
  s.wageClaims = s.wageClaims.filter((claim) => claim.owed > 0);
  s.company.cash -= paid;
  if (paid) s.trackFinance({ wages: paid });
  return paid;
}

export function wageProblems(s) {
  return activeCrew(s).some((p) => p.wageArrears && !loadWageArrears(p.wageArrears, s.day))
    || s.wageClaims.some(({ owed }) => !validOwed(owed)) ? ['Invalid outstanding crew wages'] : [];
}
