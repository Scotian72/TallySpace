import { passage,stressRoute } from '../engine/PilotNotes.js';
import { stamp } from './PixelStamps.js';
import { GOODS } from '../data/trade.js';
import { formatTallies as gt } from '../currency.js';

function source(age){
  return age===null?'typical':age>14?'typical · old log':age===0?'today':age+'d ago';
}
export function pilotNotes(s,region,esc,open=false){
  const p=passage(s,region);
  if(!p)return '';
  const wild=p.legs[0].a.wild,cap=s.getFuelCapacity();
  const stop=a=>`<button type="button" class="btn-ghost" data-action="chart-lookup" data-arg="${a.id}" data-label="${esc(a.name)}">${esc(a.short)}${s.ship.location===a.id&&!s.ship.travelPlan?' · here':''}</button>`;
  const estimate=p.breakEven===null?'No positive spread at reference prices.':
    p.breakEven+' units per cargo leg to cover fuel and flight pay alone.'+(p.breakEven>s.getCargoCapacity()?' Beyond your hold.':'');
  return `<details class="pilot-notes" id="pilot-${region}" ${open?'open':''}>
    <summary>${stamp(region,'sector-crest')}Pilot’s notes · ${esc(p.name)} <small>${p.days} flight days · ${p.fuel} fuel</small></summary>
    <blockquote>${esc(p.note)}</blockquote>
    <div class="pilot-route">${p.legs.map(l=>`<article>
      <div>${stop(l.a)} → ${stop(l.b)}</div>
      <small>${l.days}d · ${l.fuel} fuel${l.fuel>cap?' · Beyond tank capacity':''}</small>
      ${l.good?`<b>${stamp(l.good)}${GOODS[l.good].short} · ${l.spread>0?'+':''}${gt(l.spread)} / unit</b>
      <small>Buy ${gt(l.buy.price)} (${source(l.buy.age)}) · sell ${gt(l.sell.price)} (${source(l.sell.age)})</small>`:
      wild?'':'<small>Find independent work or fly empty.</small>'}
    </article>`).join('')}</div>
    ${wild?`<p class="${p.fuel>s.ship.fuel?'warning':''}">Main tank ${s.ship.fuel} / ${cap}. Allow extra fuel for the jump home. Pack stores before crossing.</p>`:
    `<p>Base fuel ${gt(p.burn)} · flight pay ${gt(p.pay)}. ${estimate}</p>${simulator(s,p,region)}`}
    <small>Select a stop to preview travel. Estimates use flagship speed and chart distances. Check access, delays, docking, provisions and actual offers before departure. No cargo reserved.</small>
  </details>`;
}

function forecast(x){
  if(!x)return '';
  if(!x.free)return 'Your hold is full or committed. Free some space to model a load.';
  return `<strong class="${x.net>0?'gain':'loss'}">${x.qty} units · ${gt(x.net)} in ${x.days} days · ${gt(x.daily)}/day</strong>
    <small>Buy ${gt(x.paid)} · sell ${gt(x.revenue)} · tolls ${gt(x.tolls)} · waiting ${gt(x.delay)}</small>
    <small>Starting cash needed ${gt(x.cash)}${x.short?' · short '+gt(x.short):''}</small>
    ${x.range?'<b class="warning">A leg exceeds your tank range.</b>':''}`;
}
function simulator(s,p,region){
  const q=stressRoute(s,p);
  if(!q)return '';
  const select=(name,title,values,current,suffix)=>'<label>'+title+
    '<select data-action="pilot-cost" data-field="'+name+'">'+values.map(v=>'<option value="'+v+'" '+(v===current?'selected':'')+'>'+v+suffix+'</option>').join('')+'</select></label>';
  return `<details class="chart-trial" data-region="${region}"><summary>Test a load · ${q.free} free</summary>
    <div>${select('fill','Free space used',[25,50,75,100],50,'%')}
    ${select('discount','Sale price falls',[0,10,20],0,'%')}
    ${select('wait','Wait per departure',[0,1,3],0,'d')}</div>
    <output aria-live="polite">${forecast(q)}</output>
    <small>Same quantity per cargo leg, sold in full. Uses reference prices and base fuel, with wages in flight and berth fees while waiting. Excludes bulk price changes, getting to the start, supplies, financing and other ships.</small>
  </details>`;
}
export function refreshPassage(s,target){
  const form=target.closest('.chart-trial');
  if(!form)return;
  const read=name=>Number(form.querySelector('[data-field="'+name+'"]').value);
  form.querySelector('output').innerHTML=forecast(stressRoute(s,passage(s,form.dataset.region),read('fill'),read('discount'),read('wait')));
}
