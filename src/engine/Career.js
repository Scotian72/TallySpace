// End-of-career scoring, shown on the victory and game-over screens.
import { MODULES, LOAN_TERM_WEEKS, reputationTier } from '../data/rules.js';

const DIFFICULTY_WEIGHT = { easy: 0.8, normal: 1, hard: 1.3 };
const GRADES = [
  { min: 1500, grade: 'S', title: 'Legend of the Reach' },
  { min: 1150, grade: 'A', title: 'Master Hauler' },
  { min: 800, grade: 'B', title: 'Solid Operator' },
  { min: 450, grade: 'C', title: 'Getting By' },
  { min: -Infinity, grade: 'D', title: 'Hard Lessons' }
];

export function computeNetWorth(s) {
  const condition = Object.values(s.ship.compartments).reduce((a, v) => a + v, 0) / Object.keys(s.ship.compartments).length / 100;
  const shipValue = Math.round((s.ship.shipValue ?? 90000) * condition * 0.6);
  const moduleValue = (s.ship.modules ?? []).reduce((a, id) => a + Math.round((MODULES[id]?.price ?? 0) * 0.5), 0);
  return { cash: s.company.cash, loan: s.loan.balance, shipValue, moduleValue, total: s.company.cash - s.loan.balance + shipValue + moduleValue };
}

export function computeCareer(s) {
  const worth = computeNetWorth(s);
  const st = s.stats;
  const lines = [
    { label: 'Net worth', value: Math.round(worth.total / 1000) },
    { label: `Reputation (${reputationTier(s.reputation)})`, value: s.reputation * 3 },
    { label: 'Successful contracts', value: st.missionsSucceeded * 4 },
    { label: 'Missed loan payments', value: -s.loan.missedPayments * 25 },
    { label: 'Crew who quit', value: -st.crewQuit * 8 }
  ];
  if (s.loan.paidOffDay) lines.push({ label: `Loan paid off on day ${s.loan.paidOffDay}`, value: 200 + Math.max(0, Math.round((LOAN_TERM_WEEKS * 7 - s.loan.paidOffDay) / 2)) });
  if (s.status === 'lost') lines.push({ label: 'Lost the company', value: -150 });
  const raw = lines.reduce((a, l) => a + l.value, 0);
  const weight = DIFFICULTY_WEIGHT[s.difficulty] ?? 1;
  const score = Math.round(raw * weight);
  const { grade, title } = GRADES.find((g) => score >= g.min);
  return { score, grade, title, lines, weight, netWorth: worth };
}
