import { COMPANY_BY_ID } from '../data/companies.js';
import { DEMAND_ROUTES } from '../data/demand.js';
import { REGIONS } from '../data/regions.js';
import { CINDER_CHAIN } from '../data/supplyChain.js';
import { GOODS } from '../data/trade.js';
import { systemById } from '../data/systems.js';
import { formatTallies } from '../currency.js';

function freightTenders(s) {
  return DEMAND_ROUTES.flatMap(({ id, from, to, broker, good, qty }) => {
    const { tender, receipt } = s.demand[id];
    const goodName = GOODS[good].short;
    const label = goodName + ' freight · ' + broker;
    const keywords = ['goods cargo freight tender shipping', broker, goodName, systemById[to].name];
    const entries = [];
    if (tender?.phase === 'open' && tender.closes >= s.day) {
      entries.push({ port: from, other: to, label, keywords, priority: 18, note: qty + ' units · open through day ' + tender.closes });
    } else if (tender && ['player', 'carrier'].includes(tender.phase)) {
      const company = tender.carrier ?? 'Company ship';
      entries.push({ port: from, other: to, label, keywords: [...keywords, company], priority: 12,
        note: company + ' underway · due day ' + tender.due });
    }
    if (receipt && s.day - receipt.day < 8) {
      entries.push({ port: from, other: to, label: goodName + ' freight report · ' + broker,
        keywords: [...keywords, receipt.carrier, 'delivery result'], priority: 2,
        note: 'Day ' + receipt.day + ' · ' + receipt.carrier + ' · ' + receipt.result + ' · ' + receipt.units + ' units' });
    }
    return entries;
  });
}

function cinderTraffic(s) {
  const { current, reports } = s.supplyChain;
  const entries = reports.filter(({ day, kind }) => s.day - day < 8 && ['yard', 'success', 'partial', 'late', 'late-partial', 'failure', 'blocked'].includes(kind))
    .map(({ day, batch, leg, kind, actor, shipName, quantity }) => {
      const { from, to, cargo } = CINDER_CHAIN.legs[leg];
      const carrier = actor === 'carrier' ? CINDER_CHAIN.carrier : actor === 'fleet' ? shipName ?? 'Company ship' : s.ship.name;
      const keywords = ['Cinder supply chain freight', carrier, systemById[to].name];
      const receipt = kind === 'yard' ? quantity * CINDER_CHAIN.partsPerPlate + ' machine parts stocked'
        : ['failure', 'blocked'].includes(kind) ? carrier + ' · no delivery'
        : carrier + ' · ' + quantity + ' units delivered' + (kind.startsWith('late') ? ' late' : '');
      return { port: from, other: to, label: 'Cinder batch ' + batch + ' · ' + (kind === 'yard' ? 'yard stock' : cargo + ' report'),
        keywords, priority: 4, note: 'Day ' + day + ' · ' + receipt };
    });
  if (!current) return entries;
  const { from, to, cargo } = CINDER_CHAIN.legs[current.leg];
  const label = CINDER_CHAIN.name + ' · ' + cargo;
  const carrier = ['carrier', 'waiting'].includes(current.phase) ? CINDER_CHAIN.carrier : current.phase === 'fleet'
    ? s.getFleetShip(current.entryId)?.ship.name ?? 'Company ship' : s.ship.name;
  const keywords = ['factory freight ore plates Cinder', carrier, CINDER_CHAIN.carrier, systemById[to].name];
  const notes = {
    offer: current.quantity + ' units · open through day ' + current.claimBy,
    waiting: carrier + ' waiting for the lane · pickup window closes day ' + current.waitUntil,
    processing: 'Tern Kilns is working the batch · ready day ' + current.readyDay,
    carrier: carrier + ' underway · ETA day ' + current.readyDay,
    player: carrier + ' underway · due day ' + current.dueDay,
    fleet: carrier + ' underway · due day ' + current.dueDay
  };
  entries.unshift({ port: from, other: to, label, keywords, priority: 15, note: notes[current.phase] });
  return entries;
}

export function liveChartEntries(s) {
  const calls = s.getPublicDistressView().filter(({ outcome, closed }) => !outcome || s.day - closed < 6).map((call) => ({
    port: call.port, label: call.ship + ' · civilian distress', priority: call.outcome ? 3 : 30,
    keywords: ['distress rescue patrol', COMPANY_BY_ID[call.company]?.name, call.kind === 'drive' ? 'disabled drive' : 'raider attack'].filter(Boolean),
    note: call.outcome ? 'Day ' + call.closed + ' · ' + call.outcome
      + (call.assistance?.arrived ? ' · ' + call.assistance.name + ' arrived day ' + call.assistance.arrived : '')
      : call.assistance && !call.assistance.redirected ? call.assistance.name + ' responding · ETA day ' + call.assistance.eta
      : 'Response window closes day ' + call.deadline
  }));
  const sponsors = Object.keys(REGIONS).flatMap((region) => {
    const view = s.getPatrolSponsor(region);
    if (!view || (view.blocker && !view.active)) return [];
    return [{ port: view.port, label: 'Paid patrol · ' + view.broker, priority: 8,
      keywords: ['security patrol escort rescue', view.active?.fleet ?? 'sponsored work'], note: view.active
        ? view.active.fleet + ' · through day ' + view.active.ends
        : formatTallies(view.stopFee) + ' per check-in · ' + formatTallies(view.rescueFee) + ' for a rescue' }];
  });
  return [...calls, ...freightTenders(s), ...cinderTraffic(s), ...sponsors];
}
