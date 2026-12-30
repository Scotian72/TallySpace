import { PASSAGES } from '../data/passages.js';
import { systems, systemById } from '../data/systems.js';
import { GATES, REGIONS } from '../data/regions.js';
import { COMPANIES } from '../data/companies.js';
import { TRAINING_PORTS } from '../data/crewCareer.js';
import { CREDENTIALS } from '../data/crewCredentials.js';
import { COMPONENTS, SHIP_CLASSES } from '../data/shipyard.js';
import { MODULES } from '../data/rules.js';
import { COMPANY_HQ_SITES } from '../data/companyHq.js';
import { GOOD_IDS, GOODS, STATION_TRADE } from '../data/trade.js';
import { LANE_PLACES, PLACES, PLACE_KINDS } from '../data/sectors.js';
import { chartKnown } from '../engine/Contacts.js';
import { gateBetween, gateOnChart } from '../engine/Regions.js';
import { STATION_DECKS } from './StationDecks.js';
import { liveChartEntries } from './LiveChart.js';
import { RECOVERY_PORTS, SHADOW_PORTS } from '../data/debtRecovery.js';

export const MAP_LOOKUPS = {
  all: 'All chart entries', pinned: 'Pinned ports', guide: 'Pilot’s notes', supply: 'Cargo sources', buyer: 'Cargo buyers',
  fuel: 'Fuel · cheapest first', secure: 'Security · safest first', berth: 'Docking · cheapest first', field: 'Survey sites', live: 'Live work and traffic', services: 'Walkable services', port: 'Ports', yard: 'Shipyards', school: 'Training ports',
  company: 'Companies', recovery: 'Recovery and shadow ports', market: 'Markets', equipment: 'Ships and fittings', office: 'Company offices', site: 'Route locations', gate: 'Crossings'
};

function normalize(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();
}

function item(port, kind, label, keywords, extra = {}) {
  const sector = REGIONS[systemById[port].region];
  return {
    port, kind, label, sector: sector.id, sectorName: sector.short, ...extra,
    key: normalize(label), text: normalize([label, systemById[port].name, sector.name, ...keywords].join(' '))
  };
}

const ports = systems.map((port) => {
  const academy = TRAINING_PORTS[port.id];
  const details = [port.yard ? 'Shipyard' : '', academy?.name, CREDENTIALS[port.id]?.title, port.contractBias].filter(Boolean);
  return item(port.id, 'port', port.name, [port.short, port.description, ...details], {
    categories: ['port', ...(port.wild?['field']:['fuel','secure','berth']), ...(port.yard ? ['yard'] : []), ...(academy ? ['school'] : [])],
    note: details.join(' · ')
  });
});
const companies = COMPANIES.map((company) => item(company.home, 'company', company.name,
  [company.industry, ...company.types], { note: company.industry }));
const markets = systems.flatMap((port) => {
  const { makes = [], needs = [] } = STATION_TRADE[port.id] ?? {};
  return GOOD_IDS.filter((good) => makes.includes(good) || needs.includes(good)).map((good) => {
    const trade = makes.includes(good) ? 'Sells' : 'Buys';
    return item(port.id, 'market', trade + ' ' + GOODS[good].short + ' · ' + port.short,
      [GOODS[good].name, trade === 'Sells' ? 'producer supplier source buy' : 'consumer buyer demand sell'], { good, categories:[trade==='Sells'?'supply':'buyer'],note: GOODS[good].name });
  });
});
const sites = LANE_PLACES.flatMap(([from, to, ids]) => ids.map((id) => {
  const { name, kind } = PLACES[id];
  return item(from, 'site', name, [systemById[to].name, PLACE_KINDS[kind].label], {
    other: to, note: systemById[from].short + ' ↔ ' + systemById[to].short
  });
}));
const gates = GATES.map(({ a, b, authority, portal, place, placeName }) => item(a, 'gate',
  placeName ?? PLACES[place]?.name ?? portal[a].label,
  [authority, systemById[b].name, portal[a].label, portal[b].label, REGIONS[systemById[b].region].name, 'jump gate'],
  { other: b, note: systemById[a].short + ' ↔ ' + systemById[b].short }));
const equipment = [
  ...Object.values(SHIP_CLASSES).filter(({ yard }) => yard).map((ship) => item(ship.yard, 'equipment', ship.name,
    [ship.maker, ship.blurb, 'ship hull yard'], { note: ship.maker })),
  ...Object.values(COMPONENTS).flatMap(({ label, options }) => Object.values(options).filter(({ yard }) => yard)
    .map((part) => item(part.yard, 'equipment', part.name, [label, part.blurb, 'component design'], { note: label + ' design option' }))),
  ...Object.values(MODULES).filter(({ yard }) => yard).map((mod) => item(mod.yard, 'equipment', mod.name,
    [mod.blurb, 'module upgrade install fitting'], { note: 'Module installation' }))
];
const offices = Object.entries(COMPANY_HQ_SITES).map(([port, site]) => item(port, 'office', site.name,
  ['company lease headquarters shore staff'], { note: site.berths + ' shore berths' }));
