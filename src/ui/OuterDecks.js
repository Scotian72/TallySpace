import { portStyle } from './WorldArt.js';
import { OUTER_REGIONS } from '../data/frontierChart.js';
import { REGIONS } from '../data/regions.js';
import { systemById } from '../data/systems.js';
import { CHARACTERS } from '../data/characters.js';
import { FIRST_NAMES, LAST_NAMES } from '../data/names.js';
import { COMPANIES } from '../data/companies.js';
import { TRAINING_PORTS } from '../data/crewCareer.js';
import { PORT_RECRUITMENT } from '../data/crewArchetypes.js';

const width = 24;
const height = 15;
const rooms = [
  { area: [1, 1, 7, 4], tone: 'dispatch' },
  { area: [9, 1, 14, 4], tone: 'repair' },
  { area: [16, 1, 22, 4], tone: 'office' },
  { area: [1, 10, 7, 13], tone: 'bar' },
  { area: [9, 10, 14, 13], tone: 'navy' },
  { area: [16, 10, 22, 13], tone: 'clinic' }
];
const coordinates = [[4, 3], [12, 3], [19, 3], [4, 11], [12, 11], [19, 11]];
const colors = [
  ['#9cadd7', '#524951'], ['#b9a183', '#454559'], ['#adc8ae', '#563a51'],
  ['#d69d7c', '#483d69'], ['#a7b7dd', '#2d3e51'], ['#a2c5b4', '#523b47']
];
const doorRows = [[4, 11, 18], [5, 12, 19], [3, 10, 17]];
const floorTones = ['rust', 'navy', 'hall', 'ferry', 'office'];

function floorPlan(variant) {
  const doors = doorRows[variant];
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => {
    if (x === 0 || x === width - 1 || y === 0 || y === height - 1) return '#';
    if (y === 5 || y === 9) return doors.some((door) => x === door || x === door + 1) ? '.' : '#';
    if ((y < 5 || y > 9) && [8, 15].includes(x)) return '#';
    // Furniture and equipment stay against the edges. Doors and counters all
    // have a clear tile on at least two sides.
    if ([2, 12].includes(y) && [2, 3, 10, 16, 21].includes(x)) return y === 2 ? 'c' : variant === 0 ? 't' : 'm';
    if (variant === 2 && y === 7 && [6, 17].includes(x)) return 'm';
    return '.';
  }).join(''));
}

const plans = doorRows.map((_, index) => floorPlan(index));

function profile(port, companies, locationName) {
  const academy = TRAINING_PORTS[port];
  if (academy) return {
    id: 'training', room: academy.name, sign: 'SCHOOL', theme: 'navy',
    greeting: 'Shipboard students attend while docked. Crews posted ashore here can finish their course while their ship flies.'
  };
  if (companies.length) return {
    id: 'directory', room: companies[0].name, sign: 'OFFICE', theme: 'office',
    greeting: companies[0].name + ' recruits and posts its public work here. The regional company register lists its other ports.'
  };
  return {
    id: 'local-crew', room: locationName + ' Berth Exchange', sign: 'BERTHS', theme: 'navy',
    greeting: 'These are the people asking about an outbound berth. Their rate and the work they’re willing to take belong on the same page.'
  };
}

