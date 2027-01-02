import {pickupThrough} from '../data/accords.js';
import {review as supplyReview} from './AccordDuty.js';
import { payBackWages } from './WageArrears.js';
import { formatTallies as gt } from '../currency.js';

// A two-year service contract follows acquisition or overhaul. Old claims
// start with a full notice period on upgrade, never a backdated judgment.
export const serviceCycle=28;
export function renewal(ship,day){
  if(!ship || ship.laidUp || day%serviceCycle!==0)return 0;
  const start=Math.max(ship.acquiredDay||1,ship.overhauledDay||1);
  const years=Math.floor((day-start)/365);
  if(years<2)return 0;
  return 500+220*ship.minCrew+Math.min(14,years-2)*140;
}
export function serviceBill(s,day){
  if(day%serviceCycle || day<=730)return 0;
  return (s.comeback?.ashore || s.comeback?.lease?0:renewal(s.ship,day))+
    s.fleet.reduce((n,e)=>n+renewal(e.ship,day),0);
}
export function collectService(s,spend,flagship){
  if(!serviceBill(s,s.day))return;
  const fee=s.comeback.ashore || s.comeback.lease?0:renewal(s.ship,s.day);
  if(fee){
    s.company.cash-=fee;
    flagship(s,{repair:fee});
  }
  for(const e of s.fleet){
    const due=renewal(e.ship,s.day);
    if(due)spend(s,e,due,'repair');
  }
}
export function loadNotice(raw,day){
  if(!raw || !Number.isSafeInteger(raw.opened) || raw.opened<1 || raw.opened>day)return null;
  const extended=raw.extended===true;
  const due=raw.opened+42+(extended?28:0);
  return {opened:raw.opened,due,extended};
}
export function insolvencyView(s,debts=s.getWageArrears()){
  const n=s.wageNotice;
  const aged=debts.claims.filter(c=>s.day-c.since>=28).reduce((a,c)=>a+c.owed,0);
  const due=Math.ceil(debts.total/4);
  const next=serviceCycle*Math.max(27,Math.floor(s.day/serviceCycle)+1);
  return {aged,total:debts.total,notice:n,instalment:due,next,service:serviceBill(s,next),
    warning:n && debts.total?'Wage petition · '+gt(debts.total)+' due by day '+n.due+
      '. Clear all claims in Finances or the company closes.':null};
}
export function extendNotice(s){
  const v=insolvencyView(s),n=s.wageNotice;
  if(!n || n.extended || !v.total || s.day>=n.due)return s.say('No extension available.',false);
  if(s.company.cash<v.instalment)return s.say('You need '+gt(v.instalment)+' for the instalment.',false);
  payBackWages(s,v.instalment);
  n.extended=true;
  n.due+=28;
  if(!s.getWageArrears().total)s.wageNotice=null;
  return s.say('Paid '+gt(v.instalment)+' to the crew. Final deadline day '+n.due+'.');
}

export function checkClaims(s){
  if(s.isOver)return;
  const debts=s.getWageArrears();
  if(!debts.total){s.wageNotice=null;return;}
  if(!s.wageNotice){
    if(insolvencyView(s,debts).aged<5000)return;
    s.wageNotice={opened:s.day,due:s.day+42,extended:false};
    s.log('Crew creditors filed a wage petition. Clear arrears within 42 days or negotiate an extension in Finances.');
    return;
  }
  const left=s.wageNotice.due-s.day;
  if([14,7,1].includes(left))s.log(insolvencyView(s,debts).warning);
  if(left>0)return;
  // Enforce the final judgment from available cash before liquidating.
  if(s.company.cash>0)payBackWages(s,s.company.cash);
  const remaining=s.getWageArrears().total;
  if(!remaining){s.wageNotice=null;return;}
  s.endGame('bankrupt','The company closed under a crew wage judgment with '+gt(remaining)+' unpaid.');
}

// Only interrupt a long order at a decision point. A second click can
// deliberately let the deadline pass without paying or making a bid.
export function deadlineAlert(s){
  // Pause on first warning and once more on the last actionable day.
  // Continuing always remains possible, including when out of reach of a dock.
  const r=s.rackets,d=r?.diplomacy;
  if(d&&(s.day%7===1||s.day%7===0)){
    for(const [k,o] of Object.entries(r.orders)){
      if(![7,1].includes(o.due-s.day))continue;
      if(o.against==='player')return (d.offers[k]?'A captain has been offered a bribe. ':'Your brokerage is under attack. ')+
        'Review Market → Criminal diplomacy before day '+o.due+'.';
      const ally=d.pacts[o.against];
      if(ally?.kind==='alliance'&&ally.until>o.due&&d.aid[k]!==o.due)
        return 'An ally needs reinforcements. Review Market → Criminal diplomacy before day '+o.due+'.';
    }
  }
  const a=s.accords;
  if(a?.watch?.recovery&&a.watch.reviewDay===s.day&&a.watch.warning)return 'Replacement freight needs review in Commercial relations.';
  if(a?.watch?.reviewDay===s.day&&supplyReview(s)?.alert)
    return a.watch.captain+' wants to review the supply agreement. See Market → Commercial relations.';
  const deadline=a?.deal&&a.deal.open<a.deal.until?pickupThrough(a.deal):null;
  if(a?.watch?.warning&&deadline===s.day+1)return 'Exclusive pickup at risk. '+a.watch.note;
  if(!a?.watch&&(a?.order?.due===s.day+1||a?.deal?.open===s.day||deadline===s.day)||
     a?.defence?.due===s.day+6||a?.defence?.due===s.day+1)
    return 'A shipment or treaty needs attention. Review Market → Commercial relations.';
  const bid=s.employmentAlert?.();
  if(bid)return bid;
  const n=s.wageNotice;
  if(n && (n.opened===s.day || [7,1].includes(n.due-s.day)))return insolvencyView(s).warning;
  if(s.day%28!==1 || !s.companyHq.active || s.powers.concession || s.powers.offer)return null;
  const tender=Object.values(s.powers.accounts).some(a=>[a.settlement,...a.outlying].some(c=>c?.review===s.day+28));
  return tender?'A rival settlement is under review. Bid in Regions → Factions by day '+(s.day+27)+'.':null;
}
