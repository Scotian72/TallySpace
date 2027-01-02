import { operatingEstimate, transferLots } from '../engine/SettlementBids.js';
import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';
import { FACTIONS } from '../data/factions.js';
import { POLICY as R, INDUSTRIES, CONCESSION } from '../data/powerIndustry.js';
import { demands, distressed } from '../engine/RivalSettlement.js';
import { systemById } from '../data/systems.js';
import { COMPANY_SITE } from '../data/companyDevelopment.js';
import { UNCHARTED_BY_REGION } from '../data/uncharted.js';
import { PLACES } from '../data/sectors.js';
import { SURVEY_RULES } from '../data/surveyRoutes.js';
import { scoutView } from '../engine/RivalSurvey.js';

import { businessCycle, contractCut } from '../engine/BusinessCycle.js';
import { towns, convoyShare, maxTowns, exposed, wagesDue } from '../engine/Territory.js';

export function creditNotice(s){
  const cycle=businessCycle(s);
  if(cycle.phase==='normal')return '';
  const warning=cycle.phase==='warning';
  const title=warning?'Credit warning':cycle.phase==='downturn'?'Freight downturn':'Credit recovery';
  const cut=warning?Math.ceil(cycle.depth/2):contractCut(cycle,'Freight');
  const date=warning?'Starts day '+cycle.start:cycle.phase==='downturn'?'Recovery day '+cycle.recovery:'Normal rates day '+cycle.clear;
  return `<aside class="credit-notice ${cycle.phase}" aria-label="Credit outlook">
    <strong>${title} · ${date}</strong>
    <p>${warning?'Expect a ':'Current '}${cut}% cut on new public freight and passenger offers. Emergency rates and signed contracts hold.</p>
  </aside>`;
}

export function territoryAt(s,port){
  const d=s.powers.concession;
  if(d?.town.port===port)return {id:d.id,c:d.town,player:true,atRisk:false};
  for(const [id,a] of Object.entries(s.powers.accounts)){
    const c=towns(a).find(t=>t.port===port);
    if(c)return {id,c,atRisk:exposed(a,c)};
  }
  return null;
}

export function operatorLabel(s,port){
  const owner=territoryAt(s,port);
  if(!owner)return 'no port services';
  const {id,c,atRisk}=owner;
  return (owner.player?'Your HQ':title(id))+' · '+(c.people?c.people+' settlers':'building')+(atRisk?' · concession at risk':'')+' · no port services';
}

function registry(s,v){
  const claims=Object.keys(s.outposts.races).filter(p=>s.outposts.races[p].claimed && !s.outposts.projects[p]);
  if(!claims.length)return '';
  const entries=claims.map(port=>({port,owner:territoryAt(s,port)}));
  const disputed=entries.filter(e=>e.owner?.atRisk).length;
  const active=entries.filter(e=>e.owner?.c.people).length;
  return `<details class="claim-register" ${disputed?'open':''}>
    <summary>Territory · ${active} settled · ${disputed} at risk</summary>
    <p class="subtext">A sponsor can operate up to ${maxTowns} towns. Prolonged shortages or a thinly stretched fleet can put a concession up for bids. A new operator inherits the people and supplies.</p>
    <div class="claim-grid">${entries.sort((a,b)=>Number(!!b.owner?.atRisk)-Number(!!a.owner?.atRisk)).map(({port,owner})=>{
      const r=UNCHARTED_BY_REGION[systemById[port].region];
      const here=s.uncharted.regions[r.id].charted;
      const c=owner?.c;
      const status=!c?'Awaiting a sponsor':!c.people?'Landing day '+(c.filed+R.settlementDays):owner.atRisk?'At risk of takeover':c.people+' settlers';
      const shortages=owner && v.powers[owner.id]?.lots.filter(l=>l.site===port);
      return `<article class="${owner?.atRisk?'disputed':''}">
        <small>${r.name}</small><strong>${systemById[port].name}</strong>
        ${owner?(owner.player?'Your HQ':title(owner.id))+' · ':''}${status}
        ${shortages?.length?`<p class="warning">Needs ${shortages.map(l=>l.good).join(', ')}</p>`:''}
        ${c?.transferred?`<small>Transferred day ${c.transferred}</small>`:''}
        ${plot(here?port:r.staging,here?'Show on map':'Via '+place(r.staging))}
      </article>`;
    }).join('')}</div>
  </details>`;
}

