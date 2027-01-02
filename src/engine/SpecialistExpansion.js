import { SHIP_CLASSES } from '../data/shipyard.js';
import { MODULES, CONTRACT_TYPES } from '../data/rules.js';
import { focusOptionsFor, focusTypes } from '../data/companyWork.js';
import { hashString } from './Appearance.js';
import { dailyPay } from './Payroll.js';
import { commandReadiness } from './CrewCareer.js';
import { jobBlocker, survivorHireBlocker } from './Characters.js';
import { buildShip } from './ShipBuilder.js';
import { complement } from './ShipCompanies.js';
import { hullClearance } from './Shipyard.js';
import { formatTallies } from '../currency.js';

export const SPECIALISTS = {
  survey: { label:'Survey', focus:'survey', kit:'sensor-suite', skill:'navigation' },
  mining: { label:'Mining', focus:'Mining', kit:'mining-rig', skill:'geology' },
  recovery: { label:'Salvage', focus:'salvage', kit:'cargo-pods', skill:'engineering' },
  security: { label:'Protection', focus:'security', kit:'turret-hardpoint', skill:'tactical' }
};
const cap = 5000;

// Build all watches from the same live yard, cash and recruiting pool.
// A listing is still available for manual purchase when a package is blocked.
export function specialistPlans(s, role = null) {
  if (!s.currentSystem.yard || s.ship.travelPlan) return [];
  const port = s.ship.location, berth = s.getFleetDockFee(port);
  const projection = s.getCashProjection(28).closingCash;
  const taken = new Set([...s.company.crew,...s.fleet.flatMap(e=>e.crew)].map(c=>c.name.toLowerCase()));
  const applicants = s.recruitSystem !== port ? [] : s.company.availableCrew.filter(c=>{
    if (!c.isFit || taken.has(c.name.toLowerCase()) || survivorHireBlocker(s,c)) return false;
    taken.add(c.name.toLowerCase());
    return true;
  });
  const plans = [];
  for (const l of s.getShipMarket()) {
    const design = SHIP_CLASSES[l.classId].design;
    const model = buildShip({...l, design, value:l.price, location:port, day:s.day});
    if (complement(model)) continue;
    const deal = s.quoteFleetShip({price:l.price});
    const gate = hullClearance(s,design) ?? deal.outrightBlocker;
    const count = model.minCrew;
    for (const [key,spec] of Object.entries(SPECIALISTS)) {
      if (role && role !== key || !focusOptionsFor(model).includes(spec.focus)) continue;
      if (key==='security' && !model.compartments.weaponsBay) continue;
      const skill = c => c.effectiveSkill(spec.skill);
      const command = c => c.effectiveSkill('command');
      const team = applicants.filter(c=>key!=='security' || !jobBlocker([c],'Escort')).sort((a,b)=>command(b)-command(a)||skill(b)-skill(a));
      const crew = team.length ? [team.shift(),...team.sort((a,b)=>skill(b)-skill(a)||a.wage-b.wage).slice(0,count-1)] : [];
      const id = 'yard-preview';
      model.captain = null;
      const offer = s.getModuleOffer(spec.kit,{ship:model,crew:[],id});
      const payroll = () => crew.reduce((n,c)=>n+dailyPay(s,c,model,id),0);
      const signing = payroll();
      model.captain = crew[0] ?? null;
      const wages = payroll();
      const total = deal.due + offer.price + signing;
      const remaining = s.company.cash-total;
      const closing = projection-total-28*(wages+berth);
      const blocker = gate ?? offer.blocker ?? (crew.length<count ? `Only ${crew.length} of ${count} local recruits available.`
        : remaining<0 ? `Short ${formatTallies(-remaining)} to fit and staff.` : null);
      const trial = !!crew.length && !commandReadiness(crew[0]).ready;
      const roster = crew.map(c=>({name:c.name, skill:skill(c), command:command(c)}));
      const local = focusTypes(spec.focus).filter(type=>!CONTRACT_TYPES[type].offered ||
        CONTRACT_TYPES[type].offered(s.currentSystem,s.securityOf(port)));
      const token = hashString(JSON.stringify([s.day,port,l.id,l.registry,l.condition,key,roster,total,wages,remaining,closing,trial]));
      plans.push({ ...spec, key, listing:l.id, hull:l.name, count, condition:l.condition, trial, roster,
        price:deal.due, kitName:MODULES[spec.kit].name, fitting:offer.price, signing, total, wages, berth,
        remaining, closing, local, blocker, cap, token:String(token) });
    }
  }
  return plans;
}

export function buySpecialist(s, token) {
  const g = s.guard(); if (g) return g;
  const q = specialistPlans(s).find(p=>p.token===token);
  if (!q || q.blocker) return s.say(q?.blocker ?? 'The yard or crew list changed. Review the new quote.',false);
  // Resolve everyone before paying. Hiring removes recruits from the live list.
  const hires = q.roster.map(c=>s.company.availableCrew.find(m=>m.name===c.name && m.isFit && !survivorHireBlocker(s,m)));
  if (hires.some(c=>!c)) return s.say('Review the new watch before signing.',false);
  const purchase = s.buyUsedForFleet(q.listing,false);
  if (!purchase.ok) return purchase;
  const entry = s.fleet.at(-1);
  const fit = s.fleetModuleAction('install',entry.id,q.kit);
  if (!fit.ok) return fit;
  for (const c of hires) {
    const hire = s.hireToFleet(entry.id,s.company.availableCrew.indexOf(c));
    if (!hire.ok) return hire;
  }
  s.setFleetOrder(entry.id,'focus',q.focus);
  s.setFleetOrder(entry.id,'spendLimit',q.cap);
  // Signing is already in totals.costs. The shipyard and fitting shop
  // charge the company directly, so record only those two costs here.
  entry.totals.initialOutlay = q.price + q.fitting;
  entry.ship.historyLog.push(`Day ${s.day}: ${q.label} watch under ${hires[0].name}. Hull and ${q.kitName} ${formatTallies(q.price+q.fitting)}, signing ${formatTallies(q.signing)}.`);
  return s.say(`${q.hull} · ${formatTallies(q.total)} paid. Captain ${hires[0].name} will seek ${q.label.toLowerCase()} work. Change orders in Fleet.`);
}
