import { creditContract } from './CompanyRecord.js';
// Recent work receipts and incurred costs for each hull. Fleet jobs and
// patrol sponsors pay formations directly, so their receipts stay separate.
import { COMPANY_WORK } from '../data/companyWork.js';
import { CONTRACT_TYPE_NAMES } from '../data/rules.js';

export const OPERATING_DAYS = 28;
export const HISTORY_DAYS = 90;
const archiveStart=day=>Math.max(1,day-HISTORY_DAYS+1);

const amount = (value) => Number.isSafeInteger(value) && value > 0 ? value : 0;
const oldestDay = (day) => Math.max(1, day - OPERATING_DAYS + 1);

// A hull may have a complete total with no itemized receipts on an older save.
// Keep unknown charges visible. Never infer their category from today's order.
const expenses={payroll:'Crew pay',fuel:'Fuel',repair:'Repairs',fees:'Port and other fees',tradeBuy:'Cargo purchases',training:'Training',otherExpense:'Other charges'};
function addCharges(row,charges,cap){
  if(!charges||cap<=0)return;
  for(const category of Object.keys(charges)){
    if(!Object.hasOwn(expenses,category))continue;
    const n=amount(charges[category]);
    if(!n||n>cap)continue;
    const totals=row.charges??={};
    totals[category]=(totals[category]??0)+n;
    cap-=n;
  }
}
function readRow(value){
  const row={income:amount(value.income),costs:amount(value.costs)};
  addCharges(row,value.charges,row.costs);
  return row;
}
export function expenseView(holder,day,span=OPERATING_DAYS){
  const book=holder.operations;
  if(!book)return [];
  const sums={costs:0};
  const start=Math.max(book.since,day-Math.max(1,Math.min(HISTORY_DAYS,span))+1);
  for(let d=start;d<=day;d++){
    const row=book.rows[d]??book.earlier?.[d];
    if(!row)continue;
    sums.costs+=row.costs;
    addCharges(sums,row.charges,row.costs);
  }
  const result=Object.entries(sums.charges??{}).map(([key,value])=>({key,label:expenses[key],value}));
  const missing=sums.costs-result.reduce((total,x)=>total+x.value,0);
  if(missing)result.push({key:'unknown',label:'Unitemized',value:missing});
  return result.sort((a,b)=>b.value-a.value);
}
export function majorCost(holder,day){
  const [largest]=expenseView(holder,day);
  return largest&&largest.key!=='unknown'?largest:null;
}

export function loadOperations(raw, day) {
  if (!Number.isSafeInteger(raw?.since) || raw.since < 1 || raw.since > day) return null;
  const since = raw.window === OPERATING_DAYS ? raw.since : Math.max(raw.since, day - 13);
  const rows = {};
  for (let d = Math.max(oldestDay(day), since); d <= day; d++) {
    const value = raw.rows?.[d];
    if (value) rows[d] = readRow(value);
  }
  // A legacy book only proves the most recent 28 days. Earlier dates are unknown.
  const first=Number.isSafeInteger(raw.historyFrom)&&raw.historyFrom>=since&&raw.historyFrom<=day?
    Math.max(archiveStart(day),raw.historyFrom):Math.max(oldestDay(day),since);
  const earlier={};
  for(let d=first;d<oldestDay(day);d++){
    const v=raw.earlier?.[d]??raw.rows?.[d];
    if(v)earlier[d]=readRow(v);
  }
  return { since, window: OPERATING_DAYS, rows, historyFrom:first, earlier };
}

export function recordOperations(holder, day, { income = 0, costs = 0, charges, category }) {
  const book = holder.operations ??= { since: day, window: OPERATING_DAYS, rows: {} };
  const row = book.rows[day] ??= { income: 0, costs: 0 };
  row.income += income;
  row.costs += costs;
  if(costs>0)addCharges(row,category?{[category]:costs}:charges,costs);
  const floor = oldestDay(day);
  book.earlier??={};
  const previous=book.historyFrom??Math.max(book.since,floor);
  book.historyFrom=Math.max(previous,archiveStart(day));
  for(let d=previous;d<Math.min(previous+HISTORY_DAYS,book.historyFrom);d++)delete book.earlier[d];
  for(const key of Object.keys(book.rows))if(Number(key)<floor){
    if(Number(key)>=book.historyFrom)book.earlier[key]=book.rows[key];
    delete book.rows[key];
  }
}

export function operatingView(holder, day) {
  const book = holder.operations;
  if (!book) return { from: null, days: 0, income: 0, costs: 0, net: 0 };
  const from = Math.max(book.since, oldestDay(day));
  let income = 0;
  let costs = 0;
  for (let d = from; d <= day; d++) {
    income += book.rows[d]?.income ?? 0;
    costs += book.rows[d]?.costs ?? 0;
  }
  return { from, days: day - from + 1, income, costs, net: income - costs };
}