function networkReport(s,id,a){
  const holdings=towns(a);
  const live=holdings.filter(c=>c.people);
  const slots=a.freeShips;
  const danger=a.strain>=3?'Overextended':a.strain?'Under strain':'';
  return `<p>Sites ${holdings.length}/${maxTowns} · ${a.takeovers} taken over · ${a.lost} ceded</p>
    ${holdings.length?`<p class="subtext">${slots} ships available · ${money(wagesDue(a))} wages and upkeep due</p>`:''}
    ${danger?`<p class="warning">${danger} · ${a.strain} pressure points. The newest town is vulnerable at three. An eligible rival must still fund a bid.</p>`:''}
    ${holdings.map(c=>localReport(s,id,a,c,c.people?convoyShare(slots,live.length,live.indexOf(c)):0)).join('')}`;
}

const place=port=>port===COMPANY_SITE.port?COMPANY_SITE.name:systemById[port].short;
const title=id=>FACTIONS[id].label;
const cargo=g=>g==='metals'?'24 ore → 12 metals':'12 '+g;
const button=(op,id,label,port='',blocked=false)=>`<button type="button" class="btn-secondary" data-action="power-order" data-arg="${op}|${id}|${port}" ${blocked?'disabled':''}>${label}</button>`;

function plot(port,text){
  return `<button class="link-btn" type="button" data-action="plot-supply-port" data-arg="${port}">${text}</button>`;
}

function surveyReport(s,q){
  const r=q.region, race=q.race, player=s.uncharted.regions[r.id];
  const deadline=q.held?'Your company holds this site.':race.claimed?race.rival+' holds this site.'
    :race.rival+' files on day '+race.due+' · '+(race.due-s.day)+' days left';
  const alternatives=Object.keys(r.sites).filter(p=>p!==q.port && !s.outposts.races[p]?.claimed && !s.outposts.projects[p]).length;
  return `<article class="settlement-intel prospect">
    <span class="eyebrow">${title(q.id)} · ${r.name}</span>
    <h4>${systemById[q.port].name}</h4>
    <p class="${!q.held&&!race.claimed?'warning':'subtext'}">${deadline}</p>
    <p>${alternatives} other open ${alternatives===1?'site':'sites'} · ${plot(r.staging,'Stage at '+place(r.staging))}</p>
    ${q.filed?`<p>${r.bearing.name} filed. ${player.charted?'': 'Bring stores and return fuel. Survey in orbit before claiming land.'}</p>`:`
      <p>${r.bearing.name} · ${q.fixes}/${SURVEY_RULES.fixesRequired} fixes${q.sold?' · report purchased':''}</p>
      ${q.offer?`<p class="subtext">One reading from ${PLACES[q.site].name}. Collect the rest yourself and file at ${place(r.staging)}.</p>
        ${button('fix',q.id,'Buy one fix · '+money(q.price),q.port+'|'+q.receipt,q.blocker || s.guard())}
        ${q.blocker?`<p>${q.blocker}</p>`:''}`:''}`}
  </article>`;
}

export function surveyDispatch(s,crossing){
  const q=scoutView(s).rows.find(t=>t.region.crossing===crossing);
  return q?surveyReport(s,q):'';
}

function prospectDesk(s,{active,rows,failures}){
  if(!active && !rows.length && !failures)return '';
  const [latest,...older]=rows;
  return `<section class="prospect-desk">
    <h3>Frontier surveys</h3>
    ${active?`<p>${title(active.id)} scouting ${active.region.name} · report due day ${active.due} · ${plot(active.region.staging,'Show '+place(active.region.staging))}</p>`:''}
    ${latest?surveyReport(s,latest):''}
    ${older.length?`<details><summary>Earlier reports · ${older.length}</summary><div class="office-grid">${older.map(q=>surveyReport(s,q)).join('')}</div></details>`:''}
    ${failures?`<p class="subtext">Expeditions without a usable bearing · ${failures}</p>`:''}
  </section>`;
}


