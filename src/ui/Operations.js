import { civilianCall } from '../engine/ContractBoard.js';
import { formatTallies as money } from '../currency.js';

// These are actual firing solutions. A shot still depends on surviving to
// fire, and the range and the screened ship can change with a plot order.
export function tacticalBrief(v,esc) {
  const available=v.tactics.filter(t=>!t.disabled);
  const reference=available.find(t=>t.id==='fire') ?? available.find(t=>t.hit!==null) ?? available[0];
  if (!reference) return '';

  const exposure=t=>t.incoming*(t.incomingDamage[0]+t.incomingDamage[1])/200;
  const defensive=available.filter(t=>t.chance===null).sort((a,b)=>exposure(a)-exposure(b))[0];
  const t=reference;
  const run=available.find(x=>x.id==='run');
  const cover=v.battle?.guard?esc(v.battle.guard)+' screens '+esc(v.battle.intended):'No screen';
  const escape=run?esc(run.label)+' · '+run.chance+'%':'Escape unavailable';
  const status=`<span>${cover} · ${escape}</span>`;
  if(!reference.incoming)return `<div class="fire-brief"><strong>${esc(t.label)} · No incoming fire projected</strong>${status}</div>`;
  return `<div class="fire-brief ${t.breakup?'breach':''}">
    <strong>${esc(t.label)} · ${esc(t.incomingWeapon)} → ${esc(t.targetName)}</strong>
    ${status}<span>${t.incoming}% hit if they fire · ${t.targetHull}% hull · ${t.incomingDamage.join('–')} damage</span>
    ${t.breakup?'<b>One hit could break this ship apart.</b>':''}
    ${defensive && exposure(defensive)<exposure(t)?`<span>Lower exposure · ${esc(defensive.label)} · ${defensive.incoming}% for ${defensive.incomingDamage.join('–')} vs ${esc(defensive.targetName)}</span>`:''}
  </div>`;
}

export function regionalBrief(s,ports,esc) {
  const staffed=ports.filter(p=>!p.wild);
  if (!staffed.length) return '';
  const fuel=[...staffed].sort((a,b)=>s.fuelPriceAt(a.id)-s.fuelPriceAt(b.id))[0];
  const security=[...staffed].sort((a,b)=>s.securityOf(b.id)-s.securityOf(a.id))[0];
  const portLink=(p,text)=>`<button class="link-btn" data-action="chart-lookup" data-arg="${esc(p.id)}" data-label="${esc(p.name)}">${esc(text)}</button>`;
  return `<div class="market-dial">
    <span>Low fuel price · ${portLink(fuel,fuel.short+' '+money(s.fuelPriceAt(fuel.id)))}</span>
    <span>Highest security · ${portLink(security,security.short+' '+s.securityOf(security.id))}</span>
    <details><summary>Port specialties · ${staffed.length} stations</summary>
      <p class="subtext">Select a port to preview the route. Civilian calls rotate every five days after recovery. The next board opening may fill later.</p>
      ${staffed.map(p=>`<div>${portLink(p,p.short)} · ${esc(p.contractBias)}${p.yard?' · Shipyard':''}
        <small>Security ${s.securityOf(p.id)} · fuel ${money(s.fuelPriceAt(p.id))} · standing ${Math.round(s.standingAt(p.id))}
        ${s.setupChoices?.tiered && s.derelict?.status==='rescued'?'<br>Rotation · '+esc(civilianCall(s.day,p))+' → '+esc(civilianCall(s.day+5,p)):''}</small></div>`).join('')}
    </details></div>`;
}