const serviceKeywords = {
  dispatch: 'public contract centre dispatch jobs tenders', repair: 'fuel repair dock shipyard',
  navy: 'training academy school navy recruitment', bar: 'tavern bar canteen recreation recruits',
  clinic: 'clinic health aid hospital treatment rescue', office: 'office broker company cargo market',
  contracts: 'public contract centre dispatch jobs tenders', dock: 'fuel repair dock shipyard',
  training: 'training academy school', sim: 'training simulator school'
};
const services = Object.entries(STATION_DECKS).flatMap(([port, deck]) => deck.stops.map((stop) =>
  item(port, 'services', stop.room, [stop.name, stop.sign, deck.deckName, serviceKeywords[stop.theme ?? stop.id] ?? 'station deck'],
    { note: stop.name, facility: stop.id })));
const debtPorts = [
  ...Object.entries(RECOVERY_PORTS).map(([port, { counter, bribe }]) =>
    item(port, 'recovery', counter, ['default lender debt repossession impound', bribe ? 'bribe' : 'strict'],
      { note: bribe ? 'Recovery port · informal release available' : 'Recovery port' })),
  ...Object.entries(SHADOW_PORTS).map(([port, { broker, to }]) =>
    item(port, 'recovery', broker, ['smuggling smuggler pirate shadow black market', systemById[to].name], { note: 'Shadow broker' }))
];
const guides=PASSAGES.map(route=>item(route.stops[0],'guide',route.name,
  [...route.stops.map(k=>systemById[k].short),...route.cargo,route.note,'pilot notes itinerary'],
  {note:route.stops.map(k=>systemById[k].short).join(' → ')}));
const index = [...ports, ...companies, ...markets, ...sites, ...gates, ...equipment, ...offices, ...services, ...debtPorts, ...guides];
const cap = 16;

export function searchMap(s, value = '', category = 'all', {region='',page=0}={}) {
  const phrase = normalize(value);
  const query = phrase.split(' ').filter(Boolean);
  const pinned = new Set(s.navigationPins);
  const found = [];
  const seen = new Set();
  const live = category === 'live' || (category === 'all' && query.length)
    ? liveChartEntries(s).map(({ port, other, label, keywords, priority, note }) => item(port, 'live', label, keywords, { other, priority, note })) : [];
  for (const entry of [...index, ...live]) {
    if(region&&entry.sector!==region)continue;
    if(category==='pinned'&&!(entry.kind==='port'&&pinned.has(entry.port)))continue;
    if (category!=='pinned' && category !== 'all' && entry.kind !== category && !entry.categories?.includes(category)) continue;
    if ((!query.length && category === 'all' && !(entry.kind === 'port' && (region||pinned.has(entry.port))))
      || !query.every((word) => entry.text.includes(word)) || !chartKnown(s, entry.sector)) continue;
    if (entry.other && (!chartKnown(s, systemById[entry.other].region) || !gateOnChart(s, gateBetween(entry.port, entry.other)))) continue;
    const identifier = [entry.label, entry.port, entry.other ?? ''].join('|');
    if (seen.has(identifier)) continue;
    seen.add(identifier);
    const relevance = (entry.priority ?? 0) + (entry.key === phrase ? 80 : 0)
      + (pinned.has(entry.port) ? 20 : 0) + (entry.sector === s.region ? 8 : 0)
      + (entry.kind === 'port' ? 4 : 0) + query.reduce((score, word) => score + (entry.key.includes(word) ? 9 : 0), 0);
    const p=systemById[entry.port];
    const extra=category==='fuel'?{order:p.fuelPrice,note:p.fuelPrice+' GT / fuel · base'}:
      category==='secure'?{order:-p.security,note:p.security+' / 100 · base security'}:
      category==='berth'?{order:p.dockFee,note:p.dockFee+' GT / day · base berth'}:{};
    found.push({ ...entry,order:0,...extra, relevance, pinned: pinned.has(entry.port) });
  }
  found.sort((a, b) => a.order-b.order||b.relevance - a.relevance || a.label.localeCompare(b.label));
  const size=!query.length&&category==='all'&&!region?32:cap;
  const pages=Math.max(1,Math.ceil(found.length/size));
  const current=Number.isSafeInteger(page)?Math.min(pages-1,Math.max(0,page)):0;
  return {total:found.length,page:current,pages,results:found.slice(current*size,(current+1)*size)};
}