function supplyDesk(s,v,esc){
  const q=v.supply,d=v.concession;
  if(!q)return '';
  const {h,port,depot}=q;
  const totals=d?`<p>${d.trips} deliveries · ${d.delivered} units · ${d.cases} cases ready</p>
    <p>Return sales ${money(d.sales)} · ship and cargo costs ${money(d.freight)} · net ${signed(d.sales-d.freight)}</p>`:'';
  if(h)return `<article class="concession"><h3>${esc(q.name??'Supplier')} · ${place(port)}</h3>
    <p>${esc(h.message)} · ${money(h.spent)} spent</p>
    <p>${h.phase==='return'?h.cases+' cases · '+money(h.price*h.cases)+' payable at '+systemById[depot].short:
      Object.entries(h.manifest).filter(([,n])=>n).map(([g,n])=>n+' '+g).join(' · ') || 'Heading to '+systemById[depot].short}</p>
    ${totals}
    ${h.stop?'Finishing this trip.':button('recall-supply',d?.id??h.owner,h.phase==='load'?'Recall supplier':'Stop after return',port+'|'+h.since+'.'+h.shipId)}</article>`;
  const key=port+'|'+d.town.transferred;
  return `<article class="concession"><h3>Fleet supply via ${place(depot)}</h3>
    <p>${q.need?q.need+' units requested':'Stores sufficient'} · HQ calls your ship below two periods of stock. It resumes normal work between deliveries. Local convoys can still cover shortages.</p>
    <p class="subtext">The cap covers town operations and applies separately to cargo purchases per departure. Allow for ship expenses too. Healthy workshops turn one spare part into up to 12 cases a period. A buyer with cash pays up to 3,600 GT each on return.</p>
    <p>${title(q.bid.id)} can buy ${q.bid.qty} cases at ${money(q.bid.price)} today. Price and quantity lock at loading.</p>
    ${button('batch-supply',d.id,d.paidOnly?'Waiting for 20 funded cases or hardship · switch to every shortage':'Every shortage · wait for 20 funded cases or hardship',key)}
    ${totals}
    ${d.preferred?button('end-supply',d.id,'Release '+esc(s.getFleetShip(d.preferred)?.ship.name??'supplier'),key):
      q.ships.map(x=>`<div class="controls">${button('supply-town',d.id,'Assign '+esc(x.name),key+'.'+x.id,x.blocker)}${x.blocker?'<span class="subtext">'+esc(x.blocker)+'</span>':''}</div>`).join('') || 'Add a crewed ship to your fleet.'}
  </article>`;
}