function sites(station, companies) {
  const specialist = profile(station.id, companies, station.short);
  const clinic = station.service === 'clinic';
  const dock = station.yard ? 'Repair and Fuel Dock' : 'Fuel Office';
  return [
    { id: 'contracts', room: station.short + ' Contract Centre', sign: 'CONTRACTS', theme: 'dispatch',
      greeting: 'Check the loading window before you sign. Owners assume you read the job board at the origin.' },
    { id: 'dock', room: dock, sign: station.yard ? 'REPAIR' : 'FUEL', theme: 'repair',
      greeting: station.yard ? 'We’ll inspect the hull first. Tell the fitter what you want put back into service.' : 'Give me the berth number. We pump against the gauge and post the local rate.' },
    { id: 'market', room: station.short + ' Distribution Office', sign: 'CARGO', theme: 'office',
      greeting: 'I can show you the latest stock. Goods marked wanted can go straight to the receiving works.' },
    { id: 'bar', room: station.short + ' · ' + portStyle(station).bar, sign: 'CANTEEN', theme: 'bar', pool: 'general',
      greeting: 'The gap between shifts is the best time to hear who’s looking for a berth. There’s a bench free by the heater.' },
    { ...specialist, named: CHARACTERS.filter(({ station: port }) => port === station.id).map(({ id }) => id), trades: PORT_RECRUITMENT[station.id] },
    clinic ? { id: 'clinic', room: station.short + ' Aid Station', sign: 'CLINIC', theme: 'clinic', pool: 'rescue',
      greeting: 'Bring me anyone still off duty after the last crossing. I can do a short treatment while you wait at the dock.' }
      : { id: 'clinic', room: station.short + ' Welfare Desk', sign: 'WELFARE', theme: 'clinic', pool: 'rescue',
        greeting: 'Anyone brought in off the lane can leave word with us. We keep the list of relief berths and survivors.' }
  ];
}

function publicDeck(station, regionIndex, index, deckName = 'Public Concourse') {
  const motif = index % plans.length;
  const { seed, shape } = portStyle(station);
  // Wall fixtures leave all three doors on each side of the promenade open.
  const plan = plans[motif].map((row,y) => {
    if (y !== 1 && y !== height-2) return row;
    return [...row].map((tile,x) => {
      if (![1,5,6,9,13,16,20,21].includes(x) || !((seed >>> ((x+y)%31)) & 1)) return tile;
      return ({farm:'p',clinic:'b',mine:'k',relay:'r',yard:'k',port:'k',ferry:'p'})[shape];
    }).join('');
  });
  const companies = COMPANIES.filter(({ home }) => home === station.id);
  const points = sites(station, companies);
  const stops = points.map((point, i) => {
    const [x, y] = coordinates[i];
    const [color, hair] = colors[i];
    const name = FIRST_NAMES[(index * 7 + i * 13) % FIRST_NAMES.length] + ' ' + LAST_NAMES[(index * 11 + i * 17) % LAST_NAMES.length];
    return { ...point, x, y, color, hair, name, care: point.sign === 'CLINIC' };
  });
  return {
    name: station.name, deckName: deckName === 'Public Concourse' ? portStyle(station).floor : deckName, welcome: station.description,
    plan, airlock: { x: 11, y: 7 }, floor: floorTones[regionIndex % floorTones.length],
    rooms: rooms.map((room, i) => ({ ...room, tone: points[i].theme })),
    signs: points.map((point, i) => [point.sign, i % 3 * 8 + 1, i < 3 ? 0 : 9, point.theme]),
    doors: [5, 9].flatMap((y) => doorRows[motif].map((x) => [x, y, 2])),
    stops
  };
}

export const OUTER_DECKS = Object.fromEntries(OUTER_REGIONS.flatMap(({ stations }, regionIndex) =>
  stations.map((station) => ({ station, regionIndex })))
  .map(({ station, regionIndex }, index) => [station.id, publicDeck(station, regionIndex, index)]));

const handBuilt = new Set(['arclight-yard', 'kejik-gate', 'penny-ferry']);
const chartOrder = Object.keys(REGIONS);
export const CAMPUS_DECKS = Object.fromEntries(Object.keys(TRAINING_PORTS)
  .filter((port) => !handBuilt.has(port) && !OUTER_DECKS[port])
  .map((port, index) => [port, publicDeck(systemById[port], chartOrder.indexOf(systemById[port].region), 58 + index, 'Academy Concourse')]));

export function missingDecks(built) {
  return Object.fromEntries(Object.values(systemById).filter(p => !p.wild && !built[p.id])
    .map((p, i) => [p.id, publicDeck(p, chartOrder.indexOf(p.region), 120 + i)]));
}
