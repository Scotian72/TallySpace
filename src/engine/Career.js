import { companyRecord } from './CompanyRecord.js';
// End-of-career scoring, shown on the victory and game-over screens.
import { formatTallies } from '../currency.js';
import { LOAN_TERM_WEEKS, reputationTier } from '../data/rules.js';
import { shipBookValue, moduleResaleValue, tradeInValue } from './ShipBuilder.js';
import { SHIPYARD_RULES } from '../data/shipyard.js';
import { RIVAL } from '../data/reach.js';
import { CHARACTER_BY_ID } from '../data/characters.js';
import { rankOf } from './Officers.js';
import { legalStatus } from './Work.js';
import { careerLines as factionLines } from './Factions.js';
import { DERELICT_LORE } from '../data/derelict.js';
import { SERVICE_ROUTE } from '../data/serviceRoutes.js';
import { berthValue } from './Hangar.js';
import { roboticsValue } from './Robotics.js';

const DIFFICULTY_WEIGHT = { easy: 0.8, normal: 1, hard: 1.3 };
const GRADES = [
  { min: 1500, grade: 'S', title: 'Legend of the Reach' },
  { min: 1150, grade: 'A', title: 'Master Hauler' },
  { min: 800, grade: 'B', title: 'Solid Operator' },
  { min: 450, grade: 'C', title: 'Getting By' },
  { min: -Infinity, grade: 'D', title: 'Hard Lessons' }
];

// The tiered sandbox continues for decades after the opening rescue.
const COMPANY_GRADES = [
  { min: 1980, grade: 'S', title: 'Legend of the Reach' },
  { min: 1530, grade: 'A', title: 'Established operator' },
  { min: 1000, grade: 'B', title: 'Solid operator' },
  ...GRADES.slice(3)
];

export function computeNetWorth(s) {
  // What the ship and modules would fetch at a yard today.
  const destroyed = s.endReason === 'destroyed' || s.comeback?.ashore || s.comeback?.lease;
  const shipValue = destroyed ? 0 : Math.round(shipBookValue(s.ship, s.day) * SHIPYARD_RULES.tradeInShare);
  const moduleValue = destroyed ? 0 : moduleResaleValue(s.ship) + roboticsValue(s);
  const fleetValue = (s.fleet ?? []).reduce((a, e) => a + tradeInValue(e.ship, s.day), berthValue(s));
  return { cash: s.company.cash, loan: s.loan.balance, shipValue, moduleValue, fleetValue, total: s.company.cash - s.loan.balance + shipValue + moduleValue + fleetValue };
}