function concessionDesk(s,v){
  const d=v.concession,o=v.offer;
  const population=c=>`<p>${c.people} residents · ${c.staff} workers · health ${c.health}% · morale ${c.morale}%</p>
    <p>Hardship ${c.hardship}/7 · ${c.missing.length?'Short of '+c.missing.join(', '):'No reported shortage'}</p>
    <p class="subtext">Stores / 28-day need · ${Object.entries(demands(c)).map(([g,n])=>g+' '+c.stores[g]+'/'+n).join(' · ')}</p>`;
  const outlook=(id,c)=>{
    const q=operatingEstimate(s,id,c);
    return `<p><strong>Healthy period estimate · ${signed(q.net)}</strong> over 28 days</p>
      <p class="subtext">Sales ${money(q.sales)} less ${money(q.cost)} for current workers, upkeep and one convoy with a full month's supplies at today's prices. Excludes losses, hiring and arrears. Shortages can stop all sales.</p>`;
  };
  const terms=c=>`<p>Next payroll and upkeep · ${money(c.staff*CONCESSION.wage+CONCESSION.upkeep+(d?c.arrears:0))} before supplies and hires.</p>`;
  if(d){
    const c=d.town,key=c.port+'|'+c.transferred;
    return `<article class="concession"><span class="eyebrow">Managed by HQ · next review day ${s.powers.round*28+29}</span>
      <h3>${systemById[c.port].name} · ${signed(d.last)} last period</h3>
      ${population(c)}${terms(c)}${outlook(d.id,c)}
      <p>Fly your flagship here with food, water, medicine or parts. You can stock four periods. Transfers count at purchase cost. Voyage costs stay on the ship.</p>
      <div class="controls">${transferLots(s,d).map(l=>button('resupply',d.id,'Unload '+l.qty+' '+l.g+' · cost '+money(l.cost),c.port+'|'+l.receipt)).join('')}</div>
      <p>Sales ${money(c.earned)} · operations ${money(c.spent)} · purchase ${money(d.price)} · net ${signed(c.earned-c.spent-d.price)}</p>
      <p class="subtext">Convoys buy at ${place(INDUSTRIES[d.id].home)}. Each costs 1,500 GT plus cargo. ${c.shipped} units received · ${c.lost} lost loads. Arrears ${money(c.arrears)}.</p>
      <p>Limit per 28 days · ${money(d.limit)}. HQ protects your cash reserve. Seven periods of hardship, losing all staff or zero health closes the site.</p>
      <div class="controls">${[0,8000,14000].map(n=>button('budget',d.id,n?'Cap at '+money(n):'Suspend funding',key+'.'+n,n===d.limit)).join('')}</div>
      <details><summary>Give up this settlement</summary><p>The price is nonrefundable. Your company still owes any unpaid wages.</p>
        ${button('relinquish',d.id,'Release operating rights',key)}</details></article>`;
  }
  if(o)return `<article class="concession"><h3>${systemById[o.port].name} · ${money(o.amount)} held</h3>
    <p>Review day ${o.due}. A stronger or tied rival bid, a recovery or a closure returns the escrow. Keep your office, standing and accounts current.</p>
    ${button('withdraw',o.id,'Withdraw and recover '+money(o.amount),o.port+'|'+o.due+'.'+o.amount)}</article>`;
  return v.reviews.map(({id,town:c,options})=>`<article class="concession">
    <span class="eyebrow">Operating rights · bid through day ${c.review-1}</span>
    <h3>${systemById[c.port].name} · ${title(id)}</h3>
    ${population(c)}${terms(c)}${outlook(id,c)}
    <p>Escrow returns if the review closes without an award to you. The highest score wins. Ties favour rivals. Your fleet size and standing count at closing.</p>
    <p class="subtext">HQ may operate one acquired town. The seller keeps old debts. Allow up to 14,000 GT every 28 days for payroll and convoys. No new docking rights.</p>
    <div class="controls">${options.map(q=>button('bid',id,'Bid '+money(q.amount)+' · score '+q.score,c.port+'|'+q.receipt,q.blocker)).join('')}</div>
    ${options.some(q=>q.blocker)?'<p class="warning">'+options.find(q=>q.blocker).blocker+'</p>':''}</article>`).join('');
}

