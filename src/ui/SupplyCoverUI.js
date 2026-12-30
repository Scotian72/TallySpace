import * as Cover from '../engine/SupplyCover.js';
import {hullService} from '../engine/HullLifecycle.js';
import {forecast,reserveFor} from '../engine/AccordDuty.js';
import {fundsToday} from '../engine/Fleet.js';
import {ACCORDS,pickupThrough} from '../data/accords.js';
import {systemById} from '../data/systems.js';
import {formatTallies as gt} from '../currency.js';
import {avatar} from './art.js';

export function coverage(s,w,e,cmd,esc,details){
  const c=w.cover,d=s.accords.deal,l=ACCORDS[w.id],work=e.ship.yardWork;
  const ready=Cover.available(s,w);
  if(!ready&&!c&&!work)return '';
  const service=hullService(s,e.id,true);
  const room=Math.min(w.repairs-w.used,fundsToday(s,e),s.company.cash-reserveFor(s,w));
  const dock=work?'<b>'+esc(e.ship.name)+' · yard until day '+work.readyDay+'</b>':
    service.blocker?'<small>'+esc(service.blocker)+'</small>':
    `<div><b>${esc(e.ship.name)} · overhaul</b><small>${service.days} days · restore worn systems to ${service.condition}% · charged to the repair budget.</small>
    ${service.overhaul>room?'<small>Needs '+gt(service.overhaul)+' within repair and daily limits above reserve. Save changes below first.</small>':''}
    ${cmd('overhaul',e.id,'Book overhaul · '+gt(service.overhaul),service.overhaul>room)}</div>`;
  const heading=c?'Pickup covered · '+esc(c.name):'Cover one pickup';
  let body='';
  if(c){
    const ship=s.getFleetShip(c.entry)?.ship;
    const locked=c.departed&&(c.firm||ship?.travelPlan||s.accords.order);
    body=`<p>${esc(c.name)} · ${c.departed?c.delivered?'Returning to base':'In transit or awaiting clearance':'Pickup from day '+c.open}</p>
      <small>${c.firm?'Fee '+gt(c.fee)+(c.eta?' · ETA day '+c.eta:''):c.resume?'Independent work after return':'Hold after return'} · ${gt(c.spent)} spent · ${gt(c.income)} received</small>
      <small>${esc(w.note)} The regular captain resumes after cover and repairs.</small>
      ${locked?'':cmd('cancelCover',c.entry,c.departed?'Release at this port':'Cancel cover')}`;
  }else if(ready){
    const ships=s.fleet.filter(x=>x!==e);
    const offers=Cover.bids(s,w);
    const due=pickupThrough(d);
    const eta=Cover.pickupDay(s,e,work?.readyDay??s.day+1);
    const after=!work&&!service.blocker?Cover.pickupDay(s,e,s.day+service.days):null;
    const timing=eta===null?'The return lane is closed.':eta>due?
      'Earliest pickup is day '+eta+'. Cover this lot to avoid a possible strike.':
      'Earliest pickup is day '+eta+'. '+(eta===due?'No slack for delays.':'Waiting may save the fee.');
    body=`<p>${systemById[l.from].short} · days ${d.open}–${due} · ${d.strikes}/2 strikes</p>
      <strong>${timing}</strong>
      <small>${after?'An overhaul booked now moves the earliest pickup to day '+after+'. ':''}Assumes fit crew, funding and no extra delays.</small>
      <small>Choose one pickup. Booking holds the regular ship while the relief crew flies or the contractor delivers. Its wages and berth fees continue. You can cancel before loading.</small>
      <h4>Your ships</h4>
      ${ships.map(x=>{
        const reason=Cover.blocker(s,w,x),captain=x.ship.captain;
        const q=!reason&&forecast(s,x,l,true);
        return `<article><div class="bond-contact">${captain?avatar(captain,54,36):''}<div><b>${esc(x.ship.name)}</b><small>${esc(captain?.name??'No captain')} · ${systemById[x.ship.location].short}</small></div></div>
          ${reason?'<small>'+esc(reason)+'</small>':`<small>${gt(q.wages)} pay over ${q.cycle} days · ${gt(q.fuel)} round-trip fuel · ${gt(q.margin)} estimated with empty return, before repairs or delays.</small>
          ${cmd('relief',x.id,'Cover and hold on return')}
          ${cmd('reliefWork',x.id,'Cover and resume independent work')}`}</article>`;
      }).join('')||'<small>Bring another crewed ship to the pickup port to offer relief.</small>'}
      <h4>Outside bids</h4>
      <small>Company pays for stock and freight at loading, even if the shipment fails. Net below assumes delivery and excludes your idle ship costs. Prices and availability can change before loading. A loss costs one strike.</small>
      ${offers.map(b=>{
        const total=b.fee+b.stock,blocked=total>Math.min(w.limit,s.company.cash-reserveFor(s,w));
        return `<article><b>${esc(b.name)}</b>
          <small>${b.days} days from pickup · ~${b.risk}% loss risk · ${gt(b.stock)} stock + ${gt(b.fee)} fee</small>
          <strong>On delivery · ${gt(b.margin)} net</strong>
          ${blocked?'<small>Check departure limit and cash reserve.</small>':''}
          ${cmd('hireCover',b.id+'/'+b.fee+'/'+d.open,'Hire · '+gt(total)+' estimated',blocked)}</article>`;
      }).join('')||'<small>No funded carrier can take the load today.</small>'}`;
  }
  return details('cover',heading,`<section class="supply-cover">${dock}${body}</section>`,!!c||!!work);
}
