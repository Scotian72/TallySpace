import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';
import { SHIP_SALES } from '../data/yardTrade.js';

export function shipBids(v,esc,button) {
  const job = v.line.work;
  const ready = v.ready;
  if (!ready && (job || !v.ship?.stats)) return '';
  const cost = ready ? job.total : v.ship.total;
  const headline = ready ? 'Sell ' + esc(job.name) : 'Potential buyers';
  return `<details class="yard-sales" ${ready?'open':''}><summary>${headline} · ${v.bids.length} offers</summary>
    <p>${ready ? 'Transfer the ship directly from this slip or add it to your fleet above.' : 'Prices and available funds can change before launch. No buyer is committed.'}</p>
    <p class="subtext">The buyer takes the ship immediately. Factions pay in full. On credit sales only the down payment is certain. Weekly collections protect ${money(SHIP_SALES.reserve)} in the buyer’s account.
    Six consecutive short payments, closure or two years outstanding ends collection. You keep your drawings.</p>
    ${!v.bids.length ? '<p>Try a smaller class, more cargo space or a survey fit. You can wait for buyers to recover.</p>' : ''}
    <div class="office-grid">${v.bids.map(b=>`<article>
      <h3>${esc(b.name)}</h3><p>${esc(b.match)} · ${esc(b.tier)} · ${b.wear}% wear</p>
      ${b.power ? '<p class="subtext">Paid in full. This hull expands the buyer’s merchant fleet and their ability to win work.</p>' : b.carrier ? `<p class="warning">Rival carrier · 3% cheaper open bids and 6% lower freight costs. ${b.losses} recent loss periods.</p>` :
        '<p class="subtext">The buyer can reduce its base overhead by 15%.</p>'}
      <dl class="ap-facts"><div><dt>Paid now</dt><dd>${money(b.down)}</dd></div><div><dt>Balance</dt><dd>${money(b.total-b.down)}</dd></div>
        <div><dt>Weekly target</dt><dd>${money(b.weekly)}</dd></div><div><dt>Full price</dt><dd>${money(b.total)}</dd></div>
        <div><dt>Cash after build</dt><dd>${signed(b.down-cost)}</dd></div><div><dt>If fully paid</dt><dd>${signed(b.total-cost)}</dd></div></dl>
      ${ready ? `<details><summary>Review sale to ${esc(b.name)}</summary>
        <p>Release ${esc(job.name)} · ${esc(job.registry)} permanently for ${money(b.down)} today${b.power?' in full':' and '+money(b.total-b.down)+' on credit'}?</p>
        ${button(['sell',b.id,job.registry,b.total,b.down].join('|'),'Transfer ship to '+b.name)}</details>` : ''}
    </article>`).join('')}</div></details>`;
}

export function yardAccounts(v,esc) {
  const y=v.site;
  const owed=v.sales.filter(r=>r.active).reduce((a,r)=>a+r.balance,0);
  return `<article><h3>Ship sales · ${y.sold} delivered</h3>
    <dl class="ap-facts"><div><dt>Collected</dt><dd>${money(y.collected)}</dd></div><div><dt>Outstanding</dt><dd>${money(owed)}</dd></div>
    <div><dt>Sold hulls cost</dt><dd>${money(y.soldCost)}</dd></div><div><dt>Written off</dt><dd>${money(y.lost)}</dd></div>
    <div><dt>Cash margin to date</dt><dd>${signed(y.collected-y.soldCost)}</dd></div></dl>
    <p class="subtext">Margins deduct direct yard charges. Frontier stores, transport, site upkeep, research and expansion are separate. Kiln includes spot purchases. Prepaid alliance shipments are separate at every yard.</p></article>
    <h3>Latest sale per buyer</h3>
    <div class="office-grid">${v.sales.map(r=>`<article><strong>${esc(r.buyer)}</strong><p>${esc(r.name)} · ${esc(r.hull)} class · day ${r.day}</p>
    <p>${money(r.paid)} of ${money(r.total)} received · ${signed(r.paid-r.cost)} to date</p>
    ${r.active ? `<progress value="${r.paid}" max="${r.total}"></progress>
      <p>Day ${r.next} · up to ${money(Math.min(r.balance,r.weekly))} due</p>
      ${r.missed ? `<p class="warning">${r.missed} consecutive short payments</p>` : ''}` :
      r.failed ? `<p class="warning">Default · ${money(r.balance)} written off</p>` : '<p class="good">Paid in full</p>'}</article>`).join('')}</div>`;
}

export function frontierGrowth(s,esc) {
  const {owned,sites,active:a,filing}=s.getOutpostView();
  const act=(arg,title,block)=>`<button type="button" class="btn-secondary" data-action="frontier-outpost" data-arg="${esc(arg)}" ${block||s.guard()?'disabled':''}>${esc(title)}</button>`+
    (block?`<p class="warning">${esc(block)}</p>`:'');
  const st=a?.station, c=a?.colony;
  function next() {
    if (!a.opened) return a.started?'Outpost assembly in progress.':act('start','Assemble outpost · '+money(a.assembly),a.buildBlocker);
    if (st?.canPlan) return act('station-plan','Plan station and machine shop');
    if (!st?.started) return act('station-build','Build orbital station · '+money(st.assembly),st.buildBlocker);
    if (!st.opened) return 'Station assembly in progress.';
    if (c?.canPlan) return act('colony-plan','Plan surface colony');
    if (c?.programme) {
      const w=c.programme;
      if (w.quote) return act('colony-build|'+w.quote.deposit,'Sign · '+money(w.quote.deposit)+' now · '+money(w.quote.total)+' total',c.readyToBuild)
        +' '+w.duration+' working days minimum. Remaining sections auto-bill '+money(w.fee)+' each. Review fleet needs on the Bridge.';
      return esc(w.phase)+' · '+w.days+'/'+w.duration+' days. '+esc(w.hold??'')+' '+
        act('colony-construction|'+(w.paused?'resume':'pause'),w.paused?'Resume work':'Pause work and payments');
    }
    if (!c?.started) return act('colony-build','Build surface habitats · '+money(c.bills.assembly),c.readyToBuild);
    if (!c.built) return 'Habitat construction in progress.';
    if (c.landing) return 'Next landing due day '+c.landing.eta;
    if (c.population>=c.capacity) return 'Add housing in the colony district planner to accept more settlers.';
    return act('colony-land','Book settlers · '+money(c.bills.landing.cost),c.landingBlocker);
  }
  const free=sites.filter(p=>p.survey && !p.race?.claimed && !owned.some(o=>o.port===p.port));
  return `<section class="yard-growth"><h3>Frontier development</h3>
    <p>${owned.length} sites · ${owned.filter(p=>p.station).length} stations · ${owned.filter(p=>p.colony).length} colonies</p>
    <div class="controls">${owned.map(o=>act('select|'+o.port,o.name + (a?.port===o.port?' •':''))).join('')}</div>
    ${a?`<article><strong>${esc(a.name)} · ${c?.population??0} residents</strong><p>${next()}</p>
      <button type="button" class="btn-secondary" data-action="yard-frontier">Manage supplies, escorts and districts</button></article>`:''}
    <h3>New sites</h3>${free.length ? free.map(p=>act('file|'+p.port,'File at '+p.name+' · '+money(filing),p.blocker)).join(' ') :
      '<p class="subtext">Survey an unclaimed frontier site to open another settlement.</p>'}
    </section>`;
}