export function industrialDesk(s,v,esc){
  const pact=v.pact,id=pact?.id,t=v.transit,q=v.auction;
  const threats=v.threats.map(th=>`<article class="power-warning">
    <h3>Incoming · ${esc(th.rival)} at ${place(th.port)}</h3>
    <p>Strength ${th.strength} · ETA day ${th.due}. Assign guards at the station or negotiate ${R.armistice} days without another attack by this faction.</p>
    ${button('truce',th.power,'Buy ceasefire · '+money(R.truce),th.port,s.company.cash<R.truce)}
  </article>`).join('');
  const order=q?`<article><span class="eyebrow">Open market · through day ${q.close}</span>
    <h3>${title(q.buyer)} · ${place(q.home)}</h3>
    ${q.filled?'<p>Parts received. Next tender on day '+(q.close+1)+'.</p>':`
    <p>Deliver ${R.lot} machine parts from your flagship for ${money(q.price)} and improve standing. Local shortages raise the posted rate. After closing, a rival can supply the depot.</p>
    ${button('parts',q.buyer,'Deliver parts · '+money(q.price),'',q.blocker)}
    ${q.blocker?'<p class="subtext">'+esc(q.blocker)+'</p>':''}`}</article>`:'';
  const cargoLine=t?`<p class="good">${title(t.id)} → ${place(t.port)} · ${cargo(t.good)} · ${money(t.cost)} paid · ${t.good==='metals'&&s.day>=t.departed+R.transit?'Refining':'In transit'} until day ${t.due}</p>`:'';
  return `<section class="industrial-desk">
    <div class="panel-head"><h3>${v.role}</h3><span class="chip">${v.sold} hulls sold</span></div>
    ${threats}${cargoLine}
    ${creditNotice(s)}
    ${concessionDesk(s,v)}${supplyDesk(s,v,esc)}
    ${registry(s,v)}
    ${prospectDesk(s,v.scouts)}
    ${!pact?`<p>Earn ${R.pactAt} standing with a power to sign one industrial alliance. An ally can give you first call on shortages, supply your station and bid on ships.</p>`:`
      <h3>${title(id)} · allied since day ${pact.since}</h3>
      <p class="${s.factions.standing[id]<R.lapseAt+5?'bad':'subtext'}">Standing ${s.factions.standing[id]} · supply stops below ${R.lapseAt} or if the partner loses its fleet. Paid cargo still arrives. Complete legal jobs at their ports to build standing.</p>
      <p>Every other round, your partner gets priority to post a funded parts shortage. You can take that job without owning a station.</p>
      <p>${esc(v.request)}. Your yard can sell a completed ship for cash if the buyer can afford it. A sale also strengthens their fleet.</p>
      <p>${pact.port?'Standing order · '+place(pact.port)+' · ':''}${esc(pact.status)}</p>
      ${v.ports.length?`<p class="subtext">One lot every 28 days. Price includes delivery and refining. Standing orders respect your cash reserve and stop at full racks. Rates improve at 75 standing.</p>
      <div class="office-grid">${v.ports.map(p=>`<article>
        <h4>${place(p.port)}</h4>
        <p>${cargo(p.good)} · ${money(p.cost)} · ${p.good==='metals'?9:6} days</p>
        <p>Receiving rack · ${p.stock}/${R.dockCapacity} ${p.good}</p>
        ${p.blocker?'<p class="subtext">'+esc(p.blocker)+'</p>':''}
        <div class="controls">${button('once',id,'Buy one lot',p.port,p.blocker)}
        ${pact.port===p.port?button('pause',id,'Stop repeating'):button('repeat',id,pact.port?'Move standing order here':'Repeat every 28 days',p.port,s.factions.standing[id]<R.lapseAt || !v.powers[id]?.ships)}</div>
      </article>`).join('')}</div>`:'<p>Open an orbital station to receive deliveries. The Kiln yard can also receive parts and metals.</p>'}
      <details><summary>End alliance</summary><p>New orders stop. A paid shipment still arrives.</p>${button('leave',id,'End alliance with '+title(id))}</details>`}
    <p class="subtext">${v.sold>=3?'Other powers with 55 standing can now bid on your hulls. Your ally pays a premium.':'Sell '+(3-v.sold)+' more '+(v.sold===2?'hull':'hulls')+' to attract orders from other powers at 55 standing.'}</p>
    ${order}
    ${v.bulletin.length?`<details><summary>Industrial news · ${esc(v.bulletin[0].message)}</summary>${v.bulletin.map(b=>`<p>Day ${b.day} · ${esc(b.message)}</p>`).join('')}</details>`:''}
  </section>`;
}

