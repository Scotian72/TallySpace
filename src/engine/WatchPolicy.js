import { CONTRACT_TYPES } from '../data/rules.js';
import { hasIllegal } from './Trade.js';

export const watchChoices = {
  mode: ['ask','brief','independent'],
  days: [7,30,90],
  cap: [0,2500,7500,15000,40000],
  odds: [70,80,90],
  opportunities: ['pause','pass']
};
export function readWatch(raw) {
  const orders = {mode:'ask',days:30,cap:15000,odds:70,opportunities:'pause'};
  for (const [key,choices] of Object.entries(watchChoices)) {
    if (choices.includes(raw?.[key])) orders[key]=raw[key];
  }
  return orders;
}
export function changeWatch(s,key,value) {
  if (!Object.hasOwn(watchChoices,key)) return s.say('Unknown watch order.',false);
  const choice=watchChoices[key].find(x=>String(x)===value);
  if (choice===undefined) return s.say('Check the watch order.',false);
  s.watchOrders[key]=choice;
  return s.say('Flagship watch orders updated.');
}

// Resolve only these known, reversible routine navigation decisions.
// Never automate a story, crisis, boarding, survivor decision or fine.
export function routineEncounter(s) {
  const event=s.pendingEvent;
  if (!event || s.pendingCombat || s.pendingFleetCall) return false;
  const plan=s.ship.travelPlan;
  const fuel=s.ship.fuel-(plan?.daysRemaining??0)*s.getDailyFuelBurn();
  const picks={
    'wp-merchant':'Swap news about the lanes ahead',
    'wp-salvage':'Leave it',
    'wp-ion':'Power down and ride it out',
    'wp-debris':'Slow down and pick through',
    'wp-patrol':'Heave to and let them look'
  };
  if (event.id==='wp-patrol' && (s.heat>=15 || hasIllegal(s) || CONTRACT_TYPES[s.ship.activeContract?.type]?.illegal)) return false;
  if (['wp-ion','wp-debris'].includes(event.id) &&
     (fuel<s.getDailyFuelBurn()*2+2 || plan?.rationRate || s.activeCrew().some(c=>c.fatigue>=80))) return false;
  if (!Object.hasOwn(picks,event.id)) return false;
  const i=s.getEventOptions().findIndex(o=>o.label===picks[event.id] && !o.disabledReason);
  if (i<0) return false;
  if (!s.chooseEventOption(i).ok) return false;
  s.log('Watch · '+event.title+' · '+picks[event.id]);
  s.lastEventResult=null;
  return true;
}