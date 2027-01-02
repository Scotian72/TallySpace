import { MILL as R } from '../data/resourcePlan.js';
import { ORE_FIELDS } from '../data/mining.js';
import { reserveBalance } from './CashPlan.js';
import { bookFlagshipFinance } from './OperatingAccounts.js';
import { holdFree, recoverCargo } from './Trade.js';

const limit = (x,n) => Number.isSafeInteger(x) && x>0 ? Math.min(n,x) : 0;
export const usedOre = c => (c.works?.lots ?? 0)*R.ore;
export function readWorks(raw,available,day) {
  const lots=limit(raw?.lots,Math.floor(available/R.ore));
  if (!lots) return null;
  const pending=limit(raw.pending,Math.min(lots,Math.max(...R.lots)));
  const made=(lots-pending)*R.metal;
  const collected=limit(raw.collected,made);
  const shipped=limit(raw.shipped,made-collected);
  const stock=limit(raw.stock,Math.min(R.storage-pending*R.metal,made-collected-shipped));
  // Preserve the ore debit if an older or damaged record lost finished goods.
  const missing=made-collected-shipped-stock;
  return {lots,pending,stock,collected,shipped,...(missing?{missing}:{}),
    due:pending ? Math.max(day+1,limit(raw.due,day+R.days)) : 0};
}
export function workProblems(c) {
  const w=c.works;
  return !!w && (!c.permit || !Number.isInteger(w.lots) || w.lots<1 ||
    [w.pending,w.stock,w.collected,w.shipped,w.due,w.missing??0].some(n=>!Number.isSafeInteger(n)||n<0) ||
    w.pending>Math.max(...R.lots) || Boolean(w.pending)!==Boolean(w.due) ||
    w.pending*R.metal+w.stock>R.storage || w.lots*R.metal!==w.pending*R.metal+w.stock+w.shipped+w.collected+(w.missing??0));
}
export function finishLot(s,c,note) {
  const w=c.works;
  if (!w?.pending || w.due>s.day) return;
  w.stock+=R.metal;
  w.pending--;
  w.due=w.pending ? s.day+R.days : 0;
  note('Mill delivered '+R.metal+' metals. '+w.stock+' available for pickup.');
}
// A posted private load is unavailable for manual pickup or another booking.
export function freeMetal(s,id,except=null) {
  const booked=(s.frontierFreight?.active??[]).reduce((sum,t)=>
    sum+(t!==except && t.mill===id && ['open','pickup'].includes(t.phase) ? t.units : 0),0);
  return Math.max(0,(s.mining.claims[id]?.works?.stock??0)-booked);
}
export function lotBlocker(s,c,lots) {
  if (!R.lots.includes(lots)) return 'Order one, two or three batches.';
  if (c.nextMill) return 'Cancel the next-cut request to process ore now.';
  if (c.works?.pending) return 'The mill is still working on your last order.';
  if (c.stock<lots*R.ore) return 'Cut more ore or unload it at the claim first.';
  if ((c.works?.stock??0)+lots*R.metal>R.storage) return 'Ship the finished metal to clear storage.';
  if (s.company.cash-lots*R.fee<reserveBalance(s)) return 'The mill fee would breach your cash reserve.';
  return null;
}
// Owner instruction for one cut. The company pays on receipt, never on
// queueing. A failed instruction expires so it cannot spend money later.
export function nextCut(s,c,arg) {
  const lots=Number(arg);
  if (arg==='clear') {
    delete c.nextMill;
    return s.say('Next-cut request canceled without charge.');
  }
  if (!R.lots.includes(lots) || c.nextMill || c.works?.pending ||
    (c.works?.stock??0)+lots*R.metal>R.storage) return s.say('Choose a free mill slot and an available batch size.',false);
  c.nextMill=lots;
  return s.say('Process up to '+lots*R.ore+' ore when the next cut finishes. No payment yet.');
}
export function onCut(s,c,id,note) {
  if (!c.nextMill) return;
  const lots=Math.min(c.nextMill,Math.floor(c.stock/R.ore));
  delete c.nextMill;
  const issue=lots?lotBlocker(s,c,lots):'Too little ore for a batch.';
  if (issue) note('Mill request expired without charge. '+issue);
  else millAction(s,c,id,'mill',lots,note);
}
export function millAction(s,c,id,action,arg,note) {
  const port=ORE_FIELDS[id].port;
  if (action==='metal-pickup') {
    if (s.ship.travelPlan || s.ship.location!==port || s.ship.activeContract || s.taskFleetFor('flagship')?.run || s.getImpoundBlocker('flagship',s.ship))
      return s.say('Dock the flagship at the claim between jobs.',false);
    const qty=Math.min(c.works?.stock??0,freeMetal(s,id),holdFree(s));
    if (!qty) return s.say('No uncommitted metal fits aboard.',false);
    c.works.stock-=qty;
    c.works.collected+=qty;
    recoverCargo(s,'metals',qty,qty*R.fee/R.metal);
    note(qty+' processed metals collected by '+s.ship.name+'.');
    return s.say('Loaded '+qty+' metals.');
  }
  const lots=Number(arg);
  const issue=lotBlocker(s,c,lots);
  if (issue) return s.say(issue,false);
  const fee=lots*R.fee;
  s.company.cash-=fee;
  bookFlagshipFinance(s,{otherExpense:fee});
  c.stock-=lots*R.ore;
  const w=c.works??={lots:0,collected:0,shipped:0,stock:0};
  w.lots+=lots;
  w.pending=lots;
  w.due=s.day+R.days;
  const msg='Paid '+fee+' GT for '+lots+' mill batch'+(lots===1?'':'es')+'. First pickup on day '+w.due+'.';
  note(msg);
  return s.say(msg);
}