function localReport(s,id,a,c,ships){
  const lots=a.lots.filter(l=>l.site===c.port);
  if(!c)return '';
  if(!c.people)return `<p>${place(c.port)} · landing scheduled for day ${c.filed+R.settlementDays}</p>`;
  const need=demands(c);
  const due=(s.powers.round+1)*R.period+1;
  const condition=distressed(c)?'Relief needed':c.missing.length?'Shortages':lots.length?'Low reserves':'Supplied';
  const region=systemById[c.port].region;
  const gate=!s.uncharted.regions[region]?.charted && UNCHARTED_BY_REGION[region]?.staging;
  return `<section class="settlement-intel">
    <h4>${gate?systemById[c.port].name:plot(c.port,systemById[c.port].name)} · ${c.people} settlers</h4>
    ${gate?`<p>Frontier crossing · ${plot(gate,'Stage at '+place(gate))}. See Survey leads on the Bridge.</p>`:''}
    <p class="${condition==='Supplied'?'good':'bad'}">${condition} · next review day ${due}</p>
    <p>${ships} convoy ships · ${c.staff} workers · morale ${c.morale}% · health ${c.health}%</p>
    ${exposed(a,c)?'<p class="warning">Vulnerable to a rival bid</p>':''}
    ${c.arrears?`<p class="bad">${money(c.arrears)} in unpaid wages</p>`:''}
    ${c.missing.length?`<p>Last shortage · ${c.missing.join(', ')}</p>`:''}
    <details ${lots.length?'open':''}><summary>Supplies and accounts</summary>
    <p class="subtext">Stores / needs for ${R.period} days</p>
    <div class="rival-stores">${CONCESSION.goods.map(g=>`<div class="${c.stores[g]<need[g]?'bad':''}">${g}<strong>${c.stores[g]} / ${need[g]}</strong></div>`).join('')}</div>
    ${lots.length?`<p>Deliver from your flagship at ${place(c.port)}. Offers change with stock. No advance.</p>
    ${lots.map(l=>`<div class="controls">${button('settlement',id,'Sell '+l.units+' '+l.good+' · '+money(l.price),l.good+'|'+l.receipt,l.blocker)}
      ${l.blocker?`<small>${l.blocker}</small>`:''}</div>`).join('')}`:''}
    <p class="subtext">Since landing · ${signed(c.earned-c.spent)} after local costs · ${money(c.paid)} in wages paid · ${c.resignations} resignations · ${c.relocated} transferred home · ${c.lost} supply loads lost</p>
    </details>
  </section>`;
}

export function powerCard(s,v,f,esc){
  const a=v.powers[f.id];
  const difference=a.cash-(a.spec.cash+a.sales-a.spending);
  const label=a.spec.cargo==='metals'?'ore':a.spec.cargo;
  return `<div class="power-book">
    <strong>${a.spec.trade}</strong> · ${place(a.spec.home)}
    <dl class="ap-facts">
      <div><dt>Working cash</dt><dd>${money(a.cash)}</dd></div>
      <div><dt>Last operating month</dt><dd class="${a.lastNet<0?'bad':'good'}">${signed(a.lastNet)}</dd></div>
      <div><dt>Ships / offices</dt><dd>${a.ships} / ${a.offices}</dd></div>
      <div><dt>Inventory</dt><dd>${a.stock} ${label}</dd></div>
    </dl>
    <details class="watch-bids"><summary>Treasury · lifetime</summary>
      <small>Opening ${money(a.spec.cash)} · received ${money(a.sales)} · spent ${money(a.spending)}</small>
      <small>${difference?'Unreconciled difference '+signed(difference)+'. Older records may omit convoy purchases and aid.':'Amounts reconcile with cash on hand.'}</small>
    </details>
    <p>${esc(a.decision)} · ${a.wins} orders won</p>
    ${networkReport(s,f.id,a)}
    ${a.failures?`<p class="subtext">Settlements abandoned · ${a.failures}${a.retry>s.day?' · next bid from day '+a.retry:''}${a.claims?' · '+money(a.claims)+' owed to former staff':''}</p>`:''}
    ${a.truce>=s.day?'<p>Ceasefire through day '+a.truce+'</p>':''}
    ${v.pact?.id===f.id?`<p class="good">Industrial ally · ${a.supplied} units supplied · ${a.built} hulls purchased for ${money(a.delivered)}</p>`:
      !a.ships?'<p>Industrial fleet suspended</p>':f.standing<R.pactAt?`<p class="subtext">Alliance at ${R.pactAt} standing · supplies ${a.spec.cargo}</p>`:
      v.pact?'<p class="subtext">End your current alliance to switch.</p>':button('ally',f.id,'Ally for '+a.spec.cargo)}
  </div>`;
}

