import { OUTER_WORK, BRIEF_CYCLE_DAYS } from '../data/outerWork.js';
import { COMPANIES, COMPANY_BY_ID } from '../data/companies.js';
import { systemById } from '../data/systems.js';
import { companyCanPost } from './CompanyMarket.js';
import * as Reach from './Reach.js';

const REPORTS_KEPT = 32;
const RESULTS = ['delivered', 'partial', 'failed', 'unclaimed', 'abandoned'];
const boundedRisk = (risk) => Number.isInteger(risk) && risk >= 5 && risk <= 95;
const validDay = (day, max) => Number.isSafeInteger(day) && day >= 1 && day <= max;
const briefFor = (port, id) => Object.hasOwn(OUTER_WORK, port) ? OUTER_WORK[port].find((brief) => brief.id === id) : null;
const firm = (id) => Object.hasOwn(COMPANY_BY_ID, id);

export function newFrontierWork() {
  return { offers: {}, traffic: [], reports: [] };
}

function publicRecord(contract, day, result, company = null) {
  return { port: contract.origin, briefId: contract.briefId, day, result, company };
}

function remember(s, record) {
  const reports = s.contractBoard.frontierWork.reports;
  reports.unshift(record);
  reports.length = Math.min(reports.length, REPORTS_KEPT);
}

function takeExpiredBrief(s, contract) {
  const { origin, destination, type } = contract;
  const sector = systemById[origin].region;
  // Sponsor selection and public carrier availability are separate decisions.
  const carriers = COMPANIES.filter((company) => company.id !== contract.companyId && company.regions.includes(sector)
    && company.types.includes(type) && companyCanPost(s, company.id, type));
  const carrier = carriers[(s.day + Number(contract.id.slice(3))) % carriers.length];
  if (!carrier || !Reach.laneOpen(s, origin, destination)) {
    remember(s, publicRecord(contract, s.day, 'unclaimed'));
    return;
  }
  s.contractBoard.frontierWork.traffic.push({
    port: origin, briefId: contract.briefId, started: s.day, due: s.day + contract.durationDays, company: carrier.id
  });
}

export function advanceFrontierWork(s) {
  const book = s.contractBoard.frontierWork;
  for (const [port, contract] of Object.entries(book.offers)) {
    const withdrawn = contract.companyId && !companyCanPost(s, contract.companyId, contract.type);
    if (contract.expiryDay >= s.day && !withdrawn) continue;
    delete book.offers[port];
    if (withdrawn) remember(s, publicRecord(contract, s.day, 'unclaimed'));
    else takeExpiredBrief(s, contract);
  }
  book.traffic = book.traffic.filter((run) => {
    const brief = briefFor(run.port, run.briefId);
    if (!brief) return false;
    if (!Reach.laneOpen(s, run.port, brief.to) && s.day - run.started < 12) { run.due++; return true; }
    if (s.day < run.due && s.day - run.started < 12) return true;
    const delivered = run.due <= s.day && Reach.laneOpen(s, run.port, brief.to) && companyCanPost(s, run.company, brief.kind);
    remember(s, { port: run.port, briefId: run.briefId, day: s.day, result: delivered ? 'delivered' : 'failed', company: run.company });
    const carrier = COMPANY_BY_ID[run.company].name;
    const message = carrier + (delivered ? ' completed the public contract for ' : ' was unable to complete the public contract for ')
      + brief.cargo + ' from ' + systemById[run.port].short + '.';
    Reach.news(s, message, delivered ? 'good' : 'warn');
    return false;
  });
}

export function recordFrontierWork(s, contract, result, abandoned = false) {
  if (briefFor(contract.origin, contract.briefId)) {
    remember(s, publicRecord(contract, s.day, abandoned ? 'abandoned' : result === 'SUCCESS' ? 'delivered' : result === 'PARTIAL' ? 'partial' : 'failed'));
  }
}

export function frontierWorkView(s, region) {
  const inside = (row) => systemById[row.port]?.region === region;
  const view = (row) => ({
    ...row, ...briefFor(row.port, row.briefId), carrier: row.company ? COMPANY_BY_ID[row.company]?.name : row.result === 'unclaimed' ? null : s.company.name
  });
  const { traffic, reports } = s.contractBoard.frontierWork;
  return [...traffic.filter(inside).map(view), ...reports.filter(inside).slice(0, 6).map(view)];
}

export function loadFrontierWork(raw, day) {
  const book = newFrontierWork();
  for (const port of Object.keys(OUTER_WORK)) {
    const contract = raw?.offers?.[port];
    const brief = briefFor(port, contract?.briefId);
    if (!brief || contract.origin !== port || contract.destination !== brief.to || contract.type !== brief.kind
      || typeof contract.id !== 'string' || !/^CT-[1-9]\d{0,9}$/.test(contract.id)
      || !validDay(contract.expiryDay, day + BRIEF_CYCLE_DAYS) || !validDay(contract.durationDays, 70)
      || !Number.isFinite(contract.payout) || contract.payout < 0 || !boundedRisk(contract.risk)) continue;
    book.offers[port] = contract;
  }
  book.traffic = (Array.isArray(raw?.traffic) ? raw.traffic : []).slice(0, 116)
    .filter((run) => briefFor(run?.port, run?.briefId) && firm(run.company)
      && validDay(run.started, day) && validDay(run.due, run.started + 30) && run.due >= run.started)
    .map(({ port, briefId, company, started, due }) => ({ port, briefId, company, started, due }));
  book.reports = (Array.isArray(raw?.reports) ? raw.reports : []).slice(0, REPORTS_KEPT)
    .filter((record) => briefFor(record?.port, record?.briefId) && validDay(record.day, day) && RESULTS.includes(record.result)
      && (record.company === null || firm(record.company)))
    .map(({ port, briefId, day, result, company }) => ({ port, briefId, day, result, company }));
  return book;
}
