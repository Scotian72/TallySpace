import { manifestPanel } from './ManifestPanel.js';
import { assetDirectory, vesselProfile, portName } from '../engine/AssetProfiles.js';
import { badge as shipBadge } from './ShipColours.js';
import { topView as hullPlan } from './Drydock.js';
import { shipProfile, shipLook, smallCraftProfile, avatar, icon, COMPARTMENT_LABELS } from './art.js';
import { formatTallies as money, formatSignedTallies as signed } from '../currency.js';
import { hullTier } from '../data/hullTiers.js';
import { MODULES } from '../data/rules.js';
import { EQUIPMENT } from '../data/fieldEquipment.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { ORE_FIELDS } from '../data/mining.js';
import { COMPANY_SITE } from '../data/companyDevelopment.js';
import { COLONY_DISTRICTS } from '../data/frontierColony.js';
import { PROJECTS } from '../data/blueprints.js';
import { designOptions, averageCondition, shipAge, shipBookValue } from '../engine/ShipBuilder.js';
import { GOODS } from '../data/trade.js';
import { holdFree, holdUsed, reservedFor } from '../engine/Trade.js';
import { supportsPoweredEquipment } from '../engine/ShipPower.js';
import { armourFactor, armourName, maxStores, jammerReady, pointDefense } from '../engine/FlightEquipment.js';
import { postOf, rankOf } from '../engine/Officers.js';
import { capacity } from '../engine/ColonyDistricts.js';
import { stationUpkeep } from '../engine/FrontierStation.js';
import { accountsView } from '../engine/FrontierAccounts.js';
import { remaining } from '../engine/Mining.js';

const pct = n => Math.round(n) + '%';
const pair = (n, limit) => (n ?? 0) + ' / ' + limit;
const label = key => key.charAt(0).toUpperCase() + key.slice(1);
const registry = row => row?.ship?.registry ?? row?.bay?.registry;
const tabs = ['Overview', 'Equipment', 'Crew', 'Record'];
const marks = { Ship: 'ship', Hangar: 'ship', Claim: 'module', Robot: 'crew', Colony: 'star', Shipyard: 'yard', Office: 'cash' };