export function dockTender(s,esc) {
  const offer=s.industrialFreight();
  if(!offer)return '';
  const {id,price,close,spot,held,basis,blocker}=offer;
  const delta=spot===null?'':` · ${signed(price-spot)} vs local sale`;
  return `<section class="parts-tender" aria-label="Local parts tender">
    <span class="eyebrow">${title(id)} · through day ${close}</span>
    <h3>Deliver ${R.lot} machine parts for ${money(price)}</h3>
    <p>${held===R.lot?'Cargo cost '+money(basis)+' · '+signed(price-basis)+' before voyage costs'+delta:held+' of '+R.lot+' aboard'}</p>
    ${blocker?'<p class="subtext">'+esc(blocker)+'</p>':button('parts',id,'Deliver to '+title(id)+' · '+money(price))}
  </section>`;
}

export function extraFreight(s,job,q,esc) {
  const offer=s.industrialFreight(job,q);
  if(!offer)return '';
  const {id,price,close,need,held,eta,margin,cost,receipt,blocker}=offer;
  const label=`${title(id)} wants ${R.lot} parts · ${money(price)}`;
  if(blocker)return `<p class="subtext">${label} by day ${close}. ${esc(blocker)}</p>`;
  return `<section class="parts-tender" aria-label="Optional freight">
    <strong>${label}</strong>
    <p>ETA day ${eta} · closes day ${close} · ${held} aboard</p>
    <p class="${margin>=0?'good':'bad'}">${signed(margin)} after cargo cost, before shared voyage costs</p>
    ${need?`<button type="button" class="btn-secondary" data-action="power-order" data-arg="load|${id}|${esc(job.id)}|${receipt}">Buy ${need} parts · ${money(cost)}</button>
    <p class="subtext">Purchase only. Accept the main job separately. Late cargo is yours to sell.</p>`:
    '<p class="subtext">Deliver at the Market or Contract Centre when you arrive.</p>'}
  </section>`;
}

export function stationCoverage(active) {
  const st=active.station,raid=st?.threat;
  if(!raid)return '';
  const paid=raid.support;
  if(paid){
    const status=st.hired?'On station · strength '+paid.rating:'ETA day '+paid.eta+' · expected strength '+paid.rating;
    return `<p class="good">${title(paid.id)} relief · ${money(paid.fee)} paid · ${status}</p>
      <p class="subtext">The launch fee is final, including if you negotiate a ceasefire.</p>`;
  }
  if(!st.cover.length)return '<p class="subtext">Relief needs a friendly settlement in this region with at least 45 standing.</p>';
  return `<h4>Hire relief for this attack</h4>
    <p class="subtext">Payment covers one launch. A breach can cost the provider its ship. The fee stays paid if you negotiate.</p>
    ${st.cover.map(b=>{
      const projected=st.strength+b.rating;
      return `<article><strong>${title(b.id)} · ${place(b.port)}${b.ally?' · ally':''}</strong>
        <p>ETA day ${b.eta} · adds ${b.rating} strength</p>
        ${b.blocker?`<p class="subtext">${b.blocker}</p>`:`
          <p class="${projected<raid.strength?'bad':'good'}">With current watch · ${projected} vs ${raid.strength}${projected<raid.strength?' · still outmatched':''}</p>
          ${button('cover',b.id,'Hire '+title(b.id)+' · '+money(b.fee),active.port+'|'+b.receipt)}`}
      </article>`;
    }).join('')}`;
}
