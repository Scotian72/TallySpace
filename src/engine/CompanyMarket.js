import { BUSINESS } from '../data/companyEconomy.js';
import { COMPANY_CARRIERS } from '../data/companies.js';
import { DEMAND_ROUTES } from '../data/demand.js';

export function carrierOperation(s, companyId) {
  const operation = Object.hasOwn(COMPANY_CARRIERS, companyId) ? COMPANY_CARRIERS[companyId] : null;
  const lane = operation && s.demand?.[operation.route];
  const firm = lane?.competition.firms[operation.key];
  if (!firm) return null;
  const closed = firm.model === 'closed' || Boolean(firm.branch) || (companyId === 'marrow' && s.reach?.rival.status === 'gone');
  return { route: operation.route, tier: firm.tier, model: closed ? 'closed' : firm.model,
    holdsRoute: !closed && lane.competition.owner === operation.key, cash: lane.accounts[operation.key] };
}

export function carrierBranches(s, companyId) {
  const operation = COMPANY_CARRIERS[companyId];
  if (!operation) return [];
  return DEMAND_ROUTES.filter((route) => Object.values(s.demand[route.id].competition.firms)
    .some(({ branch, model }) => branch?.route === operation.route && branch.key === operation.key && model !== 'closed')).map(({ from }) => from);
}

export function companyCanPost(s, companyId, type) {
  const ban=s.accords?.sanction;
  if(ban&&ban.target===companyId&&ban.until>s.day)return false;
  const desk = s.firmBooks?.[companyId];
  if (desk && (desk.wear >= BUSINESS.suspendAt || desk.cash === 0)) return false;
  const operation = carrierOperation(s, companyId);
  return !operation || operation.model === 'freight' || (operation.model === 'escort' && type === 'Escort');
}