export function renderAssets(ui, s, esc) {
  const list = assetDirectory(s);
  let selected = list.find(r => r.key === ui.assetKey);
  // A launch moves from a rack to an independent fleet entry and back.
  if (ui.assetRegistry && registry(selected) !== ui.assetRegistry) selected = list.find(r => registry(r) === ui.assetRegistry);
  if (!selected) { selected = list[0]; ui.assetPage = 'Overview'; }
  ui.assetKey = selected.key;
  ui.assetRegistry = registry(selected);
  const i = list.indexOf(selected);
  const move = (step, title, arrow) => `<button type="button" aria-label="${title}" class="btn-secondary" data-action="asset-profile"
    data-arg="${esc(list[(i + list.length + step) % list.length].key)}" ${list.length < 2 ? 'disabled' : ''}>${arrow}</button>`;
  const pick = list.map(row => `<option value="${esc(row.key)}" ${row === selected ? 'selected' : ''}>${esc(row.kind)} · ${esc(row.name)}${registry(row) ? ' · ' + esc(registry(row)) : ''}</option>`).join('');
  const button = (text, action, arg) => `<button type="button" class="btn-secondary btn-small" data-action="${action}" data-arg="${esc(arg)}">${esc(text)}</button>`;
  const link = row => button(row.name, 'asset-profile', row.key);
  const facts = pairs => `<dl class="ap-facts">${pairs.filter(p => p && p[1] != null).map(([k,v]) =>
    `<div><dt>${esc(k)}</dt><dd>${esc(String(v))}</dd></div>`).join('')}</dl>`;
  const box = (title, body, wide = false) => `<section class="ap-box${wide ? ' ap-wide' : ''}"><h3>${esc(title)}</h3>${body}</section>`;
  const note = text => `<p class="subtext">${esc(text)}</p>`;
  const tags = values => `<div class="ap-links">${values.map(v => `<span class="tag">${esc(v)}</span>`).join('')}</div>`;
  const people = (crew, duty, entry = null) => `<div class="ap-people">${crew.map(c => {
    const post = postOf(c);
    const gear = Object.values(c.equipment ?? {}).map(id => EQUIPMENT[id]?.name).filter(Boolean);
    const skills = Object.keys(c.attributes).sort((a,b) => c.attributes[b] - c.attributes[a]).slice(0,2);
    const roles = [duty(c), post && rankOf(c).name + ' · ' + post.name, c.archetype].filter(Boolean);
    return `<article>${avatar(c, 52)}<div><strong>${esc(c.name)}</strong> · Lv ${c.level}
      <div>${esc(roles.join(' · '))}</div>
      ${note(skills.map(k => label(k) + ' ' + c.attributes[k]).join(' · '))}
      ${note('Morale ' + Math.round(c.morale) + ' · Fatigue ' + Math.round(c.fatigue) + ' · ' + money(s.crewDailyPay(c,entry)) + '/day')}
      ${gear.length ? tags(gear) : ''}${!c.isFit ? '<strong class="warn">Off duty</strong>' : ''}
      ${c.wageArrears?.owed ? note('Owed ' + money(c.wageArrears.owed)) : ''}</div></article>`;
  }).join('')}</div>`;
  const tools = { list, button, link, facts, box, note, tags, people, esc };
  const contents = selected.ship || selected.bay ? vessel(s, selected, ui.assetPage, tools) : property(s, selected, tools);
  ui.el('panel-assets').innerHTML = `<div class="ap-wrap">
    <div class="ap-picker"><label for="asset-choice">Assets <span>${i+1} / ${list.length}</span></label>
      ${move(-1,'Previous asset','‹')}<select id="asset-choice" data-action="asset-profile">${pick}</select>${move(1,'Next asset','›')}</div>
    <article aria-labelledby="asset-name">${contents}</article></div>`;
}

