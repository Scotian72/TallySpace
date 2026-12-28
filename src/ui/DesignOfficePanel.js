import { shipBids, yardAccounts, frontierGrowth } from './YardTradePanel.js';
import { PROJECTS, SITES, FORMS, SECTIONS, VARIANTS } from '../data/blueprints.js';
import { COMPONENTS, FRAMES, COMPONENT_SLOTS } from '../data/shipyard.js';
import { HULL_LAYOUTS } from '../data/hullTiers.js';
import { DEFAULT_DESIGN } from '../engine/ShipBuilder.js';
import { formatTallies as money } from '../currency.js';
import { shipProfile, icon } from './art.js';

export const officeDraft = () => ({ tab: 'Research', line:0, frame: 'heavy', cargo: 2, tanks: 2, grid: 1, mounts: 1,
  hullName: '', partName: '', name: '', variant: '', rating: 1, hull: '', ...Object.fromEntries(COMPONENT_SLOTS.map(k => [k, DEFAULT_DESIGN[k]])) });

function buildInput(d) {
  const base = {}, custom = {};
  for (const slot of COMPONENT_SLOTS) {
    if (d[slot].startsWith('@')) custom[slot] = d[slot].slice(1);
    else base[slot] = d[slot];
  }
  return { kind: 'ship', hull: d.hull, name: d.name, base, ...custom };
}

export function officeCommand(ui, arg, target) {
  const d = ui.officeDraft, key = target.dataset.field;
  const [kind, value, registry, total, down] = arg.split('|');
  if (key==='port') d.line=0;
  if (key==='line') arg=Number(arg);
  if (key || kind === 'tab') {
    if (key) d[key] = arg;
    else d.tab = value;
    ui.onAction('render');
    ui.el('office-' + (key || value))?.focus({ preventScroll:true });
    return;
  }
  const input = { kind, type:value, key:value };
  if (kind === 'ship') Object.assign(input,buildInput(d));
  if (['ship','launch','cancel','sell'].includes(kind)) input.line=d.line;
  if (kind==='expand') input.index=Number(value);
  if (kind==='sell') Object.assign(input,{buyer:value,registry,total:Number(total),down:Number(down)});
  if (kind === 'hull') {
    const allocation = Object.fromEntries(Object.keys(SECTIONS).map(k => [k,Number(d[k])]));
    Object.assign(input, { kind:'save', plan:{ kind:'hull', frame:d.frame, name:d.hullName, allocation } });
  }
  if (kind === 'component') Object.assign(input, { kind:'save',
    plan:{ kind:d.variant, name:d.partName, rating:Number(d.rating) } });
  ui.onAction('design-office', { port:d.port, input });
}

