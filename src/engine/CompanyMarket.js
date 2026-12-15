import { COMPANY_CARRIERS } from '../data/companies.js';

export function carrierOperation(s, companyId) {
  const operation = Object.hasOwn(COMPANY_CARRIERS, companyId) ? COMPANY_CARRIERS[companyId] : null;
  const lane = operation && s.demand?.[operation.route];
  const firm = lane?.competition.firms[operation.key];
  if (!firm) return null;
  const closed = firm.model === 'closed' || (companyId === 'marrow' && s.reach?.rival.status === 'gone');
  return { route: operation.route, tier: firm.tier, model: closed ? 'closed' : firm.model,
    holdsRoute: !closed && lane.competition.owner === operation.key, cash: lane.accounts[operation.key] };
}

export function companyCanPost(s, companyId, type) {
  const operation = carrierOperation(s, companyId);
  return !operation || operation.model === 'freight' || (operation.model === 'escort' && type === 'Escort');
}