function vessel(s, row, page, {list,button,link,facts,box,note,tags,people,esc}) {
  const { ship, status, assignment, active, power, combat, rating, speed, burn, fuel, cargo, payroll, complement, book } = vesselProfile(s,row);
  const { crew, bay, host, entry } = row;
  const compact = smallCraftOf(ship);
  const condition = averageCondition(ship) * 100;
  const drawing = compact ? smallCraftProfile(compact,ship.name,ship.integrity) : ship.design ? hullPlan(ship.design,{ship,name:ship.name,light:'sunset'}) : shipProfile(shipLook(ship), {condition:ship.integrity,label:ship.name,seed:ship.registry ?? ship.name});
  const manage = entry ?? host?.entry;
  const posts = Object.entries(ship.hangar?.deck ?? {});
  const racks = list.filter(r => r.host === row);
  const seats = bay?.roles ?? {};
  const parts = ship.design ? designOptions(ship.design) : [];
  const mount = parts.find(p => p.slot === 'hardpoints');
  const armament = mount?.name ?? (combat.guns ? 'Integral weapons' : 'Unarmed');
  const destination = bay?.wing?.to ?? ship.travelPlan?.to ?? host?.ship.travelPlan?.to;
  const captain = bay ? seats.pilot : ship.captain?.name;
  const hero = `<header class="ap-hero"><div>
    <div class="ap-kicker">${esc([host ? 'Carried craft' : entry ? 'Fleet ship' : 'Flagship','Tier ' + hullTier(ship),ship.registry].filter(Boolean).join('  /  '))}</div>
    <h2 id="asset-name" tabindex="-1">${shipBadge(ship)} ${esc(ship.name)}</h2>
    <strong>${esc(ship.hullClass ?? ship.role ?? 'Ship')}</strong>
    <p>${esc([status,assignment].filter(Boolean).join(' · '))}</p>
    ${ship===s.ship ? manifestPanel(s) : ''}
    <div class="ap-links">${host ? link(host) : ''}
      ${manage ? button('Ship orders','hq-ship-orders',manage.id) : button(host ? 'Flight deck' : 'Manage ship','goto-tab','ship')}
      ${button(destination ? 'Show destination' : 'Show port','company-port',destination ?? ship.location)}</div>
    </div><div class="ap-drawing">${drawing}</div></header>`;
  const pages = `<div class="ap-pages" role="group" aria-label="Ship profile sections">${tabs.map(t =>
    `<button type="button" class="btn-secondary" aria-pressed="${t === page}" data-action="asset-page" data-arg="${t}">${t}</button>`).join('')}</div>`;
  let body = '';
  if (page === 'Equipment') {
    const max = maxStores(ship);
    const stores = Object.entries(max).map(([k,v]) => [label(k), v ? pair(ship.ordnance?.[k],v) : 'No rack']);
    body = box('Armament & defence',facts([['Main mount',armament],['Armour',armourName(ship)],['Firepower',combat.guns],['Protection',combat.armour],
      ['Gunnery',combat.gunner],['Combat rating',rating],['Point defence',pointDefense(ship) < 1 ? 'Active' : 'Standard'],
      ship.design?.mission === 'jammer' && ['Jamming',jammerReady(ship) ? 'Ready' : 'Offline']]) +
      (max.missiles && !ship.ordnance?.missiles ? note('Out of missiles. Using backup guns.') : '')) +
      box('Ordnance & supplies',facts([...stores,...Object.entries(ship.stores ?? {}).filter(([k]) => ['food','water'].includes(k)).map(([k,v])=>[label(k),v]),['Fuel',pair(ship.fuel,fuel)]]));
    const powered = ship.compartments.reactor >= 55 && supportsPoweredEquipment(ship);
    const armour = ship.design?.armor;
    const types = ['kinetic','penetrator','blast','surge'];
    body += box('Armour response',facts(types.map(type => [label(type),pct(100*armourFactor(armour,type,powered))])) +
      note('Incoming damage after the armour type modifier. Below 100% is better.') +
      (armour === 'reactive' ? note(powered ? 'Plates powered.' : 'Plates offline. Check reactor condition and reserve power.') : ''));
    if (row.id === 'flagship') {
      const manifest = Object.entries(s.market.hold).map(([id,line])=>[GOODS[id].short,line.qty]);
      const special = [['Mined ore',s.getMiningCargo()],['Auxiliary fuel',s.getExpeditionFuelCargo()],
        ['Custody space',s.getCustodyCargo()],['Pod space',s.getCrewPodCargo()]].filter(([,qty])=>qty);
      body += box('Cargo hold',facts([['In use',pair(holdUsed(s),cargo)],['Contract space',reservedFor(s,ship.activeContract)],
        ['Free',holdFree(s)],...manifest,...special]));
    }
    if (ship.stores?.returnTo) body += box('Return fuel',note('Reserve for ' + portName(ship.stores.returnTo)));
    if (parts.length) body += box('Fitted systems',`<div class="ap-parts">${parts.map(p => {
      const custom = ship.design.pattern?.[p.slot];
      const draw = power?.draw[p.slot];
      return `<div><small>${esc(label(p.slot))}${draw != null ? ' · ' + draw + ' power' : ''}</small><strong>${esc(custom?.name ?? p.name)}</strong>
        ${note((custom ? p.name + ' · ' : '') + p.blurb)}</div>`;
    }).join('')}</div>`,true);
    const bots = list.filter(r => r.kind === 'Robot' && row.id === 'flagship');
    body += box('Utility modules · ' + pair(ship.modules.length,ship.utilitySlots),ship.modules.length ? tags(ship.modules.map(id=>MODULES[id]?.name ?? id)) : note('No utility modules installed.'));
    if (bots.length) body += box('Robots',bots.map(link).join(' '));
    if (power) body += box('Reactor', facts([['Output',pair(power.output,power.capacity)],['Draw',power.demand],['Margin',power.margin],['Hotel load',power.hotel]]));
  } else if (page === 'Crew') {
    const role = c => {
      const duty = [];
      if (!bay && ship.captain?.name === c.name) duty.push('Captain');
      for (const [job,name] of posts) if (name === c.name) duty.push('Deck ' + job);
      for (const r of bay ? [row] : racks) for (const [job,name] of Object.entries(r.bay.roles ?? {})) {
        if (name === c.name) duty.push(label(job) + (bay ? '' : ' · ' + r.name));
      }
      return duty.join(' · ');
    };
    const hands = ship.hands;
    body = box(bay ? 'Seats' : 'Named watch',facts([['Assigned',pair(crew.length,ship.maxCrew)],['Fit for duty',active.length],['Minimum',ship.minCrew],['Full watch',ship.optimalCrew],
      payroll != null && ['Total payroll / day',money(payroll)]]) +
      (bay ? note('Assigned personnel stay on the parent ship’s payroll.') : active.length < ship.minCrew ? note('Below minimum crew for departure.') : ''));
    if (complement) body += box('Support watch',facts([['Service',pair(hands?.service,complement.service)],['Flight deck',pair(hands?.deck,complement.deck)],
      ['Morale',hands?.morale],['Food',hands?.food],['Water',hands?.water],['Spares',hands?.parts]]));
    body += box('Personnel',crew.length ? people(crew,role,entry ?? host?.entry) : note('No one assigned.'),true);
  } else if (page === 'Record') {
    body = box('Service record',facts([['Age',shipAge(ship,s.day).toFixed(1)+' yr'],['Acquired',ship.acquiredDay && 'Day ' + ship.acquiredDay],['Jumps',ship.jumps],
      ['Jobs completed',ship.totalMissionsCompleted],['Damage taken',ship.totalDamageTaken],['Repairs',ship.repairsPerformed],['Book value',money(shipBookValue(ship,s.day))]]));
    body += box('Operations',book?.days ? facts([['Days tracked',book.days],['Revenue',money(book.income)],['Expenses',money(book.costs)],['Operating net',signed(book.net)]]) +
      note('Rolling ship account since day ' + book.from + '. Excludes purchase and financing.') : note(bay ? 'Carried on the parent ship’s account.' : 'No entries in the last 28 days.'));
    body += box('Ship’s log',ship.historyLog.length ? `<ul>${ship.historyLog.map(line=>`<li>${esc(line)}</li>`).join('')}</ul>` : note('No events recorded yet.'),true);
  } else {
    const plan = ship.travelPlan;
    body = box('Ship particulars',facts([[compact ? 'Pilot' : 'Captain',captain ?? 'Unassigned'],['Ready crew',pair(active.length,ship.optimalCrew)],
      ['Fuel',pair(ship.fuel,fuel)],['Daily burn',burn],['Speed',speed.toFixed(2)+'×'],['Cargo capacity',cargo],['Weapons',armament],['Armour',armourName(ship)],
      ['Combat rating',rating],power && ['Power used',pair(power.demand,power.output)],plan && ['Arrival','Day '+(s.day+plan.daysRemaining)],
      entry && ['Authority',label(entry.orders.authority)],entry && ['Risk',label(entry.orders.risk)]]) + tags(ship.quirks ?? []));
    body += box('Condition · ' + pct(condition),Object.entries(ship.compartments).map(([key,n]) =>
      `<div class="ap-meter"><span>${esc(COMPARTMENT_LABELS[key] ?? label(key))}</span><div><i style="width:${Math.max(0,Math.min(100,n))}%;background:var(--${n<40?'bad':n<70?'warn':'accent'})"></i></div><b>${pct(n)}</b></div>`).join(''));
    if (racks.length) body += box('Flight deck',`<div class="ap-links">${racks.map(link).join('')}</div>`,true);
  }
  return hero + pages + `<div class="ap-grid">${body}</div>`;
}

