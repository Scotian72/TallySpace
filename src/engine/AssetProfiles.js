// The directory is a projection of this session, never a second ownership ledger.
import { systemById } from '../data/systems.js';
import { COMPANY_SITE } from '../data/companyDevelopment.js';
import { ORE_FIELDS } from '../data/mining.js';
import { SKIFF } from '../data/derelict.js';
import { smallCraftOf } from '../data/smallCraft.js';
import { carrierCraft, makeCraft } from './Hangar.js';
import { FLAGSHIP } from './FleetCommand.js';
import { assignmentOf, shipStatus } from './Headquarters.js';
import { operatingView } from './OperatingAccounts.js';
import { complement, wages } from './ShipCompanies.js';
import { roboticsView } from './Robotics.js';
import { recoveryView } from './ShipRecovery.js';

export const portName = id => systemById[id]?.name ?? id ?? 'Unknown port';

export function assetDirectory(s) {
  const list = [];
  const hull = (id, ship, crew, entry = null) => {
    const key = 'ship/' + id;
    const host = { key, id, ship, name: ship.name, kind: 'Ship', crew, entry, port: ship.location };
    list.push(host);
    for (const bay of carrierCraft({ ship })) {
      if (bay.state !== 'berthed' || !bay.stored) continue;
      const roles = Object.values(bay.roles ?? {});
      list.push({ key: 'bay/' + id + '/' + (bay.id ?? 'skiff'), name: bay.name, kind: 'Hangar', host, bay,
        crew: crew.filter(p => roles.includes(p.name)), port: ship.location });
    }
  };
  hull(FLAGSHIP, s.ship, s.company.crew);
  for (const e of s.fleet) hull(e.id, e.ship, e.crew, e);
  function add(kind, id, name, port, data, tab) {
    list.push({ key: kind + '/' + id, kind, name, port, data, tab });
  }
  const office = s.companyHq.active;
  if (office) add('Office', office.port, portName(office.port) + ' HQ', office.port, office, 'headquarters');
  const site = s.development;
  if (site.filed) add('Base', COMPANY_SITE.port, COMPANY_SITE.name, COMPANY_SITE.port, site, 'headquarters');
  for (const p of Object.values(s.outposts.projects)) {
    const place = portName(p.port);
    add(p.station ? 'Station' : 'Outpost', p.port, place + (p.station ? ' station' : ' outpost'), p.port, p, 'bridge');
    if (p.colony) add('Colony', p.port, place + ' colony', p.port, p, 'bridge');
  }
  const yards = { ...s.designOffice.yards };
  if (site.stage === COMPANY_SITE.work.length) yards[COMPANY_SITE.port] ??= s.designOfficeView(COMPANY_SITE.port).site;
  for (const [port, yard] of Object.entries(yards)) {
    if (yard.built || yard.work) add('Shipyard', port, portName(port) + ' yard', port, yard, 'shipyard');
  }
  for (const [id, claim] of Object.entries(s.mining.claims)) {
    if (claim.permit) add('Claim', id, ORE_FIELDS[id].name, ORE_FIELDS[id].port, { claim, id }, 'bridge');
  }
  const post = s.outlawPost;
  if (post && !post.closed) add('Hideout', post.base, portName(post.base) + ' outlaw post', post.base, post, 'bridge');
  if (s.robotics.units.length) {
    for (const u of roboticsView(s).units) add('Robot', u.id, u.name + ' · ' + u.id, s.ship.location, u, 'crew');
  }
  const prize = s.salvageRegistry.prize;
  if (prize) add('Salvage', 'prize', prize.name, prize.port, prize, 'bridge');
  for (const item of recoveryView(s)) {
    if (item.actions) add('Missing', item.id, item.name, item.clue, item, 'fleet');
  }
  return list;
}

export function vesselProfile(s, row) {
  const { id, host, bay, entry, crew } = row;
  const ship = bay ? makeCraft(host, bay.stored, smallCraftOf(bay) ?? SKIFF) : row.ship;
  const view = bay ? s.fleetView({ ship, crew, id: row.key }) : entry ? s.fleetView(entry) : s;
  const group = bay ? null : s.taskFleetFor(id);
  const status = bay ? bay.wing ? `${bay.wing.mission} · ${bay.wing.phase} · ${portName(bay.wing.to)}`
    : `Aboard ${host.name}` + (bay.readyDay > s.day ? ' · ready day ' + bay.readyDay : '')
    : shipStatus(s, row, group).text;
  const active = view.activeCrew();
  return {
    ship, status, assignment: bay ? null : assignmentOf(s, row, group), active,
    power: view.getShipPower(), combat: view.getCombatParts(), rating: view.getCombatRating(),
    speed: view.getSpeed(), burn: view.getDailyFuelBurn(), fuel: view.getFuelCapacity(), cargo: view.getCargoCapacity(),
    payroll: bay ? null : crew.reduce((sum, c) => sum + s.crewDailyPay(c, entry), wages(ship)),
    complement: complement(ship), book: bay ? null : operatingView(ship, s.day)
  };
}