// Compare three consecutive periods without extrapolating from an incomplete month.
export function historyView(holder,day){
  const book=holder.operations;
  if(!book)return null;
  const from=Math.max(archiveStart(day),book.historyFrom??oldestDay(day),book.since);
  const periods=[];
  let income=0,costs=0;
  for(let end=day;end>=from;end-=30){
    const start=Math.max(from,end-29);
    let receipts=0,spending=0;
    for(let d=start;d<=end;d++){
      const row=book.rows[d]??book.earlier?.[d];
      receipts+=row?.income??0;spending+=row?.costs??0;
    }
    periods.push({start,end,days:end-start+1,income:receipts,costs:spending,net:receipts-spending});
    income+=receipts;costs+=spending;
  }
  return {from,days:day-from+1,income,costs,net:income-costs,periods};
}

export function bookFlagshipFinance(s, entries) {
  s.trackFinance?.(entries);
  recordOperations(s.ship, s.day, {
    charges: entries,
    income: (entries.income ?? 0) + (entries.tradeSell ?? 0),
    costs: (entries.fuel ?? 0) + (entries.repair ?? 0) + (entries.fees ?? 0)
      + (entries.otherExpense ?? 0) + (entries.tradeBuy ?? 0)
  });
}
const settlementCounts = { SUCCESS: 'full', PARTIAL: 'partial', FAILURE: 'failed' };
const emptySettlement = () => ({ receipts: 0, full: 0, partial: 0, failed: 0 });

export function loadWorkAccounts(raw, day) {
  const accounts = {};
  for (const [key, types] of Object.entries(raw ?? {})) {
    const date = Number(key);
    if (!types || !Number.isSafeInteger(date) || date < oldestDay(day) || date > day) continue;
    const rows = CONTRACT_TYPE_NAMES.filter((type) => types[type]).map((type) => [type,
      Object.fromEntries(Object.keys(emptySettlement()).map((field) => [field, amount(types[type][field])]))]);
    if (rows.length) accounts[date] = Object.fromEntries(rows);
  }
  return accounts;
}

export function bookWorkSettlement(s, type, paid, result) {
  if (!CONTRACT_TYPE_NAMES.includes(type) || !Object.hasOwn(settlementCounts, result)) return;
  const book = s.stats.workAccounts ??= {};
  const rows = book[s.day] ??= {};
  const account = rows[type] ??= emptySettlement();
  account.receipts += amount(paid);
  account[settlementCounts[result]]++;
  if (result === 'SUCCESS') creditContract(s, type);
  for (const key of Object.keys(book)) if (Number(key) < oldestDay(s.day)) delete book[key];
}

export function workAccountsView(s) {
  const from = oldestDay(s.day);
  const days = Object.entries(s.stats.workAccounts).filter(([day]) => Number(day) >= from).map(([, rows]) => rows);
  const accounts = Object.entries(COMPANY_WORK).flatMap(([id, { label, types }]) => {
    const total = emptySettlement();
    for (const rows of days) {
      for (const type of types) {
        const row = rows[type];
        if (row) for (const field of Object.keys(total)) total[field] += row[field];
      }
    }
    return total.full + total.partial + total.failed ? [{ id, label, ...total }] : [];
  });
  return { from, accounts };
}

export function operationsProblems(s) {
  const holders = [s.ship, ...s.fleet.map(({ ship }) => ship), ...s.fleetCommand.groups];
  return holders.flatMap(({ name, operations }) => {
    if (!operations) return [];
    const rows = Object.entries(operations.rows);
    const older=Object.entries(operations.earlier??{});
    const valid = older.length<=HISTORY_DAYS-OPERATING_DAYS&&older.every(([day,r])=>
      Number.isSafeInteger(Number(day))&&Number(day)>=operations.historyFrom&&Number(day)<=s.day&&
      Number.isSafeInteger(r?.income)&&r.income>=0&&Number.isSafeInteger(r?.costs)&&r.costs>=0)
      && Number.isSafeInteger(operations.since) && operations.since >= 1 && operations.since <= s.day
      && rows.length <= OPERATING_DAYS && rows.every(([key, { income, costs }]) => {
        const day = Number(key);
        return Number.isSafeInteger(day) && day >= operations.since && day <= s.day
          && Number.isSafeInteger(income) && income >= 0 && Number.isSafeInteger(costs) && costs >= 0;
      });
    return valid ? [] : [`Invalid operating accounts on ${name}`];
  });
}

export function workAccountProblems(s) {
  const rows = Object.entries(s.stats.workAccounts);
  const valid = rows.length <= OPERATING_DAYS && rows.every(([day, types]) =>
    Number.isSafeInteger(Number(day)) && Number(day) >= 1 && Number(day) <= s.day
      && Object.entries(types).every(([type, line]) => CONTRACT_TYPE_NAMES.includes(type)
        && Object.keys(emptySettlement()).every((key) => line[key] === amount(line[key]))));
  return valid ? [] : ['Invalid settled contract accounts'];
}