export function computeCareer(s) {
  const worth = computeNetWorth(s);
  const st = s.stats;
  // Repeated jobs still count, with diminishing returns in a long career.
  const scaled = s.setupChoices?.tiered === true;
  const points = (value, limit) => scaled && value > 0 ? Math.round(limit * value / (value + limit)) : value;
  const lines = [
    { label: 'Net worth', value: points(Math.round(worth.total / 1000), 510) },
    { label: `Reputation (${reputationTier(s.reputation)})`, value: s.reputation * 3 },
    { label: 'Successful contracts', value: points(st.missionsSucceeded * 4, 420) },
    ...(st.fleetJobs?.succeeded ? [{ label: 'Fleet contracts delivered', value: points(st.fleetJobs.succeeded * 2, 180) }] : []),
    ...(s.scenario === 'derelict' && !s.loan.missedPayments ? [] : [{ label: 'Missed loan payments', value: -s.loan.missedPayments * 25 }]),
    { label: 'Crew who quit', value: -st.crewQuit * 8 }
  ];
  if (scaled) {
    if (st.crewDeaths) lines.push({ label: 'Crew deaths (' + st.crewDeaths + ')', value: -35 * st.crewDeaths });
    if (st.flagshipsLost) lines.push({ label: 'Flagships lost (' + st.flagshipsLost + ')', value: -65 * st.flagshipsLost });
    if (s.comeback?.rebuilt) lines.push({ label: 'Returned to command', value: Math.min(90, 30 * s.comeback.rebuilt) });
    const years = Math.min(10, Math.floor((s.day - 1) / 365));
    if (years && st.missionsSucceeded >= years * 30)
      lines.push({ label: 'Years of active service', value: years * 28 });
  }
  const d = s.derelict;
  if (s.scenario === 'derelict') {
    // The story start: rescuing her is the win, like paying off the loan.
    if (d?.status === 'rescued') lines.push({ label: `Rescued the ${DERELICT_LORE.shipClass} on day ${d.endedDay} with ${Math.max(0, d.deorbitDay - d.endedDay)} days to spare`, value: 220 + Math.max(0, d.deorbitDay - d.endedDay) * 3 });
    else if (d?.status === 'lost') lines.push({ label: `Lost the derelict to ${DERELICT_LORE.gasGiant} (day ${d.endedDay})`, value: 0 });
    else if (d?.status === 'scrapped') lines.push({ label: `Stripped the derelict for scrap (day ${d.endedDay})`, value: 0 });
    if (d?.fragments?.length) lines.push({ label: `Logs recovered from her computer (${d.fragments.length})`, value: d.fragments.length * 5 });
  } else {
    const payoffDay = s.stats.payoffCareer?.day ?? s.loan.paidOffDay;
    if (payoffDay) lines.push({ label: `First ship paid off on day ${payoffDay}`, value: 200 + Math.max(0, Math.round((LOAN_TERM_WEEKS * 7 - payoffDay) / 2)) });
  }
  const rival = s.reach?.rival;
  if (rival?.status === 'gone') {
    const label = { bought: `Bought out ${RIVAL.name}`, hired: `Hired ${RIVAL.owner} after ${RIVAL.name} closed`, folded: `Outlasted ${RIVAL.name}` }[rival.outcome] ?? `Outlasted ${RIVAL.name}`;
    lines.push({ label: `${label} (day ${rival.goneDay ?? '?'})`, value: rival.outcome === 'bought' ? 120 : 100 });
  }
  if (s.serviceBook?.firstProvenDay) {
    lines.push({ label: `Established the ${SERVICE_ROUTE.name} (day ${s.serviceBook.firstProvenDay})`, value: SERVICE_ROUTE.careerScore });
  }
  // People: written stories seen through, and officers who made Veteran.
  const finished = Object.entries(s.characters ?? {}).filter(([id, st]) => st.status === 'aboard' && st.stage >= (CHARACTER_BY_ID[id]?.beats.length ?? Infinity));
  if (finished.length) lines.push({ label: `Stories seen through (${finished.map(([id]) => CHARACTER_BY_ID[id].name.split(' ')[0]).join(', ')})`, value: finished.length * 15 });
  const veterans = [...s.company.crew, ...(s.fleet ?? []).flatMap((e) => e.crew)].filter((c) => c.post && rankOf(c).id === 'veteran');
  if (veterans.length) lines.push({ label: `Veteran officers (${veterans.length})`, value: veterans.length * 10 });
  // The law: shadow work pays, but the record follows you.
  if (st.shadowJobs) lines.push({ label: `Shadow jobs run (${st.shadowJobs})`, value: 0 });
  if (st.fines) lines.push({ label: `Fines paid (${formatTallies(Math.round(st.fines))})`, value: -Math.round(st.fines / 1000) });
  const law = legalStatus(s);
  if (law.id === 'wanted' || law.id === 'notorious') lines.push({ label: `Ended ${law.label.toLowerCase()} by the Patrol`, value: law.id === 'notorious' ? -60 : -30 });
  lines.push(...factionLines(s));
  if (s.status === 'lost') lines.push({ label: 'Lost the company', value: -150 });
  const raw = lines.reduce((a, l) => a + l.value, 0);
  const weight = DIFFICULTY_WEIGHT[s.difficulty] ?? 1;
  const score = Math.round(raw * weight);
  const { grade, title } = s.status === 'lost'
    ? { grade: 'F', title: 'Company closed · historical score below' }
    : (scaled ? COMPANY_GRADES : GRADES).find((g) => score >= g.min);
  return { score, grade, title, lines, weight, netWorth: worth, record: companyRecord(s) };
}