function property(s, row, {list,button,link,facts,box,note,tags,people,esc}) {
  const {kind, port, data:d, name, tab} = row;
  const stock = goods => facts(Object.entries(goods).map(([k,v])=>[label(k),v]));
  const assigned = ids => list.filter(r => r.ship && ids.includes(r.id));
  let status = '', body = '', ships = [];
  if (['Colony','Station','Outpost'].includes(kind)) {
    const t = d.station, c = d.colony;
    const ledger = accountsView(d,s.day);
    if (kind === 'Colony') {
      status = c.opened ? c.shortages.length ? 'Short of ' + c.shortages.join(', ') : 'Settled' : c.built ? 'Awaiting settlers' : c.started ? 'Building' : 'Planned';
      body += box('Settlement',facts([['Population',pair(c.population,capacity(c,s.day))],['Health',pct(c.health)],['Habitat',pct(c.habitat)],
        ['Approval',pct(c.approval)],['Immigration',label(c.arrivals)],['Tax',label(c.tax)],['Charter',label(c.charter)],['Shortage days',c.shortageDays]]));
      body += box('Surface stores',stock(c.opened ? c.stock : c.materials));
      body += box('Districts & production',tags(Object.values(c.districts).map(p=>COLONY_DISTRICTS[p.type].label)) +
        facts([['Food grown',c.foodGrown],['Ore produced',c.produced],['Export income',money(c.income)]]));
    } else {
      status = !d.opened ? (d.started ? 'Building' : 'Site filed') : !d.online ? 'Offline' : t && !t.opened ? 'Outpost online · station pending' : 'Online';
      body += box('Depot',stock(d.stores) + facts([['Deliveries',d.deliveries],['Upkeep / week',money(stationUpkeep(d))],['Arrears',money(d.arrears)]]));
      if (t) body += box('Station & factory',facts([['Integrity',pct(t.integrity)],['Staff',t.staff],['Morale',pct(t.morale)],['Factory',t.running ? 'Running' : 'Idle'],
        ['Parts made',t.made],['On hand',t.parts],['Sold',t.sold],['Raids repelled',t.repelled],['Breaches',t.breaches]]) +
        (t.threat ? note(t.threat.rival + ' approaching · day ' + t.threat.due) : ''));
    }
    body += box('Shared site accounts',facts([['Lifetime net',signed(ledger.lifetimeNet)],['After capital',signed(ledger.lifetimeAfterCapital)]]) +
      note('Station and surface operations share this account.'));
    ships = assigned(Object.keys(d.orders));
  } else if (kind === 'Shipyard') {
    const v = s.designOfficeView(port);
    status = label(d.type) + ' · ' + v.slips.filter(l=>l.line.work).length + ' / ' + v.slips.length + ' slips occupied';
    body += box('Slipway',facts([['Commissioned',d.built ? 'Yes' : 'No'],['Launches',d.launched],['Delivery',v.delivery],
      d.work && ['Work days',pair(d.work.elapsed,d.work.days)],d.work && ['Project cost',money(d.work.cash)]]));
    for (const l of v.slips.slice(1)) {
      const job = l.line.work;
      body += box(l.label, job ? facts([['Order',job.label],['Work days',pair(job.elapsed,job.days)],['State',l.ready?'Ready':l.blocked?'Paused':'Working']]) : note('Idle'));
    }
    body += box('Ship sales',facts([['Hull sales',d.sold],['Collected',money(d.collected)],['Build costs',money(d.soldCost)],['Cash margin',signed(d.collected-d.soldCost)],['Written off',money(d.lost)]]));
    body += box('Company research',tags(s.designOffice.tech.map(id=>PROJECTS[id].label)) + facts([['Drawings',s.designOffice.drawings.length]]));
  } else if (kind === 'Claim') {
    const {claim:c,id} = d, field = ORE_FIELDS[id], left = remaining(s,id,c);
    status = left ? c.assignment ? 'Assigned' : 'Permitted' : 'Exhausted';
    body += box('Deposit',facts([['Ore left',pair(left,field.reserve)],['Grade',field.grade],['Hazard',field.hazard],['Refinery',portName(field.refinery)]]));
    body += box('Extraction',facts([['Stock',c.stock],['Sold',c.sold],['Lost',c.lost],['Setup',money(c.setup)]]));
    if (c.assignment) ships = assigned([c.assignment.shipId,c.assignment.escortId]);
  } else if (kind === 'Office') {
    status = d.owned ? 'Company premises' : 'Leased';
    body += box('Headquarters',facts([['Opened','Day ' + d.opened],['Weekly rent',money(d.weeklyRent)],['Arrears',money(d.arrears)],['Payroll paid',money(d.payroll)]]));
    body += box('Officers',d.crew.length ? people(d.crew,c => c.name === d.instructor ? 'Instructor' :
      Object.keys(d.desk).filter(k=>d.desk[k] === c.name).map(label).join(' · ')) : note('No staff posted.'),true);
  } else if (kind === 'Base') {
    status = COMPANY_SITE.work[d.stage-1]?.name ?? 'Site filed';
    body += box('Development',facts([['Spent',money(d.spent)],['Staff',d.staff],['Arrears',money(d.arrears)],['Next stage',COMPANY_SITE.work[d.stage]?.name]]));
    body += box('Building materials',stock(d.stores));
  } else if (kind === 'Hideout') {
    status = d.opens > s.day ? 'Opens day ' + d.opens : 'Open';
    body += box('Outlaw post',facts([['Runs',d.runs],['Income',money(d.income)],['Spent',money(d.spent)],['Alarm',d.alarm]]) + note(d.note));
  } else if (kind === 'Robot') {
    status = d.tier + ' · ' + (d.online ? 'Online' : 'Offline');
    body += box(d.duty,facts([['Condition',pct(d.condition)],['Skill bonus','+'+d.assist],['Flight cost / day',money(d.daily)],['Service quote',d.service != null ? money(d.service) : null]]) + note(d.description));
    ships = [list[0]];
  } else if (kind === 'Salvage') {
    status = 'Title pending';
    body += box('Recovery',facts([['Hull',pct(d.hull)],['Drive',pct(d.drive)],['Origin',portName(d.from ?? port)],['Due',d.due && 'Day '+d.due]]));
  } else if (kind === 'Missing') {
    status = d.located ? 'Located' : 'Last sighting';
    body += box('Recovery',facts([['Captain',d.captain],['Clue','Day '+d.clueDay],['Expires','Day '+d.expires]]));
  }
  const related = list.filter(r => r !== row && r.port === port && ['Colony','Station','Outpost','Base','Shipyard','Office'].includes(r.kind));
  const manage = tab === 'bridge' ? button('Show on map','company-port',port) : tab === 'shipyard' ? button('Open yard','asset-yard',port) :
    button('Open ' + (tab === 'headquarters' ? 'HQ' : label(tab)),'goto-tab',tab);
  return `<header class="ap-hero ap-site"><div><div class="ap-kicker">${esc(kind)} / ${esc(portName(port))}</div>
    <h2 id="asset-name" tabindex="-1">${esc(name)}</h2><p>${esc(status)}</p>${manage}</div>${icon(marks[kind] ?? 'radio')}</header>
    <div class="ap-grid">${body}${ships.length ? box('Assigned ships',ships.map(link).join(' ')) : ''}
    ${related.length ? box('At this site',related.map(link).join(' ')) : ''}</div>`;
}
