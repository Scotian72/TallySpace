// The ship loan ("note") from Canaan Mutual: a standard amortized loan with
// weekly payments. Interest accrues weekly on the remaining balance.
import { LOAN_TERM_WEEKS } from '../data/rules.js';

export function weeklyLoanBill(balance, annualRate, weeklyPayment) {
  const interest = Math.round(balance * (annualRate / 52));
  return { interest, payment: Math.min(weeklyPayment, balance + interest) };
}

export function loanDeferralQuote(loan, day, reputation) {
  if (loan.balance <= 0) return null;
  const { interest, payment } = weeklyLoanBill(loan.balance, loan.apr, loan.weeklyPayment);
  const nextDue = loan.nextDueDay;
  const fee = Math.max(100, Math.round(payment * (reputation >= 35 ? 0.07 : 0.10)));
  const blocker = loan.deferral ? 'The company already used its loan deferral.'
    : nextDue - day > 4 ? 'This offer opens four days before the next payment.'
    : nextDue <= day ? 'This payment window has closed.' : null;
  return { nextDue, resumedOn: nextDue + 7, fee, interest, payment, blocker };
}

export function amortizedWeeklyPayment(principal, apr, weeks = LOAN_TERM_WEEKS) {
  const r = apr / 52;
  if (r === 0) return Math.ceil(principal / weeks);
  return Math.ceil((principal * r) / (1 - (1 + r) ** -weeks));
}

export function createLoan({ principal, apr, startDay = 1 }) {
  return {
    lender: 'Canaan Mutual',
    principal,
    balance: principal,
    apr,
    weeklyPayment: amortizedWeeklyPayment(principal, apr),
    nextDueDay: startDay + 14, // two-week grace before the first payment
    strikes: 0,
    onTimeStreak: 0,
    paymentsMade: 0,
    missedPayments: 0,
    paidTotal: 0,
    interestTotal: 0,
    paidOffDay: null
  };
}

// Weeks left at the current payment, for the Finances tab.
export function weeksRemaining(loan) {
  if (loan.balance <= 0) return 0;
  const r = loan.apr / 52;
  if (r === 0) return Math.ceil(loan.balance / loan.weeklyPayment);
  const x = 1 - (loan.balance * r) / loan.weeklyPayment;
  return x <= 0 ? Infinity : Math.ceil(-Math.log(x) / Math.log(1 + r));
}