export function designOfficePanel(ui,s,esc) {
  const d = ui.officeDraft ??= officeDraft();
  const saved = s.designOffice.drawings;
  const hulls = saved.filter(p => p.kind === 'hull');
  if (!hulls.some(p => p.name === d.hull)) d.hull = hulls[0]?.name ?? '';
  for (const slot of COMPONENT_SLOTS) {
    const selected = d[slot];
    if (selected.startsWith('@') && !saved.some(p => p.name === selected.slice(1) && VARIANTS[p.kind]?.slot === slot)) d[slot] = DEFAULT_DESIGN[slot];
    const exclusive = COMPONENTS[slot].options[d[slot]]?.yard;
    if (exclusive && exclusive !== d.port) d[slot] = DEFAULT_DESIGN[slot];
  }
  const v = s.designOfficeView(d.port,{...buildInput(d),line:d.line});
  const title = '<h2>' + icon('yard') + ' Company design office</h2>';
  if (!v.sites.length && (s.outposts.selected || Object.values(s.uncharted.regions).some(r=>Object.keys(r.surveyed).length)))
    return `<section class="panel design-office">${title}${frontierGrowth(s,esc)}</section>`;
  if (!v.sites.length) return `<details class="panel"><summary>Company design office · late game</summary>
    <p>Finish the private shipyard at Kiln Anchorage or open a frontier station. You can build in orbit or wait for a colony of 20 and set up a cheaper surface yard. Research and named drawings are shared between yards.</p></details>`;
  d.port = v.port;
  d.line=v.index??0;
  const site = v.site, job = v.line?.work;
  const button = (action,label,disabled=false) => `<button type="button" class="btn-secondary" data-action="office-control" data-arg="${esc(action)}" ${disabled || s.isOver ? 'disabled' : ''}>${esc(label)}</button>`;
  const select = (key,label,rows) => `<label>${esc(label)}<select id="office-${key}" data-action="office-control" data-field="${key}">${rows.map(([id,text]) =>
    `<option value="${esc(id)}" ${String(id)===String(d[key])?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
  const name = (key,label) => `<label>${label}<input id="office-${key}" maxlength="28" data-office-name="${key}" value="${esc(d[key])}" /></label>`;
  const cost = q => q.lines ? `<p class="yard-charge"><strong>${money(q.total)}</strong> · ${q.spec.days} working days</p>
    <p class="subtext">${q.lines.map(l => l.units+' '+l.good+' ('+l.have+' available)').join(' · ')}</p>` : '';
  const why = q => q.blocker ? `<p class="warning">${esc(q.blocker)}</p>` : '';
  const head = `<div class="panel-head">${title}${v.site?.built || v.site?.work ? ui.assetButton('Shipyard/' + v.port,'Yard profile') : ''}<span class="subtext">${saved.length} drawings · ${v.tech.length}/5 studies</span></div>
    ${select('port','Company site',v.sites.map(p => [p.id,p.name+(p.status?' · '+p.status:'')]))}
    ${v.reserve === null ? '' : `<div class="controls">${button('reserve', v.reserve ? 'Release 24 reserved metals' : 'Reserve 24 orbital metals')}
        ${button('relief',v.station.reliefWatch ? 'End paid relief' : 'Fund relief · +7 GT per worker/week')}</div>
      <p class="subtext">Orbital staff ${v.station.staff}/48 · ${v.station.morale}% morale. Relief cushions morale loss during outages and restores morale at the guaranteed leave rate when supplied.</p>
      <p class="subtext">Keep the machine shop from spending the last 24 metals. Other supply and repair orders still draw from stores.</p>`}`;
  const growth = () => `<article><h3>${v.slips.length} / ${site.type==='private'?2:3} slipways</h3>
    <p>Each slip can build for your fleet or for sale. Research uses the main slip. Construction draws stock immediately.</p>
    ${v.expansion ? `<strong>${esc(v.expansion.spec.label)} · ${v.expansion.type==='surface'?'surface stores':v.expansion.type==='private'?'local market':'orbital stores'}</strong>
      <p>${v.expansion.index===2?'Add housing and maintain 36 healthy residents and 42 orbital staff.':site.type==='private'?'Keep Kiln staffed.':'Maintain 42 orbital staff.'}</p>
      ${cost(v.expansion)}${why(v.expansion)}${button('expand|'+v.expansion.index,'Build '+v.expansion.spec.label,v.expansion.blocker)}` :
      site.extra.some(l=>!l.built)?'Expansion under way.':'All slipways built.'}</article>${frontierGrowth(s,esc)}`;
  const wrap = html => `<section class="panel design-office" aria-label="Company design office">${head}${html}</section>`;
  if (!site) return wrap(`<p>Choose one yard here. Materials come from the local warehouse when you start. Research and designs are shared company-wide.</p>
    <div class="office-grid">${v.choices.map(q => `<article><h3>${q.spec.label}</h3>
      <p>${q.type === 'surface' ? 'Use surface stores. Requires 20 residents and a healthy colony. Hulls cost less but take eight extra days.' : 'Use station stores. Needs 36 orbital workers. Can operate without a colony.'}</p>
      ${cost(q)}${why(q)}${button('construct|'+q.type,'Build '+q.spec.label.toLowerCase(),q.blocker)}</article>`).join('')}</div>${frontierGrowth(s,esc)}`);
  const running = job ? `<article class="office-order"><h3>${esc(job.label)} · ${v.ready?'Ready':v.blocked?'Paused':'In progress'}</h3>
    <progress value="${job.elapsed}" max="${job.days}"></progress>
    <p>${job.elapsed}/${job.days} working days${!v.ready && !v.blocked ? ' · Earliest finish day '+(s.day+job.days-job.elapsed):''}</p>
    ${v.blocked ? `<p class="warning">${esc(v.blocked)}</p>`:''}
    ${v.ready ? button('launch','Add to fleet at '+v.delivery,v.blocked) :
      `<details><summary>Cancel order</summary><p>Materials are spent. Recover half the unworked labour cost.</p>${button('cancel','Cancel for '+money(v.refund))}</details>`}</article>` : '';
  if (!site.built) return wrap(running);
  const tabs = ['Research','Drawings','Build','Sales','Expand'].map(tab => `<button type="button" id="office-${tab}" data-action="office-control" data-arg="tab|${tab}" aria-pressed="${d.tab===tab}">${tab}</button>`).join('');
  const info = `<p>${SITES[site.type]?.label ?? 'Kiln private yard'} · ${site.launched} commissioned · ${site.type === 'private' ? 'Materials bought from local stock, included in quotes.' : (site.type==='surface'?'Surface':'Station')+' stores supply every order.'}</p>
    ${v.slips.length>1 ? select('line','Active slip',v.slips.map(l=>[l.index,l.label+' · '+(l.line.work ? l.line.work.label+' · '+(l.ready?'Ready':l.blocked?'Paused':l.line.work.elapsed+'/'+l.line.work.days) : 'Idle')])) : ''}
    ${running}${v.ready ? shipBids(v,esc,button):''}
    <div class="controls office-tabs">${tabs}</div>`;
  if (d.tab==='Expand') return wrap(info+growth());
  if (d.tab==='Sales') return wrap(info+yardAccounts(v,esc));
  if (d.tab === 'Research') return wrap(info+`<p class="subtext">Research uses the main slip even when another slip is selected. You pay upfront. Work stops during outages. Finished studies unlock drawings across the company.</p>
    <div class="office-grid">${Object.entries(PROJECTS).map(([key,p]) => {
      const q=v.options.find(row=>row.key===key);
      return `<article><h3>${p.label}</h3><p>${p.unlock}</p>${!q ? '<strong class="good">Certified</strong>' :
        p.needs && !v.tech.includes(p.needs) ? '<p class="subtext">Requires '+PROJECTS[p.needs].label+'</p>' :
        cost(q)+why(q)+button('study|'+key,'Research '+p.label.toLowerCase(),q.blocker)}</article>`;
    }).join('')}</div>`);
  const available = Object.entries(VARIANTS).filter(([,p])=>v.tech.includes(p.tech));
  if (!available.some(([k])=>k===d.variant)) d.variant=available[0]?.[0] ?? '';
  const tech = v.tech.includes('capital');
  const frames = FORMS.filter(k=>tech || HULL_LAYOUTS[k].tier<=3);
  if (!frames.includes(d.frame)) d.frame=frames[0];
  const points = Object.keys(SECTIONS).reduce((n,k)=>n+Number(d[k]),0);
  const variant=VARIANTS[d.variant];
  const preview=FRAMES[d.frame];
  if (!v.tech.includes('test') && Number(d.rating) === 3) d.rating=2;
  if (d.tab === 'Drawings') return wrap(info+(!v.tech.includes('loft') ? '<p>Research hull architecture first.</p>' : `
    <div class="office-grid"><article><h3>New hull class</h3>
    ${select('frame','Base frame',frames.map(k=>[k,'T'+HULL_LAYOUTS[k].tier+' · '+FRAMES[k].name]))}
    ${shipProfile({ ...DEFAULT_DESIGN,frame:d.frame,pattern:{ hull:{allocation:Object.fromEntries(Object.keys(SECTIONS).map(k=>[k,Number(d[k])]))} } },{ label:FRAMES[d.frame].name, seed:d.frame })}
    <p class="subtext">Bare frame · ${preview.cargoCapacity+15*d.cargo} cargo · ${preview.fuelCapacity+12*d.tanks} fuel · ${preview.output+2*d.grid} output · ${HULL_LAYOUTS[d.frame].capacity+Number(d.mounts)} fitting points</p>
    ${name('hullName','Class name')}<p>Allocate six points · <strong class="${points===6?'good':'warning'}">${points}/6</strong></p>
    ${Object.entries(SECTIONS).map(([k,text])=>select(k,text,[0,1,2,3,4].map(n=>[n,n]))).join('')}
    ${button('hull','Save hull drawing',points!==6)}</article>
    <article><h3>New component</h3>${variant ? `${name('partName','Model name')}
      ${select('variant','Engineering approach',available.map(([k,p])=>[k,p.label]))}
      ${select('rating','Rating',(v.tech.includes('test')?[1,2,3]:[1,2]).map(n=>[n,n]))}
      <p>Per rating · ${variant.effect} · 1 fitting point · 9,500 GT before yard discount.</p>
      <p class="subtext">Replaces the standard ${COMPONENTS[variant.slot].label.toLowerCase()} on any company class.</p>
      ${button('component','Save component drawing')}` : '<p>Research power and propulsion or composite structures to design parts.</p>'}
      <h3>Company library</h3><ul>${saved.map(p=>`<li><strong>${esc(p.name)}</strong> · ${p.kind==='hull'?FRAMES[p.frame].name+' · '+Object.entries(p.allocation).map(([k,n])=>n+' '+k).join(', '):VARIANTS[p.kind].label+' '+p.rating}</li>`).join('')}</ul>
    </article></div>`));
  if (!v.line.built) return wrap(info+'<p>Finish expanding or select an existing slip.</p>');
  if (!hulls.length) return wrap(info+'<p>Save a hull class in Drawings before building a ship.</p>');
  const q=v.ship, stats=q?.stats, design=q?.spec?.design;
  return wrap(info+`<div class="designer"><div class="designer__view">
    ${stats ? `${shipProfile(design,{ label:d.hull,seed:d.hull })}${ui.statLine(stats,design)}${ui.watchEstimate(design)}
    <p>T${stats.fit.tier} · ${stats.fit.used}/${stats.fit.capacity} fitting points · ${stats.fit.racks} racks · ${stats.power.demand}/${stats.power.capacity} power</p>${cost(q)}${why(q)}` : why(q)}
    <p>Delivered to ${esc(v.delivery)} for crewing. Frontier orders include five days for the tow. Trade licences still apply.</p></div>
    <div class="designer__form">${select('hull','Hull drawing',hulls.map(h=>[h.name,h.name+' · '+FRAMES[h.frame].name]))}
    ${COMPONENT_SLOTS.map(slot => {
      const own = saved.filter(p=>VARIANTS[p.kind]?.slot===slot).map(p=>['@'+p.name,'★ '+p.name+' · '+VARIANTS[p.kind].label+' '+p.rating]);
      const stock = Object.entries(COMPONENTS[slot].options).filter(([,o])=>!o.yard || o.yard===v.port).map(([id,o])=>[id,o.name]);
      return select(slot,COMPONENTS[slot].label,[...own,...stock]);
    }).join('')}
    ${name('name','Ship name')}
    ${button('ship','Start build · '+money(q.total??0),job || q.blocker)}
    </div></div>${!job ? shipBids(v,esc,button):''}`);
}
